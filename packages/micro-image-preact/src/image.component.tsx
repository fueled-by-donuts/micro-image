import type { JSX } from "preact";
import { useLayoutEffect, useMemo, useRef, useState } from "preact/hooks";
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
export type IImageProps<GeneratorOptions extends IProviderOptions = IProviderOptions> =
  SharedImageProps<GeneratorOptions> &
    SourceProps & {
      /**
       * Goes on the outer element. That element's inline styles win over the class: `position`,
       * `width`, `height` and `padding-bottom`, which reserve the space.
       */
      class?: string;
      /** The same as `class`. */
      className?: string;
    };

/**
 * Read on every render rather than fixed by the bundler, because a prerendered
 * site runs its browser bundle in Node to write the HTML.
 */
const onServer = () => typeof document === "undefined";

/** `@micro-image/image`, for Preact. */
function Image<GeneratorOptions extends IProviderOptions = IProviderOptions>(
  props: IImageProps<GeneratorOptions>
): JSX.Element {
  const { cacheProxyUrl, defaultGeneratorOptions, urlBuilder } = useImageCacheConfig();
  const { src, width, height } = resolveImage(props);
  const { alt, objectFit, sizes } = props;
  const className = props.class ?? props.className;
  // Compared by value below: callers write `generatorOptions` inline, so the
  // object itself is new on every render.
  const { format, quality, blur } = { ...defaultGeneratorOptions, ...props.generatorOptions };

  /** The src that failed, rather than a boolean, so that a different image gets a fresh attempt. */
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = failedSrc === src;

  // Only the build knows the source's real width. A written `width` is often the
  // display size, so capping at it would serve a blurry image.
  const intrinsicWidth = props._micro?.width;
  const intrinsicHeight = props._micro?.height;

  const loading = props.loading ?? "lazy";

  /**
   * An eager image with no written `sizes` is the one case where nobody knows the
   * slot before layout. In the server's HTML it gets the viewport, so that the
   * browser starts it before any JavaScript runs. An image the browser renders
   * itself has a box to measure by then, and takes the exact width.
   *
   * Preact does not tell a component that it is hydrating. So the first render in
   * the browser asks for no sources, which hydration does not write to the DOM,
   * and the layout effect below looks for the `srcset` that the server left there.
   *
   * An image that already had sources keeps them when it becomes unsized. Taking
   * them away to measure would blank a picture that is on the page.
   */
  const unsized = loading === "eager" && sizes === undefined;
  const [hasSources, setHasSources] = useState(() => onServer() || !unsized);
  const measured = unsized && !hasSources;

  /**
   * The `srcset` and `sizes` that the server wrote and no render has replaced yet.
   * They stay out of the vnode, because writing them again, even unchanged, can
   * make Firefox request the image a second time.
   */
  const serverSources = useRef<string | null>(null);

  const imageRef = useRef<HTMLImageElement>(null);

  /**
   * The widest box seen so far, in CSS px rounded up to the ladder step. It only
   * ever rises: a narrower `sizes` never recovers bytes already fetched.
   */
  const [measuredWidth, setMeasuredWidth] = useState<number | null>(null);

  /**
   * The src whose real image has loaded. The inline placeholder comes off then, or
   * it would show through any transparent pixels for the life of the page.
   *
   * Only an unsized image shows one, so any other load is kept in a ref: as state,
   * a page of N lazy images would render N more times as they arrive.
   */
  const lastLoadedSrc = useRef<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const placeholder = unsized && loadedSrc !== src ? props._micro?.placeholder : undefined;

  // An image in the server's HTML can load or fail before Preact listens for either.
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
    if (!measured) {
      setHasSources(true);
      return;
    }
    const img = imageRef.current;
    if (!img) return;

    // No render has given it a `srcset` yet, so the server did.
    if (measuredWidth === null && img.srcset) {
      serverSources.current = img.srcset + img.sizes;
      setHasSources(true);
      return;
    }
    // `render()` over the server's HTML leaves `src=""` behind, which is a broken image.
    if (!img.srcset) for (const name of ["src", "srcset", "sizes"]) img.removeAttribute(name);

    const raiseTo = (boxWidth: number) => {
      const rung = Math.ceil(boxWidth / ladderStep) * ladderStep;
      // an element that is not laid out yet reports 0
      if (rung <= 0) return;
      setMeasuredWidth((previous) => (previous === null ? rung : Math.max(previous, rung)));
    };

    if (typeof ResizeObserver === "undefined") {
      // measure once rather than leave the box empty
      raiseTo(img.getBoundingClientRect().width);
      return;
    }

    let frame = 0;
    const observer = new ResizeObserver(([entry]) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => raiseTo(entry.contentRect.width));
    });
    observer.observe(img);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
    // `failed` remounts the element, so the observer must follow the new node
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measured, failed]);

  const ratio = width / height;

  // Preact skips a subtree whose vnode is the one it rendered last time, so a
  // parent that re-renders with the same props costs no diff here.
  return useMemo(() => {
    const srcset = generateSrcSet(
      intrinsicWidth,
      intrinsicHeight,
      urlBuilder({ url: cacheProxyUrl, src, format, quality, blur })
    );

    let imgSources: { src?: string; srcset?: string; sizes?: string };
    if (!measured) {
      // the first paint carries a real `sizes`, so no JavaScript gates the fetch
      imgSources = {
        src: urlBuilder({ url: cacheProxyUrl, src, format, quality, blur: 5 })(500),
        srcset,
        sizes: sizes ?? (unsized ? viewportSizes : defaultSizes)(intrinsicWidth),
      };
      if (serverSources.current === srcset + imgSources.sizes) imgSources = {};
      // For good: from here on the vnode holds them, and leaving them out would remove them.
      else serverSources.current = null;
    } else if (measuredWidth === null) {
      // nothing to fetch yet; the inline placeholder, if any, fills the box
      imgSources = {};
    } else {
      imgSources = { srcset, sizes: `${measuredWidth}px` };
    }

    return (
      <div class={className} style={frameStyle(ratio)}>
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
              loading={loading}
              fetchpriority={loading === "eager" ? "high" : undefined}
              {...imgSources}
              ref={imageRef}
              onLoad={() => {
                lastLoadedSrc.current = src;
                if (unsized) setLoadedSrc(src);
              }}
              onError={(event) => {
                // Without sources, this is one that `render()` took off the server's image.
                if (event.currentTarget.srcset) setFailedSrc(src);
              }}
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
