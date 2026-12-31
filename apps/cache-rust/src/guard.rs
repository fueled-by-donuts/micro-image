//! The SSRF defence and the upstream fetch: apps/cache's upstream-guard.ts.
use ipnet::IpNet;
use reqwest::{
    dns::{Addrs, Name, Resolve, Resolving},
    header::{HeaderMap, HeaderValue, ACCEPT},
};
use std::{
    collections::HashSet,
    error::Error as StdError,
    fmt,
    net::{IpAddr, SocketAddr},
    sync::{Arc, OnceLock},
    time::{Duration, Instant},
};
use url::Url;

const UNREACHABLE: &str = "could not fetch the image from upstream";
pub const MAX_REDIRECTS: usize = 5;

/// IANA special-purpose ranges (RFC 6890), as in upstream-guard.ts `blockedRanges`.
fn blocked_ranges() -> &'static [IpNet] {
    static R: OnceLock<Vec<IpNet>> = OnceLock::new();
    R.get_or_init(|| {
        [
            "0.0.0.0/8",
            "10.0.0.0/8",
            "100.64.0.0/10",
            "127.0.0.0/8",
            "169.254.0.0/16",
            "168.63.129.16/32",
            "172.16.0.0/12",
            "192.0.0.0/24",
            "192.0.2.0/24",
            "192.88.99.0/24",
            "192.168.0.0/16",
            "198.18.0.0/15",
            "198.51.100.0/24",
            "203.0.113.0/24",
            "224.0.0.0/4",
            "240.0.0.0/4",
            "::/96",
            "64:ff9b::/96",
            "64:ff9b:1::/48",
            "::ffff:0:0:0/96",
            "100::/32",
            "2001::/23",
            "2001:db8::/32",
            "2002::/16",
            "3fff::/20",
            "5f00::/16",
            "fc00::/7",
            "fe80::/10",
            "fec0::/10",
            "ff00::/8",
        ]
        .iter()
        .map(|s| s.parse().unwrap())
        .collect()
    })
}

/// Node's BlockList applies IPv4 rules to IPv4-mapped IPv6 (::ffff:a.b.c.d) on its own.
pub fn is_blocked(addr: IpAddr) -> bool {
    let addr = match addr {
        IpAddr::V6(v6) => v6
            .to_ipv4_mapped()
            .map(IpAddr::V4)
            .unwrap_or(IpAddr::V6(v6)),
        v4 => v4,
    };
    blocked_ranges().iter().any(|n| n.contains(&addr))
}

#[derive(Debug)]
pub struct UpstreamError {
    pub message: String,
    pub status: u16,
    pub client_message: String,
}

impl UpstreamError {
    fn new(message: impl Into<String>, status: u16, client: Option<&str>) -> Self {
        let message = message.into();
        let client_message = client
            .map(str::to_string)
            .unwrap_or_else(|| message.clone());
        Self {
            message,
            status,
            client_message,
        }
    }
    /// The bytes arrived, and nothing can read a size from them.
    pub fn unreadable() -> Self {
        Self::new("could not read a size from the image", 415, None)
    }
    pub fn internal(message: String) -> Self {
        Self::new(message, 502, Some(UNREACHABLE))
    }
}

impl fmt::Display for UpstreamError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.message)
    }
}
impl StdError for UpstreamError {}

/// guardedLookup: resolve, refuse if ANY address is blocked. reqwest connects to the
/// addresses this returns, so the address checked is the address connected to.
struct GuardedResolver;

impl Resolve for GuardedResolver {
    fn resolve(&self, name: Name) -> Resolving {
        Box::pin(async move {
            let host = name.as_str().to_string();
            let addrs: Vec<SocketAddr> =
                tokio::net::lookup_host((host.as_str(), 0)).await?.collect();
            if let Some(b) = addrs.iter().find(|a| is_blocked(a.ip())) {
                return Err(Box::new(UpstreamError::new(
                    format!("{host} resolves to {}", b.ip()),
                    403,
                    Some("image URL resolves to a destination that is not allowed"),
                )) as Box<dyn StdError + Send + Sync>);
            }
            Ok(Box::new(addrs.into_iter()) as Addrs)
        })
    }
}

