import type { IProviderOptions, UrlForWidth } from "./providers/base";
import { urlBuilder as microImage } from "./providers/micro-image";

/** Builds the URLs of one image. A caller picks one by importing it, so no other reaches the bundle. */
export type Provider = (options: IProviderOptions) => UrlForWidth;

/** Where variants come from. React reads it from context, Astro from its integration's options. */
export interface ImageCacheConfig<GeneratorOptions extends IProviderOptions = IProviderOptions> {
  provider: Provider;
  cacheProxyUrl: string;
  defaultGeneratorOptions?: Partial<GeneratorOptions>;
}

export const defaultConfig: ImageCacheConfig = {
  provider: microImage,
  cacheProxyUrl: "http://localhost:4000/cache",
};

/**
 * The provider to use, or the default for an unset one. An untyped caller may still pass a
 * name, and calling that would only say "provider is not a function".
 */
export function resolveProvider(provider: Provider | undefined, from: string): Provider {
  const chosen: unknown = provider || defaultConfig.provider;
  if (typeof chosen === "function") return chosen as Provider;
  throw new Error(
    `micro-image: provider is ${JSON.stringify(chosen)}, but it takes a function. Import ` +
      `microImage, ipx or imgproxy from "${from}/providers" and pass that.`
  );
}
