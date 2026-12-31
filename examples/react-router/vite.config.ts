import microImage from "@micro-image/react/vite";
import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    // The proxy fetches each source image from the site itself.
    microImage({ origin: process.env.SITE_ORIGIN ?? "http://localhost:3000" }),
    reactRouter(),
  ],
});
