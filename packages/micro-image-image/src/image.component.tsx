import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useImageCacheConfig } from "./image-cache-provider";
import { IProviderOptions, UrlForWidth } from "./providers/base";

/**
 * `auto` sizes a lazy image from its own laid-out width. A browser without
 * `auto` skips the keyword and reads the fallback: the viewport, capped at the
 * intrinsic width when the build supplied one.
 */
const defaultSizes = (intrinsicWidth: number | undefined) =>
  intrinsicWidth === undefined
    ? "auto, 100vw"
    : `auto, (max-width: ${intrinsicWidth}px) 100vw, ${intrinsicWidth}px`;

/** The ladder steps by 100px and stops here, whatever the source width. */
const ladderStep = 100;
const ladderCeiling = 1900;

/**
 * Candidate widths, closed by the intrinsic width when it is known. A wider
 * candidate adds no pixels, only another encode and cache entry in the proxy.
 */
const ladderWidths = (intrinsicWidth: number | undefined) => {
  const top = Math.min(intrinsicWidth ?? ladderCeiling, ladderCeiling);
  const widths: number[] = [];
  for (let width = ladderStep; width < top; width += ladderStep) widths.push(width);
  widths.push(top);
  return widths;
};

const generateSrcSet = (intrinsicWidth: number | undefined, urlForWidth: UrlForWidth) =>
  ladderWidths(intrinsicWidth)
    .map((width) => `${urlForWidth(width)} ${width}w`)
    .join(", ");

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
  /** Inline LQIP, painted behind an eager image while its box is measured. */
  placeholder?: string;
}

/**
 * Either the caller writes `src`, `width` and `height`, or `_micro` supplies
 * them. With `_micro`, any of the three can still be written, and the written
 * value wins.
 */
export type IImageProps<GeneratorOptions extends IProviderOptions> = {
  alt?: string;
  objectFit?: "none" | "cover" | "contain";
  generatorOptions?: Partial<GeneratorOptions>;
  /**
   * Overrides the computed `sizes`. Pass it for an eager image: the layout is
   * the one thing the component cannot know before the first paint.
   */
  sizes?: string;
  /**
   * Defaults to `lazy`, which lets the browser size the image from its own
   * container with `sizes="auto"`. Pass `eager` for an image above the fold,
   * together with a `sizes` that matches its layout.
   */
  loading?: "lazy" | "eager";
} & (
  | { src: string; width: number; height: number; _micro?: undefined }
  | { _micro: MicroImage; src?: string; width?: number; height?: number }
);

/**
 * Merges written props over `_micro`.
 *
 * Width and height only set the aspect ratio, so they are taken as a pair. A
 * lone written width, mixed with `_micro`'s height, would distort the box, so
 * it is ignored and `_micro`'s intrinsic pair is used instead.
 */
function resolveImage<GeneratorOptions extends IProviderOptions>(
  props: IImageProps<GeneratorOptions>
): { src: string; width: number; height: number } {
  const micro = props._micro;
  if (micro === undefined) {
    return { src: props.src, width: props.width, height: props.height };
  }

  const src = props.src ?? micro.src;
  if (props.width !== undefined && props.height !== undefined) {
    return { src, width: props.width, height: props.height };
  }
  return { src, width: micro.width, height: micro.height };
}

