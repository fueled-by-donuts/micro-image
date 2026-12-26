// Weighs the HTML a srcset adds: a page of <Image>s against the same page of plain
// <img>s, raw and gzipped.
//
//   npm run build
//   node docs/research/2026-12-26-docs-figures/harness/srcset-cost.mjs
import { createRequire } from "node:module";
import { gzipSync } from "node:zlib";

const require = createRequire(new URL("../../../../apps/docs/package.json", import.meta.url));
const { createElement } = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { default: Image, ImageCacheProvider } = require("@micro-image/image");

const proxy = "https://images.example.com/cache";
const photo = (index) => ({
  key: index,
  src: `https://example.com/photos/photo-${index}.jpg`,
  width: 4,
  height: 3,
  alt: `Photo ${index}`,
});

function weigh(component, count) {
  const images = Array.from({ length: count }, (_, index) =>
    createElement(component, photo(index))
  );
  const html = renderToStaticMarkup(
    createElement(ImageCacheProvider, { provider: "micro-image", cacheProxyUrl: proxy }, images)
  );
  return { raw: Buffer.byteLength(html), gzip: gzipSync(html).length };
}

for (const count of [1, 12]) {
  const [ours, plain] = [weigh(Image, count), weigh("img", count)];
  console.log(
    `${count} image(s): <Image> ${ours.raw} B raw, ${ours.gzip} B gzip;`,
    `<img> ${plain.raw} B raw, ${plain.gzip} B gzip;`,
    `difference ${ours.raw - plain.raw} B raw, ${ours.gzip - plain.gzip} B gzip`
  );
}
