import type { IProviderOptions, UrlForWidth } from "./providers/base";

/**
 * What the build knows about one image. An adapter injects it as the `_micro`
 * prop, and a `?micro` import produces it. See ADR 0006.
 */
export interface MicroImage {
  src: string;
  /** Intrinsic pixel width. */
  width: number;
  /** Intrinsic pixel height. */
  height: number;
  /** Inline LQIP, painted behind an eager image without `sizes` until it has loaded. */
  placeholder?: string;
}

/** A path to a file next to the one it is written in, which only the build can resolve. */
export type RelativeSource = `./${string}` | `../${string}`;

/**
 * Where the image and its size come from: written in full, written as a relative
 * path that the build replaces with `_micro`, or `_micro` itself. With `_micro`,
 * any of the three can still be written, and the written value wins.
 */
export type SourceProps =
  | { src: string; width: number; height: number; _micro?: undefined }
  | { src: RelativeSource; width?: number; height?: number; _micro?: undefined }
  | { _micro: MicroImage; src?: string; width?: number; height?: number };

/** The props every framework's `<Image>` takes, whatever its template syntax. */
export interface SharedImageProps<GeneratorOptions extends IProviderOptions = IProviderOptions> {
  alt?: string;
  objectFit?: "none" | "cover" | "contain";
  generatorOptions?: Partial<GeneratorOptions>;
  /**
   * Overrides the computed `sizes`. Pass it for an eager image narrower than the
   * window: the layout is the one thing the component cannot know before the
   * first paint, so without it the browser picks a file for the full window.
   */
  sizes?: string;
  /**
   * Defaults to `lazy`, which lets the browser size the image from its own
   * container with `sizes="auto"`. Pass `eager` for an image above the fold,
   * together with a `sizes` that matches its layout.
   */
  loading?: "lazy" | "eager";
}

export const isRelativeSource = (src: string): src is RelativeSource => /^\.{1,2}\//.test(src);

/**
 * Merges written props over `_micro`.
 *
 * Width and height only set the aspect ratio, so they are taken as a pair. A
 * lone written width, mixed with `_micro`'s height, would distort the box, so
 * it is ignored and `_micro`'s intrinsic pair is used instead.
 */
export function resolveImage(props: SourceProps): { src: string; width: number; height: number } {
  const micro = props._micro;
  // Untyped callers do pass an undefined `src`. That is one broken image, not a crash.
  const src = (props.src ?? micro?.src) as string;
  if (props.width !== undefined && props.height !== undefined) {
    return { src, width: props.width, height: props.height };
  }
  if (micro === undefined) {
    // Only a relative path is allowed to have no size, because the build adds it.
    // Left to render, it would be an empty box over a URL that no proxy can fetch.
    if (isRelativeSource(src)) throw new Error(notRewritten(src));
    return { src, width: props.width!, height: props.height! };
  }
  return { src, width: micro.width, height: micro.height };
}

const notRewritten = (src: string) =>
  `micro-image: the build did not read ${JSON.stringify(src)}, so <Image> has no size for it. ` +
  `Check that the micro-image plugin is in your config (in Next.js, withMicroImage() from ` +
  `"@micro-image/next/plugin"), that src is a quoted path to an avif, gif, jpg, png, tiff or ` +
  `webp file, that the element has no {...spread}, and that nothing else in the file shares the ` +
  `component's name. ` +
  `Where the plugin cannot reach, import the file with "?micro" and pass it as _micro.`;

/** The viewport, capped at the intrinsic width when the build supplied one. */
export const viewportSizes = (intrinsicWidth: number | undefined) =>
  intrinsicWidth === undefined
    ? "100vw"
    : `(max-width: ${intrinsicWidth}px) 100vw, ${intrinsicWidth}px`;

/**
 * `auto` sizes a lazy image from its own laid-out width. A browser without
 * `auto` skips the keyword and reads the fallback.
 */
export const defaultSizes = (intrinsicWidth: number | undefined) =>
  `auto, ${viewportSizes(intrinsicWidth)}`;

/** The ladder steps by 100px up to 1900px. */
export const ladderStep = 100;
const ladderCeiling = 1900;

/**
 * Widths for a wide box on a 2x screen, offered only when the source's size is known. 3840 is a
 * 1920px window at 2x. Steps of 200px cost 52 to 60 compressed bytes per image and waste about
 * 18 KB of photo, against 37 KB with steps of 400px. See
 * docs/research/2026-12-31-widths-above-1900.
 */
const wideWidths = [2000, 2200, 2400, 2600, 2800, 3000, 3200, 3400, 3600, 3840];

/** `maxHeight` in apps/cache. A taller output comes back narrower than the width asked for. */
const proxyMaxHeight = 4096;

/**
 * Candidate widths, closed by the intrinsic width when it is known. A wider
 * candidate adds no pixels, only another encode and cache entry in the proxy.
 *
 * Every wide candidate must come back as wide as it says. A browser works out the image's own
 * size from that number, so with the default `object-fit: none` a narrower file is painted
 * smaller than its box. That is why an image of unknown size stops at 1900px, and why a tall
 * one stops where the proxy's height cap would shrink it.
 *
 * Exported for `vectors.test.ts`, which pins it against the Flutter package.
 * `index.ts` does not re-export it.
 */
export const ladderWidths = (
  intrinsicWidth: number | undefined,
  intrinsicHeight?: number | undefined
) => {
  const widths: number[] = [];
  for (let width = ladderStep; width <= ladderCeiling; width += ladderStep) widths.push(width);
  if (intrinsicWidth === undefined) return widths;

  const fullWidth = intrinsicHeight
    ? Math.floor((proxyMaxHeight * intrinsicWidth) / intrinsicHeight)
    : Infinity;
  const top = Math.min(
    intrinsicWidth,
    Math.max(ladderCeiling, Math.min(fullWidth, wideWidths.at(-1)!))
  );
  return [...[...widths, ...wideWidths].filter((width) => width < top), top];
};

export const generateSrcSet = (
  intrinsicWidth: number | undefined,
  intrinsicHeight: number | undefined,
  urlForWidth: UrlForWidth
) =>
  ladderWidths(intrinsicWidth, intrinsicHeight)
    .map((width) => `${urlForWidth(width)} ${width}w`)
    .join(", ");

/** The outer element: as wide as its container, as tall as the aspect ratio makes it. */
export const frameStyle = (ratio: number) =>
  ({
    "--ratio": ratio,
    position: "relative",
    width: "100%",
    height: 0,
    paddingBottom: "calc((1 / var(--ratio)) * 100%)",
  }) as const;

/** Fills the frame. */
export const boxStyle = { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 } as const;

export const imageStyle = (objectFit: SharedImageProps["objectFit"]) =>
  ({ width: "100%", height: "100%", objectFit: objectFit || "none" }) as const;
