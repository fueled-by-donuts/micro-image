import microImage from "@micro-image/react/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    // The proxy fetches each source image from the site itself.
    microImage({ origin: process.env.SITE_ORIGIN ?? "http://localhost:4173" }),
    react(),
  ],
});
