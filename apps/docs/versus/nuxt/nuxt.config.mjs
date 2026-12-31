import microImage from "@micro-image/vue/vite";

const variant = process.env.VARIANT;
const own = variant === "micro-image-nuxt";
export default defineNuxtConfig({
  compatibilityDate: "2026-12-01",
  telemetry: false,
  app: { baseURL: `/versus-live/${variant}/` },
  buildDir: `.nuxt-${variant}`,
  nitro: { output: { dir: `.output-${variant}` } },
  modules: own ? [] : ["@nuxt/image"],
  vite: { plugins: own ? [microImage({ origin: "http://127.0.0.1:7100" })] : [] },
});
