import Fastify, { FastifyInstance, FastifyRequest } from "fastify";
import sharp from "sharp";
import {
  buildId,
  buildOutputId,
  type CacheRecord,
  fromCache,
  fromSourceCache,
  toCache,
  toSourceCache,
} from "./cache";
import { probeOnce, type Probe } from "./is-animated";
import { coalesce } from "./coalesce";
import { createDiskCache, type DiskCacheOptions } from "./disk-cache";
import { etagFor, matchesEtag } from "./etag";
import { dropUnusedScans } from "./jpeg-scans";
import { overrideIdentity } from "./libvips-override";
import { createLimit, createSlots, transformConcurrency } from "./limit";
import { metaId, readMeta } from "./meta";
import {
  createUpstream,
  parseAllowedOrigins,
  parseTrustedOrigins,
  toUpstreamError,
  UpstreamError,
} from "./upstream-guard";

/**
 * libvips' operation cache only pays when the same operation repeats on the same
 * input, and every transform here starts from freshly downloaded bytes, so it
 * never hits. It still holds up to 100 operations and their images. Off, peak
 * RSS under 4 concurrent cold requests fell 9-16% (10 of 10 alternated pairs,
 * linux-arm64) with every output byte identical over the 840-case fingerprint.
 */
sharp.cache(false);

export interface CacheQuerystring {
  image: string;
  width?: string;
  quality?: string;
  format?: string;
  blur?: string;
  /** Present, whatever its value: answer with the size and a placeholder as JSON. */
  meta?: string;
}

export type CacheRequest = FastifyRequest<{ Querystring: CacheQuerystring }>;

/**
 * The radius the proxy has always applied when a client asked for `blur=true`.
 * The published client still sends the boolean, so the parser maps it onto the
 * historical radius rather than inventing a new default.
 */
export const legacyBlurRadius = 10;

/** A parsed, normalised query string. */
export interface CacheOptions {
  width?: number;
  quality?: number;
  format?: string;
  blur?: number;
}

/**
 * Every numeric option is clamped to a whole number in a range rather than
 * refused. A value the encoder would treat the same as another collapses onto it
 * here, before `buildId`, so `width=200.4` and `width=200` share one cache entry,
 * and the range bounds how many entries one source can mint.
 *
 * Anything that is not a positive number becomes undefined, which `buildId`
 * omits, so `?width=abc` keys and behaves exactly like no width at all.
 */
function clampedInteger(value: string | undefined, min: number, max: number): number | undefined {
  if (value === undefined) {
    return undefined;
  }

  const parsed = Number(value);

  if (!Number.isFinite(parsed) || parsed <= 0) {
    return undefined;
  }

  return Math.min(max, Math.max(min, Math.round(parsed)));
}

/**
 * The widest variant the proxy will produce. sharp's `resize` also needs an
 * integer: `width=10.5` used to throw, and the failure path cached the full
 * original under that key.
 *
 * `<Image>` asks for at most 1900. 4096 leaves room to raise that ceiling (ADR
 * 0003) and covers a 2048px slot at 2x. Wider requests get the 4096 variant,
 * which `withoutEnlargement` already caps at the source width.
 */
export const maxWidth = 4096;

/**
 * Every output fits inside `maxWidth` x `maxHeight`, whatever the request.
 *
 * The width cap alone bounds nothing for a tall source, and a request with no
 * width encoded the whole source. Encode cost scales with output area, and an
 * AVIF encode cannot be interrupted: sharp's `timeout()` is checked while libvips
 * produces pixels, and aom encodes after they are all produced. Measured on
 * linux-x64, one thread, AVIF quality 50, effort 3, on noise as the worst case:
 * a 4096x16384 source (29 MB, under the upstream cap) at width=4096 took 21 s,
 * and ran to the end with a 10 s timeout set. Inside the box, the worst AVIF is a
 * 4096x4096 noise source at 4.9 s; a sigma-50 blur at that size takes 1.6 s.
 */
export const maxHeight = 4096;

/** Encoder quality is a hint, so out-of-range values clamp rather than fail. */
export const minQuality = 1;
export const maxQuality = 100;

/**
 * Blur sigma. libvips' Gaussian kernel grows with sigma, so cost does too, and
 * not linearly. On a 2000x1500 JPEG (linux-x64, one thread): sigma 50 takes
 * 0.25 s of CPU, 200 takes 1.0 s, 300 takes 31 s and 1000 takes 154 s. The old
 * cap was sharp's own 1000, which let one GET pin the CPU for minutes.
 *
 * `<Image>` sends 5 for its placeholder and the legacy boolean maps to 10, so
 * 50 is far above any real use and far below the cliff.
 */
