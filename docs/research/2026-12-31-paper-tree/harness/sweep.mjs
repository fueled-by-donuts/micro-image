// Encodes every source at 400, 800 and 1600px and 14 AVIF qualities, scores each file at its own size and
// averaged down to half (what a 2x screen adds up to), and writes rows.tsv.
//   SOURCES=<folder>,<folder> node sweep.mjs     needs `ssimulacra2` on the PATH
import { createRequire } from "node:module";
import fs from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const sharp = createRequire(new URL("../../../../apps/cache/package.json", import.meta.url))(
  "sharp"
);
sharp.concurrency(1);
const run = promisify(execFile);
// SOURCES: folders of source images, separated by commas
const S = process.env.SOURCES.split(",").flatMap((d) =>
  fs
    .readdirSync(d)
    .filter((x) => /\.(jpg|png)$/.test(x))
    .map((x) => `${d}/${x}`)
);
fs.mkdirSync("w", { recursive: true });
const seen = new Set(),
  jobs = [];
const rows = [];
const score = async (a, b) =>
  Number((await run("ssimulacra2", [a, b])).stdout.trim().split("\n").at(-1));
const graphic = (n) => /flat-|saturated|ui-|shot-/.test(n);
for (const f of S) {
  const n = f.split("/").pop().split(".")[0];
  if (seen.has(n)) continue;
  seen.add(n);
  const m = await sharp(f).metadata();
  const sub = m.chromaSubsampling === "4:2:0" ? "4:2:0" : "4:4:4";
  const W = [400, 800, 1600].filter((w) => w <= m.width);
  for (const w of W)
    jobs.push(async () => {
      const ref = `w/${n}-${w}.png`;
      await sharp(f)
        .rotate()
        .resize({ width: w })
        .removeAlpha()
        .toColourspace("srgb")
        .png({ compressionLevel: 1 })
        .toFile(ref);
      const { data, info } = await sharp(ref)
        .greyscale()
        .raw()
        .toBuffer({ resolveWithObject: true });
      let g = 0,
        c = 0;
      const X = info.width,
        Y = info.height,
        ch = info.channels,
        p = (x, y) => data[(y * X + x) * ch];
      for (let y = 1; y < Y - 1; y++)
        for (let x = 1; x < X - 1; x++) {
          const gx = p(x + 1, y) - p(x - 1, y),
            gy = p(x, y + 1) - p(x, y - 1);
          g += Math.hypot(gx, gy);
          c++;
        }
      const half = w >= 800 ? `w/${n}-${w}-half.png` : null;
      if (half)
        await sharp(ref)
          .resize({ width: w / 2, kernel: "linear" })
          .png({ compressionLevel: 1 })
          .toFile(half);
      for (const q of [26, 30, 34, 38, 42, 46, 50, 53, 56, 59, 62, 65, 68, 72]) {
        const Q = q - (sub === "4:4:4" ? 1 : 0);
        const buf = await sharp(ref)
          .avif({ quality: Q, effort: 3, chromaSubsampling: sub })
          .toBuffer();
        const d = `w/${n}-${w}-${q}.png`;
        await sharp(buf).removeAlpha().toColourspace("srgb").png({ compressionLevel: 1 }).toFile(d);
        const s = await score(ref, d);
        let h = "";
        if (half) {
          const e = d + ".h.png";
          await sharp(d)
            .resize({ width: w / 2, kernel: "linear" })
            .png({ compressionLevel: 1 })
            .toFile(e);
          h = await score(half, e);
          fs.unlinkSync(e);
        }
        fs.unlinkSync(d);
        rows.push([
          n,
          graphic(n) ? "graphic" : "photo",
          w,
          X * Y,
          (g / c).toFixed(3),
          q,
          buf.length,
          s,
          h,
          "full",
        ]);
      }
    });
}
let i = 0;
await Promise.all(
  Array.from({ length: 7 }, async () => {
    while (i < jobs.length) {
      const k = i++;
      try {
        await jobs[k]();
      } catch (e) {
        console.log("ERR", k, e.message.slice(0, 200));
      }
    }
  })
);
fs.writeFileSync(
  "rows.tsv",
  "image\tkind\twidth\tpx\tmgm\tq\tbytes\tscore\thalf\tmode\n" +
    rows
      .sort()
      .map((r) => r.join("\t"))
      .join("\n") +
    "\n"
);
console.log("done", rows.length, jobs.length, seen.size);
