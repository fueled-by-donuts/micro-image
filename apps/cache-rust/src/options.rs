//! Query parsing, `Accept` negotiation and cache ids: apps/cache's server.ts and cache.ts.
use crate::image::{Probe, MAX_HEIGHT, MAX_WIDTH};

const LEGACY_BLUR: i64 = 10;
const MAX_BLUR: i64 = 50;
const DEFAULT_QUALITY: i64 = 75;
const AVIF_QUALITY: i64 = 56;
/// See `avifQuality444` in apps/cache.
const AVIF_QUALITY_FULL_CHROMA: i64 = 55;

pub const FALLBACK_MIME: &str = "application/octet-stream";
pub const PASSTHROUGH: &str = "original";

/// What `?format=` accepts, in the order the error message lists them.
pub const FORMATS: [(&str, &str); 6] = [
    ("jpg", "image/jpeg"),
    ("jpeg", "image/jpeg"),
    ("png", "image/png"),
    ("webp", "image/webp"),
    ("avif", "image/avif"),
    ("gif", "image/gif"),
];

const SUPPORTED: [&str; 5] = [
    "image/png",
    "image/webp",
    "image/gif",
    "image/jpg",
    "image/jpeg",
];

pub fn is_supported(mime: &str) -> bool {
    SUPPORTED.contains(&mime)
}

pub fn is_supported_format(format: &str) -> bool {
    format == PASSTHROUGH || FORMATS.iter().any(|(name, _)| *name == format)
}

/// How an AVIF stores colour.
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Chroma {
    /// 4:2:0
    Half,
    /// 4:4:4
    Full,
}

/// `AVIF_CHROMA`. See `AvifChroma` in apps/cache for what each was measured to do.
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum ChromaMode {
    Always(Chroma),
    /// 4:2:0 for a JPEG that stores chroma below full resolution, 4:4:4 for anything else.
    Auto,
}

impl ChromaMode {
    pub fn parse(value: &str) -> Result<Self, String> {
        match value {
            "4:2:0" => Ok(Self::Always(Chroma::Half)),
            "4:4:4" => Ok(Self::Always(Chroma::Full)),
            "" | "auto" => Ok(Self::Auto),
            _ => Err(format!(
                "AVIF_CHROMA must be 4:2:0, 4:4:4 or auto, got {value:?}"
            )),
        }
    }

    pub fn resolve(self, probe: &Probe) -> Chroma {
        match self {
            Self::Always(chroma) => chroma,
            Self::Auto if probe.subsampled_jpeg => Chroma::Half,
            Self::Auto => Chroma::Full,
        }
    }

    /// What the disk cache's version ends in. Empty for 4:2:0, which writes the bytes the
    /// server wrote before the setting existed.
    pub fn version(self) -> String {
        match self {
            Self::Always(Chroma::Half) => String::new(),
            Self::Always(Chroma::Full) => format!("/4:4:4-q{AVIF_QUALITY_FULL_CHROMA}"),
            Self::Auto => format!("/auto-q{AVIF_QUALITY_FULL_CHROMA}"),
        }
    }
}

#[derive(Debug, Default, PartialEq)]
pub struct Options {
    pub image: String,
    pub width: Option<i64>,
    pub quality: Option<i64>,
    pub format: Option<String>,
    pub blur: Option<i64>,
    /// `?meta` is there, whatever its value: answer with the size and a placeholder.
    pub meta: bool,
}

impl Options {
    pub fn parse(query: &str) -> Self {
        let mut raw: [Option<String>; 5] = Default::default();
        let mut meta = false;
        for (key, value) in form_urlencoded::parse(query.as_bytes()) {
            let index = match &*key {
                "image" => 0,
                "width" => 1,
                "quality" => 2,
                "format" => 3,
                "blur" => 4,
                "meta" => {
                    meta = true;
                    continue;
                }
                _ => continue,
            };
            // Fastify hands a repeated key over as an array, which reads as "a,b"
            raw[index] = Some(match raw[index].take() {
                Some(first) => format!("{first},{value}"),
                None => value.into_owned(),
            });
        }
        let [image, width, quality, format, blur] = raw;

        Self {
            image: image.unwrap_or_default(),
            width: clamped_integer(width.as_deref(), MAX_WIDTH),
            quality: clamped_integer(quality.as_deref(), 100),
            format: format
                .filter(|format| !format.is_empty())
                .map(|format| format.to_lowercase()),
            blur: match blur.as_deref() {
                Some("true") => Some(LEGACY_BLUR),
                other => clamped_integer(other, MAX_BLUR),
            },
            meta,
        }
    }

    /// The id of the request, built before the source is known.
    pub fn request_id(&self) -> String {
        if self.meta {
            // a picture's id starts with its options or with `|`, so the two never meet
            return format!("meta:{}", self.image);
        }
        build_id(
            &self.image,
            self.blur,
            self.format.as_deref(),
            self.quality,
            self.width,
        )
    }

