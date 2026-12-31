import microImage from "@micro-image/vue/vite";

export default defineNuxtConfig({
  compatibilityDate: "2026-12-01",
  vite: {
    plugins: [
      microImage({
        // The proxy fetches each source image from the site itself.
        origin: process.env.SITE_ORIGIN ?? "http://localhost:3000",
        // Vite does not know the address `nuxt dev` listens on.
        devOrigin: "http://localhost:3000",
      }),
    ],
  },
  runtimeConfig: {
    // NUXT_PUBLIC_IMAGE_PROXY_URL replaces it
    public: { imageProxyUrl: "http://localhost:4000/cache" },
  },
});
