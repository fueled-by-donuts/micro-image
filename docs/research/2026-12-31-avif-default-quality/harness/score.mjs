// score.mjs <source folder> <encode.mjs's output folder> <scores.tsv>: needs `ssimulacra2` on PATH.
import { execFile } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import { promisify } from "node:util";

const [, , source, out, target] = process.argv;
const sharp = createRequire(new URL("../../../../apps/cache/package.json", import.meta.url))(
  "sharp"
);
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
    for (const avif of fs.readdirSync(folder).filter((entry) => entry.endsWith(".avif")))
      jobs.push([name, width, folder, avif]);
  }
}

const rows = [];
let next = 0;
await Promise.all(
  Array.from({ length: 8 }, async () => {
    while (next < jobs.length) {
      const [name, width, folder, avif] = jobs[next++];
      const decoded = `${folder}/${avif}.png`;
      await sharp(`${folder}/${avif}`).toColourspace("srgb").removeAlpha().png().toFile(decoded);
      const { stdout } = await run("ssimulacra2", [`${folder}/ref.png`, decoded]);
      const score = Number(stdout.trim().split("\n").at(-1));
      rows.push([
        name,
        width,
        avif.replace(".avif", ""),
        fs.statSync(`${folder}/${avif}`).size,
        score,
      ]);
      fs.unlinkSync(decoded);
    }
  })
);
rows.sort((a, b) => a[0].localeCompare(b[0]) || b[1] - a[1] || a[2].localeCompare(b[2]));
fs.writeFileSync(
  target,
  `image\twidth\tfile\tbytes\tssimulacra2\n${rows.map((row) => row.join("\t")).join("\n")}\n`
);
