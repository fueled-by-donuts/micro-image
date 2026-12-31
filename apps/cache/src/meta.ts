import type { CacheRecord } from "./cache";
import { probeOnce } from "./is-animated";
import { UpstreamError } from "./upstream-guard";

/**
 * What `?meta` answers: the size of the upright picture, and an inline WebP small enough
 * to sit in HTML. The shape and the numbers are those the build writes for a local file
 * (`SourceMeta` in packages/micro-image-unplugin). `placeholder` is absent when the
 * header reads but the pixels do not.
 */
export interface ImageMeta {
  width: number;
  height: number;
  placeholder?: string;
}

const placeholderWidth = 16;
const placeholderQuality = 50;

/** A picture's id starts with its options or with `|`, so a lookup never shares an id with a picture. */
export const metaId = (url: string) => `meta:${url}`;

/** The encode a placeholder needs. The server supplies its own, with its own settings. */
export type Encode = (options: {
  contentType: string;
  width: number;
  quality: number;
  noOpProfile: boolean;
  orientation: number;
}) => Promise<Buffer>;

export interface MetaReader {
  transform: <T>(work: () => Promise<T>) => Promise<T>;
  encode: Encode;
  /** See `DEFAULT_MAX_HELD_PIXELS`. A picture over it has a size and no placeholder. */
  maxHeldPixels: number;
  /** Marks the original as failed, and says until when that holds. */
  failedUntil: (source: CacheRecord) => number;
}

/** `failure` is why there is no placeholder. That answer expires, and must not reach the disk. */
export async function readMeta(
  source: CacheRecord,
  { transform, encode, maxHeldPixels, failedUntil }: MetaReader
): Promise<{ record: CacheRecord; failure?: unknown }> {
  const probed = await probeOnce(source.buffer, transform);

  // Broken, or a format `restrictDecoders` blocks, such as SVG and AVIF.
  if (!probed.size) {
    failedUntil(source);
    throw new UpstreamError("could not read a size from the image", 415);
  }

  const { width, height } = probed.size;
  const meta: ImageMeta = { width, height };
  let failure: unknown;

  try {
    if (probed.heldWhole && width * height > maxHeldPixels) {
      throw new Error("the image has too many pixels to hold in memory");
    }

    const placeholder = await transform(() =>
      encode({
        contentType: "image/webp",
        width: placeholderWidth,
        quality: placeholderQuality,
        noOpProfile: probed.noOpProfile,
        orientation: probed.orientation,
      })
    );
    meta.placeholder = `data:image/webp;base64,${placeholder.toString("base64")}`;
  } catch (error) {
    // A damaged picture still has a size, and the size is what keeps the page still.
    failure = error;
  }

  return {
    record: {
      contentType: "application/json; charset=utf-8",
      buffer: Buffer.from(JSON.stringify(meta)),
      ...(failure === undefined ? {} : { expiresAt: failedUntil(source) }),
    },
    failure,
  };
}
