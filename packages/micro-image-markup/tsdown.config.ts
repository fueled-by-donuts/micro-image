import { defineConfig } from "tsdown";

// Types only. The packages that use this bundle its source, so their tests and
// their builds read the same files, and `test` needs nothing built first.
export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm"],
  dts: { emitDtsOnly: true },
});
