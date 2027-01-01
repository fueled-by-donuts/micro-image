/**
 * What a request means and what a response promises. `apps/cloud` answers the same urls from
 * another runtime and imports this file, so nothing here may import Node or sharp.
 */

export interface CacheQuerystring {
  image: string;
  width?: string;
  quality?: string;
  format?: string;
  blur?: string;
  /** Present, whatever its value: answer with the size and a placeholder as JSON. */
  meta?: string;
}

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
 * `<Image>` asks for at most 3840. 4096 covers a 2048px slot at 2x. Wider
 * requests get the 4096 variant, which `withoutEnlargement` already caps at the
 * source width.
 */
export const maxWidth = 4096;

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

export const gifMime = "image/gif";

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

export function isSupportedFormat(format: string): boolean {
  return format === passthroughFormat || Object.hasOwn(formatMimes, format);
}

/** What a 400 for a format says. */
export const unsupportedFormat = (format: string) => ({
  error: `unsupported format "${format}"`,
  supported: [...Object.keys(formatMimes), passthroughFormat],
});

/** What a 400 for an image url says. */
export const notAnImageUrl = "image is not an absolute http(s) URL";

/** What a 403 says for an image from a site that is not listed. */
export const originNotAllowed = (origin: string) => `images from ${origin} are not allowed`;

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

/**
 * Does an `If-None-Match` value name this tag? The comparison is the weak one
 * RFC 9110 §13.1.2 requires, because a CDN that recompresses a response turns
 * its tag into `W/"…"`.
 */
export function matchesEtag(ifNoneMatch: string | undefined, etag: string): boolean {
  if (!ifNoneMatch) {
    return false;
  }

  return ifNoneMatch.split(",").some((candidate) => {
    const tag = candidate.trim();
    return tag === "*" || tag.replace(/^W\//, "") === etag;
  });
}
