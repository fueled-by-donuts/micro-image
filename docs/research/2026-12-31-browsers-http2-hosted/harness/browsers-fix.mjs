/** Eager image load time in Chromium, Firefox and WebKit, through a relay that sets latency and bandwidth. */
import { createServer, request, Agent } from "node:http";
import { createSecureServer } from "node:http2";
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
const pw = createRequire("/w/pw/")("playwright-core");
const [, , browserName, basePort] = process.argv;
const BASE = Number(basePort);
const RUNS = Number(process.env.RUNS) || 7;
const MBPS = 10;
const LATENCY = 40;
const PROXY = "http://127.0.0.1:4100";
const agent = new Agent({ keepAlive: true });
const mime = {
  html: "text/html",
  webp: "image/webp",
  avif: "image/avif",
  jpg: "image/jpeg",
  js: "text/javascript",
  css: "text/css",
};

let throttled = false;
let log = [];
let t0 = 0;
// one shared 10 Mbps pipe: every answer in flight takes turns, a packet at a time
const active = [];
let last = performance.now();
let credit = 0;
setInterval(() => {
  const now = performance.now();
  if (active.length === 0) {
    credit = 0;
    last = now;
    return;
  }
  credit += (((now - last) / 1000) * (MBPS * 1024 * 1024)) / 8;
  last = now;
  while (credit > 0 && active.length > 0) {
    const top = Math.min(...active.map((x) => x.urgency));
    const [a] = active.splice(
      active.findIndex((x) => x.urgency === top),
      1
    );
    const n = Math.min(1460, a.body.length - a.at);
    a.response.write(a.body.subarray(a.at, a.at + n));
    a.at += n;
    credit -= n;
    if (a.at >= a.body.length) {
      a.response.end();
      a.done();
    } else active.push(a);
  }
}, 1);

/** H2=1 serves every page over HTTP/2, as real sites are, and sends the most urgent answers first. */
const H2 = process.env.H2 === "1";
const SCHEME = H2 ? "https" : "http";
const serverFor = (handler) =>
  H2
    ? createSecureServer(
        { key: readFileSync("/w/key.pem"), cert: readFileSync("/w/cert.pem") },
        handler
      )
    : createServer(handler);
const opened = new WeakSet();
function relay(port, answer, setup = 0) {
  serverFor(async (req, res) => {
    const start = performance.now();
    const connection = req.stream?.session ?? req.socket;
    const extra = opened.has(connection) ? Math.max(0, (connection.readyAt ?? 0) - start) : setup;
    if (!opened.has(connection)) {
      opened.add(connection);
      connection.readyAt = start + setup;
    }
    if (/^\/(bench\?|(full|column|grid|thumb)-)/.test(req.url)) t0 = start;
    const { status, headers, body } = await answer(req).catch((e) => ({
      status: 502,
      headers: {},
      body: Buffer.from(String(e)),
    }));
    const zero = t0;
    const entry = {
      url: req.url,
      type: headers["content-type"],
      status,
      bytes: body.length,
      start: start - zero,
      end: undefined,
    };
    log.push(entry);
    const done = () => (entry.end = performance.now() - zero);
    const h = { ...headers, "content-length": body.length };
    delete h["transfer-encoding"];
    for (const name of ["connection", "keep-alive"]) delete h[name];
    const urgency = H2 ? Number(/u=(\d)/.exec(req.headers.priority ?? "")?.[1] ?? 3) : 0;
    if (!throttled) {
      res.writeHead(status, h).end(body);
      return done();
    }
    setTimeout(
      () => {
        res.writeHead(status, h);
        if (body.length === 0 || res.destroyed) {
          res.end();
          return done();
        }
        active.push({ response: res, body, at: 0, done, urgency });
      },
      Math.max(0, LATENCY + extra - (performance.now() - start))
    );
  }).listen(port, "127.0.0.1");
}
const upstream = (root) => (req) =>
  new Promise((ok, no) => {
    const r = request(
      new URL(req.url, root),
      {
        method: req.method,
        agent,
        headers: {
          ...Object.fromEntries(Object.entries(req.headers).filter(([n]) => !n.startsWith(":"))),
          host: new URL(root).host,
        },
      },
      (a) => {
        const chunks = [];
        a.on("data", (d) => chunks.push(d));
        a.on("end", () =>
          ok({ status: a.statusCode, headers: a.headers, body: Buffer.concat(chunks) })
        );
      }
    );
    r.on("error", no);
    req.pipe(r);
  });
