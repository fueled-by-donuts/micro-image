//! Safe wrappers over shim.c, plus the two header questions the route asks of a source
//! (apps/cache's is-animated.ts and srgb-profile.ts).
use crate::{options::Chroma, scans};
use sha2::{Digest, Sha256};
use std::{
    borrow::Cow,
    ffi::{c_char, c_double, c_int, c_void, CStr, OsStr},
    os::unix::ffi::OsStrExt,
    path::PathBuf,
    time::UNIX_EPOCH,
};

#[repr(C)]
struct VipsImage {
    _private: [u8; 0],
}

extern "C" {
    fn vips_version_string() -> *const c_char;
    fn shim_init(concurrency: c_int) -> c_int;
    fn shim_error() -> *const c_char;
    fn shim_error_clear();
    fn shim_thread_shutdown();
    fn shim_free(p: *mut c_void);
    fn shim_unref(im: *mut VipsImage);
    fn shim_size(im: *mut VipsImage) -> usize;
    fn shim_probe(
        buf: *const c_void,
        len: usize,
        width: *mut c_int,
        height: *mut c_int,
        orientation: *mut c_int,
        pages: *mut c_int,
        format: *mut c_int,
        is_uchar: *mut c_int,
        sample_size: *mut c_int,
        is_srgb: *mut c_int,
        subsampled: *mut c_int,
        held_whole: *mut c_int,
        icc: *mut *mut c_void,
        icc_len: *mut usize,
    ) -> c_int;
    fn shim_load_shrink(
        format: c_int,
        width: c_int,
        height: c_int,
        target_w: c_int,
        target_h: c_int,
    ) -> c_double;
    fn shim_decode(
        buf: *const c_void,
        len: usize,
        format: c_int,
        load_shrink: c_double,
        ignore_icc: c_int,
        in_memory: c_int,
        out: *mut *mut VipsImage,
    ) -> c_int;
    fn shim_render(
        source: *mut VipsImage,
        target_w: c_int,
        target_h: c_int,
        format: c_int,
        quality: c_int,
        full_chroma: c_int,
        blur: c_double,
        out: *mut *mut c_void,
        out_len: *mut usize,
    ) -> c_int;
}

/// The widest and tallest output. See `maxWidth` and `maxHeight` in apps/cache.
pub const MAX_WIDTH: i64 = 4096;
pub const MAX_HEIGHT: i64 = 4096;

const FORMAT_JPEG: c_int = 1;
const FORMAT_PNG: c_int = 2;

/// shim.c's number for a format, the same one `shim_probe` reports.
fn format_of(mime: &str) -> c_int {
    match mime {
        "image/png" => FORMAT_PNG,
        "image/webp" => 3,
        "image/gif" => 4,
        "image/avif" => 5,
        _ => FORMAT_JPEG,
    }
}

/// Profiles whose conversion to sRGB changes no pixel. See apps/cache's srgb-profile.ts for
/// the measurement each digest needs behind it.
const NO_OP_PROFILES: [&str; 2] = [
    "2b3aa1645779a9e634744faf9b01e9102b0c9b88fd6deced7934df86b949af7e",
    "c56e1685d888f5edb92fe07f2750f387f8fe8e91b32ff8fb0b56bfbbb9458353",
];

pub fn init(concurrency: i32) -> Result<(), String> {
    match unsafe { shim_init(concurrency) } {
        0 => Ok(()),
        _ => Err(take_error()),
    }
}

/// libvips keeps per-thread buffers; sharp drops them after each job, and so does this.
pub fn thread_shutdown() {
    unsafe { shim_thread_shutdown() }
}

/// The libvips version, then the size and time of its file. Another build reports the same
/// version and encodes other bytes, so a disk cache cannot go by the version.
pub fn version() -> String {
    let version = unsafe { CStr::from_ptr(vips_version_string()) }.to_string_lossy();
    let build = library().and_then(|path| {
        let file = path.metadata().ok()?;
        let written = file.modified().ok()?.duration_since(UNIX_EPOCH).ok()?;
        Some(format!("{}:{}", file.len(), written.as_secs()))
    });
    format!("{version}/{}", build.unwrap_or_default())
}

