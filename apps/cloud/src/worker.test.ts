import { fileURLToPath } from "node:url";
import type { FastifyInstance } from "fastify";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestHarness } from "wrangler";
import { clearCache } from "../../cache/src/cache";
import { buildServer, cacheControl } from "../../cache/src/server";
import {
  makeAnimatedWebp,
  makeJpeg,
  makePng,
  startOrigin,
  type Origin,
} from "../../cache/src/test-helpers";
import type { Site } from "./sites";

/**
 * The Worker in Cloudflare's own runtime, in front of the real proxy. The runtime has no
 * Workers Cache locally, so every request here reaches `Images`, which a deployment would
 * answer from its cache most of the time.
 */

const browserAccept = "image/avif,image/webp,*/*";
const admin = { Authorization: "Bearer admin-token" };

/** More than the Worker stores, and less than the proxy refuses. */
const hugeBytes = 11 * 1024 * 1024;

let origin: Origin;
let proxy: FastifyInstance;
let worker: ReturnType<typeof createTestHarness>;

/** What the proxy was asked, newest last. */
let asked: string[] = [];
/** Makes the proxy answer something else, as a crashed or misconfigured one does. */
let broken: { status: number; type: string; body: string } | "gone" | undefined;

// Every test has its own site, because counts and stored images outlive a test.
const names = [
  "parity",
  "stored",
  "formats",
  "etag",
  "neighbour",
  "clear",
  "broken",
  "loads",
  "made",
  "usage",
  "stale",
  "unstored",
  "unkept",
  "crowd",
];
const limits: Record<string, Partial<Site>> = {
  loads: { monthlyLoads: 1 },
  made: { monthlyNewImages: 1 },
  unkept: { monthlyNewImages: 1 },
};

beforeAll(async () => {
  const jpeg = await makeJpeg({ width: 600, height: 400 });
  origin = await startOrigin({
    "/cat.jpg": { body: jpeg },
    "/dog.jpg": { body: await makeJpeg({ width: 500, height: 300 }) },
    "/logo.png": { contentType: "image/png", body: await makePng() },
    "/spin.webp": { contentType: "image/webp", body: await makeAnimatedWebp() },
    "/drawing.svg": {
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
    },
    "/huge.svg": { contentType: "image/svg+xml", body: Buffer.alloc(hugeBytes, " ") },
    "/untyped.jpg": { contentType: "application/octet-stream", body: jpeg },
    "/page.html": { contentType: "text/html", body: "<h1>hello</h1>" },
    "/broken.jpg": { body: "not an image" },
    "/é b.jpg": { body: jpeg },
    "/%C3%A9%20b.jpg": { body: jpeg },
  });

  proxy = buildServer({
    logger: false,
    trustedOrigins: [origin.url],
    diskCache: false,
    accessToken: "proxy-token",
    clearToken: "clear-token",
  });
  proxy.addHook("onRequest", async (request, reply) => {
    asked.push(`${request.method} ${request.url}`);
    if (broken === "gone") {
      reply.hijack();
      reply.raw.destroy();
      return reply;
    } else if (broken) {
      return reply.code(broken.status).type(broken.type).send(broken.body);
    }
  });
  const proxyUrl = await proxy.listen({ host: "127.0.0.1", port: 0 });

  worker = createTestHarness({
    root: fileURLToPath(new URL("..", import.meta.url)),
    workers: [
      {
        configPath: "./wrangler.jsonc",
        vars: {
          PROXY_URL: proxyUrl,
          SITES: names.map((id) => ({
            id,
            hosts: [`${id}.example`],
            sources: [origin.url],
            monthlyLoads: 1000,
            monthlyNewImages: 1000,
            ...limits[id],
          })),
        },
        secrets: {
          ADMIN_TOKEN: "admin-token",
          PROXY_ACCESS_TOKEN: "proxy-token",
          PROXY_CLEAR_TOKEN: "clear-token",
        },
      },
    ],
  });
  await worker.listen();
});

afterAll(async () => {
  await worker?.close();
  await proxy?.close();
  await origin?.close();
});

beforeEach(() => {
  clearCache();
  asked = [];
});

afterEach(() => {
  broken = undefined;
});

const query = (path: string, options: Record<string, string> = {}) =>
  new URLSearchParams({ image: path.startsWith("/") ? origin.url + path : path, ...options });

function get(
  site: string,
  path: string,
  options: Record<string, string> = {},
  init: { headers?: Record<string, string>; method?: string } = {}
) {
  return worker.fetch(`http://${site}.example/cache?${query(path, options)}`, {
    redirect: "manual",
    ...init,
  });
}

async function bytes(response: { arrayBuffer(): Promise<ArrayBuffer> }) {
  return Buffer.from(await response.arrayBuffer());
}

