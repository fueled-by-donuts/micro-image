import { createMemo, createRenderEffect, createSignal, onCleanup, Show } from "solid-js";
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
import { isInServerHtml, type Rendered } from "./solid-versions";

export type { MicroImage } from "@micro-image/markup";

/**
 * Either the caller writes `src`, `width` and `height`, or the build supplies
 * them: a relative `src` becomes `_micro`, and a `?micro` import is `_micro`.
 */
export type ImageProps<GeneratorOptions extends IProviderOptions = IProviderOptions> =
  SharedImageProps<GeneratorOptions> &
    SourceProps & {
      /**
       * Goes on the outer element. That element's inline styles win over the class: `position`,
       * `width`, `height` and `padding-bottom`, which reserve the space.
       */
      class?: string;
    };

/** Solid hands a style's names to the browser as written, so they have to be CSS names. */
const css = (style: Record<string, string | number>) =>
  Object.fromEntries(
    Object.entries(style).map(([name, value]) => [
      name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`),
      value,
    ])
  );

export default function Image<GeneratorOptions extends IProviderOptions = IProviderOptions>(
  props: ImageProps<GeneratorOptions>
): Rendered {
  const config = useImageCacheConfig();
  const image = createMemo(() => resolveImage(props));
  // Only the build knows the file's real width. A written one is often the display size.
  const intrinsicWidth = () => props._micro?.width;
  const loading = () => props.loading ?? "lazy";

  /**
   * An eager image with no written `sizes` is the one case where nobody knows its width before
   * layout. In the server's HTML it gets the viewport, so that the browser starts it before any
   * JavaScript runs. One that the browser renders itself has a box to measure (ADR 0015).
   */
  const unsized = () => loading() === "eager" && props.sizes === undefined;
  const inServerHtml = isInServerHtml();
  const measured = () => unsized() && !inServerHtml && typeof ResizeObserver !== "undefined";

  /**
   * The widest box seen so far, rounded up to the ladder step. It only rises: a narrower `sizes`
   * never recovers bytes the browser has already fetched, and would only add a fetch.
   */
  const [measuredWidth, setMeasuredWidth] = createSignal(0);

  // The src that failed or loaded, not a boolean, so that a new src starts afresh.
  const [failedSrc, setFailedSrc] = createSignal<string | null>(null);
  const [loadedSrc, setLoadedSrc] = createSignal<string | null>(null);

  const urlForWidth = (blur?: number) => {
    const { provider, cacheProxyUrl, defaultGeneratorOptions } = config();
    return provider({
      url: cacheProxyUrl,
      src: image().src,
      ...defaultGeneratorOptions,
      ...props.generatorOptions,
      ...(blur === undefined ? {} : { blur }),
    });
  };
  const waiting = () => measured() && measuredWidth() === 0;
  const srcset = createMemo(() =>
    waiting() ? undefined : generateSrcSet(intrinsicWidth(), props._micro?.height, urlForWidth())
  );
  const sizes = () => {
    if (waiting()) return undefined;
    if (measured()) return `${measuredWidth()}px`;
    return props.sizes ?? (unsized() ? viewportSizes : defaultSizes)(intrinsicWidth());
  };

  /** The inline preview, off once the photo is there, or it would show through a transparent one. */
  const placeholder = () =>
    unsized() && loadedSrc() !== image().src ? props._micro?.placeholder : undefined;
  const boxWithPlaceholder = () => {
    const url = placeholder();
    if (!url) return css(boxStyle);
    return css({
      ...boxStyle,
      backgroundImage: `url("${url}")`,
      // With `w` descriptors the browser gives the image the `sizes` width as its natural width,
      // so even `none` paints it at about the box width: only `contain` letterboxes.
      backgroundSize: props.objectFit === "contain" ? "contain" : "cover",
      backgroundPosition: "center",
      backgroundRepeat: "no-repeat",
    });
  };

  /** An image in the server's HTML can load or fail before Solid listens for either. */
  const catchUp = (img: HTMLImageElement) => {
    if (!img.srcset || !img.complete) return;
    const { src } = image();
    if (img.naturalWidth > 0) queueMicrotask(() => setLoadedSrc(src));
    // An SVG without a size can report 0 too. Only a broken image refuses to decode.
    else img.decode().catch(() => setFailedSrc(src));
  };

  const measure = (img: HTMLImageElement) => {
    let frame = 0;
    const observer = new ResizeObserver(([entry]) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const width = Math.ceil(entry.contentRect.width / ladderStep) * ladderStep;
        setMeasuredWidth((widest) => Math.max(widest, width));
      });
    });
    observer.observe(img);
    onCleanup(() => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    });
  };

  const picture = () => {
    let img!: HTMLImageElement;
    const element = (
      <img
        ref={(created) => {
          img = created;
          catchUp(img);
        }}
        loading={loading()}
        fetchpriority={loading() === "eager" ? "high" : undefined}
        sizes={sizes()}
        srcset={srcset()}
        src={measured() ? undefined : urlForWidth(5)(500)}
        // until it has sources there is no picture to describe
        alt={waiting() ? "" : props.alt || ""}
        style={css(imageStyle(props.objectFit))}
        onLoad={() => setLoadedSrc(image().src)}
        onError={() => setFailedSrc(image().src)}
      />
    );
    // The first function tracks and cleans up in both versions of Solid. Only Solid 2 has a second.
    createRenderEffect(
      () => {
        if (measured()) measure(img);
      },
      () => {}
    );
    return element;
  };

  return (
    <div class={props.class} style={css(frameStyle(image().width / image().height))}>
      <div style={boxWithPlaceholder()}>
        <Show when={failedSrc() !== image().src}>{picture()}</Show>
      </div>
    </div>
  );
}
