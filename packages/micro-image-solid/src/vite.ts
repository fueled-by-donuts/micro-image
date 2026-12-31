import rewriteJsx from "@micro-image/plugin-react/vite";
import readImages from "@micro-image/unplugin/vite";
import type { Plugin } from "vite";

export interface MicroImageOptions {
  /**
   * The public origin the built site is served from, e.g. `https://example.com`.
   * The proxy fetches each source image by URL, so a build needs it.
   */
  origin?: string;
  /**
   * The origin the proxy reaches the dev server on. Defaults to the dev server's own
   * local URL. Set it when the proxy runs in a container or on another machine.
   */
  devOrigin?: string;
}

/** Reads the image behind each `<Image src="./hero.jpg">`, so its size need not be written. */
export default function microImage({ origin, devOrigin }: MicroImageOptions = {}): Plugin[] {
  let serving = false;
  const rewrite = rewriteJsx({
    images: [{ module: "@micro-image/solid", name: "default" }],
  }) as Plugin;
  return [
    {
      name: "@micro-image/solid",
      configResolved(config) {
        serving = config.command === "serve";
      },
    },
    // Solid's plugin is an `enforce: "pre"` one too, and compiles the JSX away. The hook's own
    // order comes first, so this one runs before it wherever the config lists it.
    { ...rewrite, transform: { ...(rewrite.transform as object), order: "pre" } } as Plugin,
    // Without a devOrigin the core asks the dev server, which knows its port and protocol.
    readImages({ origin: () => (serving ? devOrigin : origin) }) as Plugin,
  ];
}
