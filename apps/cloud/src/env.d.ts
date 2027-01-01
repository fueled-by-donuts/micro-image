interface Env {
  /** Every image made so far, by site, image and variant. */
  STORE: R2Bucket;
  USAGE: DurableObjectNamespace<import("./index").Usage>;
  /** What one visitor may have made in a minute. */
  NEW_IMAGES: RateLimit;
  SITES: import("./sites").Site[];
  /** The micro-image proxy that makes the images. */
  PROXY_URL: string;
  PROXY_ACCESS_TOKEN: string;
  PROXY_CLEAR_TOKEN: string;
  ADMIN_TOKEN: string;
}

declare namespace Cloudflare {
  interface Env extends globalThis.Env {}
  interface GlobalProps {
    mainModule: typeof import("./index");
  }
}
