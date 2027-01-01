/**
 * What each image server spends on a photo it has not seen: CPU per image from /proc, the wait
 * for one image, and peak memory. Writes results/proxies.json. proxies.sh starts the servers.
 *   node proxies.mjs [rounds]
 */
import { execSync } from "node:child_process";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import http from "node:http";
import { join } from "node:path";

const here = import.meta.dirname;
const rounds = Number(process.argv[2]) || 5;
const sources = {
  "/camera.jpg": readFileSync(join(here, "photos/photo-0.jpg")),
  "/small.jpg": readFileSync(join(here, "photos/small.jpg")),
};
// a comment with the address in it makes every source new, so nobody can answer from a cache
http
  .createServer((request, response) => {
    const body = sources[request.url.split("?")[0]];
    const text = Buffer.from(request.url);
    const head = Buffer.from([0xff, 0xfe, 0, text.length + 2]);
    const parts = [body.subarray(0, 2), head, text, body.subarray(2)];
    response.writeHead(200, {
      "content-type": "image/jpeg",
      "content-length": parts.reduce((total, { length }) => total + length, 0),
    });
    response.end(Buffer.concat(parts));
  })
  .listen(7200, "127.0.0.1");

const quality = { avif: 50, webp: 75, jpeg: 75 };
const encoded = encodeURIComponent;
const servers = {
  "micro-image": {
    find: "pgrep -x micro-image-cac",
    url: (src, w, f) =>
      `:7201/cache?image=${encoded(src)}&width=${w}&format=${f}&quality=${quality[f]}`,
  },
  imgproxy: {
    find: "pgrep -x imgproxy",
    url: (src, w, f) =>
      `:7202/insecure/rs:fit:${w}:0/plain/${encoded(src)}@${f === "jpeg" ? "jpg" : f}`,
  },
  ipx: {
    find: "pgrep -f ipx/dist/cli.mjs",
    url: (src, w, f) => `:7203/w_${w},f_${f},q_${quality[f]}/${encoded(src)}`,
  },
  imagor: {
    find: "pgrep -x imagor",
    url: (src, w, f) =>
      `:7204/unsafe/${w}x0/filters:format(${f}):quality(${quality[f]})/${encoded(src)}`,
  },
  thumbor: {
    find: "pgrep -f bin/thumbor",
    url: (src, w, f) =>
      `:7205/unsafe/${w}x0/filters:format(${f}):quality(${quality[f]})/${encoded(src)}`,
  },
};
const names = Object.keys(servers);

const stat = (pid) => readFileSync(`/proc/${pid}/stat`, "utf8").split(") ").at(-1).split(" ");
function tree(root) {
  const parents = readdirSync("/proc")
    .filter((name) => /^\d+$/.test(name))
    .flatMap((pid) => {
      try {
        return [[+pid, +stat(pid)[1]]];
      } catch {
        return []; // it ended while we looked
      }
    });
  const found = [root];
  for (const pid of found)
    for (const [child, parent] of parents) if (parent === pid) found.push(child);
  return found;
}
// proc counts in hundredths of a second
const cpuMs = ({ pids }) =>
  pids.reduce((sum, pid) => sum + (+stat(pid)[11] + +stat(pid)[12]) * 10, 0);
const peakMb = ({ pids }) =>
  pids.reduce(
    (sum, pid) =>
      sum + +/VmHWM:\s+(\d+)/.exec(readFileSync(`/proc/${pid}/status`, "utf8"))[1] / 1024,
    0
  );

