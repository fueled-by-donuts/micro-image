import microImage from "@micro-image/preact/vite";
import preact from "@preact/preset-vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    // The proxy fetches each source image from the site itself.
    microImage({ origin: process.env.SITE_ORIGIN ?? "http://localhost:4173" }),
    preact({ prerender: { enabled: true, renderTarget: "#root" } }),
  ],
});