export const minBlur = 1;
export const maxBlur = 50;

function parseBlur(value?: string): number | undefined {
  // The published client still sends the legacy boolean.
  if (value === "true") {
    return legacyBlurRadius;
  }

  return clampedInteger(value, minBlur, maxBlur);
}

/**
 * Parses the query string once, so the cache key and the transform cannot
 * disagree about what was asked for. That disagreement was the actual defect
 * behind BUG-17: `buildId` includes any key handed to it, and the route only
 * ever handed it two.
 *
 * Values are normalised to what will actually be applied — clamped, rounded,
 * lowercased — so two requests that differ only in a value the encoder would
 * treat identically share one cache entry.
 */
export function parseCacheOptions(query: CacheQuerystring): CacheOptions {
  return {
    width: clampedInteger(query.width, 1, maxWidth),
    quality: clampedInteger(query.quality, minQuality, maxQuality),
    // a repeated key arrives as an array, which reads as "a,b" and is refused as a format
    format: query.format ? String(query.format).toLowerCase() : undefined,
    blur: parseBlur(query.blur),
  };
}

export interface CompressOptions {
  /** The mime to encode **to**, not the mime that came from upstream. */
  contentType?: string;
  width?: number;
  /** Blur sigma. Absent means no blur. */
  blur?: number;
  quality?: number;
  /**
   * The embedded profile is one whose conversion to sRGB is a measured no-op
   * (`hasNoOpProfile`), so sharp may skip it. Output is identical either way.
   */
  noOpProfile?: boolean;
  /**
   * Strip the scans of a progressive JPEG that a 1/8 decode ignores before handing
   * it to sharp (`dropUnusedScans`). The pixels are identical either way.
   */
  dropJpegScans?: boolean;
  /** The source's EXIF orientation (`Probe.orientation`). Only `dropJpegScans` needs it. */
  orientation?: number;
  /** AVIF chroma layout, already resolved for this source. Default `avifChromaSubsampling`. */
  avifChroma?: "4:2:0" | "4:4:4";
}

export const gifMime = "image/gif";

export const supportedMimes = ["image/png", "image/webp", gifMime, "image/jpg", "image/jpeg"];

/**
 * Formats `?format=` accepts, mapped to the mime each produces.
 *
 * `auto` is deliberately absent. An absent format already means "negotiate on
 * `Accept`" (see `negotiateFormat`), so a second spelling would only split the
 * cache. `original` is the way to opt out of negotiation.
 */
export const formatMimes: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
  gif: gifMime,
};

/** An explicit request for whatever the source already is. */
export const passthroughFormat = "original";

/**
 * What `Accept` negotiation may pick, in the order a tie on q breaks. AVIF goes
 * first because it is the smaller of the two at the quality this proxy encodes.
 */
const negotiableFormats = ["avif", "webp"] as const;

/**
 * The format to encode to when the request named none, read from `Accept`.
 * Undefined means the client named neither, so the source format stands.
 *
 * Only an exact `image/avif` or `image/webp` entry counts. Every engine ends its
 * image `Accept` with an `image/*` or full wildcard, which formally matches AVIF too
 * (RFC 9110 §12.5.1), but a wildcard is how curl and old browsers say "anything".
 * Reading it as a request for AVIF would convert for clients that never asked.
 * An exact entry is also the most specific range for its type, so its q is the
 * one §12.5.1 says applies, and `q=0` correctly refuses it.
 */
export function negotiateFormat(accept: string | undefined): string | undefined {
  if (!accept) {
    return undefined;
  }

  let best: { rank: number; q: number } | undefined;

  for (const range of accept.split(",")) {
    const [type, ...params] = range.split(";").map((part) => part.trim().toLowerCase());
    const rank = negotiableFormats.findIndex((format) => type === `image/${format}`);

    if (rank === -1) {
      continue;
    }

    const qParam = params.find((param) => param.startsWith("q="));
    const q = qParam === undefined ? 1 : Number(qParam.slice(2));

    // q=0 refuses the type, and a malformed q is not a preference at all.
    if (!(q > 0 && q <= 1)) {
      continue;
    }

    if (best === undefined || q > best.q || (q === best.q && rank < best.rank)) {
      best = { rank, q };
    }
  }

  return best === undefined ? undefined : negotiableFormats[best.rank];
}

export const cacheControl =
  "public, max-age=2592000, stale-while-revalidate=60, stale-if-error=43200, immutable";