/** Polls, because storing and counting finish after the answer is sent. */
async function eventually(check: () => Promise<void>) {
  await expect.poll(async () => check().then(() => true, String), { timeout: 5_000 }).toBe(true);
}

const store = () =>
  worker
    .getWorker<{ STORE: R2Bucket }>()
    .getEnv()
    .then(({ STORE }) => STORE);

const storedCount = async (site: string) =>
  (await (await store()).list({ prefix: `${site}/` })).objects.length;

describe("the same request to the Worker and to the proxy", () => {
  const cases: [name: string, path: string, options?: Record<string, string>, accept?: string][] = [
    ["a resize", "/cat.jpg", { width: "200" }],
    ["the smallest format a browser takes", "/cat.jpg", { width: "200" }, browserAccept],
    ["WebP where AVIF is refused", "/cat.jpg", { width: "200" }, "image/avif;q=0,image/webp"],
    ["a named format", "/logo.png", { format: "WEBP", quality: "40" }, browserAccept],
    ["the original format", "/logo.png", { format: "original" }, browserAccept],
    ["values out of range", "/cat.jpg", { width: "99999", quality: "0", blur: "true" }],
    ["an animation", "/spin.webp", { width: "20" }, browserAccept],
    ["an SVG", "/drawing.svg", { width: "20" }, browserAccept],
    ["a size lookup", "/cat.jpg", { meta: "1" }, browserAccept],
    ["an encoded path", "/é b.jpg", { width: "50" }],
    ["an image that cannot be decoded", "/broken.jpg", { width: "50" }],
    ["a missing image", "/missing.jpg"],
    ["a size lookup of a missing image", "/missing.jpg", { meta: "1" }],
    ["an unknown format", "/cat.jpg", { format: "bmp" }],
    ["a url that is not one", "cat.jpg"],
    ["another scheme", "ftp://example.com/cat.jpg"],
  ];

  it.each(cases)("gives the same answer: %s", async (_name, path, options = {}, accept) => {
    const headers: Record<string, string> = accept ? { Accept: accept } : {};
    const direct = await proxy.inject({
      url: `/cache?${query(path, options)}`,
      headers: { ...headers, Authorization: "Bearer proxy-token" },
    });
    const same = ["etag", "vary", "content-security-policy", "x-content-type-options"];
    const isImage = direct.statusCode === 200;
    const expected = {
      status: direct.statusCode,
      body: direct.rawPayload.toString("base64"),
      ...Object.fromEntries(same.map((name) => [name, direct.headers[name] ?? null])),
      "content-type": isImage ? direct.headers["content-type"] : "application/json",
      // an error has no caching header from the proxy
      "cache-control": isImage ? direct.headers["cache-control"] : "no-store",
      "cache-tag": null,
    };
    const ask = async () => {
      const response = await get("parity", path, options, { headers });
      return {
        status: response.status,
        body: (await bytes(response)).toString("base64"),
        ...Object.fromEntries(
          [...same, "content-type", "cache-control", "cache-tag"].map((name) => [
            name,
            response.headers.get(name),
          ])
        ),
      };
    };

    const stored = await storedCount("parity");
    expect(await ask()).toEqual(expected);

    // once it is stored, if it is kept at all, the store gives the same answer
    const keeps = expected["cache-control"] === cacheControl ? 1 : 0;
    await eventually(async () => expect(await storedCount("parity")).toBe(stored + keeps));
    asked = [];
    expect(await ask()).toEqual(expected);
    expect(asked.length).toBeLessThanOrEqual(1 - keeps);
  });
});

