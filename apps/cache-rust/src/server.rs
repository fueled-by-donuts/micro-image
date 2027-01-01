//! The `/cache` route: apps/cache's server.ts, plus reuse of decoded pixels.
use crate::{
    coalesce::Coalescer,
    disk::DiskCache,
    guard::{Upstream, UpstreamError},
    image::{self, Decoded, Probe},
    log,
    lru::{ByteLru, Held},
    options::{self, Chroma, ChromaMode, Options, FALLBACK_MIME, FORMATS, PASSTHROUGH},
    record::Record,
};
use axum::{
    body::Body,
    extract::{ConnectInfo, Request, State},
    http::{header, HeaderMap, HeaderValue, StatusCode, Uri},
    middleware::{self, Next},
    response::{IntoResponse, Response},
    routing::get,
    Router,
};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::{
    net::SocketAddr,
    path::PathBuf,
    sync::{
        atomic::{AtomicU64, Ordering},
        Arc, Mutex, OnceLock,
    },
    time::{Duration, Instant},
};
use tokio::sync::{OnceCell, Semaphore};

const CACHE_CONTROL: &str =
    "public, max-age=2592000, stale-while-revalidate=60, stale-if-error=43200, immutable";

/// How long the original stands in after a failed conversion. See `failedMaxAge` in apps/cache.
const FAILED_MAX_AGE: Duration = Duration::from_secs(60);
const FAILED_CACHE_CONTROL: &str = "public, max-age=60";

/// Raise when an output changes in a way the libvips version does not show.
const PIPELINE: &str = "rust/5";

pub struct Config {
    pub trusted_origins: String,
    pub allowed_origins: String,
    pub upstream_timeout: Duration,
    pub upstream_max_bytes: u64,
    pub cache_max_bytes: usize,
    pub source_cache_max_bytes: usize,
    pub decoded_cache_max_bytes: usize,
    pub drop_jpeg_scans: bool,
    pub avif_chroma: ChromaMode,
    pub transforms: usize,
    pub misses: usize,
    pub max_held_pixels: f64,
    pub disk: Option<(PathBuf, u64)>,
    /// See `BuildServerOptions.accessToken` and `clearToken` in apps/cache. Empty means unset.
    pub access_token: String,
    pub clear_token: String,
}

/// An upstream original, and what is learnt from it once.
pub(crate) struct Source {
    pub(crate) record: Record,
    probe: OnceCell<Option<Probe>>,
    /// Set by the first conversion that fails. Its bytes, or the probe kept above, may be what
    /// failed, so a retry after this downloads and probes again.
    expires: OnceLock<Instant>,
}

impl Source {
    /// When to give up on what failed. The first failure sets it, for every variant.
    pub(crate) fn failed_until(&self) -> Instant {
        *self.expires.get_or_init(|| Instant::now() + FAILED_MAX_AGE)
    }
}

impl Held for Arc<Source> {
    fn address(&self) -> usize {
        self.record.address()
    }
    fn byte_len(&self) -> usize {
        self.record.byte_len()
    }
    fn expired(&self) -> bool {
        self.expires.get().is_some_and(|at| Instant::now() >= *at)
    }
}

impl Held for Arc<Decoded> {
    fn address(&self) -> usize {
        Arc::as_ptr(self) as usize
    }
    fn byte_len(&self) -> usize {
        Decoded::byte_len(self)
    }
}

pub(crate) type Fallible<T, E> = Result<T, Arc<E>>;

/// Checks an `Authorization` header against a token. Digests are compared, so the time taken says
/// nothing about the token or its length.
struct Bearer([u8; 32]);

impl Bearer {
    fn new(token: &str) -> Option<Self> {
        (!token.is_empty()).then(|| Self(Sha256::digest(format!("Bearer {token}")).into()))
    }

    fn admits(&self, headers: &HeaderMap) -> bool {
        let given = text(headers, header::AUTHORIZATION).unwrap_or_default();
        let given: [u8; 32] = Sha256::digest(given).into();
        let differing = given
            .iter()
            .zip(&self.0)
            .fold(0, |all, (a, b)| all | (a ^ b));
        std::hint::black_box(differing) == 0
    }
}

