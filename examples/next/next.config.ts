import { withMicroImage } from "@micro-image/next/plugin";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {};

export default withMicroImage(nextConfig, {
  // The proxy fetches each source image from the site itself.
  origin: process.env.SITE_ORIGIN ?? "http://localhost:3000",
});
