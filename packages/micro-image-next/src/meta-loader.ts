import { resolve } from "node:path";
import { metaModule } from "@micro-image/unplugin";
import type { LoaderContext } from "./loader-context";

export interface MetaLoaderOptions {
  origin?: string;
  /** Relative to the app. */
  cacheDirectory: string;
}

/**
 * Loads `hero.jpg?micro`. A pitch, because what it returns skips every loader
 * after it: Next's own image loader matches the same file and would answer first.
 */
export function pitch(this: LoaderContext<MetaLoaderOptions>): void {
  const callback = this.async();
  const { origin, cacheDirectory } = this.getOptions();
  if (!origin) {
    callback(
      new Error(
        "micro-image: pass `origin` to withMicroImage in your Next.js config, e.g. " +
          '{ origin: "https://example.com" }. The proxy fetches each image by absolute URL, ' +
          "and a build cannot know the URL the site will be served from."
      )
    );
    return;
  }

  // Nothing after this loader reads the file, so nothing else would watch it.
  this.addDependency(this.resourcePath);
  const load = () =>
    metaModule({
      file: this.resourcePath,
      origin,
      cacheDirectory: resolve(this.rootContext, cacheDirectory),
      // Next's static image import: { src, width, height, blurDataURL }
      assetUrl: "asset.src",
    });
  load()
    // The first time Next blurs an image, it blocks every reader sharp has and then
    // unblocks the ones it trusts. Under webpack that is the sharp this loader uses,
    // and a read in between fails, with a message that depends on where it was. Next
    // does both in one synchronous step, so they are over by the time the failure gets
    // here. A file that is really broken fails again and says why.
    .catch(load)
    .then((code) => callback(null, code), callback);
}
