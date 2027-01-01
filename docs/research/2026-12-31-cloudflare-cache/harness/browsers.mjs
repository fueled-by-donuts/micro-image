// A real <img> in Chromium, Firefox and WebKit: which format arrives, does it decode, how long.
// node browsers.mjs https://host [urls]      (needs playwright and its three browsers)
import http from "node:http";
import * as playwright from "playwright";

const host = process.argv[2];
const count = Number(process.argv[3] ?? 10);
const run = Date.now();
const base = 500 + (run % 700); // new widths each run, so the proxy has not made them yet
const image = encodeURIComponent("https://picsum.photos/id/1015/1600/1000.jpg");
const at = (xs, p) =>
  xs.toSorted((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(xs.length * p))].toFixed(0);
let bad = 0;

const site = http
  .createServer((_, res) =>
    res.writeHead(200, { "content-type": "text/html" }).end("<!doctype html><body>")
  )
  .listen(0, "127.0.0.1");
await new Promise((resolve) => site.once("listening", resolve));
const page0 = `http://127.0.0.1:${site.address().port}/`;
const warm = `${host}/cache?image=${image}&width=20`;

const engines = [];
for (const name of ["chromium", "firefox", "webkit"]) {
  engines.push({ name, browser: await playwright[name].launch(), first: [], repeat: [], seen: {} });
}

const load = async (engine, url, bucket) => {
  // A new context each time, so no browser cache. A 20px image opens the connection first.
  const context = await engine.browser.newContext();
  const page = await context.newPage();
  page.setDefaultTimeout(20_000);
  await page.goto(page0);
  const show = (src) =>
    page.evaluate(
      (src) =>
        new Promise((resolve) => {
          const img = new Image();
          const start = performance.now();
          const done = () => resolve({ ms: performance.now() - start, width: img.naturalWidth });
          img.onload = done;
          img.onerror = done;
          img.src = src;
          document.body.append(img);
        }),
      src
    );
  await show(warm);
  const answer = page.waitForResponse((r) => r.url() === url);
  const { ms, width } = await show(url);
  const headers = (await answer).headers();
  const key = `${headers["content-type"]} ${headers["cf-cache-status"]}`;
  if (width === 0) bad++;
  if (bucket) {
    engine[bucket].push(ms);
    engine.seen[`${bucket}: ${key}`] = (engine.seen[`${bucket}: ${key}`] ?? 0) + 1;
  }
  await context.close();
};

for (let i = 0; i < count; i++) {
  for (const engine of engines) {
    // Its own URL for timing, so that "first" really is the first request.
    const url = `${host}/cache?image=${image}&width=${base + i * 4 + engines.indexOf(engine)}&run=${run}`;
    await load(engine, url, "first");
    await new Promise((r) => setTimeout(r, 300));
    for (let n = 0; n < 3; n++) await load(engine, url, "repeat");
  }
  // One URL for all three, starting with a different browser each time, after a JPEG-only client.
  const shared = `${host}/cache?image=${image}&width=${base + i * 4 + 3}&run=${run}`;
  await (await fetch(shared, { headers: { accept: "image/jpeg" } })).arrayBuffer();
  for (const n of [0, 1, 2, 3, 4, 5]) await load(engines[(i + n) % 3], shared);
}
for (const e of engines) {
  console.log(
    `${new URL(host).host} ${e.name} ${e.browser.version()}: first p50 ${at(e.first, 0.5)} ms (n=${e.first.length}), repeat p50 ${at(e.repeat, 0.5)} p90 ${at(e.repeat, 0.9)} ms (n=${e.repeat.length}), ${JSON.stringify(e.seen)}`
  );
  await e.browser.close();
}
site.close();
console.log(bad ? `${bad} images did not decode` : "every image decoded");
process.exitCode = bad ? 1 : 0;
