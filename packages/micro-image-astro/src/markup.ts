import {
  boxStyle,
  defaultSizes,
  frameStyle,
  generateSrcSet,
  getUrlBuilder,
  imageStyle,
  resolveImage,
  viewportSizes,
  type ImageCacheConfig,
  type SharedImageProps,
  type SourceProps,
} from "@micro-image/markup";

export type { ImageCacheConfig, MicroImage } from "@micro-image/markup";

export type ImageProps = SharedImageProps & SourceProps;

/** The attributes `Image.astro` writes. The page may ship no JavaScript, so nothing here waits for any. */
export function imageMarkup(props: ImageProps, config: ImageCacheConfig) {
  const { src, width, height } = resolveImage(props);
  const { alt, objectFit, sizes, loading = "lazy" } = props;
  const options = {
    url: config.cacheProxyUrl,
    src,
    ...config.defaultGeneratorOptions,
    ...props.generatorOptions,
  };
  const urlForWidth = getUrlBuilder(config.provider)(options);
  // A written width is often the display size, so only the build's caps the ladder.
  const intrinsicWidth = props._micro?.width;

  return {
    frame: frameStyle(width / height),
    box: boxStyle,
    image: {
      src: getUrlBuilder(config.provider)({ ...options, blur: 5 })(500),
      srcset: generateSrcSet(intrinsicWidth, urlForWidth),
      // React measures an eager image that has no `sizes`. Here nothing will, so it
      // gets the viewport, capped at the image's own width.
      sizes: sizes ?? (loading === "lazy" ? defaultSizes : viewportSizes)(intrinsicWidth),
      loading,
      alt: alt || "",
      style: imageStyle(objectFit),
    },
  };
}
