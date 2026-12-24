// Decode every encoded file to PNG with ONE decoder (root sharp), and check dims vs ref.
const sharp = require(process.env.SHARP);
const fs = require("fs"),
  path = require("path");
sharp.cache(false);
const OUT = process.env.OUT_DIR || "out";
(async () => {
  let n = 0,
    bad = 0;
  for (const name of fs
    .readdirSync(OUT)
    .filter((d) => fs.statSync(path.join(OUT, d)).isDirectory()))
    for (const W of fs.readdirSync(path.join(OUT, name))) {
      const dir = path.join(OUT, name, W);
      const ref = await sharp(path.join(dir, "ref.png")).metadata();
      for (const f of fs.readdirSync(dir).filter((f) => /\.(avif|webp)$/.test(f))) {
        const png = path.join(dir, f.replace(/\.(avif|webp)$/, ".dec.png"));
        if (!fs.existsSync(png)) {
          const i = await sharp(path.join(dir, f))
            .removeAlpha()
            .png({ compressionLevel: 1 })
            .toFile(png);
          if (i.width !== ref.width || i.height !== ref.height) {
            bad++;
            console.log("DIM MISMATCH", dir, f, i.width, i.height, ref.width, ref.height);
          }
          n++;
        }
      }
    }
  console.log("decoded", n, "mismatch", bad);
})();
