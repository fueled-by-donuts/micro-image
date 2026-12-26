import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  boxStyle,
  defaultSizes,
  frameStyle,
  generateSrcSet,
  imageStyle,
  ladderStep,
  resolveImage,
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
  SharedImageProps<GeneratorOptions> & SourceProps;

function Image<GeneratorOptions extends IProviderOptions = IProviderOptions>(
  props: IImageProps<GeneratorOptions>
): React.JSX.Element {
  const { cacheProxyUrl, defaultGeneratorOptions, urlBuilder } = useImageCacheConfig();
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
        src: urlBuilder({ url: cacheProxyUrl, src, format, quality, blur: 5 })(500),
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
      <div style={frameStyle(ratio) as React.CSSProperties}>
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
                  ...imageStyle(objectFit),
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
              style={imageStyle(objectFit)}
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
