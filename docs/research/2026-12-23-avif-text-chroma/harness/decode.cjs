// Usage: node decode.cjs <out dir>. Decodes every .avif to PNG with one decoder (sharp 0.35.3).
const sharp = require("/w/sharp/node_modules/sharp");
const fs = require("fs"),
  path = require("path");
sharp.cache(false);
const OUT = process.argv[2];
(async () => {
  let n = 0,
    bad = 0;
  for (const name of fs
    .readdirSync(OUT)
    .filter((d) => fs.statSync(path.join(OUT, d)).isDirectory()))
    for (const W of fs.readdirSync(path.join(OUT, name))) {
      const dir = path.join(OUT, name, W),
        ref = await sharp(path.join(dir, "ref.png")).metadata();
      for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".avif"))) {
        const png = path.join(dir, f.replace(/\.avif$/, ".dec.png"));
        if (fs.existsSync(png)) continue;
        const i = await sharp(path.join(dir, f))
          .removeAlpha()
          .png({ compressionLevel: 1 })
          .toFile(png);
        if (i.width !== ref.width || i.height !== ref.height) {
          bad++;
          console.log("DIM MISMATCH", dir, f);
        }
        n++;
      }
    }
  console.log("decoded", n, "mismatch", bad);
})();
