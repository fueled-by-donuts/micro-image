// Scores encode.mjs's output: score.mjs <sources> <output> <scores.tsv>. Needs `ssimulacra2` and
// `butteraugli_main` (libjxl) on PATH. Butteraugli, where lower is better, is its 3-norm.
import { execFile } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import { promisify } from "node:util";
const [, , source, out, target] = process.argv;
const sharp = createRequire(`${process.cwd()}/apps/cache/package.json`)("sharp");
const run = promisify(execFile);
const jobs = [];
for (const file of fs.readdirSync(source)) {
  const name = file.replace(/\..*$/, "");
  for (const width of fs.readdirSync(`${out}/${name}`)) {
    const folder = `${out}/${name}/${width}`;
    await sharp(`${source}/${file}`)
      .resize({ width: Number(width), kernel: "lanczos3" })
      .removeAlpha()
      .png()
      .toFile(`${folder}/ref.png`);
    for (const made of fs.readdirSync(folder).filter((entry) => /\.(avif|webp)$/.test(entry)))
      jobs.push([name, width, folder, made]);
  }
}
const rows = [];
let next = 0;
await Promise.all(
  Array.from({ length: 10 }, async () => {
    while (next < jobs.length) {
      const [name, width, folder, made] = jobs[next++];
      const decoded = `${folder}/${made}.png`;
      await sharp(`${folder}/${made}`)
        .toColourspace("srgb")
        .removeAlpha()
        .png({ compressionLevel: 1 })
        .toFile(decoded);
      const score = (await run("ssimulacra2", [`${folder}/ref.png`, decoded])).stdout;
      const butter = (await run("butteraugli_main", [`${folder}/ref.png`, decoded])).stdout;
      rows.push([
        name,
        width,
        made,
        fs.statSync(`${folder}/${made}`).size,
        Number(score.trim().split("\n").at(-1)).toFixed(3),
        Number(/3-norm: ([\d.]+)/.exec(butter)[1]).toFixed(4),
      ]);
      fs.unlinkSync(decoded);
    }
  })
);
rows.sort((a, b) => a[0].localeCompare(b[0]) || b[1] - a[1] || a[2].localeCompare(b[2]));
const lines = [["image", "width", "file", "bytes", "ssimulacra2", "butteraugli"], ...rows];
fs.writeFileSync(target, `${lines.map((row) => row.join("\t")).join("\n")}\n`);
