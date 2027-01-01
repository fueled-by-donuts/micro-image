import React, { useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  boxStyle,
  defaultSizes,
  frameStyle,
  generateSrcSet,
  imageStyle,
  ladderStep,
  resolveImage,
  viewportSizes,
  type IProviderOptions,
  type SharedImageProps,
  type SourceProps,
} from "@micro-image/markup";
import { useImageCacheConfig } from "./image-cache-provider";

export type { MicroImage } from "@micro-image/markup";

/**
 * Either the caller writes `src`, `width` and `height`, or the build supplies
 * them: a relative `src` becomes `_micro`, and a `?micro` import is `_micro`.
 */
export type IImageProps<GeneratorOptions extends IProviderOptions> =
  SharedImageProps<GeneratorOptions> &
    SourceProps & {
      /**
       * Goes on the outer element. That element's inline styles win over the class: `position`,
       * `width`, `height` and `padding-bottom`, which reserve the space.
       */
      className?: string;
    };

const neverChanges = () => () => {};

/**
 * Whether this image arrived in the server's HTML. True on the server and while
 * React hydrates, false for an image the browser renders itself, such as one on
 * a page reached by a client-side navigation. The first answer is kept, because
 * React reads the browser's one as soon as hydration ends.
 */
function useInServerHtml() {
  const now = useSyncExternalStore(
    neverChanges,
    () => false,
    () => true
  );
  const [first] = useState(now);
  return first;
}

function Image<GeneratorOptions extends IProviderOptions = IProviderOptions>(
  props: IImageProps<GeneratorOptions>
): React.JSX.Element {
  const { cacheProxyUrl, defaultGeneratorOptions, urlBuilder } = useImageCacheConfig();
  const { src, width, height } = resolveImage(props);
  const { alt, className, objectFit, sizes } = props;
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
  const intrinsicHeight = props._micro?.height;

  const loading = props.loading ?? "lazy";

  /**
   * An eager image with no written `sizes` is the one case where nobody knows
   * the slot before layout. In the server's HTML it gets the viewport, so that
   * the browser starts it before any JavaScript runs. An image the browser
   * renders itself has a box to measure by then, and takes the exact width.
   */
  const unsized = loading === "eager" && sizes === undefined;
  const inServerHtml = useInServerHtml();
  const measured = unsized && !inServerHtml;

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
   * Only an unsized image shows one, so any other load is kept in a ref: as
   * state, a page of N lazy images would render N more times as they arrive.
   */
  const lastLoadedSrc = useRef<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const placeholder = unsized && loadedSrc !== src ? props._micro?.placeholder : undefined;

  // An image in the server's HTML can load or fail before React listens for either.
  useLayoutEffect(() => {
    const img = imageRef.current;
    if (!img?.srcset || !img.complete) return;
    if (img.naturalWidth > 0) lastLoadedSrc.current = src;
    // An SVG without a size can report 0 too. Only a broken image refuses to decode.
    else img.decode().catch(() => setFailedSrc(src));
    // only the image that was there on mount; the event handlers report the later ones
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // It may have loaded while it was lazy. A layout effect, so that a placeholder
  // it no longer needs comes off before the browser paints.
  useLayoutEffect(() => {
    if (unsized) setLoadedSrc(lastLoadedSrc.current);
  }, [unsized]);

  useLayoutEffect(() => {
    if (!measured) return;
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
      intrinsicHeight,
      urlBuilder({ url: cacheProxyUrl, src, format, quality, blur })
    );

    let imgSources: Pick<React.ImgHTMLAttributes<HTMLImageElement>, "src" | "srcSet" | "sizes">;
    if (!measured) {
      // the first paint carries a real `sizes`, so no JavaScript gates the fetch
      imgSources = {
        src: urlBuilder({ url: cacheProxyUrl, src, format, quality, blur: 5 })(500),
        srcSet,
        sizes: sizes ?? (unsized ? viewportSizes : defaultSizes)(intrinsicWidth),
      };
    } else if (measuredWidth === null) {
      // nothing to fetch yet; the inline placeholder, if any, fills the box
      imgSources = {};
    } else {
      imgSources = { srcSet, sizes: `${measuredWidth}px` };
    }

    return (
      <div className={className} style={frameStyle(ratio) as React.CSSProperties}>
        <div
          style={{
            ...boxStyle,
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
          {!failed && (
            <img
              // React copies it to the preload link it writes for an eager image. Without it,
              // the photo waits behind the page's scripts.
              fetchPriority={loading === "eager" ? "high" : undefined}
              {...imgSources}
              ref={imageRef}
              loading={loading}
              onLoad={() => {
                lastLoadedSrc.current = src;
                if (unsized) setLoadedSrc(src);
              }}
              onError={() => setFailedSrc(src)}
              style={imageStyle(objectFit)}
              // until it has sources there is no picture to describe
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
    className,
    failed,
    format,
    intrinsicHeight,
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
    unsized,
    urlBuilder,
  ]);
}

Image.displayName = "Image";

export default Image;
