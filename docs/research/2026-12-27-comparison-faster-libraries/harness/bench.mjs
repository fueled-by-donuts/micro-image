// CPU per image of each server, from /proc, for the comparison page's three proxy tables.
// node bench.mjs /sources /out   (servers already running, see run.sh)
//
// The origin adds a comment holding the URL to every image it serves, so each URL has new source
// bytes and no server can answer from a cache. The pixels never change.
import { appendFileSync, readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { crc32 } from "node:zlib";
import { execSync } from "node:child_process";
import http from "node:http";

const [sources, out] = process.argv.slice(2);
const mime = { jpg: "jpeg", png: "png", webp: "webp", gif: "gif" };
const kindOf = (file) => mime[file.split(".").pop()];
const files = Object.fromEntries(
  ["fixed", "kinds"].flatMap((d) =>
    readdirSync(`${sources}/${d}`).map((f) => [`/${d}/${f}`, readFileSync(`${sources}/${d}/${f}`)])
  )
);

function unique(body, kind, text) {
  const t = Buffer.from(text);
  if (kind === "jpeg") {
    const head = Buffer.alloc(4);
    head.writeUInt16BE(0xfffe);
    head.writeUInt16BE(t.length + 2, 2);
    return Buffer.concat([body.subarray(0, 2), head, t, body.subarray(2)]);
  }
  if (kind === "png") {
    const data = Buffer.concat([Buffer.from("tEXtComment\0"), t]);
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length - 4);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(data) >>> 0);
    // after the 8-byte signature and the 25-byte IHDR chunk
    return Buffer.concat([body.subarray(0, 33), length, data, crc, body.subarray(33)]);
  }
  // decoders of WebP and GIF stop at the end of the image
  return Buffer.concat([body, t]);
}
http
  .createServer((req, res) => {
    const path = req.url.split("?")[0];
    const body = unique(files[path], kindOf(path), req.url);
    res.writeHead(200, {
      "content-type": `image/${kindOf(path)}`,
      "content-length": body.length,
    });
    res.end(body);
  })
  .listen(7000, "127.0.0.1");

// main's container is started before pr's
const proxy = (port) => (src, w, f) => ({
  url: `http://127.0.0.1:${port}/cache?image=${encodeURIComponent(src)}&width=${w}${f ? `&format=${f}` : ""}`,
});
const servers = {
  main: { find: "pgrep -o micro-image", request: proxy(4000) },
  pr: { find: "pgrep -n micro-image", request: proxy(4001) },
  imgproxy: {
    find: "pgrep -x imgproxy",
    request: (src, w, f, kind) => ({
      url: `http://127.0.0.1:8080/insecure/rs:fit:${w}:0/plain/${encodeURIComponent(src)}@${(f ?? kind) === "jpeg" ? "jpg" : (f ?? kind)}`,
    }),
  },
  next: {
    find: "echo $NEXT_PID",
    request: (src, w, f) => ({
      url: `http://127.0.0.1:4002/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=75`,
      accept: f ? `image/${f}` : "image/*",
    }),
  },
  ipx: {
    find: "echo $IPX_PID",
    request: (src, w, f, kind) => ({
      url: `http://127.0.0.1:4003/w_${w},f_${f ?? kind},q_${(f ?? kind) === "avif" ? (process.env.AVIF_QUALITY ?? 50) : 75}/${encodeURIComponent(src)}`,
    }),
  },
};

const stat = (pid) => readFileSync(`/proc/${pid}/stat`, "utf8").split(") ").at(-1).split(" ");
function tree(root) {
  const parents = readdirSync("/proc")
    .filter((p) => /^\d+$/.test(p))
    .flatMap((p) => {
      try {
        return [[+p, +stat(p)[1]]];
      } catch {
        return []; // it ended while we looked
      }
    });
  const found = [root];
  for (let i = 0; i < found.length; i++)
    for (const [pid, parent] of parents) if (parent === found[i]) found.push(pid);
  return found;
}
const cpuMs = (s) => s.pids.reduce((sum, p) => sum + (+stat(p)[11] + +stat(p)[12]) * 10, 0);
const peakMb = (s) =>
  Math.max(
    ...s.pids.map(
      (p) => +readFileSync(`/proc/${p}/status`, "utf8").match(/VmHWM:\s+(\d+)/)[1] / 1024
    )
  );

let id = Date.now();
const hashes = {};
async function get(name, path, width, format, version = ++id) {
  const kind = kindOf(path);
  const { url, accept } = servers[name].request(
    `http://127.0.0.1:7000${path}?v=${version}`,
    width,
    format,
    kind
  );
  const res = await fetch(url, accept ? { headers: { accept } } : {});
  const body = Buffer.from(await res.arrayBuffer());
  const type = res.headers.get("content-type");
  if (res.status !== 200 || !type.includes(format ?? kind))
    throw new Error(`${name} ${url} ${res.status} ${type}`);
  (hashes[`${path} ${width} ${format ?? kind}`] ??= {})[name] = createHash("sha256")
    .update(body)
    .digest("hex")
    .slice(0, 16);
  return body.length;
}
/** Runs the jobs three at a time and returns their results. */
async function three(jobs) {
  const todo = [...jobs.entries()];
  const results = [];
  await Promise.all(
    [1, 2, 3].map(async () => {
      for (let job; (job = todo.shift());) results[job[0]] = await job[1]();
    })
  );
  return results;
}
const median = (a) => a.toSorted((x, y) => x - y)[a.length >> 1];
const rotate = (names, round) => names.map((_, i) => names[(i + round) % names.length]);

