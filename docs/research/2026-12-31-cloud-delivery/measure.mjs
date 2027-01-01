// Times the Worker against the proxy on one machine, and adds up the CPU the Worker used.
//   npm run build -w micro-image-cache && node docs/research/2026-12-31-cloud-delivery/measure.mjs
// Everything is on loopback and the store is a local file, so the times say what the code costs
// and nothing about Cloudflare's network.
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import http from "node:http";

const root = new URL("../../../", import.meta.url).pathname;
const photo = readFileSync(`${root}apps/docs/public/neom-bA32w6lebJg-unsplash.jpg`);
const origin = http.createServer((_request, response) =>
  response.writeHead(200, { "content-type": "image/jpeg" }).end(photo)
);
origin.listen(0, "127.0.0.1");
await once(origin, "listening");
const at = `http://127.0.0.1:${origin.address().port}`;

const proxyPort = "3091";
const local = spawn(process.execPath, ["local.mjs", at], {
  cwd: `${root}apps/cloud`,
  env: { ...process.env, TRUSTED_ORIGINS: at, PROXY_PORT: proxyPort },
  stdio: ["ignore", "pipe", "inherit"],
});
const [line] = await once(local.stdout, "data");
const worker = String(line).match(/image address: (\S+)/)[1];
const proxy = `http://localhost:${proxyPort}/cache`;

/** CPU seconds of every process started by `local.mjs`, by command. */
function cpu() {
  const rows = execFileSync("ps", ["-axo", "pid=,ppid=,time=,comm="], { encoding: "utf8" })
    .trim()
    .split("\n")
    .map((row) =>
      row
        .trim()
        .match(/^(\d+)\s+(\d+)\s+(\S+)\s+(.*)$/)
        .slice(1)
    );
  const seconds = (time) => time.split(":").reduce((total, part) => total * 60 + Number(part), 0);
  const total = { workerd: 0, proxy: 0 };
  const walk = (parent) => {
    for (const [pid, ppid, time, command] of rows) {
      if (ppid !== String(parent)) continue;
      if (command.includes("workerd")) total.workerd += seconds(time);
      else if (command.includes("node")) total.proxy += seconds(time);
      walk(pid);
    }
  };
  walk(local.pid);
  return total;
}

const agent = new http.Agent({ keepAlive: true });
const get = (base, query, headers) =>
  new Promise((resolve, reject) => {
    const started = performance.now();
    http
      .get(
        `${base}?${new URLSearchParams({ image: `${at}/photo.jpg`, ...query })}`,
        { agent, headers },
        (response) => {
          let size = 0;
          response.on("data", (part) => (size += part.length));
          response.on("end", () =>
            resolve({ status: response.statusCode, size, ms: performance.now() - started })
          );
        }
      )
      .on("error", reject);
  });

const median = (values) => values.toSorted((a, b) => a - b)[values.length >> 1];
const p95 = (values) => values.toSorted((a, b) => a - b)[Math.floor(values.length * 0.95)];
const show = (name, values) =>
  console.log(
    `${name.padEnd(44)} median ${median(values).toFixed(2)} ms, p95 ${p95(values).toFixed(2)} ms`
  );

const accept = { accept: "image/avif,image/webp,*/*" };
const direct = { ...accept, authorization: "Bearer local-access" };
const widths = Array.from({ length: 19 }, (_, i) => String((i + 1) * 100));

// an unmeasured request each, so neither side pays for starting up or for the download
await get(worker, { width: "50" }, accept);
await get(proxy, { width: "51" }, direct);

const made = [];
for (const width of widths) made.push((await get(worker, { width }, accept)).ms);
show(`made on request, ${widths.length} widths, through the Worker`, made);
await new Promise((resolve) => setTimeout(resolve, 1000));

for (const [name, base, headers] of [
  ["held by the proxy, asked directly", proxy, direct],
  ["in the store, through the Worker", worker, accept],
]) {
  for (const width of widths) await get(base, { width }, headers);
  const times = [];
  const before = cpu();
  for (let i = 0; i < 5000; i++) {
    const answer = await get(base, { width: widths[i % widths.length] }, headers);
    if (answer.status !== 200) throw new Error(`answered ${answer.status}`);
    times.push(answer.ms);
  }
  const after = cpu();
  show(name, times);
  const each = (key) => (((after[key] - before[key]) * 1000) / times.length).toFixed(2);
  console.log(`  CPU per request: Worker runtime ${each("workerd")} ms, proxy ${each("proxy")} ms`);
}

local.kill("SIGTERM");
await once(local, "exit");
origin.close();
origin.closeAllConnections();
agent.destroy();