    /// The id of the bytes, shared by every request that ends up the same. See
    /// `buildOutputId` in apps/cache.
    pub fn output_id(
        &self,
        source_etag: &str,
        probe: &Probe,
        mime: &str,
        chroma: Chroma,
    ) -> String {
        let (width, height) = (probe.width as i64, probe.height as i64);
        let widest = if height > MAX_HEIGHT {
            (width as f64 * MAX_HEIGHT as f64 / height as f64).ceil() as i64
        } else {
            width
        };
        let quality = match mime {
            "image/png" | "image/gif" => None,
            _ => Some(self.encode_quality(mime, chroma)),
        };
        let id = build_id(
            source_etag,
            self.blur,
            Some(mime),
            quality,
            Some(self.target_width().min(widest)),
        );
        format!("output:{id}")
    }

    pub fn target_width(&self) -> i64 {
        self.width.unwrap_or(MAX_WIDTH)
    }

    pub fn encode_quality(&self, mime: &str, chroma: Chroma) -> i64 {
        self.quality.unwrap_or(match (mime, chroma) {
            ("image/avif", Chroma::Half) => AVIF_QUALITY,
            ("image/avif", Chroma::Full) => AVIF_QUALITY_FULL_CHROMA,
            _ => DEFAULT_QUALITY,
        })
    }

    pub fn output_mime(&self, upstream: &str) -> String {
        self.format
            .as_deref()
            .and_then(|format| FORMATS.iter().find(|(name, _)| *name == format))
            .map_or(upstream, |(_, mime)| mime)
            .to_string()
    }
}

/// Defined options sorted by name, so the order in the query cannot split the cache. The
/// source comes last, so a url that spells out options cannot take another request's id.
fn build_id(
    source: &str,
    blur: Option<i64>,
    format: Option<&str>,
    quality: Option<i64>,
    width: Option<i64>,
) -> String {
    use std::fmt::Write;
    let mut id = String::with_capacity(source.len() + 48);
    if let Some(blur) = blur {
        write!(id, "__blur-{blur}").unwrap();
    }
    if let Some(format) = format {
        write!(id, "__format-{format}").unwrap();
    }
    if let Some(quality) = quality {
        write!(id, "__quality-{quality}").unwrap();
    }
    if let Some(width) = width {
        write!(id, "__width-{width}").unwrap();
    }
    id.push('|');
    id.push_str(source);
    id
}

/// Whether an id from `request_id` answers a request for `image`. See `isIdOf` in apps/cache.
pub fn is_id_of(id: &str, image: &str) -> bool {
    id.strip_suffix(image)
        .is_some_and(|start| start.ends_with('|') || start == "meta:")
}

/// `Number(value)` in JavaScript, for the strings a query can hold.
pub fn js_number(value: &str) -> f64 {
    let value = value.trim();
    if value.is_empty() {
        return 0.0;
    }
    let radix = |prefix: [&str; 2], radix| {
        let digits = value
            .strip_prefix(prefix[0])
            .or_else(|| value.strip_prefix(prefix[1]))?;
        Some(u64::from_str_radix(digits, radix).map_or(f64::NAN, |number| number as f64))
    };
    if let Some(number) = radix(["0x", "0X"], 16)
        .or_else(|| radix(["0o", "0O"], 8))
        .or_else(|| radix(["0b", "0B"], 2))
    {
        return number;
    }
    // Rust also reads "inf" and "nan" spellings that JavaScript does not
    if value
        .bytes()
        .any(|byte| byte.is_ascii_alphabetic() && !matches!(byte, b'e' | b'E'))
    {
        return f64::NAN;
    }
    value.parse().unwrap_or(f64::NAN)
}

fn clamped_integer(value: Option<&str>, max: i64) -> Option<i64> {
    let number = js_number(value?);
    // `Math.round` rounds halves up
    (number.is_finite() && number > 0.0).then(|| ((number + 0.5).floor() as i64).clamp(1, max))
}

/// Only an exact `image/avif` or `image/webp` entry counts; a tie on q goes to AVIF.
pub fn negotiate(accept: Option<&str>) -> Option<&'static str> {
    const ORDER: [&str; 2] = ["avif", "webp"];
    let mut best: Option<(usize, f64)> = None;

    for range in accept?.split(',') {
        let mut parts = range
            .split(';')
            .map(|part| part.trim().to_ascii_lowercase());
        let kind = parts.next().unwrap_or_default();
        let Some(rank) = kind
            .strip_prefix("image/")
            .and_then(|name| ORDER.iter().position(|format| *format == name))
        else {
            continue;
        };
        let q = parts
            .find_map(|part| part.strip_prefix("q=").map(js_number))
            .unwrap_or(1.0);
        if !(q > 0.0 && q <= 1.0) {
            continue;
        }
        if best.is_none_or(|(best_rank, best_q)| q > best_q || (q == best_q && rank < best_rank)) {
            best = Some((rank, q));
        }
    }

    best.map(|(rank, _)| ORDER[rank])
}

