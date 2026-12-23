// Usage: VIPS_CONCURRENCY=1 [CPU_WIDTHS=1200,640] node cpu.cjs <src dir> <rounds> <out tsv> [image ...]
// Encode-only CPU (user + system, whole process) per AVIF option, one libvips thread as in production.
// Each case is resized once to raw RGB, then every option encodes the same pixels. Options alternate
// within a round and the round order flips every round, so drift on the host hits all options alike.
// henc rows time the encode inside henc (one warm-up, then one timed encode) and add no Node overhead.
const sharp = require("/w/sharp/node_modules/sharp");
const fs = require("fs"),
  path = require("path"),
  { execFileSync } = require("child_process");
sharp.cache(false);
sharp.concurrency(1);
const [SRC, ROUNDS, OUT, ...ONLY] = process.argv.slice(2);
const WIDTHS = (process.env.CPU_WIDTHS ?? "1920,1200,828,640,256").split(",").map(Number);
const opts = [
  { id: "s420-q50", a: { quality: 50, effort: 3, chromaSubsampling: "4:2:0" } },
  { id: "s444-q49", a: { quality: 49, effort: 3, chromaSubsampling: "4:4:4" } },
  { id: "s444-q50", a: { quality: 50, effort: 3, chromaSubsampling: "4:4:4" } },
  { id: "s420ssim-q50", a: { quality: 50, effort: 3, chromaSubsampling: "4:2:0", tune: "ssim" } },
  { id: "havg420-q50", henc: ["speed=6", "ds=average"] },
  { id: "hsy420-q50", henc: ["speed=6", "ds=sharp"] },
];
const cpu = () => {
  const u = process.cpuUsage();
  return (u.user + u.system) / 1e3;
};
(async () => {
  const lines = ["image\twidth\toption\tround\tcpu_ms\tbytes"];
  for (const f of fs.readdirSync(SRC).sort()) {
    const name = f.replace(/\.[^.]+$/, "");
    if (ONLY.length && !ONLY.includes(name)) continue;
    const buf = fs.readFileSync(path.join(SRC, f)),
      { width: sw } = await sharp(buf).metadata();
    for (const W of WIDTHS.filter((w) => w <= sw)) {
      const { data, info } = await sharp(buf)
        .resize({ width: W })
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      const rgb = `/tmp/cpu-${process.pid}.rgb`;
      fs.writeFileSync(rgb, data);
      const raw = { raw: { width: info.width, height: info.height, channels: 3 } };
      for (const o of opts) if (!o.henc) await sharp(data, raw).avif(o.a).toBuffer(); // warm-up
      for (let r = 0; r < +ROUNDS; r++) {
        const order = r % 2 ? [...opts].reverse() : opts;
        for (const o of order) {
          let ms, bytes;
          if (o.henc) {
            const out = execFileSync("/w/h/henc", [
              rgb,
              String(info.width),
              String(info.height),
              `/tmp/cpu-${process.pid}.avif`,
              "aom",
              "50",
              "1",
              ...o.henc,
            ])
              .toString()
              .trim()
              .split(" ");
            ms = +out[0];
            bytes = +out[2];
          } else {
            const c0 = cpu();
            const b = await sharp(data, raw).avif(o.a).toBuffer();
            ms = cpu() - c0;
            bytes = b.length;
          }
          lines.push([name, W, o.id, r, ms.toFixed(2), bytes].join("\t"));
        }
      }
      console.log(name, W, "done");
    }
  }
  fs.writeFileSync(OUT, lines.join("\n") + "\n");
})();
