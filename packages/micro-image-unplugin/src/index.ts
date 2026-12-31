import { basename, join, resolve } from "node:path";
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

/** Stops Vite turning a small file into a data URI, which the proxy could not fetch. */
const assetQuery = "?no-inline";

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
          assetQuery,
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
       *
       * A script can also show the same file, through a plain import, `new URL()` or its
       * CSS. So a file leaves a script's list only when `?micro` accounts for every mention.
       */
      generateBundle(_, bundle) {
        const { consumer, build } = this.environment.config;
        // Without `cssCodeSplit` the stylesheet isn't written yet, so its images can't be told.
        if (consumer !== "client" || !build.cssCodeSplit) return;

        const onlyRead = (id: string) => {
          const info = id.endsWith(assetQuery) && this.getModuleInfo(id);
          if (!info) return false;
          const importers = [...info.importers, ...info.dynamicImporters];
          return importers.length > 0 && importers.every((importer) => importer.endsWith(query));
        };

        for (const chunk of Object.values(bundle)) {
          if (chunk.type !== "chunk" || !chunk.viteMetadata?.importedAssets.size) continue;
          const { importedAssets, importedCss } = chunk.viteMetadata;
          const originals = Object.keys(chunk.modules)
            .filter(onlyRead)
            .map((id) => resolve(id.slice(0, -assetQuery.length)));
          if (originals.length === 0) continue;

          const styles = [...importedCss].map((fileName) => {
            const css = bundle[fileName];
            return css?.type === "asset" ? css.source.toString() : "";
          });
          for (const fileName of importedAssets) {
            const asset = bundle[fileName];
            if (asset?.type !== "asset") continue;
            const sources = asset.originalFileNames.map((name) => resolve(root, name));
            const reads = originals.filter((file) => sources.includes(file)).length;
            const written = encodeURI(basename(fileName));
            const mentions = chunk.code.split(written).length - 1;
            if (reads > 0 && mentions === reads && !styles.some((css) => css.includes(written)))
              importedAssets.delete(fileName);
          }
        }
      },
    },
  };
};
