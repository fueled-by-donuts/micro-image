import { components } from "../figures/benchmark";

/** The page a figure loads for real, once for each component. */
export type Component = (typeof components)[number];

export const isComponent = (value: unknown): value is Component =>
  components.some((name) => name === value);

/** The width each version of the page is laid out at, and its height, in CSS px. */
export const livePages = {
  Laptop: { width: 1280, height: 1660 },
  Phone: { width: 375, height: 960 },
} as const;

export type LiveScreen = keyof typeof livePages;

/** One photo in the header, one in the article, four in a grid and six thumbnails. */
export const livePhotos = 12;

/** Where the photos come from: this site's own next/image server and the micro-image proxy. */
export const servers = {
  next: "/_next/image?",
  proxy: `${process.env.NEXT_PUBLIC_IMAGE_PROXY_URL}?`,
};

/**
 * Adds `run` to the address of every photo. Both servers ignore it and send the file
 * they have cached, but the browser has never seen that address and has to download it.
 */
export const addRun = (html: string, run: string) =>
  html
    .replaceAll(servers.next, `${servers.next}run=${run}&amp;`)
    .replaceAll(servers.proxy, `${servers.proxy}run=${run}&amp;`);

/** The address of a photo on the proxy, without `run`. */
export function withoutRun(url: string): string {
  const parsed = new URL(url);
  parsed.searchParams.delete("run");
  return parsed.href;
}
