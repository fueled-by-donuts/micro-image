import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    // the first request waits for Cloudflare's runtime to start
    testTimeout: 30_000,
    hookTimeout: 60_000,
    coverage: {
      provider: "v8",
      // Only what runs in Node is measured. The rest runs inside workerd, out of v8's reach here.
      include: ["src/meter.ts", "src/sites.ts"],
      reporter: ["text", "json-summary"],
    },
  },
});
