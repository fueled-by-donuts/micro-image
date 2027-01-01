// How close each photo looks to its original on full-width 2x screens, when the browser has to
// enlarge the 1900px file and when it gets the file these widths add.
//   node harness/scores.mjs        needs `ssimulacra2` on the PATH and the files of variants.mjs
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { rmSync, writeFileSync } from "node:fs";

const sharp = createRequire(import.meta.url)("sharp");
const here = new URL("..", import.meta.url).pathname;
const added = [2000, 2200, 2400, 2600, 2800, 3000, 3200, 3400, 3600, 3840];
const photos = ["architecture", "food", "landscapes", "neom-bA32w6lebJg-unsplash", "sports"];
const needs = [2000, 2560, 2880, 3456, 3840];

const rows = [];
for (const photo of photos) {
  for (const need of needs) {
    const original = `${here}scratch/original.png`;
    const shown = `${here}scratch/shown.png`;
    const { info } = await sharp(`${here}scratch/src/${photo}.jpg`)
      .resize({ width: need })
      .toColourspace("srgb")
      .png()
      .toFile(original)
      .then((info) => ({ info }));
    const score = async (width) => {
      await sharp(`${here}scratch/variants/${photo}.jpg-${width}.avif`)
        .resize(info.width, info.height, { fit: "fill" })
        .png()
        .toFile(shown);
      const out = execFileSync("ssimulacra2", [original, shown]).toString().trim();
      return Number(out.split("\n").at(-1));
    };
    const width = added.find((candidate) => candidate >= need);
    rows.push({ photo, need, width, before: await score(1900), after: await score(width) });
  }
}
rmSync(`${here}scratch/original.png`);
rmSync(`${here}scratch/shown.png`);
writeFileSync(`${here}raw/scores.json`, JSON.stringify(rows, null, 1) + "\n");

const median = (list) => list.toSorted((a, b) => a - b)[list.length >> 1];
console.log("| Pixels the box shows | File | 1900px file, median score | New file, median score |");
console.log("| --- | --- | --- | --- |");
for (const need of needs) {
  const at = rows.filter((row) => row.need === need);
  console.log(
    `| ${need} | ${at[0].width}px | ${median(at.map((row) => row.before)).toFixed(1)} | ${median(at.map((row) => row.after)).toFixed(1)} |`
  );
}
