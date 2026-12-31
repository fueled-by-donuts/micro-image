// The libvips calls sharp 0.35.6 makes for apps/cache's one pipeline, split where the
// work splits: `shim_decode` is everything that depends only on the source and its
// shrink-on-load factor, `shim_render` everything that depends on the variant. The order
// and options follow sharp's src/pipeline.cc, and the parity test compares the bytes.
#define _GNU_SOURCE
#include <string.h>
#include <vips/vips.h>
#ifdef __GLIBC__
#include <malloc.h>
#endif

enum { JPEG = 1, PNG = 2, WEBP = 3, GIF = 4, AVIF = 5 };

// sharp's default `limitInputPixels`
#define MAX_PIXELS 268402689.0

// Replaces `im` with `t`, the result of the step that just ran on it.
#define NEXT(im, t) do { g_object_unref(im); im = t; t = NULL; } while (0)
#define TRY(call) do { if (call) { g_object_unref(im); return -1; } NEXT(im, t); } while (0)

// A damaged image warns through glib; the request's own log line already covers it.
static void ignore_warning(const char *domain, GLogLevelFlags level, const char *message,
                           void *data) {
  (void)domain, (void)level, (void)message, (void)data;
}

int shim_init(int concurrency) {
#ifdef __GLIBC__
  // what `npm start` sets for the Node server: fewer arenas, less memory never returned
  mallopt(M_ARENA_MAX, 2);
#endif
  if (VIPS_INIT("micro-image")) return -1;
  g_log_set_handler("VIPS", G_LOG_LEVEL_WARNING, ignore_warning, NULL);
  vips_concurrency_set(concurrency);
  vips_cache_set_max(0);
  vips_cache_set_max_mem(0);
  vips_cache_set_max_files(0);
  // Only the decoders the proxy needs: apps/cache's decoders.ts says why.
  vips_operation_block_set("VipsForeignLoad", TRUE);
  vips_operation_block_set("VipsForeignLoadJpeg", FALSE);
  vips_operation_block_set("VipsForeignLoadPng", FALSE);
  vips_operation_block_set("VipsForeignLoadWebp", FALSE);
  vips_operation_block_set("VipsForeignLoadNsgif", FALSE);
  return 0;
}

const char *shim_error(void) { return vips_error_buffer(); }
void shim_error_clear(void) { vips_error_clear(); }
void shim_thread_shutdown(void) { vips_thread_shutdown(); }
void shim_free(void *p) { g_free(p); }
void shim_unref(VipsImage *im) { g_object_unref(im); }

size_t shim_size(VipsImage *im) { return (size_t)VIPS_IMAGE_SIZEOF_IMAGE(im); }

static int source_format(const char *loader) {
  return strcasestr(loader, "jpeg")  ? JPEG
         : strcasestr(loader, "png")  ? PNG
         : strcasestr(loader, "webp") ? WEBP
         : strcasestr(loader, "gif")  ? GIF
                                      : 0;
}

static VipsImage *open_source(const void *buf, size_t len) {
  VipsImage *im = vips_image_new_from_buffer(buf, len, "", "access", VIPS_ACCESS_SEQUENTIAL,
    "fail_on", VIPS_FAIL_ON_WARNING, NULL);
  if (im && (double)vips_image_get_width(im) * vips_image_get_height(im) > MAX_PIXELS) {
    vips_error("shim", "Input image exceeds pixel limit");
    g_object_unref(im);
    return NULL;
  }
  return im;
}

// The EXIF orientation, 1 to 8. 1 is stored upright, and so is an image with no tag. From 5
// up the picture is stored on its side.
static int orientation_of(VipsImage *im) {
  int orientation = 1;
  if (vips_image_get_typeof(im, VIPS_META_ORIENTATION))
    vips_image_get_int(im, VIPS_META_ORIENTATION, &orientation);
  return orientation >= 1 && orientation <= 8 ? orientation : 1;
}

