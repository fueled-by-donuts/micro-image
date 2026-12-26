import type { Format } from "./ladder";

export interface Browser {
  name: string;
  /** What it sends for an <img>, from docs/research/image-format-coverage.md § 10. */
  accept: string;
  /** What the proxy answers for a JPEG. Its own tests pin the same headers. */
  served: Format;
}

/** Every browser that asks for an image in a way the proxy treats differently. */
export const browsers: readonly Browser[] = [
  {
    name: "Chrome",
    accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
    served: "avif",
  },
  {
    name: "Firefox",
    accept: "image/avif,image/webp,image/png,image/svg+xml,image/*;q=0.8,*/*;q=0.5",
    served: "avif",
  },
  {
    name: "Safari",
    accept:
      "image/webp,image/avif,image/heic,image/heic-sequence,image/png,image/svg+xml,image/*;q=0.8,*/*;q=0.5",
    served: "avif",
  },
  {
    name: "Safari in Lockdown Mode",
    accept: "image/webp,image/png,image/svg+xml,image/*;q=0.8,*/*;q=0.5",
    served: "webp",
  },
  { name: "curl", accept: "*/*", served: "jpeg" },
];
