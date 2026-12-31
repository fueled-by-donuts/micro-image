//! apps/cache in Rust, on the same libvips and with the same environment variables.
//! README.md says what differs.
mod coalesce;
mod disk;
mod guard;
mod image;
mod log;
mod lru;
mod options;
mod record;
mod scans;
mod server;

use futures::FutureExt;
use server::{App, Config};
use std::{env, future::IntoFuture, net::SocketAddr, path::PathBuf, time::Duration};

const MB: f64 = (1 << 20) as f64;

/// A number from the environment; anything unset or unusable is the default.
fn number(name: &str, default: f64, usable: impl Fn(f64) -> bool) -> f64 {
    env::var(name)
        .ok()
        .filter(|value| !value.trim().is_empty())
        .map(|value| options::js_number(&value))
        .filter(|value| value.is_finite() && usable(*value))
        .unwrap_or(default)
}

fn positive(value: f64) -> bool {
    value > 0.0
}

/// For budgets where 0 means off.
fn not_negative(value: f64) -> bool {
    value >= 0.0
}

fn positive_integer(value: f64) -> bool {
    value > 0.0 && value.fract() == 0.0
}

/// Resolves on the first SIGTERM or SIGINT.
async fn stop_signal() {
    let mut terminate =
        tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate()).unwrap();
    tokio::select! {
        _ = terminate.recv() => {}
        _ = tokio::signal::ctrl_c() => {}
    }
    // open requests get this long to finish
    tokio::spawn(async {
        tokio::time::sleep(Duration::from_secs(10)).await;
        log::flush();
        std::process::exit(0);
    });
}

async fn run(cores: f64) -> Result<(), String> {
    let on_network = env::var_os("RENDER").is_some();
    let trusted_origins = env::var("TRUSTED_ORIGINS").unwrap_or_default();
    let mut allowed_origins = env::var("ALLOWED_IMAGE_ORIGINS").unwrap_or_default();
    if on_network {
        allowed_origins = guard::allowed_on_network(allowed_origins, &trusted_origins)?;
    }
    let app = App::new(Config {
        trusted_origins,
        allowed_origins,
        upstream_timeout: Duration::from_millis(
            number("UPSTREAM_TIMEOUT_MS", 10_000.0, positive) as u64
        ),
        upstream_max_bytes: number("UPSTREAM_MAX_BYTES", 32.0 * MB, positive) as u64,
        cache_max_bytes: number("CACHE_MAX_BYTES", 256.0 * MB, positive) as usize,
        source_cache_max_bytes: number("SOURCE_CACHE_MAX_BYTES", 64.0 * MB, not_negative) as usize,
        decoded_cache_max_bytes: number("DECODED_CACHE_MAX_BYTES", 64.0 * MB, not_negative)
            as usize,
        drop_jpeg_scans: env::var("JPEG_DROP_SCANS").as_deref() != Ok("0"),
        avif_chroma: options::ChromaMode::parse(&env::var("AVIF_CHROMA").unwrap_or_default())?,
        transforms: number("TRANSFORM_CONCURRENCY", cores, positive_integer) as usize,
        misses: number("MISS_CONCURRENCY", 32.0, positive).ceil() as usize,
        max_held_pixels: number("MAX_HELD_PIXELS", 50e6, positive),
        disk: env::var("CACHE_DIR")
            .ok()
            .filter(|dir| !dir.is_empty())
            .map(|dir| {
                (
                    PathBuf::from(dir),
                    number("CACHE_DISK_MAX_BYTES", 1024.0 * MB, positive) as u64,
                )
            }),
    })?;

    let port = number("PORT", 4000.0, positive_integer) as u16;
    let host = if on_network { "0.0.0.0" } else { "localhost" };
    // "localhost" is two addresses on most hosts, and Fastify answers on both
    let addresses = tokio::net::lookup_host((host, port))
        .await
        .map_err(|error| error.to_string())?;
    let mut listeners = Vec::new();
    for address in addresses {
        match tokio::net::TcpListener::bind(address).await {
            Ok(listener) => listeners.push(listener),
            Err(error) if listeners.is_empty() => return Err(format!("{address}: {error}")),
            // a host can name an IPv6 loopback it does not have
            Err(_) => {}
        }
    }

    log::start();
    let stop = stop_signal().shared();
    let servers = listeners.into_iter().map(|listener| {
        if let Ok(address) = listener.local_addr() {
            log::line(
                log::INFO,
                "",
                &format!("Server listening at http://{address}"),
            );
        }
        let service = server::router(app).into_make_service_with_connect_info::<SocketAddr>();
        axum::serve(listener, service)
            .with_graceful_shutdown(stop.clone())
            .into_future()
    });
    futures::future::try_join_all(servers)
        .await
        .map(drop)
        .map_err(|error| error.to_string())
}

fn main() {
    let cores = std::thread::available_parallelism().map_or(1, |cores| cores.get()) as f64;
    // libvips' own variable, and its own default
    let threads = number("VIPS_CONCURRENCY", cores, positive_integer);
    let started = image::init(threads as i32).and_then(|()| {
        // dropping the runtime waits for blocking work, so disk writes land
        let runtime = tokio::runtime::Runtime::new().map_err(|error| error.to_string())?;
        runtime.block_on(run(cores))
    });
    log::flush();
    if let Err(error) = started {
        eprintln!("{error}");
        std::process::exit(1);
    }
}