pub struct App {
    access: Option<Bearer>,
    clear: Option<Bearer>,
    upstream: Upstream,
    drop_jpeg_scans: bool,
    avif_chroma: ChromaMode,
    slots: Semaphore,
    /// See `DEFAULT_MISS_CONCURRENCY` in apps/cache.
    misses: Semaphore,
    pub(crate) max_held_pixels: f64,
    responses: Mutex<ByteLru<Record>>,
    sources: Mutex<ByteLru<Arc<Source>>>,
    /// Decoded pixels by source and load shrink. Decoding is most of the cost of a small
    /// variant: 135 of 137 ms for a 100px JPEG of a 5272px photo. A JPEG decodes at one of
    /// four scales, so a ladder of 19 widths needs about three decodes.
    decoded: Mutex<ByteLru<Arc<Decoded>>>,
    disk: Option<Arc<DiskCache>>,
    /// Writes not known to have finished. A clear waits for them, or one could land after it.
    disk_writes: Mutex<tokio::task::JoinSet<()>>,
    fetching: Coalescer<Fallible<Arc<Source>, UpstreamError>>,
    decoding: Coalescer<Fallible<Arc<Decoded>, String>>,
    encoding: Coalescer<Fallible<Record, String>>,
    answering: Coalescer<Fallible<Record, UpstreamError>>,
}