describe("the store", () => {
  it("asks the proxy once for each image it makes", async () => {
    await get("stored", "/cat.jpg", { width: "300" });
    await eventually(async () => expect(await storedCount("stored")).toBe(1));
    asked = [];
    clearCache();

    const again = await get("stored", "/cat.jpg", { width: "300" });
    expect(again.status).toBe(200);
    expect(asked).toEqual([]);
  });

  it("gives one file to every spelling of one request", async () => {
    await get("formats", "/cat.jpg", { width: "100", format: "avif" });
    await eventually(async () => expect(await storedCount("formats")).toBe(1));
    asked = [];

    for (const [path, options, accept] of [
      ["/cat.jpg", { format: "AVIF", width: "100.4" }, "*/*"],
      ["/cat.jpg#top", { width: "100" }, browserAccept],
      ["/cat.jpg", { width: "100", utm: "x" }, "image/avif"],
    ] as const) {
      const response = await get("formats", path, options, { headers: { Accept: accept } });
      expect(response.headers.get("content-type")).toBe("image/avif");
    }
    expect(asked).toEqual([]);
  });

  it("makes an image again once the stored copy is 30 days old", async () => {
    await get("stale", "/cat.jpg", { width: "90" });
    await eventually(async () => expect(await storedCount("stale")).toBe(1));
    asked = [];

    const bucket = await store();
    const [{ key }] = (await bucket.list({ prefix: "stale/" })).objects as [R2Object];
    const day = 24 * 60 * 60 * 1000;
    const age = (days: number) =>
      bucket.put(key, "old", {
        httpMetadata: { contentType: "image/jpeg", cacheControl },
        customMetadata: { etag: '"old"', madeAt: String(Date.now() - days * day) },
      });

    await age(29);
    expect(await (await get("stale", "/cat.jpg", { width: "90" })).text()).toBe("old");
    expect(asked).toEqual([]);

    // better than the original when no new one can be made
    await age(31);
    broken = "gone";
    const late = await get("stale", "/cat.jpg", { width: "90" });
    expect(await late.text()).toBe("old");
    expect(late.headers.get("cache-control")).toBe("public, max-age=60");

    broken = undefined;
    asked = [];
    expect(await (await get("stale", "/cat.jpg", { width: "90" })).text()).not.toBe("old");
    expect(asked).toHaveLength(1);
  });

  it("does not keep the original that stands in for a failed conversion", async () => {
    const first = await get("unstored", "/broken.jpg", { width: "50" });
    expect(first.headers.get("cache-control")).toBe("public, max-age=60");
    expect((await bytes(first)).toString()).toBe("not an image");

    await get("unstored", "/broken.jpg", { width: "50" });
    expect(asked).toHaveLength(2);
    expect(await storedCount("unstored")).toBe(0);
  });

  it("sends browsers to the site's own copy of what the proxy cannot name", async () => {
    for (const path of ["/page.html", "/untyped.jpg"]) {
      const response = await get("unstored", path);
      expect(response.status).toBe(302);
      expect(response.headers.get("location")).toBe(origin.url + path);
      expect(response.headers.get("cache-control")).toBe("public, max-age=3600");
    }
    expect((await get("unstored", "/page.html", { meta: "1" })).status).toBe(415);
    expect(await storedCount("unstored")).toBe(0);
  });

  it("passes on an image too large to store", async () => {
    const response = await get("unstored", "/huge.svg");
    expect(response.status).toBe(200);
    expect(await bytes(response)).toHaveLength(hugeBytes);
    expect(await storedCount("unstored")).toBe(0);
  });
});

describe("a browser that already holds the image", () => {
  it("gets a 304 with no body", async () => {
    const first = await get("etag", "/cat.jpg", { width: "80" });
    const etag = first.headers.get("etag")!;
    await first.arrayBuffer();

    for (const tag of [etag, `W/${etag}`, `"other", ${etag}`]) {
      const again = await get(
        "etag",
        "/cat.jpg",
        { width: "80" },
        { headers: { "If-None-Match": tag } }
      );
      expect(again.status).toBe(304);
      expect(again.headers.get("etag")).toBe(etag);
      expect(again.headers.get("cache-control")).toBe(cacheControl);
      expect(await bytes(again)).toHaveLength(0);
    }
  });

  it("gets headers alone for HEAD", async () => {
    const response = await get("etag", "/cat.jpg", { width: "80" }, { method: "HEAD" });
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/jpeg");
    expect(await bytes(response)).toHaveLength(0);
  });
});

describe("who may ask for what", () => {
  it("answers nothing for an address no site has", async () => {
    const response = await get("nobody", "/cat.jpg");
    expect(response.status).toBe(404);
    expect(asked).toEqual([]);
  });

  it("refuses an image from a site that is not listed, without asking the proxy", async () => {
    const response = await get("parity", "https://elsewhere.example/cat.jpg");
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({
      error: "images from https://elsewhere.example are not allowed",
    });
    expect(asked).toEqual([]);
  });

  it("never sends a browser to an address that is not the site's", async () => {
    broken = { status: 500, type: "text/html", body: "" };
    const response = await get("parity", "https://elsewhere.example/cat.jpg");
    expect(response.status).toBe(403);
    expect(response.headers.get("location")).toBeNull();
  });

  it.each(["DELETE /cache", "GET /usage"])("asks for the admin token on %s", async (route) => {
    const [method, path] = route.split(" ");
    for (const Authorization of ["", "Bearer wrong", "Bearer proxy-token", "admin-token"]) {
      const response = await worker.fetch(`http://clear.example${path}?${query("/cat.jpg")}`, {
        method,
        headers: { Authorization },
      });
      expect(response.status).toBe(401);
    }
    expect(asked).toEqual([]);
  });
});

