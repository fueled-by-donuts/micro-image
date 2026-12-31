// Rendered twice: by Solid's server build in `server-html.ts`, and by the tests that take it over.
import Image, { ImageCacheProvider } from "./index";

export const PROXY = "https://images.example/cache";
export const HERO = "https://example.com/hero.jpg";
export const PLACEHOLDER = "data:image/webp;base64,AAAA";
const micro = { src: HERO, width: 850, height: 425, placeholder: PLACEHOLDER };

export const pages = {
  eager: () => (
    <ImageCacheProvider cacheProxyUrl={PROXY} defaultGeneratorOptions={{ quality: 60 }}>
      <Image _micro={micro} alt="a hero" loading="eager" objectFit="cover" />
    </ImageCacheProvider>
  ),
  lazy: () => <Image _micro={micro} />,
};
export type PageName = keyof typeof pages;
