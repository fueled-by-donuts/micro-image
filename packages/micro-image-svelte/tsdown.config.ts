import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/markup.ts", "src/providers.ts", "src/vite.ts"],
  format: ["esm"],
  dts: true,
  // The workspace packages it is built from are private, so they are bundled in.
  deps: {
    alwaysBundle: [/^@micro-image\/(markup|unplugin|plugin-react)(\/|$)/],
  },
});
