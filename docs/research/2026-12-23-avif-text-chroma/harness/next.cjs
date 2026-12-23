// Usage: NODE_ENV=production node next.cjs <src dir> <out dir>
// next/image's encode: Next 16.2.12's own optimizeImage() at quality 75 (AVIF is encoded at q55,
// effort 3, sharp's default 4:4:4). NODE_ENV=production halves sharp's concurrency as `next start` does.
// Writes <out>/<name>/<W>/next-avif55.avif for every width sweep.cjs produced.
const path = require("path"),
  fs = require("fs");
const { optimizeImage } = require("/w/next/node_modules/next/dist/server/image-optimizer");
const [SRC, OUT] = process.argv.slice(2);
(async () => {
  for (const f of fs.readdirSync(SRC).sort()) {
    const name = f.replace(/\.[^.]+$/, ""),
      buf = fs.readFileSync(path.join(SRC, f));
    if (!fs.existsSync(path.join(OUT, name))) continue;
    for (const W of fs.readdirSync(path.join(OUT, name))) {
      const file = path.join(OUT, name, W, "next-avif55.avif");
      if (!fs.existsSync(file))
        fs.writeFileSync(
          file,
          await optimizeImage({ buffer: buf, contentType: "image/avif", quality: 75, width: +W })
        );
    }
    console.log(name, "done");
  }
  const s = require("/w/next/node_modules/sharp");
  console.log(
    "next sharp",
    s.versions.sharp,
    "aom",
    s.versions.aom,
    "concurrency",
    s.concurrency()
  );
})();
