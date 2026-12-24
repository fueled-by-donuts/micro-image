// CPU per image for the 19 widths (100-1900) of one 5272px photo: the Rust container against imgproxy.
// Every round is a new source (a COM segment keyed by the URL's query), so nothing carries over between rounds.
import http from "node:http";
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";
const photo = readFileSync("/repo/apps/docs/public/neom-bA32w6lebJg-unsplash.jpg");
let hits = 0;
const srv = http
  .createServer((q, r) => {
    hits++;
    const t = Buffer.from(q.url),
      h = Buffer.alloc(4);
    h.writeUInt16BE(0xfffe);
    h.writeUInt16BE(t.length + 2, 2);
    const b = Buffer.concat([photo.subarray(0, 2), h, t, photo.subarray(2)]);
    r.writeHead(200, { "content-type": "image/jpeg", "content-length": b.length });
    r.end(b);
  })
  .listen(7000, "127.0.0.1");
const pid = {
  ours: execSync("pgrep micro-image | head -1").toString().trim(),
  imgp: execSync("pgrep -x imgproxy | head -1").toString().trim(),
};
const cpu = (p) => {
  const f = readFileSync(`/proc/${p}/stat`, "utf8").split(" ");
  return (+f[13] + +f[14]) * 10;
};
const widths = Array.from({ length: 19 }, (_, i) => (i + 1) * 100);
const url = (s, src, w, f) =>
  s === "ours"
    ? `http://127.0.0.1:4000/cache?image=${encodeURIComponent(src)}&width=${w}&format=${f}`
    : `http://127.0.0.1:8080/insecure/rs:fit:${w}:0/plain/${encodeURIComponent(src)}@${f}`;
async function run(s, f, id) {
  const src = `http://127.0.0.1:7000/photo.jpg?v=${id}`,
    todo = [...widths],
    a = cpu(pid[s]),
    t = performance.now();
  let bytes = 0;
  hits = 0;
  await Promise.all(
    [1, 2, 3].map(async () => {
      for (let w; (w = todo.shift());) {
        const r = await fetch(url(s, src, w, f));
        const b = await r.arrayBuffer();
        if (r.status !== 200 || !r.headers.get("content-type").includes(f))
          throw new Error(s + r.status + r.headers.get("content-type"));
        bytes += b.byteLength;
      }
    })
  );
  return { cpu: (cpu(pid[s]) - a) / 19, wall: performance.now() - t, bytes, hits };
}
const med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
for (const f of ["avif", "webp", "jpeg"]) {
  const o = { ours: [], imgp: [] };
  for (let i = 0; i < 6; i++)
    for (const s of i % 2 ? ["ours", "imgp"] : ["imgp", "ours"]) {
      const r = await run(s, f, `${f}-${s}-${i}`);
      if (i) o[s].push(r);
    }
  for (const s of ["ours", "imgp"])
    console.log(
      f,
      s,
      "cpu/img",
      med(o[s].map((r) => r.cpu)).toFixed(1),
      "range",
      o[s].map((r) => r.cpu.toFixed(1)).join(","),
      "wall",
      Math.round(med(o[s].map((r) => r.wall))),
      "KB",
      Math.round(o[s][0].bytes / 1024),
      "origin hits",
      o[s][0].hits
    );
}
srv.close();
process.exit();
