// Asks the proxy for every width from 1800 to 3840 in steps of 100 (and a few screens' exact
// widths), keeps the AVIF files and writes their sizes and the time each took to make.
//   node harness/variants.mjs        PROXY and ORIGIN name the two servers
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";

const proxy = process.env.PROXY ?? "http://proxy:4000/cache";
const origin = process.env.ORIGIN ?? "http://origin";
const sources = process.env.SOURCES ?? "scratch/src";
const out = process.env.OUT ?? "scratch/variants";
mkdirSync(out, { recursive: true });

const widths = [
  ...Array.from({ length: 21 }, (_, step) => 1800 + step * 100),
  2560,
  2880,
  3024,
  3072,
  3360,
  3456,
  3840,
];
const rows = [];
for (const file of readdirSync(sources).filter((name) => /\.(jpg|png)$/.test(name))) {
  const url = (width) => `${proxy}?image=${encodeURIComponent(`${origin}/${file}`)}&width=${width}`;
  // the first request also downloads the source, so it is not timed
  await (await fetch(url(50))).arrayBuffer();
  for (const width of widths) {
    const before = performance.now();
    const response = await fetch(url(width), { headers: { Accept: "image/avif,image/webp" } });
    const body = Buffer.from(await response.arrayBuffer());
    const ms = Math.round(performance.now() - before);
    if (response.headers.get("content-type") !== "image/avif") throw new Error(`${file} ${width}`);
    writeFileSync(`${out}/${file}-${width}.avif`, body);
    rows.push({ file, width, bytes: body.length, ms });
  }
}
writeFileSync(process.env.ROWS ?? "raw/variants.json", JSON.stringify(rows));
