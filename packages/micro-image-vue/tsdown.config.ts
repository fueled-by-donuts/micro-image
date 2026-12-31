import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/index.ts", "src/providers.ts", "src/vite.ts"],
  format: ["esm"],
  dts: true,
  // Types `import hero from "./hero.jpg?micro"` for any app that imports this package.
  banner: { dts: `/// <reference path="../client.d.ts" />` },
  // The workspace packages it is built from are private, so they are bundled in.
  deps: {
    alwaysBundle: [/^@micro-image\/(markup|unplugin|plugin-react)(\/|$)/],
  },
});
