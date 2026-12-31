import { fileURLToPath } from "node:url";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vitest/config";

const source = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  plugins: [svelte({ configFile: false })],
  resolve: {
    // The `test` task runs before anything is built.
    alias: {
      "#markup": source("src/markup.ts"),
      "@micro-image/plugin-react": source("../micro-image-plugin-react/src/index.ts"),
      "@micro-image/unplugin/vite": source("../micro-image-unplugin/src/vite.ts"),
    },
  },
  test: {
    globals: false,
    // Svelte compiles a component differently for the server and for the browser.
    projects: [
      {
        extends: true,
        test: {
          name: "node",
          environment: "node",
          include: ["src/**/*.test.ts"],
          exclude: ["src/**/*.browser.test.ts"],
        },
      },
      {
        extends: true,
        resolve: { conditions: ["browser"] },
        test: {
          name: "browser",
          environment: "jsdom",
          include: ["src/**/*.browser.test.ts"],
          globalSetup: "src/server-html.setup.ts",
        },
      },
    ],
    coverage: {
      provider: "v8",
      // see apps/cache/vitest.config.mts for why include/exclude are spelled out
      include: ["src/**/*.ts", "components/**/*.svelte"],
      exclude: ["src/**/*.test.ts", "src/**/*.setup.ts", "src/test-*"],
      reporter: ["text", "json-summary"],
    },
  },
});
