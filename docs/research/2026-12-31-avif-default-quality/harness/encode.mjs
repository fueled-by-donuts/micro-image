// encode.mjs <source folder> <output folder>: asks each proxy container for every image and width.
// Ports: NEW is this branch, NEW444 the same image with AVIF_CHROMA=4:4:4, OLD the container before it.
import fs from "node:fs";
import { createServer } from "node:http";

const [, , source, out] = process.argv;
const { NEW = "4201", NEW444 = "4202", OLD = "4203" } = process.env;
const widths = { "lowlight-render": [640, 256], "ice-sky": [1200, 828, 640, 256] };

const origin = createServer((request, response) => {
  const path = source + request.url.split("?")[0];
  response.setHeader("content-type", path.endsWith(".png") ? "image/png" : "image/jpeg");
  fs.createReadStream(path).pipe(response);
}).listen(7100, "127.0.0.1");

const jobs = [];
for (const file of fs.readdirSync(source)) {
  const name = file.replace(/\..*$/, "");
  for (const width of widths[name] ?? [1920, 1200, 828, 640, 256]) {
    const folder = `${out}/${name}/${width}`;
    fs.mkdirSync(folder, { recursive: true });
    const image = encodeURIComponent(`http://127.0.0.1:7100/${file}`);
    const add = (port, target, quality) =>
      jobs.push([
        `http://127.0.0.1:${port}/cache?image=${image}&width=${width}&format=avif${quality ? `&quality=${quality}` : ""}`,
        `${folder}/${target}.avif`,
      ]);
    add(NEW, "new");
    add(NEW444, "new444");
    add(OLD, "old");
    for (const quality of [53, 54, 55, 56, 57]) add(NEW444, `444-q${quality}`, quality);
    add(NEW, "auto-q56", 56);
    add(OLD, "oldserver-q56", 56);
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
console.log("encoded", jobs.length);
origin.close();
