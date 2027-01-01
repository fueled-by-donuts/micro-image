/**
 * CPU, file size and memory of image servers on photos they have not seen. Each server is its own
 * container; CPU and memory come from the containers' cgroups, so child processes count too.
 *   node servers.mjs [rounds]     (servers.sh starts everything)
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import http from "node:http";
const rounds = Number(process.argv[2]) || 5;
const ids = JSON.parse(readFileSync("ids.json", "utf8"));
const sources = {
  "/camera.jpg": readFileSync("photos/photo-0.jpg"),
  "/small.jpg": readFileSync("photos/small.jpg"),
};
// a comment with the address in it makes every source new, so nobody can answer from a cache
http
  .createServer((request, response) => {
    const path = Object.keys(sources).find((name) => request.url.includes(name));
    if (!path) return response.writeHead(404).end();
    const body = sources[path];
    const text = Buffer.from(request.url);
    const parts = [
      body.subarray(0, 2),
      Buffer.from([0xff, 0xfe, 0, text.length + 2]),
      text,
      body.subarray(2),
    ];
    const whole = Buffer.concat(parts);
    response.writeHead(200, {
      "content-type": "image/jpeg",
      "content-length": whole.length,
      etag: `"${text.toString("hex")}"`,
    });
    response.end(request.method === "HEAD" ? undefined : whole);
  })
  .listen(7200);
const quality = { avif: 50, webp: 75, jpeg: 75 };
const e = encodeURIComponent;
const short = (f) => (f === "jpeg" ? "jpg" : f);
const servers = {
  "micro-image": (s, w, f) => `micro:4000/cache?image=${e(s)}&width=${w}&format=${f}`,
  imgproxy: (s, w, f) => `imgproxy:8080/insecure/rs:fit:${w}:0/plain/${e(s)}@${short(f)}`,
  weserv: (s, w, f) => `weserv:80/?url=${e(s)}&w=${w}&output=${short(f)}&q=${quality[f]}`,
  flyimg: (s, w, f) => `flyimg:80/upload/w_${w},q_${quality[f]},o_${short(f)}/${s}`,
  "image-optimize": (s, w, f) =>
    `optimize:3000/optimize?src=${e(s)}&size=${w}&format=${f}&quality=${quality[f]}`,
  "webp-server-go": (s, w, f) =>
    f === "jpeg" ? undefined : `webpgo-${f}:3333/${s.split("/").slice(3).join("/")}?width=${w}`,
  imaginary: (s, w, f) =>
    f === "avif"
      ? undefined
      : `imaginary:9000/resize?url=${e(s)}&width=${w}&type=${f}&quality=${quality[f]}`,
};
const names = Object.keys(servers);
const origin = "http://" + process.env.ORIGIN + ":7200";
const groups = (name) => ids[name].map((id) => `/cg/docker/${id}`);
const cpuMs = (name) =>
  groups(name).reduce(
    (t, g) => t + +/usage_usec (\d+)/.exec(readFileSync(`${g}/cpu.stat`, "utf8"))[1] / 1000,
    0
  );
const anon = (name) =>
  groups(name).reduce(
    (t, g) => t + +/^anon (\d+)/m.exec(readFileSync(`${g}/memory.stat`, "utf8"))[1] / 1048576,
    0
  );
const peak = Object.fromEntries(names.map((n) => [n, 0]));
setInterval(() => {
  for (const n of names) peak[n] = Math.max(peak[n], anon(n));
}, 50).unref();
let version = Date.now();
async function get(name, path, width, format, source = ++version) {
  const url = "http://" + servers[name](`${origin}/${source}${path}`, width, format);
  const response = await fetch(url, { headers: { accept: `image/${format},*/*;q=0.1` } });
  const body = Buffer.from(await response.arrayBuffer());
  const type = response.headers.get("content-type") ?? "";
  if (!response.ok || !type.includes(format))
    throw new Error(`${name} ${url} ${response.status} ${type} ${body.subarray(0, 200)}`);
  return body;
}
async function three(jobs) {
  const todo = [...jobs],
    done = [];
  const work = async () => {
    for (let job; (job = todo.shift());) done.push(await job());
  };
  await Promise.all([work(), work(), work()]);
  return done;
}
const median = (all) => all.toSorted((a, b) => a - b)[all.length >> 1];
const formats = ["avif", "webp", "jpeg"];
const can = {};
mkdirSync("out", { recursive: true });
for (const f of formats) {
  can[f] = [];
  for (const n of names) {
    if (!servers[n]("http://a/b?c", 1, f)) continue;
    try {
      writeFileSync(`out/${n}.${f}`, await get(n, "/camera.jpg", 1200, f));
      can[f].push(n);
    } catch (error) {
      console.log("CANNOT", f, String(error).slice(0, 400));
    }
  }
}
if (process.argv[2] === "0") process.exit();
const widths = Array.from({ length: 19 }, (_, i) => (i + 1) * 100);
const rows = [
  ...formats.map((f) => [
    `srcset ${f}`,
    f,
    (n) => {
      const s = ++version;
      return widths.map((w) => () => get(n, "/camera.jpg", w, f, s));
    },
  ]),
  ...formats.map((f) => [
    `/camera.jpg 1200 ${f}`,
    f,
    (n) => Array.from({ length: 18 }, () => () => get(n, "/camera.jpg", 1200, f)),
  ]),
  ...formats.map((f) => [
    `/small.jpg 400 ${f}`,
    f,
    (n) => Array.from({ length: 60 }, () => () => get(n, "/small.jpg", 400, f)),
  ]),
];
const results = { date: new Date().toISOString().slice(0, 10), rounds, cpu: {} };
for (const [label, f, jobs] of rows) {
  const cpu = {},
    kb = {};
  for (let r = 0; r <= rounds; r++)
    for (let i = 0; i < can[f].length; i++) {
      const n = can[f][(i + r) % can[f].length];
      const work = jobs(n),
        before = cpuMs(n),
        made = await three(work);
      await new Promise((d) => setTimeout(d, 60));
      if (r) (cpu[n] ??= []).push((cpuMs(n) - before) / work.length);
      kb[n] = made.reduce((t, b) => t + b.length, 0) / made.length / 1024;
    }
  const own = median(cpu["micro-image"]);
  results.cpu[label] = Object.fromEntries(
    can[f].map((n) => [
      n,
      {
        ms: +median(cpu[n]).toFixed(1),
        min: +Math.min(...cpu[n]).toFixed(1),
        max: +Math.max(...cpu[n]).toFixed(1),
        times: +(median(cpu[n]) / own).toFixed(2),
        kb: +kb[n].toFixed(1),
      },
    ])
  );
  console.log(
    label,
    JSON.stringify(
      Object.fromEntries(
        can[f].map((n) => [n, `${results.cpu[label][n].times}x ${results.cpu[label][n].kb}KB`])
      )
    )
  );
}
results.peakMb = Object.fromEntries(names.map((n) => [n, Math.round(peak[n])]));
console.log("peak", JSON.stringify(results.peakMb));
writeFileSync("results.json", JSON.stringify(results, null, 1) + "\n");
process.exit();
