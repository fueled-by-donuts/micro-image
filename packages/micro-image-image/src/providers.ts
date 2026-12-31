"use client";

// React refuses a plain function passed from a server component to a client one. The line
// above makes each provider a client reference there, which `ImageCacheProvider` accepts.
export {
  imgproxy,
  ipx,
  microImage,
  type IProviderOptions,
  type Provider,
  type UrlForWidth,
} from "@micro-image/markup";
