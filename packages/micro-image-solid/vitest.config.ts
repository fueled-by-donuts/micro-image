import { fileURLToPath } from "node:url";
import solid from "@solidjs/vite-plugin";
import { defineConfig } from "vitest/config";

const source = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  // Under Vitest, Solid's plugin leaves out the code that takes over the server's HTML.
  plugins: [solid({ ssr: true, solid: { hydratable: true } })],
  resolve: {
    conditions: ["browser", "development"],
    // The `test` task runs before anything is built.
    alias: {
      "@micro-image/plugin-react/vite": source("../micro-image-plugin-react/src/vite.ts"),
      "@micro-image/unplugin/vite": source("../micro-image-unplugin/src/vite.ts"),
    },
  },
  test: {
    // component tests opt into jsdom via a `@vitest-environment jsdom` docblock at the top of the file.
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}"],
    globalSetup: "src/server-html.ts",
    globals: false,
    coverage: {
      provider: "v8",
      // see apps/cache/vitest.config.mts for why include/exclude are spelled out
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/*.test.{ts,tsx}", "src/server-html.ts", "src/test-pages.tsx"],
      reporter: ["text", "json-summary"],
    },
  },
});