// What sharp's `metadata()` tells the Node server. -1 when nothing decodes the bytes. `width`
// and `height` are those of the upright picture.
int shim_probe(const void *buf, size_t len, int *width, int *height, int *orientation,
               int *pages, int *format, int *is_uchar, int *sample_size, int *is_srgb,
               int *subsampled, int *held_whole, void **icc, size_t *icc_len) {
  const char *loader = vips_foreign_find_load_buffer(buf, len);
  VipsImage *im;
  if (!loader || !(im = open_source(buf, len))) return -1;
  *orientation = orientation_of(im);
  *width = *orientation >= 5 ? vips_image_get_height(im) : vips_image_get_width(im);
  *height = *orientation >= 5 ? vips_image_get_width(im) : vips_image_get_height(im);
  *format = source_format(loader);
  *pages = vips_image_get_typeof(im, VIPS_META_N_PAGES) ? vips_image_get_n_pages(im) : 0;
  *is_uchar = vips_image_get_format(im) == VIPS_FORMAT_UCHAR;
  *sample_size = vips_format_sizeof(vips_image_get_format(im));
  *is_srgb = vips_image_get_interpretation(im) == VIPS_INTERPRETATION_sRGB;
  const char *chroma;
  *subsampled = *format == JPEG && vips_image_get_typeof(im, "jpeg-chroma-subsample") &&
    !vips_image_get_string(im, "jpeg-chroma-subsample", &chroma) &&
    strncmp(chroma, "4:4:4", 5) != 0;
  *held_whole = (*format != JPEG && *format != PNG) || vips_image_get_typeof(im, "interlaced");
  *icc = NULL;
  *icc_len = 0;
  if (vips_image_get_typeof(im, VIPS_META_ICC_NAME)) {
    const void *data;
    size_t n;
    if (!vips_image_get_blob(im, VIPS_META_ICC_NAME, &data, &n)) {
      *icc = g_malloc(n);
      memcpy(*icc, data, n);
      *icc_len = n;
    }
  }
  g_object_unref(im);
  return 0;
}

// sharp's ResolveShrink for `fit: inside` with `withoutEnlargement`: one factor for both
// axes, never below 1, and never so large that an axis rounds away.
static void resolve_shrink(int w, int h, int target_w, int target_h, double *hs, double *vs) {
  double shrink = VIPS_MAX((double)w / target_w, (double)h / target_h);
  shrink = VIPS_MAX(shrink, 1.0);
  *hs = VIPS_MIN(shrink, (double)w);
  *vs = VIPS_MIN(shrink, (double)h);
}

// The factor a loader can shrink by while decoding. A JPEG takes 1, 2, 4 or 8, so many
// widths share one decode. WebP takes the exact ratio, so every width has its own.
double shim_load_shrink(int format, int w, int h, int target_w, int target_h) {
  double hs, vs;
  resolve_shrink(w, h, target_w, target_h, &hs, &vs);
  double shrink = VIPS_MIN(hs, vs);
  if (format == WEBP) return shrink;
  if (format != JPEG) return 1;
  int factor = shrink >= 8 ? 8 : shrink >= 4 ? 4 : shrink >= 2 ? 2 : 1;
  // sharp steps down one factor here, for libjpeg's rounding
  if (factor > 1 && (int)shrink == factor) factor /= 2;
  return factor;
}

