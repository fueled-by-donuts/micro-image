// Reproduces the byte counts in docs/adr/0011-provider-selection.md.
//
//   npm run size -w @micro-image/image
//
// Bundles a minimal consumer against the package source: once per provider, once with none,
// and once with all of them, which is what every consumer shipped before ADR 0011.
//
// React is external, so these are the library's own bytes, not a real application's.
import { rolldown } from "rolldown";
import { gzipSync, brotliCompressSync } from "node:zlib";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = join(dirname(dirname(fileURLToPath(import.meta.url))), "src");
const PROVIDERS = ["microImage", "ipx", "imgproxy"];
const dir = await mkdtemp(join(tmpdir(), "micro-image-size-"));

/** `provider` is the expression the consumer passes, over the providers it imports. */
async function sizeOf(name, imports, provider) {
  const input = join(dir, `${name}.js`);
  await writeFile(
    input,
    `import { createElement } from "react";
import Image, { ImageCacheProvider } from ${JSON.stringify(join(SRC, "index.tsx"))};
${imports.length > 0 ? `import { ${imports.join(", ")} } from ${JSON.stringify(join(SRC, "providers.ts"))};` : ""}

export const App = (props) =>
  createElement(
    ImageCacheProvider,
    { ${provider ? `provider: ${provider}, ` : ""}cacheProxyUrl: "https://cdn.example.com/cache" },
    createElement(Image, {
      src: "https://example.com/hero.jpg",
      width: 1600,
      height: 900,
      alt: "hero",
    }),
  );
`
  );
  const build = await rolldown({
    input,
    external: ["react", "react-dom", "react/jsx-runtime"],
    treeshake: true,
  });
  const { output } = await build.generate({ format: "esm", minify: true });
  await build.close();
  const code = output.map((chunk) => chunk.code ?? "").join("");
  return {
    consumer: name,
    min: Buffer.byteLength(code),
    gzip: gzipSync(code).length,
    brotli: brotliCompressSync(code).length,
  };
}

console.table([
  await sizeOf("none", []),
  ...(await Promise.all(PROVIDERS.map((name) => sizeOf(name, [name], name)))),
  await sizeOf("all", PROVIDERS, `{ ${PROVIDERS.join(", ")} }[props.provider]`),
]);
