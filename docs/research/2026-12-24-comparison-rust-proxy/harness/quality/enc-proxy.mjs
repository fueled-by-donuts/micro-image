// Every AVIF the running containers make of each source and width: the default, then q30-100.
// Port 4201 ships AVIF_CHROMA=auto (saved as ours420), 4202 runs AVIF_CHROMA=4:4:4 (ours444).
import { createRequire } from "node:module";
import { createServer } from "node:http";
import fs from "node:fs";
const sharp = createRequire(import.meta.url)("/repo/node_modules/sharp");
const O = 7100,
  jobs = [];
const srv = createServer((q, r) => {
  r.setHeader("content-type", q.url.includes(".png") ? "image/png" : "image/jpeg");
  fs.createReadStream("src" + q.url.split("?")[0]).pipe(r);
}).listen(O, "127.0.0.1");
for (const f of fs.readdirSync("src").sort()) {
  const name = f.replace(/\.[^.]+$/, ""),
    buf = fs.readFileSync("src/" + f),
    { width: sw, chromaSubsampling } = await sharp(buf).metadata();
  console.log(name, sw, chromaSubsampling ?? "-");
  for (const W of [1920, 1200, 828, 640, 256].filter((w) => w <= sw)) {
    const dir = `out/${name}/${W}`;
    fs.mkdirSync(dir, { recursive: true });
    if (!fs.existsSync(dir + "/ref.png"))
      await sharp(buf)
        .resize({ width: W, kernel: "lanczos3" })
        .png()
        .toFile(dir + "/ref.png");
    const u = (port, q) =>
      `http://127.0.0.1:${port}/cache?image=${encodeURIComponent(`http://127.0.0.1:${O}/${f}`)}&width=${W}&format=avif${q ? "&quality=" + q : ""}`;
    jobs.push([u(4201), dir + "/shipped.avif"], [u(4202), dir + "/shipped444.avif"]);
    for (let q = 30; q <= 100; q += 2)
      jobs.push(
        [u(4201, q), `${dir}/ours420-q${q}.avif`],
        [u(4202, q), `${dir}/ours444-q${q}.avif`]
      );
  }
}
let i = 0,
  bad = 0;
await Promise.all(
  Array.from({ length: 12 }, async () => {
    while (i < jobs.length) {
      const [url, file] = jobs[i++];
      if (fs.existsSync(file)) continue;
      const r = await fetch(url),
        b = Buffer.from(await r.arrayBuffer());
      if (r.status !== 200 || r.headers.get("content-type") !== "image/avif") {
        bad++;
        console.log("BAD", r.status, file);
        continue;
      }
      fs.writeFileSync(file, b);
    }
  })
);
console.log("encoded", jobs.length, "bad", bad);
srv.close();
process.exit(bad ? 1 : 0);
