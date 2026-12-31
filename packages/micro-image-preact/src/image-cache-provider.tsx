import { createContext, type ComponentChildren } from "preact";
import { useContext, useMemo } from "preact/hooks";
import { defaultConfig, resolveProvider, type ImageCacheConfig } from "@micro-image/markup";

const ImageCacheContext = createContext<ImageCacheConfig>(defaultConfig);

type ImageCacheProviderProps = Partial<ImageCacheConfig> & {
  children?: ComponentChildren;
};

export function ImageCacheProvider(config: ImageCacheProviderProps) {
  const provider = resolveProvider(config.provider, "@micro-image/preact");
  const cacheProxyUrl = config.cacheProxyUrl || defaultConfig.cacheProxyUrl;
  const { format, quality, blur } = config.defaultGeneratorOptions ?? {};

  // A new value re-renders every image below, so it changes only when an option
  // does, not when the parent re-renders or writes the options inline.
  const value = useMemo(
    () => ({ provider, cacheProxyUrl, defaultGeneratorOptions: { format, quality, blur } }),
    [provider, cacheProxyUrl, format, quality, blur]
  );

  return <ImageCacheContext.Provider value={value}>{config.children}</ImageCacheContext.Provider>;
}

export function useImageCacheConfig() {
  const config = useContext(ImageCacheContext);
  return { ...config, urlBuilder: config.provider };
}