/// The file libvips was loaded from.
fn library() -> Option<PathBuf> {
    let mut info: libc::Dl_info = unsafe { std::mem::zeroed() };
    let symbol = vips_version_string as *const c_void;
    if unsafe { libc::dladdr(symbol, &mut info) } == 0 || info.dli_fname.is_null() {
        return None;
    }
    let path = unsafe { CStr::from_ptr(info.dli_fname) };
    Some(PathBuf::from(OsStr::from_bytes(path.to_bytes())))
}

fn take_error() -> String {
    let message = unsafe { CStr::from_ptr(shim_error()) }
        .to_string_lossy()
        .trim()
        .to_string();
    unsafe { shim_error_clear() };
    message
}

#[derive(Clone, Copy, Debug)]
pub struct Probe {
    /// Of the upright picture, as `height` is.
    pub width: i32,
    pub height: i32,
    /// The EXIF orientation says the stored pixels have to be turned or mirrored.
    pub needs_turning: bool,
    pub frames: i32,
    pub no_op_profile: bool,
    /// A JPEG that stores chroma below full resolution.
    pub subsampled_jpeg: bool,
    /// Decoding holds every pixel at once. See `Probe.heldWhole` in apps/cache.
    pub held_whole: bool,
    /// Bytes per channel of a pixel.
    sample_size: i32,
    format: c_int,
}

/// `None` when nothing can decode the bytes.
pub fn probe(buf: &[u8]) -> Option<Probe> {
    let (mut width, mut height, mut orientation) = (0, 0, 1);
    let (mut pages, mut format) = (0, 0);
    let (mut uchar, mut sample_size, mut srgb, mut subsampled) = (0, 0, 0, 0);
    let mut held_whole = 0;
    let mut icc: *mut c_void = std::ptr::null_mut();
    let mut icc_len = 0;
    let failed = unsafe {
        shim_probe(
            buf.as_ptr().cast(),
            buf.len(),
            &mut width,
            &mut height,
            &mut orientation,
            &mut pages,
            &mut format,
            &mut uchar,
            &mut sample_size,
            &mut srgb,
            &mut subsampled,
            &mut held_whole,
            &mut icc,
            &mut icc_len,
        )
    };
    if failed != 0 {
        take_error();
        return None;
    }

    let mut no_op_profile = false;
    if !icc.is_null() {
        let digest =
            Sha256::digest(unsafe { std::slice::from_raw_parts(icc.cast::<u8>(), icc_len) });
        unsafe { shim_free(icc) };
        no_op_profile = uchar == 1 && srgb == 1 && is_no_op_profile(&digest);
    }

    let frames = match pages {
        0 if format == FORMAT_PNG => apng_frame_count(buf).unwrap_or(1),
        0 => 1,
        pages => pages,
    };

    Some(Probe {
        width,
        height,
        needs_turning: orientation != 1,
        frames,
        no_op_profile,
        subsampled_jpeg: subsampled == 1,
        held_whole: held_whole == 1,
        sample_size,
        format,
    })
}

fn is_no_op_profile(digest: &[u8]) -> bool {
    let hex: String = digest.iter().map(|byte| format!("{byte:02x}")).collect();
    NO_OP_PROFILES.contains(&hex.as_str())
}

/// PNG 3rd ed §11.3.6.1: an `acTL` before the first `IDAT` declares the frame count.
/// libvips has no APNG support, so the container is walked by its length prefixes.
fn apng_frame_count(buf: &[u8]) -> Option<i32> {
    const SIGNATURE: [u8; 8] = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    if !buf.starts_with(&SIGNATURE) {
        return None;
    }
    let word = |at: usize| Some(u32::from_be_bytes(buf.get(at..at + 4)?.try_into().unwrap()));
    let mut offset = SIGNATURE.len();
    loop {
        let length = word(offset)? as usize;
        match buf.get(offset + 4..offset + 8)? {
            b"IDAT" => return None,
            b"acTL" => {
                let complete = length >= 8 && offset + 12 + length <= buf.len();
                return if complete {
                    word(offset + 8).map(|frames| frames.min(i32::MAX as u32) as i32)
                } else {
                    None
                };
            }
            _ => offset += 12 + length,
        }
    }
}

/// Decoded, colour-converted pixels.
pub struct Decoded(*mut VipsImage);