/**
 * How long the original stands in after a failed conversion: in browsers and CDNs
 * through `failedCacheControl`, and in memory. The cause may be gone a minute later,
 * such as a server out of memory or an origin that sent a broken file. A shorter
 * time would download and retry a permanently broken image more often.
 */
export const failedMaxAge = 60;

export const failedCacheControl = `public, max-age=${failedMaxAge}`;

/**
 * When to give up on what a held original failed at. The original goes too, since its
 * bytes, or the probe remembered for them, may be what failed. The first failure sets
 * when, for every variant.
 */
const failedUntil = (source: CacheRecord): number =>
  (source.expiresAt ??= Date.now() + failedMaxAge * 1000);

export function isSupported(mime: string): boolean {
  return supportedMimes.includes(mime);
}

export function isSupportedFormat(format: string): boolean {
  return format === passthroughFormat || format in formatMimes;
}

/**
 * The mime the response will actually carry: the requested format when one was
 * asked for, otherwise whatever came from upstream.
 */
export function resolveOutputMime(format: string | undefined, upstreamMime: string): string {
  if (format === undefined || format === passthroughFormat) {
    return upstreamMime;
  }

  return formatMimes[format] ?? upstreamMime;
}

/**
 * What the proxy is willing to claim a response is.
 *
 * The upstream content type is attacker-influenced: the proxy fetches whatever
 * URL it is given, and relaying that header verbatim means asserting a type it
 * never checked. A missing header also reached the wire as the literal string
 * "undefined".
 *
 * Only well-formed image types are relayed, and only their bare type — a
 * charset or boundary parameter on an image is meaningless and is dropped.
 * Anything else resolves to the neutral binary type, which is honest: the
 * proxy has bytes it will serve but no type it is prepared to vouch for.
 *
 * Bytes of the neutral type are relayed as they came, so an origin that sends no
 * content type gets no resizing: `width` has no effect on its images.
 */
export const fallbackMime = "application/octet-stream";

const imageMimePattern = /^image\/[a-z0-9][a-z0-9.+-]*$/;

export function resolveResponseMime(upstream: string | undefined): string {
  if (!upstream) {
    return fallbackMime;
  }

  const bare = upstream.split(";")[0]!.trim().toLowerCase();

  return imageMimePattern.test(bare) ? bare : fallbackMime;
}

/** Encoder quality when the request did not ask for one. */
const defaultQuality = 75;

/**
 * AVIF gets its own default, because the shared 75 is the wrong number for it.
 *
 * On the benchmark photo fixture at 400w, AVIF at quality 75 is larger than
 * mozjpeg at 75 (`docs/research/image-format-coverage.md` §7).
 *
 * 56 is where the default matches next/image's AVIF: over 46 cases it scores 1.2
 * SSIMULACRA2 points higher at 0.98x the bytes. The old default, 50, scored lower
 * in 40 of them, by 3.2 points at the median, at 0.81x the bytes
 * (`docs/research/2026-12-31-avif-default-quality/`).
 */
export const avifQuality = 56;

/**
 * aom's speed preset. Effort 3 (aom speed 6) is the knee on a cold path.
 *
 * Effort 3 is where aom's all-intra mode starts pruning its partition and
 * intra-mode search, so it costs a quarter of effort 4 for nearly the same file.
 * Measured on linux-x64, quality 50, 4:2:0, CPU per encode, effort 4 -> 3:
 *
 * - docs photo, 5272px -> 1200w: 3,360 -> 778 ms, 50,468 -> 51,752 bytes (+2.5%)
 * - docs photo -> 400w: 501 -> 125 ms, 7,467 -> 7,507 bytes (+0.5%)
 * - example-vite portrait, 1200px: 5,827 -> 1,300 ms, 107,670 -> 110,212 bytes (+2.4%)
 * - synthetic benchmark fixture -> 400w: 256 -> 71 ms, 3,572 -> 4,141 bytes (+16%)
 *
 * SSIM against the resized source fell by 0.001-0.003 on the photos and 0.008 on
 * the synthetic fixture, whose hard-edged sinusoids are not a photo.
 *
 * The cost matters because a cold AVIF request is paid serially: sharp runs
 * libvips single-threaded on glibc, so one 1200w AVIF at effort 4 is over three
 * seconds of wall time, and on a 1-CPU host four concurrent ones took 16 s each.
 *
 * Below 3 the files grow: effort 2 is 5,379 bytes on the synthetic fixture.
 */
export const avifEffort = 3;

