import { withMicroImage } from "@micro-image/next/plugin";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {};

export default withMicroImage(nextConfig, {
  // The proxy fetches each source image from the site itself.
  origin: process.env.SITE_ORIGIN ?? "http://localhost:3000",
  // The server asks the proxy for the size of an image that has none written.
  cacheProxyUrl: process.env.NEXT_PUBLIC_IMAGE_PROXY_URL ?? "http://localhost:4000/cache",
});