pub struct Upstream {
    guarded: reqwest::Client,
    trusted: reqwest::Client,
    trusted_origins: HashSet<String>,
    /// The only origins an image may be requested from. Empty allows every one.
    allowed_origins: HashSet<String>,
    timeout: Duration,
    max_bytes: u64,
}

fn parse_http_url(value: &str) -> Option<Url> {
    let url = Url::parse(value).ok()?;
    matches!(url.scheme(), "http" | "https").then_some(url)
}

fn client(resolver: Option<Arc<GuardedResolver>>) -> reqwest::Client {
    let mut headers = HeaderMap::new();
    // what the Node server's HTTP client sends, so an origin that negotiates answers both alike
    headers.insert(
        ACCEPT,
        HeaderValue::from_static("application/json, text/plain, */*"),
    );
    let mut b = reqwest::Client::builder()
        .default_headers(headers)
        .user_agent("micro-image")
        .redirect(reqwest::redirect::Policy::none())
        .no_proxy()
        .pool_idle_timeout(Duration::from_secs(5));
    if let Some(r) = resolver {
        b = b.dns_resolver(r);
    }
    b.build().unwrap()
}

enum Pool {
    Guarded,
    Trusted,
}

/// parseOrigins: a bad entry fails the boot.
fn parse_origins(entries: &str, kind: &str) -> Result<HashSet<String>, String> {
    let mut origins = HashSet::new();
    for entry in entries.split(',') {
        let t = entry.trim();
        if t.is_empty() {
            continue;
        }
        let url =
            parse_http_url(t).ok_or_else(|| format!("{kind} \"{t}\" is not an http(s) URL"))?;
        origins.insert(url.origin().ascii_serialization());
    }
    Ok(origins)
}

/// allowedOnNetwork: a proxy that other machines can reach never defaults to every site.
pub fn allowed_on_network(allowed: String, trusted: &str) -> Result<String, String> {
    let named = |list: &str| list.split(',').any(|entry| !entry.trim().is_empty());
    if named(&allowed) {
        Ok(allowed)
    } else if named(trusted) {
        Ok(trusted.to_string())
    } else {
        Err(
            "Set ALLOWED_IMAGE_ORIGINS to the sites whose images this proxy may serve, such as \
             https://example.com. Separate several with commas. Use * to serve any public image \
             to anyone."
                .into(),
        )
    }
}

/// parseAllowedOrigins: `*` allows every origin, as an empty list does.
fn parse_allowed(entries: &str) -> Result<HashSet<String>, String> {
    if entries.split(',').any(|entry| entry.trim() == "*") {
        return Ok(HashSet::new());
    }
    parse_origins(entries, "allowed image origin")
}

impl Upstream {
    pub fn new(
        trusted: &str,
        allowed: &str,
        timeout: Duration,
        max_bytes: u64,
    ) -> Result<Self, String> {
        Ok(Self {
            guarded: client(Some(Arc::new(GuardedResolver))),
            trusted: client(None),
            trusted_origins: parse_origins(trusted, "trusted origin")?,
            allowed_origins: parse_allowed(allowed)?,
            timeout,
            max_bytes,
        })
    }

    /// agentsFor: IP literals are checked here because no lookup runs for them.
    fn pool_for(&self, target: &str) -> Result<(Url, Pool), UpstreamError> {
        let url = parse_http_url(target)
            .ok_or_else(|| UpstreamError::new("image is not an absolute http(s) URL", 400, None))?;
        if self
            .trusted_origins
            .contains(&url.origin().ascii_serialization())
        {
            return Ok((url, Pool::Trusted));
        }
        let ip = match url.host() {
            Some(url::Host::Ipv4(v4)) => Some(IpAddr::V4(v4)),
            Some(url::Host::Ipv6(v6)) => Some(IpAddr::V6(v6)),
            _ => None,
        };
        if let Some(ip) = ip {
            if is_blocked(ip) {
                return Err(UpstreamError::new(
                    format!(
                        "{} is not an allowed destination",
                        url.host_str().unwrap_or_default().trim_matches(['[', ']'])
                    ),
                    403,
                    None,
                ));
            }
        }
        Ok((url, Pool::Guarded))
    }

