import {
  isRelativeSource,
  type MicroImage,
  type SharedImageProps,
  type SourceProps,
} from "./image";

/**
 * What `<Image>` takes where it renders on a server. There a URL can stand alone,
 * because its size is asked of the proxy before the HTML is sent. Both sizes may also be
 * passed as undefined or null, as a database row without them would.
 */
export type ServerSourceProps =
  | SourceProps
  | { src: string; width?: number | null; height?: number | null; _micro?: undefined };

export interface LookupOptions {
  /** The proxy, as the server reaches it. */
  cacheProxyUrl: string;
  /** Milliseconds the page waits for one image. Unset or 0 is the default. */
  timeout?: number;
  /** The page is rendered once, ahead of time, so nobody is waiting for it. */
  prerender?: boolean;
  /** Added to the request, for a framework that caches `fetch`. */
  init?: RequestInit;
}

/** Longer than a cold lookup of a large photo, short enough not to look like a hang. */
const defaultTimeout = 2000;

/**
 * A page built ahead of time keeps a wrong box until the next build, so a build waits past
 * the 10 seconds the proxy gives an origin.
 */
const prerenderTimeout = 15_000;

/** The shape reserved for a picture whose own is unknown. */
const fallbackShape = { width: 4, height: 3 };

/**
 * Asks the proxy for the size of the image at `src`. Rejects with a sentence that says
 * what went wrong, for `sizeImage` to log.
 */
export async function lookUpImage(
  src: string,
  { cacheProxyUrl, timeout, prerender, init }: LookupOptions
): Promise<MicroImage> {
  const limit = timeout || (prerender ? prerenderTimeout : defaultTimeout);
  // `meta` first: examples/run.mjs finds micro-image's provider in a bundle by "?image="
  const url = `${cacheProxyUrl}?meta=1&image=${encodeURIComponent(src)}`;
  let response: Response;
  let body: { width?: unknown; height?: unknown; placeholder?: unknown; error?: unknown } | null;
  try {
    // The signal also covers the body, so a proxy that stalls half way cannot hold the page.
    response = await fetch(url, { ...init, signal: AbortSignal.timeout(limit) });
    const isJson = response.headers.get("content-type")?.startsWith("application/json");
    body = isJson ? await response.json() : null;
  } catch (error) {
    if ((error as Error)?.name === "TimeoutError") {
      throw new Error(`${cacheProxyUrl} did not answer within ${limit} ms`, { cause: error });
    }
    throw error;
  }

  if (!response.ok && typeof body?.error === "string") {
    throw new Error(`the proxy answered ${response.status}, ${body.error}`);
  }
  if (!response.ok || !isLength(body?.width) || !isLength(body.height)) {
    throw new Error(
      `${cacheProxyUrl} answered ${response.status} without a size. Only an up-to-date ` +
        `micro-image proxy can look one up. With ipx or imgproxy, pass width and height`
    );
  }

  const { width, height, placeholder } = body;
  // it goes into a CSS url(), so nothing but the data URI the proxy writes gets through
  const isInline =
    typeof placeholder === "string" && /^data:image\/webp;base64,[\w+/=]+$/.test(placeholder);
  return { src, width, height, ...(isInline && { placeholder }) };
}

const isLength = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value > 0;

/** True for a URL without a size. A relative path is the build's to resolve. */
export const needsLookup = (props: ServerSourceProps) =>
  props._micro === undefined &&
  (props.width == null || props.height == null) &&
  !(props.src !== undefined && isRelativeSource(props.src));

/**
 * Props with a size, whatever was written. `lookUp` finds it. When it fails, the image
 * gets a 4:3 box and is shown whole inside it: the page renders, nothing moves, and the
 * picture still appears if the proxy can serve it by the time the browser asks.
 */
export async function sizeImage<Props extends SharedImageProps & ServerSourceProps>(
  props: Props,
  lookUp: (src: string) => Promise<MicroImage>,
  /** Throws an error that belongs to the framework, and returns for any other. */
  rethrow: (error: unknown) => void = () => {}
): Promise<SharedImageProps & SourceProps> {
  if (!needsLookup(props)) return props as SharedImageProps & SourceProps;

  const { src, width: _width, height: _height, _micro: _, ...shared } = props;
  try {
    if (!src) throw new Error("src is empty");
    return { ...shared, _micro: await lookUp(src) };
  } catch (error) {
    rethrow(error);
    console.warn(
      `micro-image: no size for ${JSON.stringify(String(src).slice(0, 200))}, so it renders ` +
        `in a 4:3 box: ${reason(error)}.`
    );
    return { ...shared, src: src!, ...fallbackShape, objectFit: props.objectFit ?? "contain" };
  }
}

/** `fetch` rejects with "fetch failed" and puts what happened in `cause`. */
function reason(error: unknown) {
  if (!(error instanceof Error)) return String(error);
  const code = (error.cause as { code?: unknown } | undefined)?.code;
  return typeof code === "string" ? `${error.message} (${code})` : error.message;
}
