/** Scores out/*.avif|webp|jpeg against a lossless resize of photos/photo-0.jpg. Run from a folder with sharp. */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { readdirSync, statSync } from "node:fs";
const sharp = createRequire(process.cwd() + "/x.js")("sharp");
const here = import.meta.dirname;
for (const f of readdirSync(here + "/out").sort((a, b) =>
  a.split(".")[1].localeCompare(b.split(".")[1])
)) {
  const info = await sharp(`${here}/out/${f}`)
    .toColourspace("srgb")
    .removeAlpha()
    .png()
    .toFile("/tmp/made.png");
  await sharp(here + "/photos/photo-0.jpg")
    .resize(info.width, info.height, { fit: "fill" })
    .png()
    .toFile("/tmp/wanted.png");
  console.log(
    f,
    info.width + "x" + info.height,
    (statSync(`${here}/out/${f}`).size / 1024).toFixed(1) + "KB",
    execFileSync("ssimulacra2", ["/tmp/wanted.png", "/tmp/made.png"], { encoding: "utf8" })
      .trim()
      .split("\n")
      .at(-1)
  );
}
