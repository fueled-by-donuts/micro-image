/**
 * What `<Image>` asks for, what the proxy answers, and how many bytes that is.
 * The figures draw from here, so a rule is written down once.
 */
import measured from "./data/photo-bytes.json";

/** The docs photo: the one every number on this site was measured on. */
export const photo = {
  src: `${process.env.NEXT_PUBLIC_DOCS_URL}${measured.photo.path}`,
  width: measured.photo.width,
  height: measured.photo.height,
  bytes: measured.photo.bytes,
  /** The 16px WebP the build plugin would inline. */
  placeholder: measured.photo.placeholder,
};

/** The photo as a CSS background, for a figure that draws it more than once. */
export const printAt = (width: number) =>
  `url("${process.env.NEXT_PUBLIC_IMAGE_PROXY_URL}?image=${encodeURIComponent(photo.src)}&width=${width}")`;

export const print = printAt(300);

/** The widths in `<Image>`'s srcset: 100 to 1900, every 100px. */
export const ladder: readonly number[] = measured.widths;

export type Format = keyof typeof measured.bytes;

/** The size of one variant of the docs photo, as the proxy sends it. */
export function variantBytes(width: number, format: Format): number {
  const index = ladder.indexOf(width);
  if (index === -1) throw new Error(`${width} is not on the ladder`);
  return measured.bytes[format][index];
}

/** The narrowest width that covers `pixels`, or the widest there is. */
export function pickWidth(pixels: number, widths: readonly number[] = ladder): number {
  return widths.find((width) => width >= pixels) ?? widths.at(-1)!;
}

/**
 * The `sizes` an eager `<Image>` writes once it has measured its box: rounded up
 * to the next 100 CSS px, so a small resize does not change it.
 */
export function measuredSize(boxWidth: number): number {
  return Math.ceil(boxWidth / 100) * 100;
}

/**
 * How far the proxy shrinks a JPEG while decoding it. Variants that share a scale
 * share one decode. `shim_load_shrink` in apps/cache-rust/shim.c is the original.
 */
export function decodeScale(sourceWidth: number, width: number): 1 | 2 | 4 | 8 {
  const shrink = Math.max(1, sourceWidth / width);
  const factor = shrink >= 8 ? 8 : shrink >= 4 ? 4 : shrink >= 2 ? 2 : 1;
  const steppedDown = factor > 1 && Math.floor(shrink) === factor ? factor / 2 : factor;
  return steppedDown as 1 | 2 | 4 | 8;
}

/** `14.9 KB`. 1 KB is 1,024 bytes here, as in the benchmark's tables. */
export function formatBytes(bytes: number): string {
  const kb = bytes / 1024;
  if (kb >= 1000) return `${(kb / 1024).toFixed(1)} MB`;
  return `${kb < 100 ? kb.toFixed(1) : Math.round(kb)} KB`;
}
