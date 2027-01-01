// Time until the first byte and the last byte, on a connection that is already open.
// node timing.mjs https://host [pairs]
import https from "node:https";

const host = process.argv[2];
const pairs = Number(process.argv[3] ?? 20);
const agent = new https.Agent({ keepAlive: true, maxSockets: 1 });
const accept = "image/avif,image/webp,*/*;q=0.8";

const get = (path) =>
  new Promise((resolve, reject) => {
    const start = performance.now();
    https
      .get(host + path, { agent, headers: { accept } }, (res) => {
        const first = performance.now() - start;
        let bytes = 0;
        res.on("data", (c) => (bytes += c.length));
        res.on("end", () =>
          resolve({ first, all: performance.now() - start, bytes, status: res.statusCode, cf: res.headers["cf-cache-status"], ray: res.headers["cf-ray"] }),
        );
      })
      .on("error", reject);
  });
const sorted = (xs) => xs.toSorted((a, b) => a - b);
const at = (xs, p) => sorted(xs)[Math.min(xs.length - 1, Math.floor(xs.length * p))].toFixed(0);

const run = Date.now();
await get("/"); // opens the connection
// new: the proxy has to make the file. edge-new: the proxy has it, this edge doesn't (an unknown
// parameter changes Cloudflare's key and not the proxy's). repeat: asked for a moment ago.
const rows = { new: [], "edge-new": [], repeat: [] };
const base = 500 + (run % 1000);
for (let i = 0; i < pairs; i++) {
  const image = encodeURIComponent("https://picsum.photos/id/1015/1600/1000.jpg");
  const path = `/cache?image=${image}&width=${base + i}&run=${run}`;
  rows.new.push(await get(path));
  rows["edge-new"].push(await get(`${path}b`));
  // The edge stores the file after it has answered.
  await new Promise((r) => setTimeout(r, 300));
  for (let n = 0; n < 3; n++) rows.repeat.push(await get(path));
}
for (const [name, list] of Object.entries(rows)) {
  const cf = {};
  for (const r of list) cf[r.cf] = (cf[r.cf] ?? 0) + 1;
  const f = list.map((r) => r.first);
  const a = list.map((r) => r.all);
  console.log(
    `${new URL(host).host} ${list[0].ray.split("-")[1]} ${name} n=${list.length} first byte p50 ${at(f, 0.5)} p90 ${at(f, 0.9)} ms, whole file p50 ${at(a, 0.5)} p90 ${at(a, 0.9)} ms, ${JSON.stringify(cf)}, not 200: ${list.filter((r) => r.status !== 200).length}`,
  );
}
agent.destroy();