    /// Redirects are not held to `allowed_origins`: an allowed origin decides where its images
    /// live. The address check still runs on every hop.
    pub fn check(&self, url: &str) -> Result<(), UpstreamError> {
        let origin = self.pool_for(url)?.0.origin().ascii_serialization();
        if !self.allowed_origins.is_empty() && !self.allowed_origins.contains(&origin) {
            return Err(UpstreamError::new(
                format!("images from {origin} are not allowed"),
                403,
                None,
            ));
        }
        Ok(())
    }

    /// Manual redirects, one deadline for the chain, size cap while streaming.
    pub async fn fetch(&self, url: &str) -> Result<(bytes::Bytes, String), UpstreamError> {
        let deadline = Instant::now() + self.timeout;
        let mut target = url.to_string();
        for redirects in 0.. {
            let (parsed, pool) = self.pool_for(&target).map_err(|e| {
                // A 400 here came from a redirect target, so it is the upstream's fault.
                if e.status == 400 && redirects > 0 {
                    UpstreamError::internal(e.message)
                } else {
                    e
                }
            })?;
            let client = match pool {
                Pool::Guarded => &self.guarded,
                Pool::Trusted => &self.trusted,
            };
            let remaining = deadline
                .saturating_duration_since(Instant::now())
                .max(Duration::from_millis(1));
            let mut res = client
                .get(parsed.clone())
                .timeout(remaining)
                .send()
                .await
                .map_err(map_err)?;
            let status = res.status().as_u16();
            if matches!(status, 301 | 302 | 303 | 307 | 308) {
                let loc = res
                    .headers()
                    .get(reqwest::header::LOCATION)
                    .and_then(|v| v.to_str().ok())
                    .ok_or_else(|| UpstreamError::internal("redirect without a location".into()))?;
                if redirects == MAX_REDIRECTS {
                    return Err(UpstreamError::internal(format!(
                        "more than {MAX_REDIRECTS} redirects"
                    )));
                }
                target = parsed
                    .join(loc)
                    .map_err(|e| UpstreamError::internal(e.to_string()))?
                    .to_string();
                continue;
            }
            if !(200..300).contains(&status) {
                return Err(UpstreamError::internal(format!(
                    "Request failed with status code {status}"
                )));
            }
            let ct = res
                .headers()
                .get(reqwest::header::CONTENT_TYPE)
                .and_then(|v| v.to_str().ok())
                .unwrap_or("")
                .to_string();
            if res.content_length().is_some_and(|n| n > self.max_bytes) {
                return Err(UpstreamError::internal(format!(
                    "maxContentLength size of {} exceeded",
                    self.max_bytes
                )));
            }
            let mut body =
                Vec::with_capacity(res.content_length().unwrap_or(0).min(self.max_bytes) as usize);
            while let Some(chunk) = res.chunk().await.map_err(map_err)? {
                body.extend_from_slice(&chunk);
                if body.len() as u64 > self.max_bytes {
                    return Err(UpstreamError::internal(format!(
                        "maxContentLength size of {} exceeded",
                        self.max_bytes
                    )));
                }
            }
            return Ok((body.into(), ct));
        }
        unreachable!()
    }
}

