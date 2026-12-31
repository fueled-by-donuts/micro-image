import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const source = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  resolve: {
    // The `test` task runs before anything is built.
    alias: {
      "@micro-image/image": source("../micro-image-image/src/index.tsx"),
      "@micro-image/plugin-react": source("../micro-image-plugin-react/src/index.ts"),
      "@micro-image/unplugin": source("../micro-image-unplugin/src/index.ts"),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    globals: false,
    coverage: {
      provider: "v8",
      // see apps/cache/vitest.config.mts for why include/exclude are spelled out
      include: ["src/**/*.ts"],
      exclude: ["src/**/*.test.ts"],
      reporter: ["text", "json-summary"],
    },
  },
});
