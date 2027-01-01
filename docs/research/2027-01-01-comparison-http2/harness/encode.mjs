// Encodes every source at every width: next/image's own AVIF and WebP, and micro-image's AVIF at its
// default and at q30-100. Run where the Next.js app is installed, with the proxy container on PROXY,
// ORIGIN's address in its TRUSTED_ORIGINS, and UPSTREAM_MAX_BYTES=100000000 for the 63 MB PNG.
//   NODE_ENV=production node encode.mjs <sources> <output> <app folder>
import fs from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
const [, , source, out, app] = process.argv;
const { PROXY = "http://127.0.0.1:4100", ORIGIN = "3101" } = process.env;
const load = createRequire(`${app}/package.json`);
const { optimizeImage } = load("next/dist/server/image-optimizer/sharp.js");
const sharp = load("sharp");
const origin = createServer((request, response) => {
  const path = source + request.url.split("?")[0];
  response.setHeader("content-type", path.endsWith(".png") ? "image/png" : "image/jpeg");
  fs.createReadStream(path).pipe(response);
}).listen(Number(ORIGIN), "127.0.0.1");
const jobs = [];
for (const file of fs.readdirSync(source).sort()) {
  const name = file.replace(/\..*$/, "");
  const buffer = fs.readFileSync(`${source}/${file}`);
  const { width: sourceWidth } = await sharp(buffer).metadata();
  for (const width of [1920, 1200, 828, 640, 256].filter((w) => w <= sourceWidth)) {
    const folder = `${out}/${name}/${width}`;
    fs.mkdirSync(folder, { recursive: true });
    for (const type of ["avif", "webp"])
      fs.writeFileSync(
        `${folder}/next.${type}`,
        await optimizeImage({
          buffer,
          contentType: `image/${type}`,
          quality: 75,
          width,
          timeoutInSeconds: 60,
        })
      );
    const image = encodeURIComponent(`http://127.0.0.1:${ORIGIN}/${file}`);
    const url = `${PROXY}/cache?image=${image}&width=${width}&format=avif`;
    jobs.push([url, `${folder}/micro.avif`]);
    for (let q = 30; q <= 100; q += 2)
      jobs.push([`${url}&quality=${q}`, `${folder}/micro-q${q}.avif`]);
  }
}
let next = 0;
await Promise.all(
  Array.from({ length: 8 }, async () => {
    while (next < jobs.length) {
      const [url, target] = jobs[next++];
      const response = await fetch(url);
      if (!response.ok || response.headers.get("content-type") !== "image/avif")
        throw new Error(`${url} ${response.status}`);
      fs.writeFileSync(target, Buffer.from(await response.arrayBuffer()));
    }
  })
);
console.log("encoded", jobs.length, "by micro-image,", (jobs.length / 37) * 2, "by next/image");
origin.close();
