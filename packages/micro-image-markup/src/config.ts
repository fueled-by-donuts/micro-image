import type { IProviderOptions, UrlForWidth } from "./providers/base";
import { urlBuilder as urlBuilderImgProxy } from "./providers/imgproxy";
import { urlBuilder as urlBuilderIpx } from "./providers/ipx";
import { urlBuilder as urlBuilderMicroImage } from "./providers/micro-image";

// TODO: maybe support cloudinary, imgix, anything else?
export type ProviderName = "micro-image" | "ipx" | "imgproxy";

/** Where variants come from. React reads it from context, Astro from its integration's options. */
export interface ImageCacheConfig<GeneratorOptions extends IProviderOptions = IProviderOptions> {
  provider: ProviderName;
  cacheProxyUrl: string;
  defaultGeneratorOptions?: Partial<GeneratorOptions>;
}

export const defaultConfig: ImageCacheConfig = {
  provider: "micro-image",
  cacheProxyUrl: "http://localhost:4000/cache",
};

export function getUrlBuilder(provider: ProviderName): (options: IProviderOptions) => UrlForWidth {
  switch (provider) {
    case "ipx":
      return urlBuilderIpx;
    case "imgproxy":
      return urlBuilderImgProxy;
    case "micro-image":
    default:
      return urlBuilderMicroImage;
  }
}
