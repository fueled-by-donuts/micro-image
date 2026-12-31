import { defineConfig, type UserConfig } from "tsdown";

const shared: UserConfig = {
  format: ["esm"],
  dts: true,
  // The workspace packages it is built from are private, so they are bundled in.
  deps: { alwaysBundle: [/^@micro-image\/(markup|unplugin|plugin-react)(\/|$)/] },
};

export default defineConfig([
  {
    ...shared,
    entry: ["src/index.tsx"],
    platform: "neutral",
    // The JSX stays: the app's Solid compiler makes DOM code of it for the browser and strings
    // for the server, in the Solid version the app has.
    inputOptions: { transform: { jsx: "preserve" } },
    outExtensions: () => ({ js: ".jsx", dts: ".d.mts" }),
    // Types `import hero from "./hero.jpg?micro"` for any app that imports this package.
    banner: { dts: `/// <reference path="../client.d.ts" />` },
  },
  { ...shared, entry: ["src/providers.ts", "src/vite.ts"] },
]);
