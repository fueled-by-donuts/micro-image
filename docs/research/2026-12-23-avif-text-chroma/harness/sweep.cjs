// Usage: node sweep.cjs <src dir> <out dir> <image name> [set] [width]
// Encodes one source at every width with every AVIF option this study compares.
// set "main" (default): the full option list. set "threads": 4:2:0 sweep only, used with libvips'
// default thread count to see whether threads alone move the scores.
// micro-image's pipeline: sharp(buf).resize({width}).avif({quality, effort: 3, chromaSubsampling}).
// Reference: the same resize, lossless (lanczos3 is sharp's default kernel, so the pixels match).
const sharp = require("/w/sharp/node_modules/sharp");
const fs = require("fs"),
  path = require("path"),
  { execFileSync } = require("child_process");
sharp.cache(false);
if (process.env.ONE_THREAD) sharp.concurrency(1);
const [SRC, OUT, NAME, SET = "main", ONLY_W] = process.argv.slice(2);
const WIDTHS = [1920, 1200, 828, 640, 256];
const range = (a, b, s) => {
  const r = [];
  for (let q = a; q <= b; q += s) r.push(q);
  return r;
};
const sh =
  (cs, q, extra = {}) =>
  (s) =>
    s.avif({ quality: q, effort: 3, chromaSubsampling: cs, ...extra });
const configs =
  SET === "threads"
    ? range(30, 100, 2).map((q) => ({ id: `s420-q${q}`, enc: sh("4:2:0", q) }))
    : [
        ...range(30, 100, 2).map((q) => ({ id: `s420-q${q}`, enc: sh("4:2:0", q) })),
        ...[...range(30, 100, 2), 45, 47, 49, 51, 53].map((q) => ({
          id: `s444-q${q}`,
          enc: sh("4:4:4", q),
        })),
        // libaom tune: sharp's default 'auto' lets libheif pick iq for YCbCr stills with libaom >= 3.13.
        ...range(30, 100, 4).map((q) => ({
          id: `s420ssim-q${q}`,
          enc: sh("4:2:0", q, { tune: "ssim" }),
        })),
        ...range(30, 100, 4).map((q) => ({
          id: `s444ssim-q${q}`,
          enc: sh("4:4:4", q, { tune: "ssim" }),
        })),
        { id: "s420iq-q50", enc: sh("4:2:0", 50, { tune: "iq" }) }, // must equal s420-q50 if auto = iq
        // libheif's sharp-YUV chroma downsampling, which sharp cannot select: henc, speed 6 = effort 3.
        ...range(30, 100, 4).map((q) => ({ id: `hsy420-q${q}`, henc: ["speed=6", "ds=sharp"], q })),
        // The same build with average downsampling is the baseline for sharp-YUV: its 4:2:0 files are
        // within 0.2% of sharp's but not identical (this libheif links libsharpyuv; sharp's does not).
        ...range(30, 100, 4).map((q) => ({
          id: `havg420-q${q}`,
          henc: ["speed=6", "ds=average"],
          q,
        })),
        { id: "havg444-q50", henc: ["speed=6", "ds=average", "chroma=444"], q: 50 }, // must equal s444-q50
      ];
(async () => {
  const f = fs.readdirSync(SRC).find((f) => f.replace(/\.[^.]+$/, "") === NAME),
    buf = fs.readFileSync(path.join(SRC, f));
  const { width: sw } = await sharp(buf).metadata();
  for (const W of WIDTHS.filter((w) => w <= sw && (!ONLY_W || w === +ONLY_W))) {
    const dir = path.join(OUT, NAME, String(W));
    fs.mkdirSync(dir, { recursive: true });
    const ref = path.join(dir, "ref.png");
    if (!fs.existsSync(ref))
      await sharp(buf).resize({ width: W, kernel: "lanczos3" }).png().toFile(ref);
    const rgb = path.join(dir, "in.rgb");
    const { data, info } = await sharp(buf)
      .resize({ width: W })
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    fs.writeFileSync(rgb, data);
    for (const c of configs) {
      const file = path.join(dir, `${c.id}.avif`);
      if (fs.existsSync(file)) continue;
      if (c.henc)
        execFileSync("/w/h/henc", [
          rgb,
          String(info.width),
          String(info.height),
          file,
          "aom",
          String(c.q),
          "0",
          ...c.henc,
        ]);
      else fs.writeFileSync(file, await c.enc(sharp(buf).resize({ width: W })).toBuffer());
    }
    fs.unlinkSync(rgb);
    console.log(NAME, W, "done");
  }
})();
