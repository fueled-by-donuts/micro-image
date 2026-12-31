import microImage from "@micro-image/solid/vite";
import { solidStart } from "@solidjs/start/config";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    // The proxy fetches each source image from the site itself.
    microImage({ origin: process.env.SITE_ORIGIN ?? "http://localhost:4173" }),
    solidStart(),
    nitro({ prerender: { routes: ["/"] } }),
  ],
});