impl App {
    /// Leaked: it lives as long as the process, and spawned work can borrow it.
    pub fn new(config: Config) -> Result<&'static Self, String> {
        let disk = config.disk.map(|(dir, max)| {
            let version = format!(
                "{PIPELINE}/{}{}",
                image::version(),
                config.avif_chroma.version()
            );
            Arc::new(DiskCache::new(dir, max, version))
        });
        if let Some(disk) = disk.clone() {
            std::thread::spawn(move || disk.scan());
        }
        Ok(Box::leak(Box::new(Self {
            access: Bearer::new(&config.access_token),
            clear: Bearer::new(&config.clear_token),
            upstream: Upstream::new(
                &config.trusted_origins,
                &config.allowed_origins,
                config.upstream_timeout,
                config.upstream_max_bytes,
            )?,
            drop_jpeg_scans: config.drop_jpeg_scans,
            avif_chroma: config.avif_chroma,
            slots: Semaphore::new(config.transforms),
            misses: Semaphore::new(config.misses),
            max_held_pixels: config.max_held_pixels,
            responses: Mutex::new(ByteLru::new(config.cache_max_bytes)),
            sources: Mutex::new(ByteLru::new(config.source_cache_max_bytes)),
            decoded: Mutex::new(ByteLru::new(config.decoded_cache_max_bytes)),
            disk,
            disk_writes: Mutex::default(),
            fetching: Coalescer::new(),
            decoding: Coalescer::new(),
            encoding: Coalescer::new(),
            answering: Coalescer::new(),
        })))
    }

    /// Runs libvips work on a blocking thread, at most `transforms` at a time.
    async fn transform<T: Send + 'static>(&self, work: impl FnOnce() -> T + Send + 'static) -> T {
        let _slot = self.slots.acquire().await.unwrap();
        tokio::task::spawn_blocking(move || {
            let result = work();
            image::thread_shutdown();
            result
        })
        .await
        .expect("transform panicked")
    }

    async fn source(&'static self, url: &str) -> Fallible<Arc<Source>, UpstreamError> {
        if let Some(held) = self.sources.lock().unwrap().get(url) {
            return Ok(held);
        }
        let key = url.to_string();
        self.fetching
            .run(url, move || async move {
                let (body, content_type) = self.upstream.fetch(&key).await.map_err(Arc::new)?;
                let source = Arc::new(Source {
                    record: Record::new(&content_type, body),
                    probe: OnceCell::new(),
                    expires: OnceLock::new(),
                });
                self.sources.lock().unwrap().set(&key, source.clone());
                Ok(source)
            })
            .await
    }

    pub(crate) async fn probe(&self, source: &Source) -> Option<Probe> {
        let body = source.record.body.clone();
        *source
            .probe
            .get_or_init(|| self.transform(move || image::probe(&body)))
            .await
    }

    /// The pixels every variant at this load shrink starts from, or `None` when they are
    /// too large to hold or fit one width only. The caller then decodes as it encodes.
    async fn decoded(
        &'static self,
        source: &Arc<Source>,
        probe: Probe,
        load_shrink: f64,
    ) -> Result<Option<Arc<Decoded>>, Arc<String>> {
        let max = self.decoded.lock().unwrap().max();
        if !probe.is_reusable(load_shrink) || probe.decoded_estimate(load_shrink) > max {
            return Ok(None);
        }
        let key = format!("{}/{load_shrink}", source.record.etag);
        if let Some(held) = self.decoded.lock().unwrap().get(&key) {
            return Ok(Some(held));
        }
        let body = source.record.body.clone();
        let store_as = key.clone();
        self.decoding
            .run(&key, move || async move {
                let drop_scans = self.drop_jpeg_scans;
                let decoded = self
                    .transform(move || {
                        let input = probe.input(&body, load_shrink, drop_scans);
                        // SAFETY: decoded into memory, so the result does not borrow `input`
                        unsafe { probe.decode(&input, load_shrink, true) }
                    })
                    .await
                    .map(Arc::new)
                    .map_err(Arc::new)?;
                self.decoded.lock().unwrap().set(&store_as, decoded.clone());
                Ok(decoded)
            })
            .await
            .map(Some)
    }

    pub(crate) async fn encode(
        &'static self,
        source: Arc<Source>,
        probe: Probe,
        options: Arc<Options>,
        mime: String,
        chroma: Chroma,
    ) -> Fallible<Record, String> {
        let load_shrink = probe.load_shrink(options.target_width());
        let decoded = self.decoded(&source, probe, load_shrink).await?;
        let body = source.record.body.clone();
        let encode_as = mime.clone();
        let drop_scans = self.drop_jpeg_scans;
        let encoded = self
            .transform(move || {
                let render = |pixels: &Decoded| {
                    let quality = options.encode_quality(&encode_as, chroma);
                    image::render(
                        pixels,
                        &encode_as,
                        options.target_width(),
                        options.blur,
                        quality,
                        chroma,
                    )
                };
                match decoded {
                    Some(pixels) => render(&pixels),
                    None => {
                        let input = probe.input(&body, load_shrink, drop_scans);
                        // SAFETY: `input` is declared first, so it outlives the pixels
                        let pixels = unsafe { probe.decode(&input, load_shrink, false) }?;
                        render(&pixels)
                    }
                }
            })
            .await
            .map_err(Arc::new)?;

        Ok(Record::new(&mime, encoded.into()))
    }

    /// Everything behind a miss in memory. Runs once however many requests wait for it.
    async fn answer(
        &'static self,
        id: String,
        options: Arc<Options>,
    ) -> Fallible<Record, UpstreamError> {
        if let Some(disk) = self.disk.clone() {
            let key = id.clone();
            if let Ok(Some(record)) = tokio::task::spawn_blocking(move || disk.get(&key)).await {
                self.responses.lock().unwrap().set(&id, record.clone());
                return Ok(record);
            }
        }

        let _slot = self.misses.acquire().await.unwrap();
        let source = self.source(&options.image).await?;
        if options.meta {
            let (record, failure) = self.read_meta(source).await?;
            let Some(error) = failure else {
                return Ok(self.store(id, record));
            };
            // briefly and not on disk, like a failed transform: the next attempt may work
            let fields = format!(
                "\"err\":{},\"image\":{}",
                json!({ "message": *error }),
                Value::from(&*options.image)
            );
            log::line(log::WARN, &fields, "no placeholder");
            self.responses.lock().unwrap().set(&id, record.clone());
            return Ok(record);
        }
        let upstream_mime = options::response_mime(&source.record.content_type);
        let relay = || source.record.relabelled(&upstream_mime);

        // not transformable, so relay it
        if !options::is_supported(&upstream_mime) {
            return Ok(self.store(id, relay()));
        }

        let probe = self.probe(&source).await;

        // an animation is relayed whole: a resize would keep its first frame only
        if probe.as_ref().is_some_and(|probe| probe.frames > 1) {
            return Ok(self.store(id, relay()));
        }

        let Some(probe) = probe.filter(|probe| probe.fits(self.max_held_pixels)) else {
            self.log_failure(
                "unsupported image format, or too many pixels to hold in memory",
                &options,
                &options.output_mime(&upstream_mime),
            );
            return Ok(self.stand_in(&id, &source, relay()));
        };

        let mime = options.output_mime(&upstream_mime);
        let chroma = self.avif_chroma.resolve(&probe);
        let output_id = options.output_id(&source.record.etag, &probe, &mime, chroma);
        let held = self.responses.lock().unwrap().get(&output_id);
        let output = match held {
            Some(record) => Ok(record),
            None => {
                let (source, options, mime) = (source.clone(), options.clone(), mime.clone());
                let key = output_id.clone();
                self.encoding
                    .run(&output_id, move || async move {
                        let original = probe
                            .original_answers(&mime, options.target_width(), options.blur)
                            .then(|| source.record.relabelled(&mime));
                        let encoded = self.encode(source, probe, options, mime, chroma).await?;
                        let record = original
                            .filter(|original| original.body.len() <= encoded.body.len())
                            .unwrap_or(encoded);
                        self.responses.lock().unwrap().set(&key, record.clone());
                        Ok(record)
                    })
                    .await
            }
        };

        match output {
            Ok(record) => Ok(self.store(id, record)),
            Err(error) => {
                self.log_failure(&error, &options, &mime);
                Ok(self.stand_in(&id, &source, relay()))
            }
        }
    }

    /// Serves what the origin sent after a failed conversion. Remembered, or a permanently bad
    /// image would be downloaded and retried on every hit, but briefly and not on disk: the
    /// next attempt may work.
    fn stand_in(&self, id: &str, source: &Source, original: Record) -> Record {
        let record = Record {
            expires: Some(source.failed_until()),
            ..original
        };
        self.responses.lock().unwrap().set(id, record.clone());
        record
    }

    fn log_failure(&self, error: &str, options: &Options, mime: &str) {
        let fields = format!(
            "\"err\":{},\"image\":{},\"outputMime\":{}",
            json!({ "message": error }),
            Value::from(&*options.image),
            Value::from(mime)
        );
        log::line(
            log::WARN,
            &fields,
            "transform failed, serving the original bytes",
        );
    }

    fn store(&self, id: String, record: Record) -> Record {
        self.responses.lock().unwrap().set(&id, record.clone());
        if let Some(disk) = self.disk.clone() {
            let record = record.clone();
            let mut writes = self.disk_writes.lock().unwrap();
            while writes.try_join_next().is_some() {}
            writes.spawn_blocking(move || disk.set(&id, &record));
        }
        record
    }

    /// Drops an original and every response made from it from memory.
    fn forget_image(&self, image: &str) {
        self.sources
            .lock()
            .unwrap()
            .remove_where(|url| url == image);
        self.responses
            .lock()
            .unwrap()
            .remove_where(|id| options::is_id_of(id, image));
    }
}