// Decodes and converts to sRGB. With `in_memory`, the pixels are computed now and the
// result no longer refers to `buf`, so it can be kept and rendered from many threads.
// Without, it is a sequential pipeline: usable once, while `buf` is alive.
int shim_decode(const void *buf, size_t len, int format, double load_shrink, int ignore_icc,
                int in_memory, VipsImage **out) {
  VipsImage *im = open_source(buf, len);
  VipsImage *t = NULL;
  if (!im) return -1;

  if (format == JPEG && load_shrink > 1)
    TRY(vips_jpegload_buffer((void *)buf, len, &t, "shrink", (int)load_shrink, "access",
      VIPS_ACCESS_SEQUENTIAL, "fail_on", VIPS_FAIL_ON_WARNING, NULL));
  else if (format == WEBP && load_shrink > 1)
    TRY(vips_webpload_buffer((void *)buf, len, &t, "scale", 1.0 / load_shrink, "access",
      VIPS_ACCESS_SEQUENTIAL, "fail_on", VIPS_FAIL_ON_WARNING, NULL));

  VipsInterpretation interp = vips_image_get_interpretation(im);
  if (vips_image_get_typeof(im, VIPS_META_ICC_NAME) && interp != VIPS_INTERPRETATION_LABS &&
      interp != VIPS_INTERPRETATION_GREY16 && !ignore_icc) {
    // a broken profile is ignored, as sharp does
    if (!vips_icc_transform(im, &t, interp == VIPS_INTERPRETATION_RGB16 ? "p3" : "srgb",
          "embedded", TRUE, "depth", interp == VIPS_INTERPRETATION_RGB16 ? 16 : 8, "intent",
          VIPS_INTENT_PERCEPTUAL, NULL))
      NEXT(im, t);
    else
      vips_error_clear();
  } else if (interp == VIPS_INTERPRETATION_CMYK) {
    TRY(vips_icc_transform(im, &t, "srgb", "input_profile", "cmyk", "intent",
      VIPS_INTENT_PERCEPTUAL, NULL));
  }

  if (in_memory) {
    int sequential = vips_image_is_sequential(im);
    // Everything downstream must still see a sequential, strip-wise image. libvips picks its
    // tile layout from those two hints, and its resize steps its position across each tile,
    // so another layout rounds an occasional pixel the other way.
    VipsDemandStyle layout = im->dhint;
    if (!(t = vips_image_copy_memory(im))) {
      g_object_unref(im);
      return -1;
    }
    NEXT(im, t);
    TRY(vips_copy(im, &t, NULL));
    im->dhint = layout;
    if (sequential) vips_image_set_int(im, VIPS_META_SEQUENTIAL, 1);
  }
  *out = im;
  return 0;
}

// sharp's StaySequential. Rotating and blurring read rows out of order, which a sequential
// image cannot do until its pixels are in memory.
static int leave_sequential(VipsImage **image) {
  VipsImage *im = *image;
  VipsImage *t = NULL;
  if (!vips_image_is_sequential(im)) return 0;
  if (!(t = vips_image_copy_memory(im))) return -1;
  NEXT(im, t);
  *image = im;
  if (vips_copy(im, &t, NULL)) return -1;
  NEXT(im, t);
  vips_image_remove(im, VIPS_META_SEQUENTIAL);
  *image = im;
  return 0;
}

