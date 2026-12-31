/** Scores the photo each page shows, against a lossless resize of the original at the same size. */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";

const here = import.meta.dirname;
const work = mkdtempSync(join(tmpdir(), "quality-"));
const { screens } = JSON.parse(readFileSync(join(here, "results/chromium.json"), "utf8"));
const scores = {};
for (const rows of Object.values(screens)) {
  for (const { file } of Object.values(rows)) {
    if (scores[file]) continue;
    const { data, info } = await sharp(join(here, "recordings/files", file))
      .toColourspace("srgb")
      .removeAlpha()
      .png()
      .toBuffer({ resolveWithObject: true });
    const [made, wanted] = [join(work, "made.png"), join(work, "wanted.png")];
    writeFileSync(made, data);
    await sharp(join(here, "photo.jpg"))
      .resize(info.width, info.height, { fit: "fill" })
      .png()
      .toFile(wanted);
    const score = Number(
      execFileSync("ssimulacra2", [wanted, made], { encoding: "utf8" }).trim().split("\n").at(-1)
    );
    scores[file] = { width: info.width, height: info.height, score: +score.toFixed(1) };
  }
}
writeFileSync(join(here, "results/quality.json"), `${JSON.stringify(scores, null, 1)}\n`);
for (const [screen, rows] of Object.entries(screens))
  for (const [id, { file, heroKb }] of Object.entries(rows))
    console.log(screen, id, heroKb, "KB", scores[file].width, scores[file].score);