function Image<GeneratorOptions extends IProviderOptions = IProviderOptions>(
  props: IImageProps<GeneratorOptions>
): React.JSX.Element {
  const { cacheProxyUrl, defaultGeneratorOptions, generateUrl, urlBuilder } = useImageCacheConfig();
  const { src, width, height } = resolveImage(props);
  const { alt, objectFit, sizes } = props;
  // Compared by value below: callers write `generatorOptions` inline, so the
  // object itself is new on every render.
  const { format, quality, blur } = { ...defaultGeneratorOptions, ...props.generatorOptions };

  /**
   * The src that failed to load, rather than a boolean.
   *
   * Comparing it against the current src is what makes recovery automatic: a
   * caller pointing the component at a different image gets a fresh attempt,
   * where a boolean would have latched and rendered nothing forever.
   */
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = failedSrc === src;

  /**
   * Only the build knows the source's real width. A written `width` sets the
   * aspect ratio and is often the display size (`width={183}` on a 5272px
   * photo), so capping at it would serve a blurry image.
   */
  const intrinsicWidth = props._micro?.width;

  const loading = props.loading ?? "lazy";

  /**
   * An eager image with no written `sizes` is the one case where nobody knows
   * the slot before layout. Rather than guess the viewport, it waits for its
   * box to be measured, and ships no srcset until then.
   */
  const measured = loading === "eager" && sizes === undefined;

  const imageRef = useRef<HTMLImageElement | null>(null);

  /**
   * The widest box seen so far, in CSS px rounded up to the ladder step. It
   * only ever rises: a narrower `sizes` never recovers bytes the browser has
   * already fetched, and would only add a fetch.
   */
  const [measuredWidth, setMeasuredWidth] = useState<number | null>(null);

  /**
   * The src whose real image has loaded. The inline placeholder comes off then,
   * or it would show through any transparent pixels for the life of the page.
   *
   * Only a measured image shows one, so any other load is kept in a ref: as
   * state, a page of N lazy images would render N more times as they arrive.
   */
  const lastLoadedSrc = useRef<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const placeholder = measured && loadedSrc !== src ? props._micro?.placeholder : undefined;

  useLayoutEffect(() => {
    if (!measured) return;
    // It may have loaded while it was lazy. A layout effect, so that a placeholder
    // it no longer needs comes off before the browser paints.
    setLoadedSrc(lastLoadedSrc.current);
    const img = imageRef.current;
    if (!img) return;

    const raiseTo = (width: number) => {
      const boxWidth = Math.ceil(width / ladderStep) * ladderStep;
      // an element that is not laid out yet reports 0
      if (boxWidth <= 0) return;
      setMeasuredWidth((previous) => (previous === null ? boxWidth : Math.max(previous, boxWidth)));
    };

    if (typeof ResizeObserver === "undefined") {
      // measure once rather than leave the box empty
      raiseTo(img.getBoundingClientRect().width);
      return;
    }

    let frame = 0;
    const observer = new ResizeObserver(([entry]: ResizeObserverEntry[]) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => raiseTo(entry.contentRect.width));
    });
    observer.observe(img);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
    // `failed` remounts the element, so the observer must follow the new node
  }, [measured, failed]);

  const ratio = width / height;

  // React skips a subtree whose element is the one it rendered last time, so a
  // parent that re-renders with the same props costs no diff here.
  return useMemo(() => {
    const srcSet = generateSrcSet(
      intrinsicWidth,
      urlBuilder({ url: cacheProxyUrl, src, format, quality, blur })
    );

    let imgSources: Pick<React.ImgHTMLAttributes<HTMLImageElement>, "src" | "srcSet" | "sizes">;
    if (!measured) {
      // the first paint carries a real `sizes`, so no JavaScript gates the fetch
      imgSources = {
        src: generateUrl({ url: cacheProxyUrl, src, format, quality, width: 500, blur: 5 }),
        srcSet,
        sizes: sizes ?? defaultSizes(intrinsicWidth),
      };
    } else if (measuredWidth === null) {
      // nothing to fetch yet; the inline placeholder, if any, fills the box
      imgSources = {};
    } else {
      imgSources = { srcSet, sizes: `${measuredWidth}px` };
    }

    return (
      <div
        style={
          {
            "--ratio": ratio,
            position: "relative",
            width: "100%",
            height: 0,
            paddingBottom: "calc((1 / var(--ratio)) * 100%)",
          } as React.CSSProperties
        }
      >
        <div
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            ...(placeholder
              ? {
                  backgroundImage: `url("${placeholder}")`,
                  // With `w` descriptors the browser gives the image the `sizes`
                  // width as its natural width, so even `none` paints it at about
                  // the box width: only `contain` letterboxes.
                  backgroundSize: objectFit === "contain" ? "contain" : "cover",
                  backgroundPosition: "center",
                  backgroundRepeat: "no-repeat",
                }
              : {}),
          }}
        >
          {measured && !failed && (
            // Without JavaScript nothing measures the box, so this copy carries
            // the viewport fallback. With scripting on, a browser never parses a
            // noscript's content, so it costs no fetch.
            <noscript>
              <img
                srcSet={srcSet}
                sizes={defaultSizes(intrinsicWidth)}
                style={{
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  objectFit: objectFit || "none",
                }}
                alt={alt || ""}
              />
            </noscript>
          )}
          {!failed && (
            <img
              {...imgSources}
              ref={imageRef}
              loading={loading}
              onLoad={() => {
                lastLoadedSrc.current = src;
                if (measured) setLoadedSrc(src);
              }}
              onError={() => setFailedSrc(src)}
              style={{
                width: "100%",
                height: "100%",
                objectFit: objectFit || "none",
              }}
              // until it has sources, the noscript copy is the image a no-JS reader meets
              alt={measured && measuredWidth === null ? "" : alt || ""}
            />
          )}
        </div>
      </div>
    );
  }, [
    alt,
    blur,
    cacheProxyUrl,
    failed,
    format,
    generateUrl,
    intrinsicWidth,
    loading,
    measured,
    measuredWidth,
    objectFit,
    placeholder,
    quality,
    ratio,
    sizes,
    src,
    urlBuilder,
  ]);
}

Image.displayName = "Image";

export default Image;
