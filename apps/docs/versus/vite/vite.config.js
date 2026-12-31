import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { imagetools } from "vite-imagetools";

const variant = process.env.VARIANT;
export default defineConfig({
  base: `/versus-live/${variant}/`,
  plugins: [react(), imagetools()],
  resolve: { alias: { "virtual-variant": `${import.meta.dirname}/src/variants/${variant}.jsx` } },
});
