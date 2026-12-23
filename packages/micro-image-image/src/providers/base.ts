/**
 * `ImageCacheProvider` and `Image` read `quality`, `format` and `blur` by name, so
 * that a new object holding the same values costs no work. A new option has to be
 * added in both.
 */
export interface IProviderOptions {
  url: string;
  src: string;
  width?: number;
  quality?: number;
  format?: string;
  blur?: number;
}

/**
 * One image's URL with the width left open. A srcset is the same URL at up to 19
 * widths, so everything that depends on the source, its encoding above all, is
 * worked out once when the builder is made.
 */
export type UrlForWidth = (width: number | undefined) => string;
