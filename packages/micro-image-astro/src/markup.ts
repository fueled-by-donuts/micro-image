import {
  boxStyle,
  defaultSizes,
  frameStyle,
  generateSrcSet,
  imageStyle,
  lookUpImage,
  needsLookup,
  resolveImage,
  sizeImage,
  viewportSizes,
  type ImageCacheConfig,
  type ServerSourceProps,
  type SharedImageProps,
  type SourceProps,
} from "@micro-image/markup";

export type { ImageCacheConfig, MicroImage } from "@micro-image/markup";

export type ImageProps = SharedImageProps &
  ServerSourceProps & {
    /**
     * Goes on the outer element. That element's inline styles win over the class: `position`,
     * `width`, `height` and `padding-bottom`, which reserve the space.
     */
    class?: string | null;
  };

/** What `Image.astro` reads from the integration's options. */
export interface ComponentConfig extends ImageCacheConfig {
  lookupTimeout?: number;
  /** What `provider` is called. Comparing the function would put micro-image's in every bundle. */
  providerName: string;
}

/** Asks the proxy for the size of a URL written without one. Astro renders on a server only. */
export async function sizeProps(props: ImageProps, config: ComponentConfig, prerender = false) {
  if (needsLookup(props) && config.providerName !== "microImage") {
    throw new Error(
      `micro-image: <Image src=${JSON.stringify(props.src)}> has no width and height, and ` +
        `${config.providerName} cannot look them up. Pass both. Only their ratio matters.`
    );
  }
  return sizeImage(props, (src) =>
    lookUpImage(src, {
      cacheProxyUrl: config.cacheProxyUrl,
      timeout: config.lookupTimeout,
      prerender,
    })
  );
}

/**
 * The caller's class, for the outer element. Astro passes the attribute that its scoped styles
 * look for as a prop, and the class needs it to match a page's own `<style>`.
 */
export function frameAttributes(props: ImageProps) {
  if (!props.class) return {};
  const scope = Object.entries(props).filter(([name]) => name.startsWith("data-astro-cid-"));
  return { class: props.class, ...Object.fromEntries(scope) };
}

/** The attributes `Image.astro` writes. The page may ship no JavaScript, so nothing here waits for any. */
export function imageMarkup(props: SharedImageProps & SourceProps, config: ImageCacheConfig) {
  const { src, width, height } = resolveImage(props);
  const { alt, objectFit, sizes, loading = "lazy" } = props;
  const options = {
    url: config.cacheProxyUrl,
    src,
    ...config.defaultGeneratorOptions,
    ...props.generatorOptions,
  };
  const urlForWidth = config.provider(options);
  // A written width is often the display size, so only the build's caps the ladder.
  const intrinsicWidth = props._micro?.width;

  return {
    frame: frameStyle(width / height),
    box: boxStyle,
    image: {
      src: config.provider({ ...options, blur: 5 })(500),
      srcset: generateSrcSet(intrinsicWidth, props._micro?.height, urlForWidth),
      // Nobody knows the width of an eager image's box yet, so it gets the viewport,
      // capped at the image's own width.
      sizes: sizes ?? (loading === "lazy" ? defaultSizes : viewportSizes)(intrinsicWidth),
      loading,
      fetchpriority: loading === "eager" ? ("high" as const) : undefined,
      alt: alt || "",
      style: imageStyle(objectFit),
    },
  };
}
