import microImage from "@micro-image/astro";
import { defineConfig } from "astro/config";

const variant = process.env.VARIANT;
export default defineConfig({
  site: "http://127.0.0.1:7100",
  base: `/versus-live/${variant}`,
  outDir: `./dist/${variant}`,
  integrations:
    variant === "micro-image-astro"
      ? [microImage({ cacheProxyUrl: "http://versus.invalid/versus-live/micro-image-astro/cache" })]
      : [],
});
