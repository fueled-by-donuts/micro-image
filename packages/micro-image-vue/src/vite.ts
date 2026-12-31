import readImages from "@micro-image/unplugin/vite";
import type { Plugin } from "vite";
import { rewriteVue } from "./rewrite-vue";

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
  return [
    {
      name: "@micro-image/vue",
      configResolved(config) {
        serving = config.command === "serve";
      },
    },
    rewriteVue(),
    // Without a devOrigin the core asks the dev server, which knows its port and protocol.
    readImages({ origin: () => (serving ? devOrigin : origin) }) as Plugin,
  ];
}