const isProxy = (u) => u.startsWith("/cache");
const next = {};
const children = [];
["webp", "avif", "fix", "own"].forEach((k, i) => {
  const app = BASE + 10 + i;
  const front = BASE + 3 + i;
  children.push(
    spawn(
      "node",
      [
        `/w/app-${k === "own" ? "fix" : k}/node_modules/next/dist/bin/next`,
        "start",
        "-H",
        "127.0.0.1",
        "-p",
        String(app),
      ],
      {
        cwd: `/w/app-${k === "own" ? "fix" : k}/apps/docs`,
        stdio: ["ignore", "ignore", "inherit"],
        env: {
          ...process.env,
          NODE_ENV: "production",
          BENCH_ORIGIN: "http://127.0.0.1:3101",
          BENCH_PROXY_URL: `${SCHEME}://127.0.0.1:${k === "own" ? BASE + 1 : front}/cache`,
        },
      }
    )
  );
  relay(front, (req) => upstream(isProxy(req.url) ? PROXY : `http://127.0.0.1:${app}`)(req));
  next[k] = front;
});
// the proxy on a domain of its own: a browser opens a connection first, which takes one round trip
// for TCP and one for TLS 1.3 (DNS would add more)
relay(BASE + 1, upstream(PROXY), 2 * LATENCY);
relay(BASE + 2, async (req) => {
  if (isProxy(req.url)) return upstream(PROXY)(req);
  let p = "/w/astro/dist" + decodeURI(req.url.split("?")[0]);
  if (p.endsWith("/")) p += "index.html";
  if (!existsSync(p)) return { status: 404, headers: {}, body: Buffer.alloc(0) };
  let body = readFileSync(p);
  const ext = p.split(".").pop();
  if (ext === "html")
    body = Buffer.from(
      (/how=high/.test(req.url)
        ? body.toString().replace("<img ", '<img fetchpriority="high" ')
        : body.toString()
      ).replaceAll("http://front.invalid", `${SCHEME}://127.0.0.1:${BASE + 2}`)
    );
  return {
    status: 200,
    headers: {
      "content-type": mime[ext] ?? "application/octet-stream",
      "cache-control": "public, max-age=31536000",
    },
    body,
  };
});
process.on("exit", () => children.forEach((c) => c.kill()));

const b = (k, s) => (l) =>
  `${SCHEME}://127.0.0.1:${next[k]}/bench?strategy=${encodeURIComponent(s)}&layout=${l}`;
const a = (k) => (l) => `${SCHEME}://127.0.0.1:${BASE + 2}/${l}-${k}/`;
const strategies = {
  "micro-image 0.0.8": b("webp", "shipped+sizes"),
  "micro-image, fixed": b("fix", "shipped+sizes"),
  "fixed, own domain": b("own", "shipped+sizes"),
  "next/image WebP": b("webp", "next-image+sizes"),
  "next/image AVIF": b("avif", "next-image+sizes"),
  "plain img": b("webp", "exact"),
  unpic: b("webp", "unpic"),
  "Astro: micro 0.0.8": a("micro"),
  "Astro: micro, fixed": (l) => `${a("micro")(l)}?how=high`,
  "Astro: Image WebP": a("webp"),
  "Astro: Picture AVIF": a("avif"),
};
const viewports = { phone: [375, 812, 3], laptop: [1280, 800, 2], desktop: [1920, 1080, 1] };
const layouts = (process.env.LAYOUTS ?? "full,column,grid,thumb").split(",");
const isImage = (e) =>
  /^\/(cache\?|_next\/image|_astro\/)/.test(e.url) && (e.type ?? "").startsWith("image/");
const indexOf = (e) => Number(/-(\d)\.jpg/.exec(decodeURIComponent(e.url))?.[1] ?? 0);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const middle = (xs) => xs.toSorted((x, y) => x - y)[xs.length >> 1];

for (let i = 0; i < 100; i++) {
  try {
    await fetch(`http://127.0.0.1:${BASE + 10}`);
    for (const p of [11, 12, 13]) await fetch(`http://127.0.0.1:${BASE + p}`);
    break;
  } catch {
    await sleep(300);
  }
}
const browser = await pw[browserName].launch();
console.log(browserName, browser.version());