/// toUpstreamError: a refusal from the resolver keeps its 403; timeouts are 504; else 502.
fn map_err(e: reqwest::Error) -> UpstreamError {
    let mut src: Option<&(dyn StdError + 'static)> = e.source();
    while let Some(s) = src {
        if let Some(u) = s.downcast_ref::<UpstreamError>() {
            return UpstreamError::new(u.message.clone(), u.status, Some(&u.client_message));
        }
        src = s.source();
    }
    let status = if e.is_timeout() { 504 } else { 502 };
    UpstreamError::new(e.to_string(), status, Some(UNREACHABLE))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn blocks_every_special_purpose_range() {
        for address in [
            "0.0.0.0",
            "10.1.2.3",
            "100.64.0.1",
            "127.0.0.1",
            "169.254.169.254",
            "172.16.0.1",
            "172.31.255.255",
            "192.0.0.1",
            "192.0.2.1",
            "192.168.1.1",
            "198.18.0.1",
            "198.19.255.255",
            "198.51.100.1",
            "203.0.113.1",
            "224.0.0.1",
            "255.255.255.255",
            "::",
            "::1",
            "::7f00:1",
            "::ffff:127.0.0.1",
            "::ffff:10.0.0.1",
            "64:ff9b::7f00:1",
            "64:ff9b:1::1",
            "100::1",
            "2001::1",
            "2001:db8::1",
            "2002:7f00:1::",
            "fc00::1",
            "fd00::1",
            "fe80::1",
            "fec0::1",
            "ff02::1",
            "168.63.129.16",
            "192.88.99.1",
            "::ffff:0:7f00:1",
            "2001:10::1",
            "3fff::1",
            "5f00::1",
        ] {
            assert!(is_blocked(address.parse().unwrap()), "{address}");
        }
        for address in [
            "8.8.8.8",
            "172.32.0.1",
            "100.128.0.1",
            "2606:4700::1111",
            "::ffff:8.8.8.8",
        ] {
            assert!(!is_blocked(address.parse().unwrap()), "{address}");
        }
    }

    #[test]
    fn checks_literals_in_every_spelling() {
        let upstream =
            Upstream::new("http://127.0.0.1:9000", "", Duration::from_secs(1), 1).unwrap();
        for url in [
            "http://0x7f.1/",
            "http://2130706433/",
            "http://127.0.0.1/",
            "http://127.0.0.1:9001/",
            "https://127.0.0.1:9000/",
            "http://[::1]/",
            "http://[::ffff:127.0.0.1]/",
            "http://169.254.169.254/latest",
        ] {
            assert_eq!(upstream.check(url).unwrap_err().status, 403, "{url}");
        }
        for url in [
            "",
            "cat.jpg",
            "ftp://example.com/a",
            "file:///etc/passwd",
            "//example.com/a",
        ] {
            assert_eq!(upstream.check(url).unwrap_err().status, 400, "{url}");
        }
        assert!(upstream.check("http://127.0.0.1:9000/a.jpg").is_ok());
        assert!(upstream.check("https://example.com/a.jpg").is_ok());
    }

    #[test]
    fn a_bad_origin_fails_the_boot() {
        let boots =
            |trusted, allowed| Upstream::new(trusted, allowed, Duration::from_secs(1), 1).is_ok();
        assert!(!boots("example.com", ""));
        assert!(!boots("", "example.com"));
        assert!(boots(
            " , https://example.com ,",
            " , https://example.com ,"
        ));
    }

    #[test]
    fn needs_a_list_on_the_network() {
        let allowed = |own: &str, trusted| allowed_on_network(own.into(), trusted);
        assert_eq!(
            allowed("https://a.example", "http://c.lan").unwrap(),
            "https://a.example"
        );
        assert_eq!(allowed(" , ", "http://c.lan").unwrap(), "http://c.lan");
        assert!(allowed("", " ,")
            .unwrap_err()
            .contains("ALLOWED_IMAGE_ORIGINS"));
        assert!(parse_allowed(&allowed(" * ", "").unwrap())
            .unwrap()
            .is_empty());
    }

    #[test]
    fn allows_only_the_listed_origins() {
        let allowed = "https://a.example/ignored, http://b.example:8080";
        let upstream = Upstream::new("", allowed, Duration::from_secs(1), 1).unwrap();
        for url in ["https://a.example/x.jpg", "http://b.example:8080/x.jpg"] {
            assert!(upstream.check(url).is_ok(), "{url}");
        }
        for url in [
            "http://a.example/x.jpg",
            "https://a.example.evil.test/x.jpg",
            "https://a.example@evil.test/x.jpg",
            "http://b.example/x.jpg",
        ] {
            assert_eq!(upstream.check(url).unwrap_err().status, 403, "{url}");
        }
    }
}
