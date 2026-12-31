/**
 * Loads every recorded page in a real browser over HTTP/2, on a connection of 10 Mbps with 40 ms
 * of latency, and writes what each one cost to results/<browser>.json.
 *   node measure.mjs chromium|firefox|webkit [runs]
 * ONLY=ipx,imagor measures those and keeps the other results.
 * The pages, scripts and photos all come from memory, so no server's speed is in the numbers.
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createSecureServer } from "node:http2";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import playwright from "playwright-core";

const [, , name = "chromium", times = "9"] = process.argv;
const MBPS = Number(process.env.MBPS) || 10;
const LATENCY = Number(process.env.LATENCY) || 40;
const here = import.meta.dirname;
const types = {
  avif: "image/avif",
  webp: "image/webp",
  jpg: "image/jpeg",
  js: "text/javascript",
  css: "text/css",
  html: "text/html; charset=utf-8",
};
const screens = {
  Phone: { viewport: { width: 375, height: 812 }, deviceScaleFactor: 3 },
  Laptop: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 },
  Desktop: { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 },
};

const pages = {};
for (const file of readdirSync(join(here, "recordings")).filter((f) => f.endsWith(".json"))) {
  const manifest = JSON.parse(readFileSync(join(here, "recordings", file), "utf8"));
  pages[file.replace(".json", "")] = Object.fromEntries(
    Object.entries(manifest).map(([path, stored]) => {
      const extension = stored.split(".").pop();
      const raw = readFileSync(join(here, "recordings/files", stored));
      const packed = /html|js|css/.test(extension);
      return [
        path,
        { body: packed ? gzipSync(raw, { level: 6 }) : raw, extension, packed, stored },
      ];
    })
  );
}

let slow = false;
let log = [];
let start = 0;
// one pipe for everything in flight: the most urgent answers go first and equals take turns
const active = [];
let last = performance.now();
let credit = 0;
setInterval(() => {
  const now = performance.now();
  credit = active.length ? credit + (now - last) * MBPS * 125 : 0;
  last = now;
  while (credit > 0 && active.length > 0) {
    const top = Math.min(...active.map(({ urgency }) => urgency));
    const [one] = active.splice(
      active.findIndex(({ urgency }) => urgency === top),
      1
    );
    const size = Math.min(1460, one.body.length - one.at);
    one.response.write(one.body.subarray(one.at, one.at + size));
    one.at += size;
    credit -= size;
    if (one.at < one.body.length) active.push(one);
    else {
      one.response.end();
      one.entry.end = performance.now() - start;
    }
  }
}, 1);

const server = createSecureServer(
  { key: readFileSync(process.env.KEY), cert: readFileSync(process.env.CERT) },
  (request, response) => {
    const now = performance.now();
    const [, , id, rest = ""] = /^\/(versus-live)\/([^/]+)(\/.*)?$/.exec(request.url) ?? [];
    const found = pages[id]?.[rest];
    // a browser also asks for the site's icon, whenever it likes
    if (!id) return response.writeHead(404).end();
    if (rest === "/") start = now;
    const entry = {
      path: rest,
      start: now - start,
      found: Boolean(found),
      extension: found?.extension,
      bytes: found?.body.length,
    };
    log.push(entry);
    if (!found) return response.writeHead(404).end();
    const headers = { "content-type": types[found.extension], "content-length": found.body.length };
    if (found.packed) headers["content-encoding"] = "gzip";
    const urgency = Number(/u=(\d)/.exec(request.headers.priority ?? "")?.[1] ?? 3);
    const send = () => {
      response.writeHead(200, headers);
      active.push({ response, body: found.body, at: 0, entry, urgency });
    };
    if (slow) setTimeout(send, LATENCY);
    else
      response
        .writeHead(200, headers)
        .end(found.body, () => (entry.end = performance.now() - start));
  }
);
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const origin = `https://127.0.0.1:${server.address().port}`;

const browser = await playwright[name].launch();
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function load(id, screen, throttled) {
  const context = await browser.newContext({ ...screen, ignoreHTTPSErrors: true });
  const page = await context.newPage();
  slow = throttled;
  log = [];
  try {
    await page.goto(`${origin}/versus-live/${id}/`, { waitUntil: "load", timeout: 30_000 });
    await page.waitForFunction(() =>
      [...document.images].every((image) => image.complete && image.naturalWidth > 0)
    );
    await pause(300);
    const hero = await page.evaluate(() => {
      const image = document.querySelector(".hero img");
      return { url: image.currentSrc, box: image.getBoundingClientRect().width * devicePixelRatio };
    });
    const missing = log.filter(({ found }) => !found);
    if (missing.length) throw new Error(`${id} asked for ${missing.map(({ path }) => path)}`);
    const sum = (test) =>
      log
        .filter(({ extension }) => test.test(extension))
        .reduce((total, { bytes }) => total + bytes, 0) / 1024;
    const path = new URL(hero.url);
    const key = `${path.pathname}${path.search}`.slice(`/versus-live/${id}`.length);
    const own = log.filter((entry) => entry.path === key);
    if (own.length !== 1) throw new Error(`${id} loaded its photo ${own.length} times`);
    const images = log.filter(({ extension }) => /avif|webp|jpg/.test(extension));
    return {
      ms: own[0].end,
      from: own[0].start,
      heroKb: own[0].bytes / 1024,
      file: pages[id][key].stored,
      need: Math.round(hero.box),
      photosKb: sum(/avif|webp|jpg/),
      jsKb: sum(/^js$/),
      allMs: Math.max(...images.map(({ end }) => end)),
      photos: images.length,
    };
  } finally {
    await context.close();
  }
}

const middle = (values) => values.toSorted((a, b) => a - b)[values.length >> 1];
const results = {
  browser: `${name} ${browser.version()}`,
  mbps: MBPS,
  latency: LATENCY,
  runs: Number(times),
  screens: {},
};
const only = process.env.ONLY?.split(",");
const ids = Object.keys(pages).filter((id) => !only || only.includes(id));
const file = join(here, `results/${name}${process.env.TAG ?? ""}.json`);
const kept = only ? JSON.parse(readFileSync(file, "utf8")) : undefined;
for (const key of ["browser", "mbps", "latency", "runs"])
  if (kept && kept[key] !== results[key])
    throw new Error(`the other results have ${key} ${kept[key]}`);
for (const [screenName, screen] of Object.entries(screens)) {
  const runs = Object.fromEntries(ids.map((id) => [id, []]));
  for (let run = 0; run < Number(times); run++) {
    // each round starts with another page, so none always follows the same one
    for (let index = 0; index < ids.length; index++) {
      const id = ids[(index + run) % ids.length];
      runs[id].push(await load(id, screen, true).catch(() => load(id, screen, true)));
    }
  }
  const measured = Object.fromEntries(
    ids.map((id) => {
      const all = runs[id];
      const ms = all.map((one) => one.ms);
      const { file: hero, need, photos } = all[0];
      const row = {
        ms: Math.round(middle(ms)),
        min: Math.round(Math.min(...ms)),
        max: Math.round(Math.max(...ms)),
        allMs: Math.round(middle(all.map((one) => one.allMs))),
        heroKb: +all[0].heroKb.toFixed(1),
        photosKb: +all[0].photosKb.toFixed(1),
        photos,
        jsKb: +all[0].jsKb.toFixed(1),
        file: hero,
        need,
      };
      if (new Set(all.map((one) => one.file)).size > 1) row.unstable = true;
      console.log(name, screenName, id, JSON.stringify(row));
      return [id, row];
    })
  );
  results.screens[screenName] = { ...kept?.screens[screenName], ...measured };
}
mkdirSync(join(here, "results"), { recursive: true });
writeFileSync(file, `${JSON.stringify(results, null, 1)}\n`);
await browser.close();
process.exit();
