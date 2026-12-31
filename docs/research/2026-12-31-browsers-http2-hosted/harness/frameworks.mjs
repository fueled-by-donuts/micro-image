/**
 * Time until the eager image finishes in the Vue, Svelte, Solid and Preact example apps, with and
 * without `fetchpriority`, over HTTP/2 at 10 Mbps and 40 ms. The server sends urgent answers first.
 *
 *   node examples/run.mjs vue --dir <apps>/vue      (and svelte-vite, solid, preact)
 *   node frameworks.mjs <apps>                      (key.pem and cert.pem for 127.0.0.1 in <apps>)
 *
 * SCRIPT_KB adds a script of that size to the page's head, for an app larger than the example.
 */
import { existsSync, readFileSync } from "node:fs";
import { createSecureServer } from "node:http2";
import { randomBytes } from "node:crypto";
import { join } from "node:path";
import { chromium } from "playwright-core";
import sharp from "sharp";

const apps = process.argv[2];
const names = ["vue", "svelte-vite", "solid", "preact"];
const RUNS = Number(process.env.RUNS) || 15;
const SCRIPT_KB = Number(process.env.SCRIPT_KB) || 0;
const BYTES_PER_MS = (10 * 1024 * 1024) / 8 / 1000;
const LATENCY = 40;
const PORT = 5443;
const types = { html: "text/html", js: "text/javascript", css: "text/css", jpg: "image/jpeg" };
const extra = Buffer.from(`/*${randomBytes(SCRIPT_KB * 512).toString("hex")}*/`);

const images = new Map();
async function image(app, url) {
  const query = new URL(url, "https://x").searchParams;
  const width = Number(query.get("width"));
  const file = query.get("image").split("/").pop();
  const key = `${file} ${width}`;
  if (!images.has(key)) {
    const source = sharp(join(apps, app, "dist/assets", file)).resize({ width });
    images.set(key, await source.avif({ quality: 50 }).toBuffer());
  }
  return images.get(key);
}

let state = { app: "", priority: true };
let started = 0;
let log = [];
const active = [];
let last = performance.now();
let credit = 0;
setInterval(() => {
  const now = performance.now();
  credit = active.length ? credit + (now - last) * BYTES_PER_MS : 0;
  last = now;
  while (credit > 0 && active.length > 0) {
    const top = Math.min(...active.map((x) => x.urgency));
    const [answer] = active.splice(
      active.findIndex((x) => x.urgency === top),
      1
    );
    const part = answer.body.subarray(answer.at, answer.at + 1460);
    answer.response.write(part);
    answer.at += part.length;
    credit -= part.length;
    if (answer.at < answer.body.length) active.push(answer);
    else {
      answer.response.end();
      answer.entry.end = performance.now() - started;
    }
  }
}, 1);

createSecureServer(
  { key: readFileSync(join(apps, "key.pem")), cert: readFileSync(join(apps, "cert.pem")) },
  async (request, response) => {
    const arrived = performance.now();
    const { app, priority } = state;
    const path = request.url.split("?")[0];
    if (path === "/") started = arrived;
    const entry = { url: request.url, urgency: undefined, end: undefined };
    let body;
    let type;
    if (path === "/cache") {
      body = await image(app, request.url);
      type = "image/avif";
    } else if (path === "/extra.js") {
      body = extra;
      type = types.js;
    } else {
      const file = join(apps, app, "dist", path === "/" ? "index.html" : path);
      if (!existsSync(file)) return response.writeHead(404).end();
      type = types[file.split(".").pop()];
      body = readFileSync(file);
      if (type === types.html || type === types.js) {
        let text = body.toString().replaceAll(/http:\/\/127\.0\.0\.1:\d+\/cache/g, "/cache");
        if (!priority) text = text.replaceAll("fetchpriority", "data-priority");
        if (type === types.html && SCRIPT_KB)
          text = text.replace("</head>", '<script type="module" src="/extra.js"></script></head>');
        body = Buffer.from(text);
      }
    }
    entry.urgency = Number(/u=(\d)/.exec(request.headers.priority ?? "")?.[1] ?? 3);
    entry.bytes = body.length;
    log.push(entry);
    setTimeout(
      () => {
        response.writeHead(200, { "content-type": type, "content-length": body.length });
        active.push({ response, body, at: 0, urgency: entry.urgency, entry });
      },
      Math.max(0, LATENCY - (performance.now() - arrived))
    );
  }
).listen(PORT, "127.0.0.1");

const browser = await chromium.launch(
  process.env.CHROME ? { executablePath: process.env.CHROME } : {}
);
async function load(width, height, deviceScaleFactor) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor,
    ignoreHTTPSErrors: true,
  });
  log = [];
  try {
    const page = await context.newPage();
    await page.goto(`https://127.0.0.1:${PORT}/`, { waitUntil: "load" });
    await page.waitForTimeout(200);
    const url = await page.evaluate(() => {
      const { pathname, search } = new URL(document.querySelector("img[loading=eager]").currentSrc);
      return pathname + search;
    });
    // The page shows the same photo again further down, in a lazy image of another width.
    const lazy = await page.evaluate(() =>
      [...document.querySelectorAll("img[loading=lazy]")].map((i) => i.currentSrc)
    );
    if (lazy.some((other) => other.endsWith(url))) throw new Error("both images use one file");
    const eager = log.filter((e) => e.url === url);
    const others = log.filter((e) => /hero/.test(e.url) && e.url !== url);
    eager.others = others.map((e) => new URL(e.url, "https://x").searchParams.get("width"));
    return eager;
  } finally {
    await context.close();
  }
}

const middle = (xs) => xs.toSorted((a, b) => a - b)[xs.length >> 1];
const viewports = { phone: [375, 812, 3], laptop: [1280, 800, 2], desktop: [1920, 1080, 1] };
console.log(`Chromium ${browser.version()}, median of ${RUNS}, extra script ${SCRIPT_KB} KB\n`);
console.log("| App | Screen | Without, ms | With, ms | Urgency | Image KB | Fetches |");
console.log("| --- | --- | ---: | ---: | --- | ---: | --- |");
for (const app of names)
  for (const [screen, viewport] of Object.entries(viewports)) {
    const cells = { false: [], true: [] };
    for (let run = -1; run < RUNS; run++)
      for (const priority of run % 2 ? [true, false] : [false, true]) {
        state = { app, priority };
        const hero = await load(...viewport);
        // the first pair fills the image cache
        if (run >= 0) cells[priority].push(hero);
      }
    const of = (pick) => [cells.false, cells.true].map(pick);
    const ms = of((runs) => runs.map((hero) => Math.max(...hero.map((e) => e.end))));
    const show = (xs) =>
      `${Math.round(middle(xs))} (${Math.round(Math.min(...xs))}–${Math.round(Math.max(...xs))})`;
    const urgency = of((runs) => [...new Set(runs.flat().map((e) => e.urgency))].join("/"));
    const fetches = of((runs) =>
      [...new Set(runs.map((hero) => `${hero.length}, other widths ${hero.others}`))].join(" or ")
    );
    const kb = Math.round(cells.true[0][0].bytes / 1024);
    console.log(
      `| ${app} | ${screen} | ${show(ms[0])} | ${show(ms[1])} | ${urgency.join(" → ")} | ${kb} | ${fetches.join(" → ")} |`
    );
  }
await browser.close();
process.exit(0);