/**
 * sharp encodes AVIF at 4:4:4 unless told otherwise, unlike its JPEG and WebP
 * encoders, which subsample by default.
 *
 * Measured on the benchmark photo fixture at 400w, quality 50, effort 4
 * (linux-x64): 4:2:0 is 3,572 bytes against 4:4:4's 4,591 (-22%) and 215 ms of
 * CPU against 301 ms (-29%). RMSE rises from 3.32 to 3.84, still below mozjpeg
 * quality 75's 4.34 at 8,205 bytes on the same measure. Saturated colour edges
 * (red text on a flat ground) are where 4:2:0 would show, and the fixture has
 * none.
 */
export const avifChromaSubsampling: "4:2:0" | "4:4:4" = "4:2:0";

/**
 * Which AVIF chroma layout to encode, from `AVIF_CHROMA`. Unset is "auto".
 *
 * - "4:2:0": every AVIF at 4:2:0, quality 56.
 * - "4:4:4": every AVIF at 4:4:4, quality 55.
 * - "auto": 4:2:0 when the source is a JPEG that already stores chroma at half
 *   resolution, 4:4:4 otherwise (PNG, WebP, 4:4:4 JPEG). A 4:2:0 JPEG shrunk to
 *   half its width or less does have full-resolution chroma to keep. It stays at
 *   4:2:0 because 4:4:4 costs 1.12x the encode CPU and gains a photo 1-2% of bytes.
 *
 * Measured in `docs/research/2026-12-23-avif-text-chroma/`, linux-x64, effort 3,
 * against 4:2:0 at equal SSIMULACRA2. 4:4:4 needs 0.98-0.99x the bytes on photos
 * (worst 1.02x) and 0.95x on text and UI screenshots. 4:2:0 cannot reach
 * next/image's score on the text diagram at 640, 828 and 1920w even at quality
 * 100; 4:4:4 reaches it everywhere. The cost is encode CPU (see the note).
 */
export type AvifChroma = "4:2:0" | "4:4:4" | "auto";

export function parseAvifChroma(value: string | undefined): AvifChroma {
  if (value === undefined || value === "") {
    return "auto";
  }

  if (value === "4:2:0" || value === "4:4:4" || value === "auto") {
    return value;
  }

  throw new Error(`AVIF_CHROMA must be 4:2:0, 4:4:4 or auto, got ${JSON.stringify(value)}`);
}

/** The layout one encode uses: `mode` resolved against what the source is. */
export function avifChromaFor(mode: AvifChroma, subsampledSource: boolean): "4:2:0" | "4:4:4" {
  if (mode === "auto") {
    return subsampledSource ? "4:2:0" : "4:4:4";
  }

  return mode;
}

/**
 * The 4:4:4 default sits one step below 4:2:0's. On 4:2:0 JPEG photos, 4:4:4 at
 * quality 55 scores the same SSIMULACRA2 as 4:2:0 at 56 (median -0.02 points, at
 * most 0.9 apart) at 0.99x the bytes. 54 scores 1.1 points lower and 56 1.1 higher.
 */
export const avifQuality444 = 55;

/**
 * The quality the encoder will really use: its own default when the request
 * named none, and undefined for a format that ignores quality. `imageFromMime`
 * encodes with it and the output id is built from it, so the two agree.
 */
export function effectiveQuality(
  mime: string,
  quality?: number,
  chroma: "4:2:0" | "4:4:4" = avifChromaSubsampling
): number | undefined {
  switch (mime) {
    case "image/png":
    case gifMime:
      return undefined;
    case "image/avif":
      // An explicit ?quality= still wins: the default is a default, not a cap.
      return quality ?? (chroma === "4:4:4" ? avifQuality444 : avifQuality);
    default:
      return quality ?? defaultQuality;
  }
}

/**
 * Names everything outside the request that decides the output bytes. A disk
 * entry written under another value is not read. Raise the leading number when
 * `compress` changes in a way none of the others shows.
 *
 * "4:2:0" yields the same string as before `AVIF_CHROMA` existed, because it
 * writes the same bytes. The default, "auto", starts a fresh set of entries.
 */
export function pipelineVersionFor(chroma: AvifChroma): string {
  return [
    4,
    sharp.versions.sharp,
    sharp.versions.vips,
    sharp.versions.aom,
    overrideIdentity(process.env.LIBVIPS_PATH),
    defaultQuality,
    avifQuality,
    avifEffort,
    chroma === "4:2:0" ? avifChromaSubsampling : `${chroma}-q${avifQuality444}`,
  ].join("/");
}