async function load(url, [width, height, dpr], slow, scroll) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: dpr,
    ignoreHTTPSErrors: true,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(slow ? 30_000 : 120_000);
  throttled = slow;
  log = [];
  try {
    await page.goto(url, { waitUntil: "load" });
    await page.waitForFunction(() => {
      const i = document.querySelector("[data-bench-index='0'] img");
      return i && i.complete && i.naturalWidth > 0 && i.currentSrc;
    });
    await sleep(250);
    const eager = log.filter((e) => isImage(e) && indexOf(e) === 0).map((e) => ({ ...e }));
    const early = log.filter((e) => isImage(e) && indexOf(e) > 0).length;
    const lcp = await page.evaluate(
      () =>
        new Promise((r) => {
          let v;
          try {
            new PerformanceObserver((l) => {
              for (const e of l.getEntries()) v = e.startTime;
            }).observe({ type: "largest-contentful-paint", buffered: true });
          } catch {}
          setTimeout(() => r(v), 60);
        })
    );
    let lazy;
    if (scroll) {
      await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
      await sleep(300);
      await page.waitForFunction(() => [...document.images].every((i) => i.complete));
      await sleep(500);
      const l = log.filter((e) => isImage(e) && indexOf(e) > 0);
      lazy = {
        fetches: l.length,
        kb: l.reduce((s, e) => s + e.bytes, 0) / 1024,
        urls: l.map((e) => e.url.slice(-60)),
      };
    }
    return { eager, early, lcp, lazy };
  } finally {
    await context.close();
  }
}

const out = [];
mkdirSync("/w/out", { recursive: true });
for (const [vn, v] of Object.entries(viewports))
  for (const l of layouts) {
    const cells = Object.fromEntries(
      Object.keys(strategies).map((s) => [
        s,
        { browser: browserName, viewport: vn, layout: l, strategy: s, runs: [] },
      ])
    );
    // unthrottled first, which fills every cache
    for (const [s, u] of Object.entries(strategies)) {
      try {
        cells[s].lazy = (await load(u(l), v, false, false)).lazy;
      } catch (e) {
        cells[s].error = String(e).split("\n")[0];
      }
    }
    for (let r = 0; r < RUNS; r++)
      for (const [s, u] of Object.entries(strategies)) {
        if (cells[s].error) continue;
        const once = () => load(u(l), v, true, false);
        cells[s].runs.push(
          await once()
            .catch(once)
            .catch((e) => ({ failed: String(e).split("\n")[0] }))
        );
      }
    for (const c of Object.values(cells)) {
      const ok = c.runs.filter((r) => !r.failed && r.eager.length > 0);
      const ms = ok.map((r) => Math.max(...r.eager.map((e) => e.end)));
      const e = ok[0]?.eager ?? [];
      Object.assign(c, {
        ms: Math.round(middle(ms)),
        min: Math.round(Math.min(...ms)),
        max: Math.round(Math.max(...ms)),
        fetches: [...new Set(ok.map((r) => r.eager.length))],
        kb: Math.round(e.reduce((s, q) => s + q.bytes, 0) / 1024),
        type: e.map((q) => q.type),
        urls: e.map((q) => q.url.slice(-120)),
        start: Math.round(middle(ok.map((r) => r.eager[0].start))),
        lcp: Math.round(middle(ok.map((r) => r.lcp).filter(Boolean))),
        early: ok[0]?.early,
        failed: c.runs.length - ok.length,
        runs: undefined,
      });
      out.push(c);
      console.log(
        [
          vn,
          l,
          c.strategy,
          c.error ?? "",
          `${c.ms} (${c.min}-${c.max})`,
          `${c.kb}KB`,
          c.type.join("+"),
          `n${c.fetches}`,
          `start ${c.start}`,
          `lcp ${c.lcp}`,
          c.lazy ? `lazy ${Math.round(c.lazy.kb)}KB/${c.lazy.fetches}` : "",
          c.early ? `early ${c.early}` : "",
          c.failed ? `FAILED ${c.failed}` : "",
        ].join(" | ")
      );
    }
    writeFileSync(
      `/w/out/final-${browserName}${H2 ? "-h2" : ""}.json`,
      JSON.stringify({ version: browser.version(), out }, null, 1)
    );
  }
await browser.close();
console.log("DONE");
process.exit(0);
