import MicroImage from "@micro-image/image";
import {
  defaultConfig,
  lookUpImage,
  needsLookup,
  sizeImage,
  type ServerSourceProps,
  type SharedImageProps,
} from "@micro-image/markup";
import { unstable_rethrow } from "next/navigation";
import { cache, createElement, type ReactElement } from "react";

export type ImageProps = SharedImageProps &
  ServerSourceProps & {
    /**
     * Goes on the outer element. That element's inline styles win over the class: `position`,
     * `width`, `height` and `padding-bottom`, which reserve the space.
     */
    className?: string;
  };

/**
 * Seconds Next keeps an answer. A static page is rendered again after the same time, which
 * is how a page built while the proxy was down gets its sizes.
 */
const revalidate = 24 * 60 * 60;

/** Once per image and page, however often the image is on it. */
const lookUp = cache((cacheProxyUrl: string, src: string) =>
  lookUpImage(src, {
    cacheProxyUrl,
    timeout: Number(process.env.MICRO_IMAGE_LOOKUP_TIMEOUT) || undefined,
    prerender: process.env.NEXT_PHASE === "phase-production-build",
    // Next's own cache. It keeps only a 200, so a failed lookup is tried again.
    init: { next: { revalidate } } as RequestInit,
  })
);

/** `withMicroImage` sets the variable. */
function proxyUrl() {
  const url = process.env.MICRO_IMAGE_PROXY_URL;
  if (url) return url;
  if (process.env.NODE_ENV === "development") return defaultConfig.cacheProxyUrl;
  throw new Error(
    "micro-image: an <Image> has no width and height, and there is no proxy to ask for them. " +
      "Pass `cacheProxyUrl` to withMicroImage in your Next.js config, e.g. " +
      '{ cacheProxyUrl: "https://images.example.com/cache" }. Only the micro-image proxy can ' +
      "look a size up. With ipx or imgproxy, pass width and height."
  );
}

/**
 * `<Image>` for server components. A URL needs no `width` and `height`: the server asks
 * the proxy for them before it sends the HTML. Everything else is `@micro-image/next`.
 */
export default async function Image(props: ImageProps): Promise<ReactElement> {
  if (!needsLookup(props)) return createElement(MicroImage, props as SizedProps);
  const url = proxyUrl();
  // Next stops a render by throwing, and that is not a failed lookup.
  const sized = await sizeImage(props, (src) => lookUp(url, src), unstable_rethrow);
  return createElement(MicroImage, sized);
}

type SizedProps = Parameters<typeof MicroImage>[0];