fn json_reply(status: u16, body: Value) -> Response {
    let status = StatusCode::from_u16(status).unwrap_or(StatusCode::BAD_GATEWAY);
    let headers = [(header::CONTENT_TYPE, "application/json; charset=utf-8")];
    (status, headers, body.to_string()).into_response()
}

fn unauthorized() -> Response {
    let mut response = json_reply(401, json!({ "error": "a valid token is required" }));
    let scheme = HeaderValue::from_static("Bearer");
    response
        .headers_mut()
        .insert(header::WWW_AUTHENTICATE, scheme);
    response
}

/// Forgets every answer made from one image, for an image replaced under the same url. Encoded
/// outputs stay: their ids name the original's content, so a replaced image never reaches them.
async fn clear(State(app): State<&'static App>, request: Request) -> Response {
    let Some(token) = &app.clear else {
        return not_found(request).await;
    };
    if !token.admits(request.headers()) {
        return unauthorized();
    }
    let image: Arc<str> = Options::parse(request.uri().query().unwrap_or_default())
        .image
        .into();
    // Before the disk, so a request made meanwhile downloads the image again. And after it,
    // because one may have read the old answer from the disk back into memory.
    app.forget_image(&image);
    if let Some(disk) = app.disk.clone() {
        let writes = std::mem::take(&mut *app.disk_writes.lock().unwrap());
        writes.join_all().await;
        let cleared = image.clone();
        let _ = tokio::task::spawn_blocking(move || disk.forget_image(&cleared)).await;
        app.forget_image(&image);
    }
    StatusCode::NO_CONTENT.into_response()
}

fn text(headers: &HeaderMap, name: header::HeaderName) -> Option<&str> {
    headers.get(name).and_then(|value| value.to_str().ok())
}

