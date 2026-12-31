import React from "react";
import {
  defaultConfig,
  type ImageCacheConfig as IImageCacheProviderConfig,
} from "@micro-image/markup";

export { defaultConfig };

const ImageCacheContext = React.createContext<IImageCacheProviderConfig | null>(null);

type ImageCacheProviderProps = Partial<IImageCacheProviderConfig> & {
  children: React.ReactNode;
};

export function ImageCacheProvider(config: ImageCacheProviderProps) {
  const provider = config.provider || defaultConfig.provider;
  // Untyped callers still pass a name, as this package once took. Calling it would only say
  // "provider is not a function".
  if (typeof provider !== "function") throw new Error(notAFunction(provider));
  const cacheProxyUrl = config.cacheProxyUrl || defaultConfig.cacheProxyUrl;
  const { format, quality, blur } = config.defaultGeneratorOptions ?? {};

  // A new value re-renders every image below, so it changes only when an option
  // does, not when the parent re-renders or writes the options inline. An imported
  // provider is the same function every time. One written inline is not.
  const value = React.useMemo(
    () => ({ provider, cacheProxyUrl, defaultGeneratorOptions: { format, quality, blur } }),
    [provider, cacheProxyUrl, format, quality, blur]
  );

  return <ImageCacheContext.Provider value={value}>{config.children}</ImageCacheContext.Provider>;
}

export function useImageCacheConfig() {
  const config = React.useContext(ImageCacheContext) ?? defaultConfig;

  return { ...config, urlBuilder: config.provider };
}

const notAFunction = (provider: unknown) =>
  `micro-image: provider is ${JSON.stringify(provider)}, but it takes a function. Import ` +
  `microImage, ipx or imgproxy from "@micro-image/image/providers" (or from "/providers" of the ` +
  `micro-image package you installed) and pass it, like provider={ipx}.`;