// SAFETY: libvips images are reference counted atomically, and any number of threads may
// read one that is fully in memory. `decode` hands a sequential one to its caller only,
// which renders it once.
unsafe impl Send for Decoded {}
unsafe impl Sync for Decoded {}

impl Drop for Decoded {
    fn drop(&mut self) {
        unsafe { shim_unref(self.0) }
    }
}

impl Decoded {
    pub fn byte_len(&self) -> usize {
        unsafe { shim_size(self.0) }
    }
}

impl Probe {
    /// Whether the original is itself a right answer, so it may be sent when it is smaller
    /// than the encoded output. The format is what the decoder found: the upstream's label
    /// can be wrong. See `originalAnswers` in apps/cache.
    pub fn original_answers(&self, mime: &str, width: i64, blur: Option<i64>) -> bool {
        self.format == format_of(mime)
            && !self.needs_turning
            && i64::from(self.width) <= width
            && i64::from(self.height) <= MAX_HEIGHT
            && blur.is_none()
    }

    /// Whether decoding stays within `max_held` pixels of memory.
    pub fn fits(&self, max_held: f64) -> bool {
        !self.held_whole || self.width as f64 * self.height as f64 <= max_held
    }

    /// How far the loader can shrink while decoding, for an output bounded by `width`.
    pub fn load_shrink(&self, width: i64) -> f64 {
        unsafe {
            shim_load_shrink(
                self.format,
                self.width,
                self.height,
                width as c_int,
                MAX_HEIGHT as c_int,
            )
        }
    }

    /// True when variants of other widths can start from this decode. WebP decodes at
    /// the exact output scale, so a decode of a shrunk one fits a single width.
    pub fn is_reusable(&self, load_shrink: f64) -> bool {
        load_shrink == 1.0 || self.format == FORMAT_JPEG
    }

    /// An upper estimate of the decoded size, to decide on before decoding.
    pub fn decoded_estimate(&self, load_shrink: f64) -> usize {
        let side = |length: i32| (length as f64 / load_shrink).ceil() as usize;
        side(self.width) * side(self.height) * 4 * self.sample_size.max(1) as usize
    }

    /// What to decode: `buf`, without the JPEG scans that this load shrink ignores.
    pub fn input<'a>(&self, buf: &'a [u8], load_shrink: f64, drop_scans: bool) -> Cow<'a, [u8]> {
        let ignores_scans = drop_scans && self.format == FORMAT_JPEG && load_shrink == 8.0;
        match ignores_scans.then(|| scans::drop_unused(buf)).flatten() {
            Some(smaller) => Cow::Owned(smaller),
            None => Cow::Borrowed(buf),
        }
    }

    /// `in_memory` as in shim.c: without it the result borrows `buf` and renders once.
    ///
    /// # Safety
    /// Without `in_memory`, `buf` must outlive the result.
    pub unsafe fn decode(
        &self,
        buf: &[u8],
        load_shrink: f64,
        in_memory: bool,
    ) -> Result<Decoded, String> {
        let mut out = std::ptr::null_mut();
        let failed = shim_decode(
            buf.as_ptr().cast(),
            buf.len(),
            self.format,
            load_shrink,
            self.no_op_profile as c_int,
            in_memory as c_int,
            &mut out,
        );
        if failed != 0 {
            Err(take_error())
        } else {
            Ok(Decoded(out))
        }
    }
}

/// `quality` is the one the encoder will use; PNG and GIF ignore it. `chroma` is for AVIF.
pub fn render(
    source: &Decoded,
    mime: &str,
    width: i64,
    blur: Option<i64>,
    quality: i64,
    chroma: Chroma,
) -> Result<Vec<u8>, String> {
    let mut out: *mut c_void = std::ptr::null_mut();
    let mut out_len = 0;
    let failed = unsafe {
        shim_render(
            source.0,
            width as c_int,
            MAX_HEIGHT as c_int,
            format_of(mime),
            quality as c_int,
            (chroma == Chroma::Full) as c_int,
            blur.unwrap_or(0) as c_double,
            &mut out,
            &mut out_len,
        )
    };
    if failed != 0 {
        return Err(take_error());
    }
    let bytes = unsafe { std::slice::from_raw_parts(out.cast::<u8>(), out_len) }.to_vec();
    unsafe { shim_free(out) };
    Ok(bytes)
}
