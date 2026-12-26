import microImage from "@micro-image/astro";
import { defineConfig } from "astro/config";

export default defineConfig({
  // The proxy fetches each source image from the site itself.
  site: process.env.SITE_ORIGIN ?? "http://localhost:4321",
  integrations: [
    microImage({ cacheProxyUrl: process.env.IMAGE_PROXY_URL ?? "http://localhost:4000/cache" }),
  ],
});