async fn cache(State(app): State<&'static App>, uri: Uri, headers: HeaderMap) -> Response {
    if app
        .access
        .as_ref()
        .is_some_and(|token| !token.admits(&headers))
    {
        return unauthorized();
    }
    let mut options = Options::parse(uri.query().unwrap_or_default());

    if let Some(format) = options
        .format
        .as_deref()
        .filter(|format| !options::is_supported_format(format))
    {
        let supported: Vec<&str> = FORMATS
            .iter()
            .map(|(name, _)| *name)
            .chain([PASSTHROUGH])
            .collect();
        return json_reply(
            400,
            json!({ "error": format!("unsupported format \"{format}\""), "supported": supported }),
        );
    }
    if let Err(error) = app.upstream.check(&options.image) {
        return json_reply(error.status, json!({ "error": error.client_message }));
    }

    let negotiated = !options.meta && options.format.is_none();
    if negotiated {
        options.format = options::negotiate(text(&headers, header::ACCEPT)).map(str::to_string);
    }
    let id = options.request_id();

    let held = app.responses.lock().unwrap().get(&id);
    let result = match held {
        Some(record) => Ok(record),
        None => {
            let options = Arc::new(options);
            let key = id.clone();
            let image = options.image.clone();
            app.answering
                .run(&id, move || app.answer(key, options))
                .await
                .inspect_err(|error| {
                    let fields = format!(
                        "\"err\":{},\"image\":{},\"status\":{}",
                        json!({ "message": error.message }),
                        Value::from(image),
                        error.status
                    );
                    log::line(
                        log::WARN,
                        &fields,
                        "could not fetch the image from upstream",
                    );
                })
        }
    };
    let record = match result {
        Ok(record) => record,
        Err(error) => return json_reply(error.status, json!({ "error": error.client_message })),
    };

    let fresh = options::matches_etag(text(&headers, header::IF_NONE_MATCH), &record.etag);
    let mut response = Response::new(if fresh {
        Body::empty()
    } else {
        Body::from(record.body)
    });
    if fresh {
        *response.status_mut() = StatusCode::NOT_MODIFIED;
    }
    let out = response.headers_mut();
    let content_type = HeaderValue::from_str(&record.content_type);
    out.insert(
        header::CONTENT_TYPE,
        content_type.unwrap_or(HeaderValue::from_static(FALLBACK_MIME)),
    );
    out.insert(
        header::CACHE_CONTROL,
        HeaderValue::from_static(match record.expires {
            None => CACHE_CONTROL,
            Some(_) => FAILED_CACHE_CONTROL,
        }),
    );
    if negotiated {
        out.insert(header::VARY, HeaderValue::from_static("Accept"));
    }
    if let Ok(etag) = HeaderValue::from_str(&record.etag) {
        out.insert(header::ETAG, etag);
    }
    response
}

/// "incoming request" and "request completed", as Fastify logs them.
async fn log_requests(
    ConnectInfo(peer): ConnectInfo<SocketAddr>,
    request: Request,
    next: Next,
) -> Response {
    static REQUESTS: AtomicU64 = AtomicU64::new(1);
    let id = REQUESTS.fetch_add(1, Ordering::Relaxed);
    let fields = format!(
        "\"reqId\":\"req-{id:x}\",\"req\":{{\"method\":\"{}\",\"url\":{},\"host\":{},\"remoteAddress\":\"{}\",\"remotePort\":{}}}",
        request.method(),
        Value::from(request.uri().path_and_query().map_or("/", |target| target.as_str())),
        Value::from(text(request.headers(), header::HOST).unwrap_or_default()),
        peer.ip(),
        peer.port()
    );
    log::line(log::INFO, &fields, "incoming request");
    let start = Instant::now();
    let response = next.run(request).await;
    let fields = format!(
        "\"reqId\":\"req-{id:x}\",\"res\":{{\"statusCode\":{}}},\"responseTime\":{}",
        response.status().as_u16(),
        start.elapsed().as_secs_f64() * 1000.0
    );
    log::line(log::INFO, &fields, "request completed");
    response
}

/// See `securityHeaders` in apps/cache.
async fn secure(mut response: Response) -> Response {
    let headers = response.headers_mut();
    headers.insert(
        header::CONTENT_SECURITY_POLICY,
        HeaderValue::from_static(
            "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox",
        ),
    );
    headers.insert(
        header::X_CONTENT_TYPE_OPTIONS,
        HeaderValue::from_static("nosniff"),
    );
    response
}

async fn not_found(request: Request) -> Response {
    let message = format!("Route {}:{} not found", request.method(), request.uri());
    json_reply(
        404,
        json!({ "message": message, "error": "Not Found", "statusCode": 404 }),
    )
}

pub fn router(app: &'static App) -> Router {
    let hello = || async {
        (
            [(header::CONTENT_TYPE, "application/json; charset=utf-8")],
            r#"{"hello":"world"}"#,
        )
    };
    Router::new()
        .route("/", get(hello))
        .route("/cache", get(cache).delete(clear))
        .fallback(not_found)
        .layer(middleware::from_fn(log_requests))
        .layer(middleware::map_response(secure))
        .with_state(app)
}
