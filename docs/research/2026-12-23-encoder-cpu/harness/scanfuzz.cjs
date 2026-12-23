// Checks jpeg-scans.ts against files sharp cannot write: odd sampling factors, restart markers, odd sizes. Needs cjpeg (libjpeg-turbo).
const sharp = require("/w/sharp/node_modules/sharp"),
  fs = require("fs"),
  { execFileSync } = require("child_process"),
  { dropUnusedScans } = require("/w/h/jpeg-scans.cjs");
sharp.cache(false);
(async () => {
  let n = 0,
    d = 0,
    bad = 0;
  for (const f of ["skin-portrait.jpg", "neom-landscape.jpg", "ui-dark.png"])
    for (const [W, H] of [
      [1600, 1200],
      [1601, 1199],
      [1999, 777],
      [2333, 3001],
    ]) {
      const ppm = "/tmp/f.ppm",
        data = await sharp("/w/src/" + f)
          .resize(W, H, { fit: "fill" })
          .removeAlpha()
          .raw()
          .toBuffer();
      fs.writeFileSync(ppm, Buffer.concat([Buffer.from(`P6\n${W} ${H}\n255\n`), data]));
      for (const sample of ["1x1", "2x1", "1x2", "2x2", "4x1", "4x2", "1x1,2x2,1x1"])
        for (const restart of [[], ["-restart", "1"], ["-restart", "7B"]])
          for (const q of ["60", "92"]) {
            const j = execFileSync(
              "cjpeg",
              ["-quality", q, "-sample", sample, "-progressive", "-optimize", ...restart, ppm],
              { maxBuffer: 1e9 }
            );
            for (const w of [64, Math.floor(W / 9), Math.floor(W / 8), 300]) {
              const box = { width: w, height: 4096 },
                o = dropUnusedScans(j, box);
              n++;
              if (o === j) continue;
              d++;
              const r = await Promise.all(
                [j, o].map((b) =>
                  sharp(b)
                    .resize({ ...box, fit: "inside", withoutEnlargement: true })
                    .raw()
                    .toBuffer()
                )
              );
              if (!r[0].equals(r[1])) {
                bad++;
                console.log("DIFF", f, W, H, sample, restart, q, w);
              }
            }
          }
    }
  console.log({ calls: n, dropped: d, different: bad });
})();
