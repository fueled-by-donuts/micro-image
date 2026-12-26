import React from "react";
import {
  defaultConfig,
  getUrlBuilder,
  type ImageCacheConfig as IImageCacheProviderConfig,
} from "@micro-image/markup";

export { defaultConfig };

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

export function useImageCacheConfig() {
  const config = React.useContext(ImageCacheContext) ?? defaultConfig;

  return { ...config, urlBuilder: getUrlBuilder(config.provider) };
}
