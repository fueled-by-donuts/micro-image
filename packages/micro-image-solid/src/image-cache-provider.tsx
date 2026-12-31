import { createContext, createMemo, useContext } from "solid-js";
import { defaultConfig, type ImageCacheConfig } from "@micro-image/markup";
import { providerOf, type Rendered } from "./solid-versions";

const ImageCacheContext = createContext<() => ImageCacheConfig>(() => defaultConfig);
const Provider = providerOf(ImageCacheContext);

// TODO: take `provider` as a function from `/providers`, once ADR 0011's change is on main.
export type ImageCacheProviderProps = Partial<Omit<ImageCacheConfig, "provider">> & {
  children?: Rendered;
};

/** Names the proxy for every `<Image>` below it. */
export function ImageCacheProvider(props: ImageCacheProviderProps): Rendered {
  const config = createMemo(() => ({
    provider: defaultConfig.provider,
    // An unset environment variable passes undefined or "", which must not hide the default.
    cacheProxyUrl: props.cacheProxyUrl || defaultConfig.cacheProxyUrl,
    defaultGeneratorOptions: props.defaultGeneratorOptions,
  }));
  return <Provider value={config}>{props.children}</Provider>;
}

export const useImageCacheConfig = () => useContext(ImageCacheContext);
