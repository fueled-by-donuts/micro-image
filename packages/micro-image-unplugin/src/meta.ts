import { readFile } from "node:fs/promises";
import { readEntry, sha256, writeEntry } from "./disk-cache";

/**
 * What the `?micro` loader knows about one source file.
 *
 * This is `ImageMeta` from `VISION.md` minus `srcset` and `sizes`. A `srcset`
 * names variant URLs, and those depend on the provider and proxy URL the
 * component is configured with, which the build does not see. The proxy's
 * `?meta` endpoint leaves `srcset` out for the same reason.
 */
export interface SourceMeta {
  /** Intrinsic pixel width once upright, which is how the proxy serves it. */
  width: number;
  /** Intrinsic pixel height. */
  height: number;
  /** An inline `data:image/webp;base64,…` LQIP. ADR 0002 proposes a data URI as the default. */
  placeholder: string;
}

/** Width of the LQIP in pixels. Its height follows the source's aspect ratio. */
const placeholderWidth = 16;
const placeholderQuality = 50;

/** Raise it when the same bytes and settings should give a different `SourceMeta`. */
const cacheVersion = 2;

/**
 * One entry per path, checked against a hash of the bytes, so an edited file
 * replaces its entry instead of adding one. Lives as long as the build or dev
 * server does. The directory behind it outlives both.
 */
const cache = new Map<string, { hash: string; meta: Promise<SourceMeta> }>();

/** `cacheDirectory` keeps each result across builds. Without one, only this process remembers. */
export async function readSourceMeta(file: string, cacheDirectory?: string): Promise<SourceMeta> {
  const bytes = await readFile(file);
  const hash = sha256(bytes);

  const cached = cache.get(file);
  if (cached?.hash === hash) return cached.meta;

  const meta = loadSourceMeta(bytes, hash, file, cacheDirectory);
  cache.set(file, { hash, meta });
  // A failed read must not stay cached, or fixing the file would not fix the build.
  meta.catch(() => {
    if (cache.get(file)?.meta === meta) cache.delete(file);
  });
  return meta;
}

async function loadSourceMeta(
  bytes: Buffer,
  hash: string,
  file: string,
  cacheDirectory: string | undefined
): Promise<SourceMeta> {
  if (cacheDirectory === undefined) return computeSourceMeta(bytes, file);

  // Everything the result depends on. `versions` covers sharp, libvips and each codec.
  const { versions } = await loadSharp();
  const key = sha256(
    JSON.stringify([
      cacheVersion,
      hash,
      placeholderWidth,
      placeholderQuality,
      versions,
      process.platform,
      process.arch,
    ])
  );

  const stored = await readEntry<SourceMeta>(cacheDirectory, key);
  if (stored) return stored;

  const meta = await computeSourceMeta(bytes, file);
  await writeEntry(cacheDirectory, key, meta);
  return meta;
}

/** Loaded on first use, so a build that reads no image does not pay for it. */
const loadSharp = async () => (await import("sharp")).default;

async function computeSourceMeta(bytes: Buffer, file: string): Promise<SourceMeta> {
  const sharp = await loadSharp();
  // The proxy turns a photo upright by its EXIF orientation, so the box has to have
  // the upright shape, and the placeholder has to be turned with it.
  const { width, height } = (await sharp(bytes).metadata()).autoOrient;
  if (!width || !height) {
    throw new Error(`micro-image: sharp could not read the dimensions of ${file}`);
  }

  // WebP rather than JPEG: it keeps the alpha channel, which JPEG would
  // flatten onto black for a transparent PNG.
  const lqip = await sharp(bytes)
    .autoOrient()
    .resize({ width: placeholderWidth })
    .webp({ quality: placeholderQuality })
    .toBuffer();

  return {
    width,
    height,
    placeholder: `data:image/webp;base64,${lqip.toString("base64")}`,
  };
}
