import { fileURLToPath } from "node:url";
import microImageVite from "@micro-image/unplugin/vite";
import { defaultConfig, type ImageCacheConfig } from "@micro-image/markup";
import type { ComponentConfig } from "./markup";
import type { AstroIntegration } from "astro";
import type { Plugin } from "vite";
import * as providers from "./providers";
import { rewriteAstro } from "./rewrite-astro";

export interface MicroImageOptions extends Partial<ImageCacheConfig> {
  /**
   * The public origin the built site is served from. Defaults to `site`. Set it
   * for a build served from elsewhere, such as a deploy preview.
   */
  origin?: string;
  /**
   * The origin the proxy reaches `astro dev` on. Defaults to `http://localhost`
   * and the port the dev server took. Set it when the proxy runs in a container
   * or on another machine.
   */
  devOrigin?: string;
  /**
   * Milliseconds a page waits for the size of an image written without one. Defaults to
   * 2000, and to 15000 for a prerendered page.
   */
  lookupTimeout?: number;
}

export default function microImage(options: MicroImageOptions = {}): AstroIntegration {
  const { origin, devOrigin, provider, ...cacheConfig } = options;
  const providerName = nameOf(provider || defaultConfig.provider);
  let site: string | undefined;
  let protocol = "http";
  let devUrl: string | undefined;

  return {
    name: "@micro-image/astro",
    hooks: {
      "astro:config:setup": ({ command, updateConfig }) => {
        const resolveOrigin = () => {
          // Read as an image loads, which is after the server has a port.
          if (command === "dev") return devOrigin ?? devUrl;
          const built = origin ?? site;
          if (built) return built;
          throw new Error(
            "micro-image: set `site` in your Astro config, or pass `origin` to microImage(). " +
              "The proxy fetches each image by absolute URL, and a build cannot know the URL " +
              "the site will be served from."
          );
        };
        updateConfig({
          vite: {
            plugins: [
              rewriteAstro(),
              microImageVite({ origin: resolveOrigin }),
              configModule(providerName, cacheConfig, command === "dev"),
            ],
            // The component is an .astro file, which only Vite can load.
            ssr: { noExternal: ["@micro-image/astro"] },
          },
        });
      },
      "astro:config:done": ({ config }) => {
        site = config.site;
        if (config.vite.server?.https) protocol = "https";
      },
      "astro:server:start": ({ address }) => {
        devUrl = `${protocol}://localhost:${address.port}`;
      },
    },
  };
}

const configId = "virtual:micro-image/config";

/**
 * The built `/providers`, by path. Vite would look for the package's name from the site's root,
 * which fails when a theme or a shared config is what depends on this package.
 */
const providersFile = fileURLToPath(new URL("./providers.mjs", import.meta.url)).replaceAll(
  "\\",
  "/"
);

/**
 * The export to import the provider by. A function in the Astro config cannot be written into
 * the built site, so the site imports the same one from this package.
 */
function nameOf(provider: unknown): string {
  const found = Object.entries(providers).find(([, value]) => value === provider);
  if (found) return found[0];
  const given = typeof provider === "function" ? "another function" : JSON.stringify(provider);
  throw new Error(
    `micro-image: provider is ${given}, but microImage() takes one of these functions: ` +
      `${Object.keys(providers).join(", ")}. Import it from "@micro-image/astro/providers" ` +
      `and pass it, like microImage({ provider: ipx }).`
  );
}

/** Hands the integration's options to `Image.astro`, which has no context to read them from. */
function configModule(
  providerName: string,
  cacheConfig: Omit<Partial<ComponentConfig>, "provider" | "providerName">,
  dev: boolean
): Plugin {
  return {
    name: "@micro-image/astro:config",
    resolveId(id) {
      return id === configId ? `\0${configId}` : undefined;
    },
    load(id) {
      if (id !== `\0${configId}`) return undefined;
      if (!cacheConfig.cacheProxyUrl && !dev) {
        throw new Error(
          "micro-image: pass `cacheProxyUrl` to microImage() in your Astro config, e.g. " +
            '"https://images.example.com/cache". Without it the built pages would ask ' +
            `${defaultConfig.cacheProxyUrl} for their images.`
        );
      }
      // An unset environment variable passes undefined, which must not hide the default.
      const config = { ...cacheConfig, providerName };
      config.cacheProxyUrl ||= defaultConfig.cacheProxyUrl;
      return (
        `import { ${providerName} as provider } from ${JSON.stringify(providersFile)};\n` +
        `export default { ...${JSON.stringify(config)}, provider };`
      );
    },
  };
}