// Resizes, turns upright, blurs and encodes. Leaves `source` as it was. The target is that
// of the upright picture.
int shim_render(VipsImage *source, int target_w, int target_h, int format, int quality,
                int full_chroma, double blur, void **out, size_t *out_len) {
  VipsImage *im = source;
  VipsImage *t = NULL;
  g_object_ref(im);

  int orientation = orientation_of(im);
  if (orientation >= 5) {
    int side = target_w;
    target_w = target_h;
    target_h = side;
  }

  double hs, vs;
  resolve_shrink(vips_image_get_width(im), vips_image_get_height(im), target_w, target_h, &hs, &vs);
  int resize = hs != 1.0 || vs != 1.0;
  int premultiply = vips_image_hasalpha(im) && (resize || blur > 0);
  VipsBandFormat depth = vips_image_get_format(im);

  if (premultiply) {
    TRY(vips_premultiply(im, &t, NULL));
    TRY(vips_cast(im, &t, depth, NULL));
  }
  if (resize)
    TRY(vips_resize(im, &t, 1.0 / hs, "vscale", 1.0 / vs, "kernel", VIPS_KERNEL_LANCZOS3, NULL));
  if (orientation > 1) {
    VipsAngle angle = orientation == 6 || orientation == 5   ? VIPS_ANGLE_D90
                      : orientation == 3 || orientation == 4 ? VIPS_ANGLE_D180
                      : orientation == 8 || orientation == 7 ? VIPS_ANGLE_D270
                                                             : VIPS_ANGLE_D0;
    if (angle != VIPS_ANGLE_D0) {
      if (leave_sequential(&im)) {
        g_object_unref(im);
        return -1;
      }
      TRY(vips_rot(im, &t, angle, NULL));
    }
    if (orientation == 2 || orientation == 4 || orientation == 5 || orientation == 7)
      TRY(vips_flip(im, &t, VIPS_DIRECTION_HORIZONTAL, NULL));
    // or an AVIF would tell the browser to turn it again
    TRY(vips_copy(im, &t, NULL));
    vips_image_remove(im, VIPS_META_ORIENTATION);
    vips_image_remove(im, "exif-ifd0-Orientation");
  }
  if (blur > 0) {
    if (leave_sequential(&im)) {
      g_object_unref(im);
      return -1;
    }
    TRY(vips_gaussblur(im, &t, blur, "precision", VIPS_PRECISION_INTEGER, "min_ampl", 0.2, NULL));
  }
  if (premultiply) {
    TRY(vips_unpremultiply(im, &t, NULL));
    TRY(vips_cast(im, &t, depth, NULL));
  }

  VipsInterpretation interp = vips_image_get_interpretation(im);
  if (interp == VIPS_INTERPRETATION_RGB16 || interp == VIPS_INTERPRETATION_GREY16)
    TRY(vips_cast(im, &t, VIPS_FORMAT_USHORT, NULL));
  if (interp != VIPS_INTERPRETATION_sRGB)
    TRY(vips_colourspace(im, &t, VIPS_INTERPRETATION_sRGB, "source_space", interp, NULL));

  TRY(vips_copy(im, &t, NULL));
  if (format == AVIF) {
    vips_image_remove(im, VIPS_META_PAGE_HEIGHT);
    vips_image_remove(im, "delay");
    vips_image_remove(im, "loop");
  } else {
    vips_image_set_int(im, "loop", 1);
  }

  int failed;
  switch (format) {
  case PNG:
    failed = vips_pngsave_buffer(im, out, out_len, "keep", VIPS_FOREIGN_KEEP_NONE, "interlace",
      FALSE, "compression", 6, "filter", VIPS_FOREIGN_PNG_FILTER_ALL, "palette", FALSE, "Q", 100,
      "effort", 7, "bitdepth", 8, "dither", 1.0, NULL);
    break;
  case WEBP:
    failed = vips_webpsave_buffer(im, out, out_len, "keep", VIPS_FOREIGN_KEEP_NONE, "Q", quality,
      "lossless", FALSE, "near_lossless", FALSE, "smart_subsample", FALSE, "smart_deblock", FALSE,
      "preset", VIPS_FOREIGN_WEBP_PRESET_DEFAULT, "effort", 4, "min_size", FALSE, "mixed", FALSE,
      "exact", FALSE, "alpha_q", 100, NULL);
    break;
  case GIF:
    failed = vips_gifsave_buffer(im, out, out_len, "keep", VIPS_FOREIGN_KEEP_NONE, "bitdepth", 8,
      "effort", 7, "reuse", TRUE, "interlace", FALSE, "interframe_maxerror", 0.0,
      "interpalette_maxerror", 3.0, "keep_duplicate_frames", FALSE, "dither", 1.0, NULL);
    break;
  case AVIF:
    failed = vips_heifsave_buffer(im, out, out_len, "keep", VIPS_FOREIGN_KEEP_NONE, "Q", quality,
      "compression", VIPS_FOREIGN_HEIF_COMPRESSION_AV1, "effort", 3, "bitdepth", 8, "tune", "auto",
      "subsample_mode", full_chroma ? VIPS_FOREIGN_SUBSAMPLE_OFF : VIPS_FOREIGN_SUBSAMPLE_ON,
      "lossless", FALSE, NULL);
    break;
  default:
    failed = vips_jpegsave_buffer(im, out, out_len, "keep", VIPS_FOREIGN_KEEP_NONE, "Q", quality,
      "interlace", TRUE, "subsample_mode", VIPS_FOREIGN_SUBSAMPLE_ON, "trellis_quant", TRUE,
      "quant_table", 3, "overshoot_deringing", TRUE, "optimize_scans", FALSE, "optimize_coding",
      TRUE, NULL);
  }
  g_object_unref(im);
  return failed ? -1 : 0;
}
