// Measures when an above-the-fold <Image> starts and finishes loading: eager, lazy,
// and eager on a page that React builds in the browser. One page, one photo, with
// the real component, in Chromium at Lighthouse's phone settings.
//
//   npm run build
//   node docs/research/2026-12-26-docs-figures/harness/load-timeline.mjs
//
// CHROMIUM is a browser binary to use instead of the one playwright-core expects.
// The variants come from the live proxy once, then from this server, so no encode
// is timed.
import { mkdtempSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";

const root = fileURLToPath(new URL("../../../../", import.meta.url));
const require = createRequire(join(root, "apps/docs/package.json"));
const { chromium } = require("playwright-core");
const { rolldown } = createRequire(join(root, "packages/micro-image-image/package.json"))(
  "rolldown"
);

const PROXY = process.env.PROXY ?? "https://images.sirois.xyz/cache";
const PHOTO = "https://micro-image.sirois.xyz/neom-bA32w6lebJg-unsplash.jpg";
const RUNS = Number(process.env.RUNS) || 15;
const PORT = 3190;

/** Lighthouse's mobile preset: a mid-range phone on slow 4G. */
const phone = { width: 412, height: 823, density: 1.75, cpuSlowdown: 4 };
const network = {
  latency: 150,
  downloadThroughput: (1.6 * 1024 * 1024) / 8,
  uploadThroughput: 96000,
};

/** The server renders the first two. The last one's HTML is an empty element. */
const modes = {
  "eager-sizes": `loading="eager" sizes="100vw"`,
  lazy: ``,
  "in-browser": `loading="eager" sizes="100vw"`,
};

/** The page, once for the server and once for the browser. */
const app = (props) => `
  import React from "react";
  import Image, { ImageCacheProvider } from "@micro-image/image";
  export default function App() {
    React.useEffect(() => { performance.mark("hydrated"); }, []);
    return (
      <ImageCacheProvider provider="micro-image" cacheProxyUrl="/cache">
        <h1>Desert towers</h1>
        <Image src="${PHOTO}" width={5272} height={3948} objectFit="cover" alt="" ${props} />
        <p>${"The first light reaches the tallest rock. ".repeat(12)}</p>
      </ImageCacheProvider>
    );
  }`;

async function bundle(directory, name, code, options) {
  const input = join(root, "apps/docs", `.timeline-${name}.jsx`);
  const { rmSync } = await import("node:fs");
  writeFileSync(input, code);
  try {
    const build = await rolldown({
      input,
      ...options,
      transform: { jsx: "react-jsx", define: { "process.env.NODE_ENV": '"production"' } },
    });
    const { output } = await build.write({
      file: join(directory, `${name}.mjs`),
      format: "esm",
      minify: options.platform === "browser",
      codeSplitting: false,
    });
    return output[0];
  } finally {
    rmSync(input, { force: true });
  }
}

const directory = mkdtempSync(join(tmpdir(), "timeline-"));
const pages = {};
for (const [mode, props] of Object.entries(modes)) {
  const server = await bundle(
    directory,
    `${mode}-server`,
    `${app(props)}
     import { renderToString } from "react-dom/server";
     export const html = renderToString(<App />);`,
    { platform: "node" }
  );
  const inBrowser = mode === "in-browser";
  const client = await bundle(
    directory,
    `${mode}-client`,
    `${app(props)}
     import { createRoot, hydrateRoot } from "react-dom/client";
     const root = document.getElementById("root");
     ${inBrowser ? "createRoot(root).render(<App />)" : "hydrateRoot(root, <App />)"};`,
    { platform: "browser" }
  );
  const { html } = await import(pathToFileURL(join(directory, server.fileName)).href);
  pages[mode] = {
    script: client.code,
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Timeline</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>body{margin:0;font:18px/1.5 sans-serif}h1,p{margin:16px}</style>
<script type="module" src="/${mode}.js"></script></head><body><div id="root">${inBrowser ? "" : html}</div></body></html>`,
  };
}

const variants = new Map();
async function variant(width) {
  if (!variants.has(width)) {
    const url = `${PROXY}?image=${encodeURIComponent(PHOTO)}&width=${width}`;
    const response = await fetch(url, { headers: { Accept: "image/avif,*/*;q=0.8" } });
    variants.set(width, Buffer.from(await response.arrayBuffer()));
  }
  return variants.get(width);
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url, "http://localhost");
  const send = (type, body) =>
    response
      .writeHead(200, {
        "Content-Type": type,
        "Content-Encoding": "gzip",
        "Cache-Control": "no-store",
      })
      .end(gzipSync(body));
  if (url.pathname === "/cache") {
    const body = await variant(url.searchParams.get("width"));
    response.writeHead(200, { "Content-Type": "image/avif" }).end(body);
  } else if (url.pathname.endsWith(".js")) {
    send("text/javascript", pages[url.pathname.slice(1, -3)].script);
  } else if (url.pathname.slice(1) in pages) {
    send("text/html; charset=utf-8", pages[url.pathname.slice(1)].html);
  } else {
    response.writeHead(404).end();
  }
}).listen(PORT);

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });

async function load(mode) {
  const context = await browser.newContext({
    viewport: { width: phone.width, height: phone.height },
    deviceScaleFactor: phone.density,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, ...network });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: phone.cpuSlowdown });
  await page.addInitScript(() => {
    window.largest = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries())
        if (entry.element?.tagName === "IMG") window.largest = entry.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
  });

  const requests = new Map();
  let origin;
  cdp.on("Network.requestWillBeSent", ({ requestId, timestamp, type, request }) => {
    origin ??= timestamp;
    requests.set(requestId, { type, url: request.url, start: timestamp });
  });
  cdp.on("Network.loadingFinished", ({ requestId, timestamp, encodedDataLength }) => {
    Object.assign(requests.get(requestId) ?? {}, { end: timestamp, bytes: encodedDataLength });
  });

  await page.goto(`http://localhost:${PORT}/${mode}`, { waitUntil: "load" });
  await page.waitForFunction(() => window.largest > 0, undefined, { timeout: 20_000 });
  await page.waitForTimeout(200);
  const marks = await page.evaluate(() => ({
    firstPaint: performance.getEntriesByName("first-contentful-paint")[0].startTime,
    hydrated: performance.getEntriesByName("hydrated")[0].startTime,
    imagePainted: window.largest,
  }));
  await context.close();

  const ms = (timestamp) => Math.round((timestamp - origin) * 1000);
  const span = (type) => {
    const found = [...requests.values()].filter((request) => request.type === type);
    if (found.length !== 1) throw new Error(`${mode}: ${found.length} ${type} requests`);
    const [{ start, end, bytes, url }] = found;
    return {
      start: ms(start),
      end: ms(end),
      bytes,
      width: Number(new URL(url).searchParams.get("width")) || undefined,
    };
  };
  return {
    html: span("Document"),
    script: span("Script"),
    image: span("Image"),
    ...Object.fromEntries(Object.entries(marks).map(([name, value]) => [name, Math.round(value)])),
  };
}

const results = {};
for (const mode of Object.keys(modes)) {
  await load(mode); // fills the variants
  const loads = [];
  for (let run = 0; run < RUNS; run++) loads.push(await load(mode));
  loads.sort((a, b) => a.imagePainted - b.imagePainted);
  // one whole load, so its events belong together
  results[mode] = loads[Math.floor(RUNS / 2)];
  const painted = loads.map((run) => run.imagePainted);
  console.log(mode, JSON.stringify(results[mode]), `painted ${painted[0]}-${painted.at(-1)} ms`);
}
await browser.close();
server.close();

const out = new URL("../../../../apps/docs/src/figures/data/load-timeline.json", import.meta.url);
writeFileSync(out, JSON.stringify(results, null, 2) + "\n");
console.log(`wrote ${fileURLToPath(out)}`);
