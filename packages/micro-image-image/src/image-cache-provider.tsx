import React from "react";
import {
  generateUrl as generateUrlMicroImage,
  urlBuilder as urlBuilderMicroImage,
} from "./providers/micro-image";
import { generateUrl as generateUrlIpx, urlBuilder as urlBuilderIpx } from "./providers/ipx";
import {
  generateUrl as generateUrlImgProxy,
  urlBuilder as urlBuilderImgProxy,
} from "./providers/imgproxy";
import { IProviderOptions } from "./providers/base";

export const defaultConfig: IImageCacheProviderConfig = {
  provider: "micro-image",
  cacheProxyUrl: "http://localhost:4000/cache",
};

// TODO: maybe support cloudinary, imgix, anything else?
type SupportedProviders = "micro-image" | "ipx" | "imgproxy";

export interface IImageCacheProviderConfig<
  GeneratorOptions extends IProviderOptions = IProviderOptions,
> {
  provider: SupportedProviders;
  cacheProxyUrl: string;
  defaultGeneratorOptions?: Partial<GeneratorOptions>;
}

const ImageCacheContext = React.createContext<IImageCacheProviderConfig | null>(null);

type ImageCacheProviderProps = Partial<IImageCacheProviderConfig> & {
  children: React.ReactNode;
};

export function ImageCacheProvider(config: ImageCacheProviderProps) {
  const provider = config.provider || defaultConfig.provider;
  const cacheProxyUrl = config.cacheProxyUrl || defaultConfig.cacheProxyUrl;
  const { format, quality, blur } = config.defaultGeneratorOptions ?? {};

  // A new value re-renders every image below, so it changes only when an option
  // does, not when the parent re-renders or writes the options inline.
  const value = React.useMemo(
    () => ({ provider, cacheProxyUrl, defaultGeneratorOptions: { format, quality, blur } }),
    [provider, cacheProxyUrl, format, quality, blur]
  );

  return <ImageCacheContext.Provider value={value}>{config.children}</ImageCacheContext.Provider>;
}

function getUrlFunctions(provider: SupportedProviders) {
  switch (provider) {
    case "ipx":
      return { generateUrl: generateUrlIpx, urlBuilder: urlBuilderIpx };
    case "imgproxy":
      return { generateUrl: generateUrlImgProxy, urlBuilder: urlBuilderImgProxy };
    case "micro-image":
    default:
      return { generateUrl: generateUrlMicroImage, urlBuilder: urlBuilderMicroImage };
  }
}

export function useImageCacheConfig() {
  const config = React.useContext(ImageCacheContext) ?? defaultConfig;

  return { ...config, ...getUrlFunctions(config.provider) };
}