let version = Date.now();
async function get(name, path, width, format, source = ++version) {
  const url = `http://127.0.0.1${servers[name].url(`http://127.0.0.1:7200${path}?v=${source}`, width, format)}`;
  const started = performance.now();
  const response = await fetch(url);
  const body = Buffer.from(await response.arrayBuffer());
  const type = response.headers.get("content-type");
  if (!response.ok || !type.includes(format))
    throw new Error(`${name} ${url} ${response.status} ${type}`);
  return { bytes: body.length, ms: performance.now() - started, body };
}
/** Runs the jobs three at a time. */
async function three(jobs) {
  const todo = [...jobs];
  const done = [];
  const work = async () => {
    for (let job; (job = todo.shift());) done.push(await job());
  };
  await Promise.all([work(), work(), work()]);
  return done;
}
const median = (all) => all.toSorted((a, b) => a - b)[all.length >> 1];
const round1 = (value) => +value.toFixed(1);

for (const server of Object.values(servers)) {
  server.pids = tree(+execSync(server.find).toString().trim().split("\n")[0]);
}
for (const name of names) {
  await get(name, "/camera.jpg", 1200, "webp");
  const before = names.map((one) => cpuMs(servers[one]));
  await get(name, "/camera.jpg", 1200, "webp");
  const spent = names.map((one, index) => cpuMs(servers[one]) - before[index]);
  console.log(name, "CPU spent by each server", spent.join(" "));
  if (spent.some((ms, index) => (names[index] === name ? ms < 50 : ms > 30))) {
    throw new Error(`wrong process for ${name}`);
  }
}

const widths = Array.from({ length: 19 }, (_, index) => (index + 1) * 100);
const formats = ["avif", "webp", "jpeg"];
const single = (path, width, count) =>
  formats.map((format) => ({
    label: `${path} ${width} ${format}`,
    jobs: (name) => Array.from({ length: count }, () => () => get(name, path, width, format)),
  }));
const rows = [
  ...formats.map((format) => ({
    label: `srcset ${format}`,
    jobs: (name) => {
      const source = ++version;
      return widths.map((width) => () => get(name, "/camera.jpg", width, format, source));
    },
  })),
  ...single("/camera.jpg", 1200, 30),
  ...single("/small.jpg", 400, 120),
];

const results = { date: new Date().toISOString().slice(0, 10), rounds, cpu: {}, wait: {} };
for (const { label, jobs } of rows) {
  const cpu = Object.fromEntries(names.map((name) => [name, []]));
  const kb = {};
  // the first round warms them up, and each round starts with another server
  for (let round = 0; round <= rounds; round++) {
    for (let index = 0; index < names.length; index++) {
      const name = names[(index + round) % names.length];
      const work = jobs(name);
      const before = cpuMs(servers[name]);
      const made = await three(work);
      if (round > 0) cpu[name].push((cpuMs(servers[name]) - before) / work.length);
      kb[name] = made.reduce((total, { bytes }) => total + bytes, 0) / made.length / 1024;
    }
  }
  results.cpu[label] = Object.fromEntries(
    names.map((name) => [
      name,
      {
        ms: round1(median(cpu[name])),
        min: round1(Math.min(...cpu[name])),
        max: round1(Math.max(...cpu[name])),
        kb: round1(kb[name]),
      },
    ])
  );
  console.log(label, JSON.stringify(results.cpu[label]));
}
results.peakMb = Object.fromEntries(names.map((name) => [name, Math.round(peakMb(servers[name]))]));
console.log("peak MB", JSON.stringify(results.peakMb));

// one at a time, as the first visitor waits for it
for (const format of formats) {
  const waits = Object.fromEntries(names.map((name) => [name, []]));
  for (let round = 0; round < 15; round++) {
    for (let index = 0; index < names.length; index++) {
      const name = names[(index + round) % names.length];
      waits[name].push((await get(name, "/camera.jpg", 1200, format)).ms);
    }
  }
  results.wait[format] = Object.fromEntries(
    names.map((name) => [name, Math.round(median(waits[name]))])
  );
  console.log("wait", format, JSON.stringify(results.wait[format]));
}
writeFileSync(join(here, "results/proxies.json"), `${JSON.stringify(results, null, 1)}\n`);
process.exit();
