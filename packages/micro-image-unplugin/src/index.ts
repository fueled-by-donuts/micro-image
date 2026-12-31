import { join, resolve } from "node:path";
import type { UnpluginFactory } from "unplugin";
import type { ViteDevServer } from "vite";
import { metaModule } from "./meta-module";

export type { SourceMeta } from "./meta";
export { metaModule, type MetaModuleOptions } from "./meta-module";

export interface MicroImageOptions {
  /**
   * The public origin the site is served from, e.g. `https://example.com`.
   *
   * The proxy fetches the source by URL, so `src` has to be absolute. Required
   * for a build. In dev it defaults to `server.origin`, then to the URL the dev
   * server listens on. The proxy can only reach either if `TRUSTED_ORIGINS`
   * lists it.
   *
   * A host that learns its URL later than its config passes a function, which is
   * called as each image loads. One that returns undefined falls back as above.
   */
  origin?: string | (() => string | undefined);
}

const query = "?micro";

/**
 * With a relative `base`, which SvelteKit's browser build always has, `asset` is an
 * absolute URL on whatever address the page was opened at. Only its path is known to
 * be on `origin` too. An asset on another host, such as a CDN, keeps its address.
 */
const pathOnThisSite = '(globalThis.location ? asset.replace(`${location.origin}/`, "/") : asset)';

/**
 * Only `./vite` wraps this. It leans on Vite's `?no-inline` and its asset URLs, so
 * the other bundlers unplugin targets would build wrong output. Next.js has its
 * own loader over `metaModule`, because unplugin has no Turbopack target.
 * ADR 0008: a bundler is claimed once it is verified.
 */
export const unpluginFactory: UnpluginFactory<MicroImageOptions | undefined> = (options = {}) => {
  let devServer: ViteDevServer | undefined;
  let serving = false;
  let cacheDirectory: string | undefined;
  let assetUrl = "asset";
  let root = "";

  const resolveOrigin = () => {
    const origin = typeof options.origin === "function" ? options.origin() : options.origin;
    if (origin) return origin;
    if (!serving) {
      throw new Error(
        "micro-image: set the `origin` option. The proxy fetches each image by absolute URL, " +
          "and a build cannot know the URL the site will be served from."
      );
    }
    const devUrl = devServer?.config.server.origin ?? devServer?.resolvedUrls?.local[0];
    if (devUrl) return devUrl;
    // Middleware mode, or a module loaded before the server listens.
    throw new Error(
      "micro-image: set the `origin` option or `server.origin`. This dev server has no URL " +
        "of its own for the proxy to fetch images from."
    );
  };

  return {
    name: "@micro-image/unplugin",
    // Ahead of Vite's asset plugin, which would otherwise claim `hero.jpg?micro`
    // as a plain asset and return its URL.
    enforce: "pre",
    load: {
      filter: { id: /\?micro$/ },
      async handler(id) {
        const file = id.slice(0, -query.length);
        this.addWatchFile(file);
        return metaModule({
          file,
          origin: resolveOrigin(),
          cacheDirectory,
          // `no-inline` stops Vite turning a small file into a data URI, which the
          // proxy could not fetch.
          assetQuery: "?no-inline",
          assetUrl,
        });
      },
    },
    vite: {
      configResolved(config) {
        serving = config.command === "serve";
        root = config.root;
        // Nuxt places its files itself, and its browser build ends up with such URLs too.
        const placedByHost = config.experimental.renderBuiltUrl !== undefined;
        if (placedByHost || config.base === "" || config.base === "./") assetUrl = pathOnThisSite;
        // under `node_modules/.vite` by default
        cacheDirectory = join(config.cacheDir, "micro-image");
      },
      configureServer(server) {
        devServer = server;
      },
      /**
       * Only the proxy fetches an original. Vite's manifest would list it as a file its
       * script needs, and a framework that preloads or prefetches those, as Nuxt does,
       * would have every visitor download it. A server's build keeps the list: Astro reads
       * it to know which files to copy.
       */
      generateBundle(_, bundle) {
        if (this.environment.config.consumer !== "client") return;
        const read = new Set<string>();
        // a page can also import the same file as a plain image
        const shown = new Set<string>();
        for (const id of this.getModuleIds()) {
          const file = resolve(id.split("?")[0]);
          if (id.endsWith(query)) read.add(file);
          else if (this.getModuleInfo(id)?.importers.some((importer) => !importer.endsWith(query)))
            shown.add(file);
        }
        const files = Object.values(bundle);
        const originals = files.filter(
          (file) =>
            file.type === "asset" &&
            file.originalFileNames.length > 0 &&
            file.originalFileNames
              .map((name) => resolve(root, name))
              .every((name) => read.has(name) && !shown.has(name))
        );
        for (const file of files) {
          if (file.type !== "chunk") continue;
          for (const { fileName } of originals) file.viteMetadata?.importedAssets.delete(fileName);
        }
      },
    },
  };
};