/// The upstream type is relayed only when it is a well-formed bare image type.
pub fn response_mime(upstream: &str) -> String {
    let bare = upstream
        .split(';')
        .next()
        .unwrap_or_default()
        .trim()
        .to_lowercase();
    let well_formed = bare.strip_prefix("image/").is_some_and(|name| {
        let alphanumeric = |byte: u8| byte.is_ascii_lowercase() || byte.is_ascii_digit();
        name.bytes().next().is_some_and(alphanumeric)
            && name
                .bytes()
                .all(|byte| alphanumeric(byte) || b".+-".contains(&byte))
    });
    if well_formed {
        bare
    } else {
        FALLBACK_MIME.to_string()
    }
}

/// RFC 9110 §13.1.2: weak comparison, any tag in the list, or `*`.
pub fn matches_etag(if_none_match: Option<&str>, etag: &str) -> bool {
    if_none_match.is_some_and(|value| {
        value
            .split(',')
            .map(str::trim)
            .any(|tag| tag == "*" || tag.strip_prefix("W/").unwrap_or(tag) == etag)
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn matches_every_id_of_one_image() {
        let image = "https://a.example/cat.jpg";
        for query in ["", "&width=100&format=webp", "&meta=1"] {
            let id = Options::parse(&format!("image={image}{query}")).request_id();
            assert!(is_id_of(&id, image), "{id}");
            assert!(!is_id_of(&id, "https://a.example/dog.jpg"), "{id}");
            assert!(!is_id_of(&id, "cat.jpg"), "{id}");
        }
    }

    #[test]
    fn parses_numbers_as_the_node_server_does() {
        let width = |value: &str| Options::parse(&format!("width={value}")).width;
        for (value, expected) in [
            ("200", Some(200)),
            ("200.4", Some(200)),
            ("200.5", Some(201)),
            ("0.2", Some(1)),
            ("99999", Some(4096)),
            ("1e2", Some(100)),
            ("0x10", Some(16)),
            ("%20300%20", Some(300)),
            ("0", None),
            ("-5", None),
            ("abc", None),
            ("", None),
            ("Infinity", None),
            ("inf", None),
            ("NaN", None),
        ] {
            assert_eq!(width(value), expected, "{value}");
        }
        assert_eq!(Options::parse("width=1&width=2").width, None);
    }

    #[test]
    fn reads_the_chroma_mode_and_refuses_a_typo() {
        for (value, version) in [
            ("", "/auto-q55"),
            ("4:2:0", ""),
            ("4:4:4", "/4:4:4-q55"),
            ("auto", "/auto-q55"),
        ] {
            assert_eq!(ChromaMode::parse(value).unwrap().version(), version);
        }
        assert!(ChromaMode::parse("444")
            .unwrap_err()
            .contains("AVIF_CHROMA"));
    }

    #[test]
    fn keeps_the_legacy_blur_and_drops_an_empty_format() {
        let options = Options::parse("blur=true&format=&image=a%26b");
        assert_eq!(
            (options.blur, options.format, &*options.image),
            (Some(10), None, "a&b")
        );
        assert_eq!(Options::parse("blur=1000").blur, Some(50));
        assert_eq!(
            Options::parse("format=WebP").format.as_deref(),
            Some("webp")
        );
    }

    #[test]
    fn keeps_a_lookup_apart_from_every_picture() {
        for query in [
            "meta",
            "meta=1&image=http://a.example",
            "meta=&width=5",
            "meta&meta=0",
        ] {
            let options = Options::parse(query);
            assert!(options.meta, "{query}");
            assert!(options.request_id().starts_with("meta:"), "{query}");
        }
        assert!(!Options::parse("image=http://a.example?meta=1%26meta").meta);
    }

    #[test]
    fn gives_a_url_that_spells_out_options_an_id_of_its_own() {
        let id = |query: &str| Options::parse(query).request_id();
        let real = id("image=http://a/b.jpg&width=100");
        for forged in ["http://a/b.jpg__width-100", "__width-100|http://a/b.jpg"] {
            assert_ne!(id(&format!("image={forged}")), real);
        }
    }

    #[test]
    fn negotiates_only_exact_entries() {
        for (accept, expected) in [
            ("image/avif,image/webp,*/*", Some("avif")),
            ("image/webp,image/avif", Some("avif")),
            ("image/webp,image/avif;q=0.5", Some("webp")),
            ("image/avif;q=0,image/webp", Some("webp")),
            ("IMAGE/AVIF ; Q=0.9", Some("avif")),
            ("image/avif;q=2", None),
            ("image/avif;q=x", None),
            ("image/*,*/*", None),
            ("image/avif-sequence", None),
        ] {
            assert_eq!(negotiate(Some(accept)), expected, "{accept}");
        }
        assert_eq!(negotiate(None), None);
    }

    #[test]
    fn vouches_only_for_image_types() {
        assert_eq!(response_mime(" Image/PNG; charset=x"), "image/png");
        for bad in ["", "text/html", "image/", "image/-x", "image/png\r\nx: y"] {
            assert_eq!(response_mime(bad), FALLBACK_MIME, "{bad:?}");
        }
    }

    #[test]
    fn compares_etags_weakly() {
        assert!(matches_etag(Some("\"x\", W/\"a\""), "\"a\""));
        assert!(matches_etag(Some("*"), "\"a\""));
        assert!(!matches_etag(Some("\"b\""), "\"a\""));
        assert!(!matches_etag(None, "\"a\""));
    }
}