/** Every row on every server, `rounds` times after a warm-up, with the servers' order rotating. */
async function table(title, names, rounds, rows) {
  const lines = [`\n${title}`];
  for (const row of rows) {
    const cpu = {};
    const bytes = {};
    for (let round = 0; round <= rounds; round++)
      for (const name of rotate(names, round)) {
        const jobs = row.jobs(name);
        const before = cpuMs(servers[name]);
        const sizes = await three(jobs);
        const per = (cpuMs(servers[name]) - before) / jobs.length;
        if (round) (cpu[name] ??= []).push(per);
        bytes[name] = row.total ? sizes.reduce((a, b) => a + b) : sizes[0];
      }
    for (const name of names) {
      const c = cpu[name];
      lines.push(
        [
          row.label,
          name,
          `${median(c).toFixed(1)} ms`,
          `range ${Math.min(...c).toFixed(1)}-${Math.max(...c).toFixed(1)}`,
          `${bytes[name]} B`,
        ].join("\t")
      );
    }
    console.log(lines.slice(-names.length).join("\n"));
  }
  appendFileSync(`${out}/results.tsv`, `${lines.join("\n")}\n`);
}
const memory = (when) =>
  appendFileSync(
    `${out}/results.tsv`,
    `\nPeak resident memory ${when}\n${Object.entries(servers)
      .map(([n, s]) => `${n}\t${peakMb(s).toFixed(0)} MB`)
      .join("\n")}\n`
  );

// Find each server's processes, and check that a request to it costs them CPU and nobody else.
for (const s of Object.values(servers))
  s.pids = tree(+execSync(s.find).toString().trim().split("\n")[0]);
for (const name of Object.keys(servers)) {
  await get(name, "/fixed/photo.jpg", 1200, "webp");
  const before = Object.values(servers).map(cpuMs);
  await get(name, "/fixed/photo.jpg", 1200, "webp");
  const spent = Object.values(servers).map((s, i) => cpuMs(s) - before[i]);
  console.log(name, servers[name].pids.join(), "CPU spent per server", spent.join(" "));
  if (spent.some((ms, i) => (Object.keys(servers)[i] === name ? ms < 80 : ms > 30)))
    throw new Error(`wrong process for ${name}`);
}

const repeat = (n, job) => Array.from({ length: n }, () => job);
const single = (path, width, format, n) => ({
  label: `${path.split("/").pop()} -> ${width}w ${format ?? kindOf(path)}`,
  jobs: (name) => repeat(n, () => get(name, path, width, format)),
});

await table("A new source for every request", ["main", "pr", "imgproxy"], 5, [
  single("/fixed/synth.jpg", 400, undefined, 240),
  single("/fixed/synth.jpg", 400, "webp", 240),
  single("/fixed/synth.jpg", 400, "avif", 240),
  single("/fixed/synth.png", 400, undefined, 240),
  single("/fixed/photo.jpg", 1200, undefined, 60),
  single("/fixed/photo.jpg", 1200, "webp", 60),
]);
memory("after the first table");

const widths = Array.from({ length: 19 }, (_, i) => (i + 1) * 100);
await table(
  "All 19 widths of one 5272px photo",
  ["main", "pr", "imgproxy"],
  5,
  ["avif", "webp", "jpeg"].map((format) => ({
    label: format,
    total: true,
    jobs: (name) => {
      const version = ++id;
      return widths.map((w) => () => get(name, "/fixed/photo.jpg", w, format, version));
    },
  }))
);

const kinds =
  "camera.jpg photo.jpg p3.jpg cmyk.jpg photo.png ui.png alpha.png deep.png photo.webp alpha.webp photo.gif ui.gif";
await table(
  "Every kind of image, to 800w",
  ["main", "pr", "next", "ipx", "imgproxy"],
  5,
  kinds.split(" ").flatMap((f) => {
    const own = kindOf(f);
    return [own, "webp", "avif"]
      .filter((x, i, all) => all.indexOf(x) === i)
      .map((format) => {
        const n = format === "avif" ? 9 : 24;
        return single(`/kinds/${f}`, 800, format === own && own !== "webp" ? undefined : format, n);
      });
  })
);
memory("after every table");

const compared = Object.entries(hashes).filter(([, h]) => h.main && h.pr);
const different = compared.filter(([, h]) => h.main !== h.pr).map(([k]) => k);
const line = `\nOutputs of main and pr: ${compared.length} compared, ${different.length} different ${different.join(", ")}\n`;
appendFileSync(`${out}/results.tsv`, line);
console.log(line);
process.exit();
