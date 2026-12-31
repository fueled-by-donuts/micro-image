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

/** The ladder steps by 100px and stops here, whatever the source width. */
export const ladderStep = 100;
const ladderCeiling = 1900;

/**
 * Candidate widths, closed by the intrinsic width when it is known. A wider
 * candidate adds no pixels, only another encode and cache entry in the proxy.
 *
 * Exported for `vectors.test.ts`, which pins it against the Flutter package.
 * `index.ts` does not re-export it.
 */
export const ladderWidths = (intrinsicWidth: number | undefined) => {
  const top = Math.min(intrinsicWidth ?? ladderCeiling, ladderCeiling);
  const widths: number[] = [];
  for (let width = ladderStep; width < top; width += ladderStep) widths.push(width);
  widths.push(top);
  return widths;
};

export const generateSrcSet = (intrinsicWidth: number | undefined, urlForWidth: UrlForWidth) =>
  ladderWidths(intrinsicWidth)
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