describe("clearing an image", () => {
  it("drops every size of that image, for that site only", async () => {
    for (const site of ["clear", "neighbour"]) {
      await get(site, "/cat.jpg", { width: "100" });
      await get(site, "/cat.jpg", { meta: "1" });
      await get(site, "/dog.jpg", { width: "100" });
    }
    await eventually(async () => {
      expect(await storedCount("clear")).toBe(3);
      expect(await storedCount("neighbour")).toBe(3);
    });

    const cleared = await get("clear", "/cat.jpg", {}, { method: "DELETE", headers: admin });
    expect(cleared.status).toBe(204);
    expect(await storedCount("clear")).toBe(1);
    expect(await storedCount("neighbour")).toBe(3);

    // made from a new download, not from what the proxy held
    const downloads = origin.hits["/cat.jpg"]!;
    expect((await get("clear", "/cat.jpg", { width: "100" })).status).toBe(200);
    expect(origin.hits["/cat.jpg"]).toBe(downloads + 1);
  });

  it("says so when the proxy could not be cleared, and keeps the stored copies", async () => {
    const before = await storedCount("neighbour");
    broken = { status: 500, type: "text/html", body: "" };
    const response = await get("neighbour", "/dog.jpg", {}, { method: "DELETE", headers: admin });
    expect(response.status).toBe(502);
    expect(await storedCount("neighbour")).toBe(before);
  });
});

describe("when the proxy is broken", () => {
  it.each<[string, NonNullable<typeof broken>]>([
    ["closing connections without an answer", "gone"],
    ["crashed behind its host's error page", { status: 502, type: "text/html", body: "<h1>Bad" }],
    ["set up with another token", { status: 401, type: "application/json", body: "{}" }],
  ])("still shows images: %s", async (_name, answer) => {
    await get("broken", "/dog.jpg", { width: "70" });
    await eventually(async () => expect(await storedCount("broken")).toBe(1));
    broken = answer;

    // one already made is served as usual
    expect((await get("broken", "/dog.jpg", { width: "70" })).status).toBe(200);

    const response = await get("broken", "/cat.jpg", { width: "70" });
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe(`${origin.url}/cat.jpg`);
    expect(response.headers.get("cache-control")).toBe("no-store");

    const meta = await get("broken", "/cat.jpg", { meta: "1" });
    expect(meta.status).toBe(502);
  });
});

describe("limits", () => {
  it("sends browsers to the original once the month's loads are used", async () => {
    expect((await get("loads", "/cat.jpg", { width: "60" })).status).toBe(200);

    const response = await get("loads", "/cat.jpg", { width: "60" });
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe(`${origin.url}/cat.jpg`);
    expect((await get("loads", "/cat.jpg", { meta: "1" })).status).toBe(429);
  });

  it("does not charge for an answer that is not kept", async () => {
    for (let i = 0; i < 3; i++) {
      await get("unkept", "/page.html");
      await get("unkept", "/broken.jpg", { width: "50" });
    }
    expect((await get("unkept", "/cat.jpg", { width: "60" })).status).toBe(200);
  });

  it("slows one visitor who keeps asking for new images, and nobody else", async () => {
    const ask = (ip: string, width: number, options = {}) =>
      get(
        "crowd",
        "/cat.jpg",
        { width: String(width), ...options },
        {
          headers: { "CF-Connecting-IP": ip },
        }
      );
    const statuses = new Set<number>();
    let width = 1;
    for (; width <= 250 && !statuses.has(302); width++) {
      const response = await ask(`2001:db8:1:2::${width}`, width);
      statuses.add(response.status);
      await response.arrayBuffer();
    }

    expect([...statuses]).toEqual([200, 302]);
    // one already made, then another visitor
    expect((await ask("2001:db8:1:2::1", 1)).status).toBe(200);
    expect((await ask("2001:db8:1:3::1", width)).status).toBe(200);
    expect((await ask("203.0.113.7", width + 1)).status).toBe(200);
  });

  it("serves images already made once the month's new images are used", async () => {
    expect((await get("made", "/cat.jpg", { width: "60" })).status).toBe(200);
    await eventually(async () => expect(await storedCount("made")).toBe(1));
    asked = [];

    expect((await get("made", "/cat.jpg", { width: "60" })).status).toBe(200);
    expect((await get("made", "/cat.jpg", { width: "61" })).status).toBe(302);
    expect((await get("made", "/cat.jpg", { meta: "1" })).status).toBe(429);
    expect(asked).toEqual([]);
  });

  it("reports what a site used", async () => {
    await get("usage", "/cat.jpg", { width: "60" });

    await eventually(async () => {
      const response = await worker.fetch("http://usage.example/usage", { headers: admin });
      expect(await response.json()).toEqual({
        site: "usage",
        limits: { loads: 1000, newImages: 1000 },
        months: [{ month: new Date().toISOString().slice(0, 7), loads: 1, newImages: 1 }],
      });
    });
  });
});
