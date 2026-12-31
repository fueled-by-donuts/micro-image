import { createContext, createMemo, useContext } from "solid-js";
import { defaultConfig, resolveProvider, type ImageCacheConfig } from "@micro-image/markup";
import { providerOf, type Rendered } from "./solid-versions";

const ImageCacheContext = createContext<() => ImageCacheConfig>(() => defaultConfig);
const Provider = providerOf(ImageCacheContext);

export type ImageCacheProviderProps = Partial<ImageCacheConfig> & {
  children?: Rendered;
};

/** Names the proxy for every `<Image>` below it. */
export function ImageCacheProvider(props: ImageCacheProviderProps): Rendered {
  const config = createMemo(() => ({
    provider: resolveProvider(props.provider, "@micro-image/solid"),
    // An unset environment variable passes undefined or "", which must not hide the default.
    cacheProxyUrl: props.cacheProxyUrl || defaultConfig.cacheProxyUrl,
    defaultGeneratorOptions: props.defaultGeneratorOptions,
  }));
  return <Provider value={config}>{props.children}</Provider>;
}

export const useImageCacheConfig = () => useContext(ImageCacheContext);
