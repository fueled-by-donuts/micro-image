// What each set of widths above 1900px costs in HTML, and how many bytes it wastes, from the
// sizes variants.mjs measured.
//   node harness/ladders.mjs
import { readFileSync } from "node:fs";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";

const rows = JSON.parse(readFileSync(new URL("../raw/variants.json", import.meta.url)));
const sizes = Map.groupBy(rows, (row) => row.file);
// only the photos that fill the widest file, so every column averages the same ones
const photos = [...sizes].filter(
  ([file]) => !["skin-portrait.jpg", "ui-text-light.png"].includes(file)
);

/** KB of one width, between the two nearest measured widths. */
function kilobytes(list, width) {
  const sorted = list.toSorted((a, b) => a.width - b.width);
  const after = sorted.find((row) => row.width >= width);
  const before = sorted.findLast((row) => row.width <= width);
  if (after === before) return after.bytes / 1000;
  const share = (width - before.width) / (after.width - before.width);
  return (before.bytes + share * (after.bytes - before.bytes)) / 1000;
}

const steps = (from, to, by) =>
  Array.from({ length: Math.floor((to - from) / by) + 1 }, (_, index) => from + index * by);
const ladders = {
  3840: [3840],
  "2560, 3840": [2560, 3840],
  "2400, 3000, 3840": [2400, 3000, 3840],
  "2200, 2600, 3100, 3840": [2200, 2600, 3100, 3840],
  "every 400": [...steps(2300, 3500, 400), 3840],
  "every 300": [...steps(2200, 3700, 300), 3840],
  "2100 to 3700 every 200, 3840": [...steps(2100, 3700, 200), 3840],
  "2000 to 3600 every 200, 3840": [...steps(2000, 3600, 200), 3840],
  "every 100": [...steps(2000, 3800, 100), 3840],
};

// windows of 2x laptops and desktops, in image pixels
const screens = [2560, 2880, 2940, 3024, 3072, 3360, 3456, 3840];
// common max-widths of a page's content (Tailwind's, Bootstrap's and round numbers), at 2x
const containers = [960, 1000, 1024, 1100, 1140, 1152, 1200, 1280, 1320, 1400, 1440, 1536].map(
  (width) => width * 2
);
const everyNeed = steps(1910, 3840, 10);

const url = (name, width) =>
  `https://images.example.com/cache?image=${encodeURIComponent(`https://example.com/_astro/${name}.jpg`)}&width=${width}`;
const names = [
  "dsc-4398.ChWUgomF",
  "dsc-0228.rnzIiPIr",
  "dsc-3321.B1kXz0Qa",
  "dsc-7534.Cq7mTe2W",
  "vxn-0673.DhP4uLs9",
  "dsc-6366.BoN3yRk5",
  "dsc-9463.C8wVfJx1",
  "dsc-0370.Dz2gHa6M",
  "dsc-8574.BtE9cKp7",
  "dsc-9598.Cs5rYu3D",
  "vxn-1515.Dm1bQn8Z",
  "vxn-1815.BGvAgzNX",
];
const html = (widths, count) =>
  names
    .slice(0, count)
    .map((name) =>
      `<div style="--ratio:1.5;position:relative;width:100%"><img src="${url(name, 1900)}" srcset="${widths.map((width) => `${url(name, width)} ${width}w`).join(", ")}" sizes="auto, 100vw" loading="lazy" alt="${name}"></div>`.replaceAll(
        "&width",
        "&amp;width"
      )
    )
    .join("\n");
const brotli = (text) =>
  brotliCompressSync(text, { params: { [constants.BROTLI_PARAM_QUALITY]: 4 } }).length;

const base = steps(100, 1900, 100);
const mean = (list) => list.reduce((sum, value) => sum + value, 0) / list.length;
const weigh = (widths, needs) => {
  const pick = (need) => widths.find((width) => width >= need) ?? widths.at(-1);
  return mean(
    photos.flatMap(([, list]) =>
      needs.map((need) => Math.max(0, kilobytes(list, pick(need)) - kilobytes(list, need)))
    )
  );
};

console.log(
  "| Widths added | How many | HTML raw, per image | gzip, 1 / 12 images | brotli, 1 / 12 images | Too heavy, every need | Too heavy, full-width screens | Too heavy, content widths |"
);
console.log("| --- | --- | --- | --- | --- | --- | --- | --- |");
for (const [name, added] of Object.entries(ladders)) {
  const widths = [...base, ...added];
  const delta = (measure, count) => measure(html(widths, count)) - measure(html(base, count));
  const all = weigh(widths, everyNeed);
  const full = weigh(widths, screens);
  const content = weigh(widths, containers);
  const gzip = (text) => gzipSync(text).length;
  console.log(
    `| ${name} | ${added.length} | ${delta((text) => text.length, 1)} B | ${delta(gzip, 1)} / ${delta(gzip, 12)} B | ${delta(brotli, 1)} / ${delta(brotli, 12)} B | ${all.toFixed(0)} KB | ${full.toFixed(0)} KB | ${content.toFixed(0)} KB |`
  );
}
