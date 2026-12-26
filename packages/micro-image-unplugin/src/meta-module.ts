import { basename } from "node:path";
import { readSourceMeta } from "./meta";

export interface MetaModuleOptions {
  /** Absolute path of the source image. */
  file: string;
  /** The public origin that serves the emitted file. */
  origin: string;
  /** Keeps what was read across builds. */
  cacheDirectory?: string;
  /** Appended to the image's import, for a bundler that needs telling to emit the file. */
  assetQuery?: string;
  /** Reads the emitted URL off `asset`, what the bundler's image import returns. */
  assetUrl: string;
}

/**
 * The source of a `?micro` module, whichever bundler loads it. The bundler emits
 * and hashes the image itself, through the import on the first line.
 */
export async function metaModule(options: MetaModuleOptions): Promise<string> {
  const { file, origin, cacheDirectory, assetQuery = "", assetUrl } = options;
  const meta = await readSourceMeta(file, cacheDirectory);
  return [
    `import asset from ${JSON.stringify(`./${basename(file)}${assetQuery}`)};`,
    `export default {`,
    `  src: new URL(${assetUrl}, ${JSON.stringify(origin)}).href,`,
    `  width: ${meta.width},`,
    `  height: ${meta.height},`,
    `  placeholder: ${JSON.stringify(meta.placeholder)},`,
    `};`,
  ].join("\n");
}
