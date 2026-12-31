"use client";

// The line above belongs in this file too. Without it, webpack puts every provider in the
// browser's bundle when a server component imports one from here.
export {
  imgproxy,
  ipx,
  microImage,
  type IProviderOptions,
  type Provider,
  type UrlForWidth,
} from "@micro-image/image/providers";
