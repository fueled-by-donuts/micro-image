import type { ImageCacheProviderProps, ImageProps } from "./markup";

export const _micro = {
  src: "https://site.example/hero.jpg",
  width: 1200,
  height: 600,
  placeholder: "data:image/webp;base64,AAAA",
};

/** The props of `test-page.svelte`, for one image above the fold with no `sizes`. */
export const eagerImage: { provider: ImageCacheProviderProps; image: ImageProps } = {
  provider: { cacheProxyUrl: "https://i.example/cache" },
  image: { _micro, alt: "Hero", loading: "eager" },
};
