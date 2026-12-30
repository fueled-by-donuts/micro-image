/** What each image component adds to a page's JavaScript: bundled with one image, minified, without React. */
import { mkdirSync, writeFileSync } from "node:fs";
import { brotliCompressSync, gzipSync } from "node:zlib";
import { rolldown } from "rolldown";
const image = `h(I, { src: "https://x/a.jpg", width: 4, height: 3, alt: "" })`;
const entries = {
  "@micro-image/image": `import I, { ImageCacheProvider as P } from "@micro-image/image"; import { createElement as h } from "react"; export default () => h(P, { provider: "micro-image", cacheProxyUrl: "https://x" }, ${image})`,
  "next/image": `import I from "next/image"; import { createElement as h } from "react"; export default () => ${image}`,
  "@unpic/react/nextjs": `import { Image as I } from "@unpic/react/nextjs"; import { createElement as h } from "react"; export default () => ${image}`,
  "@unpic/react": `import { Image as I } from "@unpic/react"; import { createElement as h } from "react"; export default () => ${image}`,
};
mkdirSync("entries", { recursive: true });
for (const [name, code] of Object.entries(entries)) {
  const input = `entries/${name.replace(/\W+/g, "-")}.mjs`;
  writeFileSync(input, code);
  const bundle = await rolldown({
    input,
    external: [/^react($|\/)/, /^react-dom($|\/)/],
    platform: "browser",
    transform: {
      define: { "process.env.NODE_ENV": '"production"', "process.env.__NEXT_IMAGE_OPTS": "{}" },
    },
    logLevel: "silent",
  });
  const { output } = await bundle.generate({ minify: true, format: "esm" });
  const kb = (bytes) => (bytes / 1024).toFixed(1);
  const { code: js } = output[0];
  console.log(
    name,
    kb(js.length),
    kb(gzipSync(js, { level: 9 }).length),
    kb(brotliCompressSync(js).length)
  );
}
