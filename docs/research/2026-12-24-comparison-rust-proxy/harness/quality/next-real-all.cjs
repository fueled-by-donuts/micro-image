// Encode every source/width through Next 16.2.12's own optimizeImage() at q=75 (AVIF -> q55), with
// NODE_ENV=production so getSharp() halves sharp's concurrency exactly as `next start` does.
// Writes out/<name>/<W>/nextreal-avif55.avif and nextreal-webp75.webp next to the sweep.
const path = require("path"),
  fs = require("fs");
const { optimizeImage } = require(
  require.resolve("next/dist/server/image-optimizer", { paths: [process.argv[2]] })
);
const root = path.resolve(__dirname, ".."),
  OUT = path.join(root, "out"),
  SRC = path.join(root, "src");
(async () => {
  for (const f of fs.readdirSync(SRC).sort()) {
    const name = f.replace(/\.[^.]+$/, ""),
      buf = fs.readFileSync(path.join(SRC, f));
    for (const W of fs.readdirSync(path.join(OUT, name))) {
      for (const [ct, id] of [
        ["image/avif", "nextreal-avif55.avif"],
        ["image/webp", "nextreal-webp75.webp"],
      ]) {
        if (fs.existsSync(path.join(OUT, name, W, id))) continue;
        const real = await optimizeImage({ buffer: buf, contentType: ct, quality: 75, width: +W });
        fs.writeFileSync(path.join(OUT, name, W, id), real);
      }
    }
    console.log(name, "done");
  }
  console.log(
    "concurrency",
    require(
      require.resolve("sharp", {
        paths: [require.resolve("next/package.json", { paths: [process.argv[2]] })],
      })
    ).concurrency()
  );
})();
