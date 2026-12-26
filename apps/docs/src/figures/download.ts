import type { Format } from "./ladder";

/** The width a proxy URL asks for, from micro-image's proxy or from imgproxy. */
export function widthOf(url: string): number | undefined {
  const { searchParams, pathname } = new URL(url);
  const width = searchParams.get("width") ?? /\/w:(\d+)\//.exec(pathname)?.[1];
  return width ? Number(width) : undefined;
}

/**
 * The same URL with its format written out. Without one, both proxies answer from
 * the `Accept` header, so a server asking on the browser's behalf gets another file.
 */
export function withFormat(url: string, format: Format): string {
  // a build without NEXT_PUBLIC_IMAGE_PROXY_URL, such as CI's, has no address here
  if (!URL.canParse(url)) return url;
  const parsed = new URL(url);
  if (!parsed.searchParams.has("image")) {
    // imgproxy takes the format as an extension
    return /\.\w+$/.test(parsed.pathname) ? url : `${url}.${format}`;
  }
  if (!parsed.searchParams.has("format")) parsed.searchParams.set("format", format);
  return parsed.href;
}