export function imageFromMime(
  image: sharp.Sharp,
  mime?: string,
  quality?: number,
  chroma: "4:2:0" | "4:4:4" = avifChromaSubsampling
): sharp.Sharp {
  const encodeQuality = effectiveQuality(mime ?? "image/jpeg", quality, chroma);

  switch (mime) {
    case "image/png":
      // png quality only bites with a palette, and forcing one would change the
      // output of every png request. Left lossless.
      //
      // Adaptive filtering picks a PNG filter per row instead of one for the
      // whole image, and stays lossless. Measured on linux-x64 at 400w: the
      // benchmark fixture 321,219 -> 178,440 bytes (-44%) for 27 -> 36 ms of
      // CPU; a photo 409,806 -> 311,074 (-24%) for 53 -> 72 ms.
      return image.png({ adaptiveFiltering: true });
    case "image/webp":
      return image.webp({ quality: encodeQuality });
    case "image/avif":
      return image.avif({
        quality: encodeQuality,
        effort: avifEffort,
        chromaSubsampling: chroma,
      });
    case "image/gif":
      return image.gif();
    case "image/jpg":
    case "image/jpeg":
    default:
      // mozjpeg's scan optimisation searches progressive scan layouts for the
      // smallest file. It leaves the pixels untouched and costs about a fifth of
      // the encode. Measured on linux-x64, resize then encode at quality 75: the
      // example-vite portrait at 400w 58.5 -> 44.3 ms of CPU for 28,560 ->
      // 28,801 bytes (+0.8%), the hero at 1200w 180 -> 150 ms for +1.1%.
      return image.jpeg({ mozjpeg: true, optimiseScans: false, quality: encodeQuality });
  }
}

export function compress(buffer: Buffer, options: CompressOptions): Promise<Buffer> {
  // Always bounded, even with no width. See `maxHeight`.
  const box = { width: options.width ?? maxWidth, height: maxHeight };
  // The scans are chosen by the stored size, so a photo stored on its side needs
  // the box on its side too.
  const storedBox =
    (options.orientation ?? 1) >= 5 ? { width: box.height, height: box.width } : box;
  const input = options.dropJpegScans ? dropUnusedScans(buffer, storedBox) : buffer;

  // The encoders drop the EXIF orientation with the rest of the metadata, so the
  // pixels are turned upright here, and `width` is the width of the upright picture.
  let sharpImage = sharp(input, options.noOpProfile ? { ignoreIcc: true } : {}).autoOrient();

  sharpImage = sharpImage.resize({
    ...box,
    fit: "inside",
    withoutEnlargement: true,
  });

  if (options.blur) {
    sharpImage = sharpImage.blur(options.blur);
  }

  const image = imageFromMime(sharpImage, options.contentType, options.quality, options.avifChroma);

  return image.toBuffer();
}

/**
 * Whether the original is itself a right answer, so it may be sent when it is
 * smaller than the encoded output. It has to be in the format asked for, upright,
 * inside the size box and with no blur wanted.
 *
 * The format is what the decoder found. The upstream's label can be wrong: an SVG
 * labelled image/png would reach the browser as a PNG it cannot show.
 */
function originalAnswers(
  { format, orientation, size }: Probe,
  mime: string,
  options: CacheOptions
): boolean {
  return (
    format !== null &&
    formatMimes[format] === (mime === "image/jpg" ? "image/jpeg" : mime) &&
    orientation === 1 &&
    size !== null &&
    size.width <= (options.width ?? maxWidth) &&
    size.height <= maxHeight &&
    options.blur === undefined
  );
}

/**
 * Long enough for a slow origin serving a large original, short enough that a
 * hung upstream does not hold a worker indefinitely. Override with
 * UPSTREAM_TIMEOUT_MS.
 */
export const DEFAULT_UPSTREAM_TIMEOUT_MS = 10_000;

/**
 * A ceiling on what one upstream response may cost in memory. Anything larger
 * is refused mid-stream rather than buffered. Override with UPSTREAM_MAX_BYTES.
 */
export const DEFAULT_MAX_UPSTREAM_BYTES = 32 * 1024 * 1024;

/**
 * The most pixels an image may have when decoding holds all of them in memory
 * (`Probe.heldWhole`). A larger one is relayed. Four requests for a 5 MB, 256 MP
 * interlaced PNG took either proxy to 4.7 GB, because sharp's own limit is 268 MP.
 * Override with MAX_HELD_PIXELS.
 */
export const DEFAULT_MAX_HELD_PIXELS = 50_000_000;

/**
 * Uncached requests worked on at once; the rest wait. Each can hold an original of up
 * to UPSTREAM_MAX_BYTES until its transform is done. Override with MISS_CONCURRENCY.
 */
export const DEFAULT_MISS_CONCURRENCY = 32;

