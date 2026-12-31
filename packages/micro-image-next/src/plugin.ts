import { createHash } from "node:crypto";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";
import type { MetaLoaderOptions } from "./meta-loader";

export interface MicroImageOptions {
  /**
   * The public origin the built site is served from, e.g. `https://example.com`.
   * The proxy fetches each source image by URL, so a build needs it.
   */
  origin?: string;
  /**
   * The origin the proxy reaches `next dev` on. Defaults to `http://localhost` and
   * the port the dev server took. Set it when the proxy runs in a container or on
   * another machine.
   */
  devOrigin?: string;
  /**
   * The proxy, as your server reaches it, e.g. `https://images.example.com/cache`.
   * `@micro-image/next/server` asks it for the size of an image that has none written.
   * The build writes it into the server's code. To set it when the server starts, leave
   * it out and set `MICRO_IMAGE_PROXY_URL`.
   */
  cacheProxyUrl?: string;
  /** Milliseconds a page waits for the size of one image. Defaults to 2000, and 15000 in a build. */
  lookupTimeout?: number;
}

type NextConfigFunction = (
  phase: string,
  context: { defaultConfig: NextConfig }
) => NextConfig | Promise<NextConfig>;

const loader = (name: string) => fileURLToPath(new URL(`./${name}.mjs`, import.meta.url));

/** The packages whose `<Image>` the JSX loader rewrites. Other files never reach it. */
const imagePackage = /@micro-image\/(?:image|next(?:\/server)?|react)["']/;
const microQuery = /^\?micro$/;

/** Adds micro-image's two loaders to a Next.js config, for Turbopack and for webpack. */
export function withMicroImage(
  nextConfig: NextConfigFunction,
  options?: MicroImageOptions
): NextConfigFunction;
export function withMicroImage(nextConfig?: NextConfig, options?: MicroImageOptions): NextConfig;
export function withMicroImage(
  nextConfig: NextConfig | NextConfigFunction = {},
  options: MicroImageOptions = {}
): NextConfig | NextConfigFunction {
  if (typeof nextConfig === "function") {
    return async (phase, context) => withMicroImage(await nextConfig(phase, context), options);
  }

  const origin = process.env.NODE_ENV === "development" ? devOrigin(options) : options.origin;
  const metaOptions: MetaLoaderOptions = {
    // Left out when there is none: Next refuses an undefined option while it reads the
    // config, before the loader can say which image needed it.
    ...(origin !== undefined && { origin }),
    // Next keeps `cache` when it empties the output directory, and so do CI hosts.
    cacheDirectory: join(nextConfig.distDir ?? ".next", "cache", "micro-image"),
  };
  const metaLoader = loader("meta-loader");
  const jsxLoader = { loader: loader("jsx-loader") };

  const { cacheProxyUrl, lookupTimeout } = options;

  return {
    ...nextConfig,
    env: {
      ...nextConfig.env,
      // Tells `@micro-image/react`, in a component shared with a Vite app, that its images are read
      // here too. Without it, that package warns in dev that the app should use this one.
      MICRO_IMAGE_PLUGIN: "next",
      // How a server component reads them. An unset one is left to the real environment.
      ...(cacheProxyUrl && { MICRO_IMAGE_PROXY_URL: cacheProxyUrl }),
      ...(lookupTimeout !== undefined && { MICRO_IMAGE_LOOKUP_TIMEOUT: String(lookupTimeout) }),
    },
    turbopack: {
      ...nextConfig.turbopack,
      rules: {
        // Rules run in order, and these have to see JSX before anything compiles it.
        // The `**/` keeps the globs apart from the `*.tsx` an app would write.
        "**/*.{js,jsx,tsx}": {
          condition: { all: [{ not: "foreign" }, { content: imagePackage }] },
          loaders: [jsxLoader],
        },
        "**/*": {
          condition: { all: [{ not: "foreign" }, { query: microQuery }] },
          loaders: [{ loader: metaLoader, options: { ...metaOptions } }],
          as: "*.js",
        },
        ...nextConfig.turbopack?.rules,
      },
    },
    webpack(config, context) {
      config.module.rules.push(
        { test: /\.(?:js|jsx|tsx)$/, exclude: /node_modules/, enforce: "pre", use: [jsxLoader] },
        {
          resourceQuery: microQuery,
          // `post` pitches first, ahead of the loader Next has for the same file.
          enforce: "post",
          // webpack caches a module under its `ident`, not its options. Without one of
          // its own, a build with a new origin would reuse the URLs of the last build.
          use: [{ loader: metaLoader, options: { ...metaOptions }, ident: identOf(metaOptions) }],
        }
      );
      return nextConfig.webpack ? nextConfig.webpack(config, context) : config;
    },
  };
}

const identOf = (options: MetaLoaderOptions) =>
  `micro-image-${createHash("sha256").update(JSON.stringify(options)).digest("hex").slice(0, 16)}`;

/** `next dev` sets both variables, for the port it settled on, before it reads the config. */
const devOrigin = (options: MicroImageOptions) => {
  const protocol = process.env.__NEXT_EXPERIMENTAL_HTTPS ? "https" : "http";
  return options.devOrigin ?? `${protocol}://localhost:${process.env.PORT ?? 3000}`;
};
