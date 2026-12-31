import microImage from "@micro-image/solid/vite";
import solid from "@solidjs/vite-plugin";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    // The proxy fetches each source image from the site itself.
    microImage({ origin: process.env.SITE_ORIGIN ?? "http://localhost:4173" }),
    solid({ ssr: true }),
  ],
});