/**
 * On every response. An SVG is relayed with whatever script it carries, which a
 * browser runs when the url is opened as a page. This stops it, and leaves `<img>`
 * alone. `nosniff` keeps other relayed bytes from being read as HTML.
 */
export const securityHeaders = {
  "Content-Security-Policy":
    "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox",
  "X-Content-Type-Options": "nosniff",
};

/** What the disk cache may hold. Override with CACHE_DISK_MAX_BYTES. */
export const DEFAULT_DISK_MAX_BYTES = 1024 * 1024 * 1024;

/** Unset falls back to the default. Set but unusable fails the boot. */
function readPositiveEnv(name: string, fallback: number): number {
  const configured = Number(process.env[name]);

  return Number.isFinite(configured) && configured > 0 ? configured : fallback;
}

export interface BuildServerOptions {
  logger?: boolean | { stream: { write(line: string): void } };
  /** Overrides the env-configured limits. Mainly so tests can use a short timeout. */
  upstreamTimeoutMs?: number;
  maxUpstreamBytes?: number;
  /** Origins that skip the address check. Overrides `TRUSTED_ORIGINS`. */
  trustedOrigins?: readonly string[];
  /** The only origins images may come from. Overrides `ALLOWED_IMAGE_ORIGINS`. */
  allowedOrigins?: readonly string[];
  /** Image transforms allowed at once. Overrides `TRANSFORM_CONCURRENCY`. */
  transformConcurrency?: number;
  /** See `DEFAULT_MAX_HELD_PIXELS`. */
  maxHeldPixels?: number;
  /** See `DEFAULT_MISS_CONCURRENCY`. */
  missConcurrency?: number;
  /** Keeps responses on disk too. Overrides `CACHE_DIR`; false turns it off. */
  diskCache?: DiskCacheOptions | false;
  /** See `CompressOptions.dropJpegScans`. On unless `JPEG_DROP_SCANS=0`. */
  dropJpegScans?: boolean;
  /** See `AvifChroma`. Overrides `AVIF_CHROMA`. */
  avifChroma?: AvifChroma;
}

/**
 * Builds the Fastify instance without listening, so it can be driven by
 * `fastify.inject()` in tests.
 *
 * NOTE: this is a straight extraction of the previous top-level route code.
 * Behaviour is intentionally unchanged, including the known bugs the test
 * suite documents (see BUGS.md).
 */
