import { IProviderOptions, UrlForWidth } from "./base";

// micro-image implementation
export interface MicroImageOptions extends IProviderOptions {}

/** An absent option is left out of the URL; `null`, from untyped callers, reads as empty. */
const param = (name: string, value: number | string | null | undefined) =>
  value === undefined ? "" : `&${name}=${value ?? ""}`;

export function urlBuilder(options: MicroImageOptions): UrlForWidth {
  const source = `${options.url}?image=${encodeURIComponent(options.src)}`;
  const rest =
    param("format", options.format) +
    param("quality", options.quality) +
    // The radius, not a flag. Coercing with Boolean() both discarded the radius
    // and emitted blur=false on every url that never asked for blur.
    param("blur", options.blur);

  return (width) => source + param("width", width) + rest;
}

/** One URL. The component builds all of an image's URLs with `urlBuilder`. */
export function generateUrl(options: MicroImageOptions) {
  return urlBuilder(options)(options.width);
}
