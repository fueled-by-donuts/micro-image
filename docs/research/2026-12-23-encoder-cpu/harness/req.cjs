// req.cjs <image file> <width> <format> <reps> [drop]  The proxy's compress() on one source, in a fresh process.
// One warm-up, then `reps` runs. Prints cpu_ms wall_ms bytes sha. CONC sets sharp.concurrency. LD_PRELOAD selects another libvips-cpp.so.
const sharp = require("/w/sharp/node_modules/sharp"),
  fs = require("fs"),
  [, , f, w, fmt, reps, drop] = process.argv;
sharp.concurrency(+(process.env.CONC || 1));
sharp.cache(false);
const src = fs.readFileSync("/w/src/" + f),
  box = { width: +w, height: 4096 };
const strip = drop ? require("/w/h/jpeg-scans.cjs").dropUnusedScans : (b) => b;
const enc = {
  avif: (s) => s.avif({ quality: 50, effort: 3, chromaSubsampling: "4:2:0" }),
  webp: (s) => s.webp({ quality: 75 }),
  jpeg: (s) => s.jpeg({ mozjpeg: true, optimiseScans: false, quality: 75 }),
  png: (s) => s.png({ adaptiveFiltering: true }),
  raw: (s) => s.raw(),
}[fmt];
const one = () =>
  enc(
    sharp(strip(src, box), { ignoreIcc: f.startsWith("neom") }).resize({
      ...box,
      fit: "inside",
      withoutEnlargement: true,
    })
  ).toBuffer();
(async () => {
  let b = await one();
  const c = process.cpuUsage(),
    t = process.hrtime.bigint();
  for (let i = 0; i < +reps; i++) b = await one();
  const u = process.cpuUsage(c);
  console.log(
    ((u.user + u.system) / 1e3 / reps).toFixed(2),
    (Number(process.hrtime.bigint() - t) / 1e6 / reps).toFixed(2),
    b.length,
    require("crypto").createHash("sha256").update(b).digest("hex").slice(0, 12)
  );
})();