export function buildServer(options: BuildServerOptions = {}): FastifyInstance {
  const fastify = Fastify({
    logger: options.logger ?? true,
  });

  // Configuration is read once, so a malformed value fails the boot.
  const upstream = createUpstream({
    trustedOrigins: parseTrustedOrigins(
      options.trustedOrigins ?? (process.env.TRUSTED_ORIGINS ?? "").split(",")
    ),
    allowedOrigins: parseAllowedOrigins(
      options.allowedOrigins ?? (process.env.ALLOWED_IMAGE_ORIGINS ?? "").split(",")
    ),
    timeoutMs:
      options.upstreamTimeoutMs ??
      readPositiveEnv("UPSTREAM_TIMEOUT_MS", DEFAULT_UPSTREAM_TIMEOUT_MS),
    maxBytes:
      options.maxUpstreamBytes ?? readPositiveEnv("UPSTREAM_MAX_BYTES", DEFAULT_MAX_UPSTREAM_BYTES),
  });

  // Every sharp call goes through this, so a burst of misses queues instead of
  // time-slicing more transforms than there are cores. See `createLimit`.
  const transform = createLimit(options.transformConcurrency ?? transformConcurrency());
  const missSlot = createSlots(
    options.missConcurrency ??
      Math.ceil(readPositiveEnv("MISS_CONCURRENCY", DEFAULT_MISS_CONCURRENCY))
  );
  const maxHeldPixels =
    options.maxHeldPixels ?? readPositiveEnv("MAX_HELD_PIXELS", DEFAULT_MAX_HELD_PIXELS);
  const dropJpegScans = options.dropJpegScans ?? process.env.JPEG_DROP_SCANS !== "0";
  const avifChromaMode = options.avifChroma ?? parseAvifChroma(process.env.AVIF_CHROMA);

  // Off unless a directory is configured: a container's own disk may not outlive
  // it, and filling it uninvited would be worse than a cold start.
  const diskOptions =
    options.diskCache ??
    (process.env.CACHE_DIR
      ? {
          dir: process.env.CACHE_DIR,
          maxBytes: readPositiveEnv("CACHE_DISK_MAX_BYTES", DEFAULT_DISK_MAX_BYTES),
        }
      : false);
  const disk = diskOptions
    ? createDiskCache({ ...diskOptions, version: pipelineVersionFor(avifChromaMode) })
    : undefined;

  // a write still in flight at shutdown lands before the process goes
  fastify.addHook("onClose", () => disk?.settled());

  fastify.addHook("onRequest", async (_request, reply) => {
    reply.headers(securityHeaders);
  });

  /** Holds a response in memory and, when there is one, in the disk cache. */
  const store = (id: string, record: CacheRecord) => {
    toCache(id, record);
    disk?.set(id, record);
  };

  /**
   * The upstream original for a source url, downloaded at most once while it is
   * held. The response cache and its coalescer are keyed per variant, so without
   * this every width and format of one source pays its own download. Concurrent
   * misses for different variants share the one in flight.
   *
   * Only the body and its raw content type are kept. A failed fetch rejects
   * every waiter and is not retained, so the next request retries.
   */
  const fetchSource = (url: string) => {
    const held = fromSourceCache(url);
    if (held) {
      return Promise.resolve(held);
    }

    // `upstream.check` admits only http(s) urls, so no response id can collide
    return coalesce(`source:${url}`, async () => {
      const response = await upstream.fetch(url);
      const record: CacheRecord = {
        // axios types header values as `AxiosHeaderValue | undefined`
        contentType: (response.headers["content-type"] as string | undefined) ?? "",
        buffer: response.data,
      };
      toSourceCache(url, record);
      return record;
    });
  };

  fastify.get("/", async (request, reply) => {
    reply.type("application/json").code(200);
    return { hello: "world" };
  });

  fastify.get("/cache", async (request: CacheRequest, reply) => {
    const requested = parseCacheOptions(request.query);

    // Refuse an unencodable format before doing any work, so a typo cannot mint
    // a cache entry or cost an upstream fetch.
    if (requested.format !== undefined && !isSupportedFormat(requested.format)) {
      reply.code(400);
      return {
        error: `unsupported format "${requested.format}"`,
        supported: [...Object.keys(formatMimes), passthroughFormat],
      };
    }

    const image = String(request.query.image);

    // Refuse a malformed URL or a blocked IP literal before the cache is read.
    try {
      upstream.check(image);
    } catch (error) {
      if (!(error instanceof UpstreamError)) {
        throw error;
      }

      reply.code(error.status);
      return { error: error.clientMessage };
    }

    // A request that named no format gets the best one its `Accept` names. The
    // resolved format replaces the absent one before the id is built, so the
    // cache and the coalescer both keep an AVIF and a WebP of one source apart.
    const wantsMeta = request.query.meta !== undefined;
    const negotiated = !wantsMeta && requested.format === undefined;
    const resolved = negotiated
      ? { ...requested, format: negotiateFormat(request.headers.accept) }
      : requested;

    const id = wantsMeta ? metaId(image) : buildId(image, resolved);

    // Every successful response leaves through here, so the caching policy
    // cannot drift between branches again. It previously lived on three of the
    // four exits, and the one it was missing from was the cache hit — the path
    // most real traffic takes.
    const send = ({ contentType, buffer: body, expiresAt }: CacheRecord) => {
      reply.type(contentType).code(200);
      reply.header("Cache-Control", expiresAt === undefined ? cacheControl : failedCacheControl);

      // Set on every negotiated response, including the ones whose bytes turned
      // out not to depend on Accept (an SVG, an animation). The proxy only knows
      // that after the fetch, and an unneeded Vary costs a shared cache some hit
      // rate where a missing one serves AVIF to a client that cannot decode it.
      if (negotiated) {
        reply.header("Vary", "Accept");
      }

      // A client or CDN revalidating a copy it still holds gets a 304 and no body.
      const etag = etagFor(body);
      reply.header("ETag", etag);

      if (matchesEtag(request.headers["if-none-match"], etag)) {
        reply.code(304);
        return null;
      }

      return body;
    };

    const cached = fromCache(id);

    // found in cache, use it and return
    if (cached) {
      return send(cached);
    }

    // Concurrent requests that reach here for the same id share one download
    // and one transform. Everything inside runs once; every caller gets its
    // result and sets its own headers from it.
    let result: CacheRecord;

    try {
      result = await coalesce(id, async () => {
        const stored = await disk?.get(id);

        if (stored) {
          toCache(id, stored);
          return stored;
        }

        using _slot = await missSlot();

        const source = await fetchSource(image);

        if (wantsMeta) {
          const { record, failure } = await readMeta(source, {
            transform,
            encode: (encodeOptions) => compress(source.buffer, { ...encodeOptions, dropJpegScans }),
            maxHeldPixels,
            failedUntil,
          });
          if (failure === undefined) {
            store(id, record);
          } else {
            // Briefly and not on disk, like a failed transform: the next attempt may work.
            request.log.warn({ err: failure, image }, "no placeholder");
            toCache(id, record);
          }
          return record;
        }

        // What reaches the wire is whatever resolveResponseMime is willing to
        // vouch for, never the raw header.
        const upstreamContentType = resolveResponseMime(source.contentType);

        // Not transformable, so relay it. It is cached too: the proxy is willing
        // to serve these bytes repeatedly, and an SVG that re-downloads from the
        // origin on every request is the same upstream load the cache exists to
        // remove.
        if (!isSupported(upstreamContentType)) {
          const relayed = { contentType: upstreamContentType, buffer: source.buffer };
          store(id, relayed);
          return relayed;
        }

        const imageBuffer = source.buffer;

        // Animated input is relayed untouched, whatever container it arrived in.
        // sharp loads one page by default, so `resize()` returns a valid file
        // with every frame after the first silently discarded — 30 frames in,
        // 1 out, no error and no warning. Passing the bytes through keeps the
        // animation; the alternative is a transform that corrupts it.
        //
        // No mime guard: the probe asks the decoder rather than reading fixed
        // offsets, so it cannot mistake a JPEG's quantization table for a GIF
        // extension block the way the guard this replaced could.
        const probed = await probeOnce(imageBuffer, transform);

        if (probed.frames !== null && probed.frames > 1) {
          const relayed = { contentType: upstreamContentType, buffer: imageBuffer };
          store(id, relayed);
          return relayed;
        }

        const outputMime = resolveOutputMime(resolved.format, upstreamContentType);
        const avifChroma = avifChromaFor(avifChromaMode, probed.subsampledJpeg);

        const encode = async (): Promise<CacheRecord> => {
          const compressedBuffer = await transform(() =>
            compress(imageBuffer, {
              contentType: outputMime,
              width: resolved.width,
              blur: resolved.blur,
              quality: resolved.quality,
              noOpProfile: probed.noOpProfile,
              dropJpegScans,
              orientation: probed.orientation,
              avifChroma,
            })
          );

          const keepOriginal =
            originalAnswers(probed, outputMime, resolved) &&
            imageBuffer.byteLength <= compressedBuffer.byteLength;

          return {
            contentType: outputMime,
            buffer: keepOriginal ? imageBuffer : compressedBuffer,
          };
        };

        let output: CacheRecord;

        try {
          // The probe failed, so nothing says whether this is an animation. An encode
          // that worked would keep its first frame only and be cached as a good answer.
          if (probed.size === null) {
            throw new Error("unsupported image format");
          }

          if (probed.heldWhole && probed.size.width * probed.size.height > maxHeldPixels) {
            throw new Error("the image has too many pixels to hold in memory");
          }

          // Named by the source's content, not its url: a source replaced in
          // place never matches its old outputs, and one file behind two urls
          // is encoded once.
          const outputId = `output:${buildOutputId(etagFor(imageBuffer), {
            sourceWidth: probed.size.width,
            sourceHeight: probed.size.height,
            maxHeight,
            mime: outputMime,
            quality: effectiveQuality(outputMime, resolved.quality, avifChroma),
            width: resolved.width ?? maxWidth,
            blur: resolved.blur,
          })}`;

          // Another request may have made these exact bytes already, or be
          // making them now. The entry is an alias of the same buffer.
          output =
            fromCache(outputId) ??
            (await coalesce(outputId, async () => {
              const encoded = await encode();
              toCache(outputId, encoded);
              return encoded;
            }));
        } catch (error) {
          // The bytes are already here and the client wants an image, so serve
          // the original rather than turning one undecodable payload into a 500.
          // Cached under the same id, or a permanently bad image would re-fetch from
          // the origin and fail again on every hit. Cached briefly and not on disk,
          // because the next attempt may work.
          request.log.warn(
            { err: error, image: request.query.image, outputMime },
            "transform failed, serving the original bytes"
          );

          const fallback = {
            contentType: upstreamContentType,
            buffer: imageBuffer,
            expiresAt: failedUntil(source),
          };
          toCache(id, fallback);
          return fallback;
        }

        store(id, output);

        return output;
      });
    } catch (error) {
      const failure = toUpstreamError(error);

      request.log.warn(
        { err: failure, image: request.query.image, status: failure.status },
        "could not fetch the image from upstream"
      );

      reply.code(failure.status);
      return { error: failure.clientMessage };
    }

    return send(result);
  });

  return fastify;
}
