import {
  defaultConfig,
  defaultSizes,
  generateSrcSet,
  ladderStep,
  resolveImage,
  resolveProvider,
  viewportSizes,
  type ImageCacheConfig,
  type SharedImageProps,
  type SourceProps,
} from "@micro-image/markup";
import { getContext, setContext, type Snippet } from "svelte";
import type { ClassValue } from "svelte/elements";

export { boxStyle, frameStyle, imageStyle, resolveImage } from "@micro-image/markup";
export type { MicroImage } from "@micro-image/markup";

/**
 * Either the caller writes `src`, `width` and `height`, or the build supplies
 * them: a relative `src` becomes `_micro`, and a `?micro` import is `_micro`.
 */
export type ImageProps = SharedImageProps &
  SourceProps & {
    /**
     * Goes on the outer element. That element's inline styles win over the class: `position`,
     * `width`, `height` and `padding-bottom`, which reserve the space.
     */
    class?: ClassValue;
  };

export type ImageCacheProviderProps = Partial<ImageCacheConfig> & { children?: Snippet };

/** An unset environment variable passes undefined, which must not hide the default. */
export const resolveConfig = (config: Partial<ImageCacheConfig>): ImageCacheConfig => ({
  provider: resolveProvider(config.provider, "@micro-image/svelte"),
  cacheProxyUrl: config.cacheProxyUrl || defaultConfig.cacheProxyUrl,
  defaultGeneratorOptions: config.defaultGeneratorOptions,
});

/** A string, so that two copies of this module on one page still share it. */
const contextKey = "@micro-image/svelte";
/** A function, so that an image follows a provider whose props change. */
type ReadConfig = () => ImageCacheConfig;

export const setConfig = (read: ReadConfig) => setContext(contextKey, read);
export const getConfig = (): ReadConfig => getContext(contextKey) ?? (() => defaultConfig);

/**
 * Whether the server rendered this component. Svelte hands a component the id the
 * server gave it while it hydrates, and one like `c12` when the browser renders it.
 * An id in any other form reads as the server's, which ships `sizes` without measuring.
 */
export const isInServerHtml = (id: string) => !/^c\d+$/.test(id);

/**
 * What the browser picks a file from. `measuredWidth` is for an image that
 * measures its box: 0 until it has, and then there is nothing to fetch yet.
 */
export function imageSources(
  props: ImageProps,
  config: ImageCacheConfig,
  measuredWidth: number | undefined
): { src?: string; srcset?: string; sizes?: string } {
  if (measuredWidth === 0) return {};

  const { format, quality, blur } = {
    ...config.defaultGeneratorOptions,
    ...props.generatorOptions,
  };
  const { src } = resolveImage(props);
  const options = { url: config.cacheProxyUrl, src, format, quality, blur };
  const urlBuilder = config.provider;
  // A written width is often the display size, so only the build's caps the ladder.
  const intrinsicWidth = props._micro?.width;
  const srcset = generateSrcSet(intrinsicWidth, props._micro?.height, urlBuilder(options));
  if (measuredWidth !== undefined) return { srcset, sizes: `${measuredWidth}px` };

  return {
    src: urlBuilder({ ...options, blur: 5 })(500),
    srcset,
    sizes:
      props.sizes ?? (props.loading === "eager" ? viewportSizes : defaultSizes)(intrinsicWidth),
  };
}

/** Reports the width of an element's box in CSS px, rounded up to the ladder step. */
export function observeWidth(element: Element, report: (width: number) => void): () => void {
  const reportStep = (width: number) => {
    // An element that is not laid out yet reports 0.
    if (width > 0) report(Math.ceil(width / ladderStep) * ladderStep);
  };

  if (typeof ResizeObserver === "undefined") {
    // Measure once rather than leave the box empty.
    reportStep(element.getBoundingClientRect().width);
    return () => {};
  }

  let frame = 0;
  const observer = new ResizeObserver(([entry]) => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => reportStep(entry.contentRect.width));
  });
  observer.observe(element);
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
  };
}

/** Paints the inline placeholder behind an image that has not loaded. */
export const placeholderStyle = (
  placeholder: string,
  objectFit: SharedImageProps["objectFit"]
) => ({
  backgroundImage: `url("${placeholder}")`,
  // With `w` descriptors the browser gives the image the `sizes` width as its
  // natural width, so even `none` paints it at about the box width: only
  // `contain` letterboxes.
  backgroundSize: objectFit === "contain" ? "contain" : "cover",
  backgroundPosition: "center",
  backgroundRepeat: "no-repeat",
});

/** The shared styles as an attribute. Svelte's `style` takes only a string. */
export const cssText = (...styles: (Record<string, string | number> | undefined | "")[]) =>
  Object.entries(Object.assign({}, ...styles) as Record<string, string | number>)
    .map(([name, value]) => `${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}: ${value};`)
    .join(" ");
