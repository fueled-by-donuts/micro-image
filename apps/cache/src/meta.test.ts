import sharp from "sharp";
import type { FastifyInstance } from "fastify";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearCache } from "./cache";
import { restrictDecoders } from "./decoders";
import { buildServer, cacheControl, type BuildServerOptions } from "./server";
import {
  makeJpeg,
  makeOriented,
  makeSharpAnimatedGif,
  startOrigin,
  type Origin,
  type OriginRoute,
} from "./test-helpers";

let app: FastifyInstance | undefined;
let origin: Origin | undefined;

// as the server runs, where a lookup may decode no more than a picture may
beforeAll(restrictDecoders);
beforeEach(() => clearCache());

afterEach(async () => {
  await app?.close();
  app = undefined;
  await origin?.close();
  origin = undefined;
});

async function serve(routes: Record<string, OriginRoute>, options: BuildServerOptions = {}) {
  origin = await startOrigin(routes);
  app = buildServer({ logger: false, trustedOrigins: [origin.url], ...options });
}

const request = (query: Record<string, string>, headers: Record<string, string> = {}) =>
  app!.inject({ method: "GET", url: "/cache", query, headers });

const lookUp = (path: string, headers?: Record<string, string>) =>
  request({ image: `${origin!.url}${path}`, meta: "1" }, headers);

const decode = (placeholder: string) =>
  sharp(Buffer.from(placeholder.replace("data:image/webp;base64,", ""), "base64")).metadata();

describe("GET /cache?meta", () => {
  it("answers with the size and an inline WebP of the same shape", async () => {
    await serve({ "/a.jpg": { body: await makeJpeg({ width: 800, height: 600 }) } });

    const response = await lookUp("/a.jpg", { accept: "image/avif" });

    expect(response.statusCode).toBe(200);
    expect(response.headers).toMatchObject({
      "content-type": "application/json; charset=utf-8",
      "cache-control": cacheControl,
    });
    // the answer does not depend on the formats a client reads
    expect(response.headers.vary).toBeUndefined();
    const { placeholder, ...size } = response.json();
    expect(size).toEqual({ width: 800, height: 600 });
    expect(await decode(placeholder)).toMatchObject({ format: "webp", width: 16, height: 12 });
  });

  it.each([1, 3, 6, 8])("sizes a photo with EXIF orientation %i upright", async (orientation) => {
    const body = await makeOriented(orientation, "jpeg", { width: 96, height: 64 });
    await serve({ "/phone.jpg": { body } });

    const { width, height, placeholder } = (await lookUp("/phone.jpg")).json();

    expect({ width, height }).toEqual({ width: 96, height: 64 });
    expect(await decode(placeholder)).toMatchObject({ width: 16, height: 11 });
  });

  it("sizes one frame of an animation", async () => {
    const gif = await makeSharpAnimatedGif({ width: 40, height: 30, frames: 3 });
    await serve({ "/a.gif": { body: gif, contentType: "image/gif" } });

    expect((await lookUp("/a.gif")).json()).toMatchObject({ width: 40, height: 30 });
  });

  it.each(["avif", "tiff"] as const)("never decodes %s, whatever it is called", async (format) => {
    const body = await sharp(await makeJpeg())
      .toFormat(format)
      .toBuffer();
    await serve({
      "/a": { body, contentType: `image/${format}` },
      "/a.png": { body, contentType: "image/png" },
    });

    expect((await lookUp("/a")).statusCode).toBe(415);
    expect((await lookUp("/a.png")).statusCode).toBe(415);
  });

  it("takes a repeated meta as one, and refuses a repeated format like any request", async () => {
    await serve({ "/a.jpg": { body: await makeJpeg({ width: 80, height: 60 }) } });
    const url = `/cache?image=${origin!.url}/a.jpg&meta=1&meta=0`;

    expect((await app!.inject(url)).json()).toMatchObject({ width: 80, height: 60 });
    expect((await app!.inject(`${url}&format=webp&format=avif`)).statusCode).toBe(400);
  });

  it("sizes a picture over MAX_HELD_PIXELS without decoding it", async () => {
    const body = await sharp(await makeJpeg({ width: 200, height: 100 }))
      .png({ progressive: true })
      .toBuffer();
    await serve({ "/a.png": { body, contentType: "image/png" } }, { maxHeldPixels: 19_999 });

    const response = await lookUp("/a.png");

    expect(response.json()).toEqual({ width: 200, height: 100 });
    expect(response.headers["cache-control"]).toBe("public, max-age=60");
  });

  it("waits for a slot like any other miss", async () => {
    const body = await makeJpeg();
    await serve(
      { "/a.jpg": { body, delayMs: 100 }, "/b.jpg": { body, delayMs: 100 } },
      { missConcurrency: 1 }
    );

    const start = Date.now();
    await Promise.all([lookUp("/a.jpg"), lookUp("/b.jpg")]);

    expect(Date.now() - start).toBeGreaterThanOrEqual(190);
  });

  it.each(["cut", "unreadable"])("asks again a minute after a photo came %s", async (kind) => {
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      const whole = await makeJpeg({ width: 800, height: 600 });
      const route = {
        body: kind === "cut" ? whole.subarray(0, whole.length >> 1) : ("no" as string | Buffer),
      };
      await serve({ "/late.jpg": route });

      expect((await lookUp("/late.jpg")).body).not.toContain("placeholder");
      route.body = whole;
      vi.setSystemTime(Date.now() + 59_000);
      expect((await lookUp("/late.jpg")).body).not.toContain("placeholder");
      expect(origin!.hits["/late.jpg"]).toBe(1);

      vi.setSystemTime(Date.now() + 1000);
      const response = await lookUp("/late.jpg");
      expect(response.json()).toMatchObject({ width: 800, placeholder: expect.any(String) });
      expect(response.headers["cache-control"]).toBe(cacheControl);
    } finally {
      vi.useRealTimers();
    }
  });

  it("shares one download between concurrent lookups and the picture that follows", async () => {
    await serve({ "/a.jpg": { body: await makeJpeg(), delayMs: 30 } });

    const answers = await Promise.all([lookUp("/a.jpg"), lookUp("/a.jpg"), lookUp("/a.jpg")]);
    const image = await request({ image: `${origin!.url}/a.jpg`, width: "50" });

    expect(new Set(answers.map(({ body }) => body)).size).toBe(1);
    expect(image.headers["content-type"]).toBe("image/jpeg");
    expect(origin!.totalHits()).toBe(1);
  });

  it("keeps its answer apart from the picture at the same url", async () => {
    await serve({ "/a.jpg": { body: await makeJpeg() } });

    const image = await request({ image: `${origin!.url}/a.jpg` });
    const meta = await lookUp("/a.jpg");
    const again = await request({ image: `${origin!.url}/a.jpg` });

    expect(meta.headers["content-type"]).toContain("application/json");
    expect(again.rawPayload.equals(image.rawPayload)).toBe(true);
  });

  it("revalidates with a 304", async () => {
    await serve({ "/a.jpg": { body: await makeJpeg() } });
    const { etag } = (await lookUp("/a.jpg")).headers;

    expect((await lookUp("/a.jpg", { "if-none-match": etag as string })).statusCode).toBe(304);
  });

  it("sizes a photo cut off half way, whose header still reads", async () => {
    const whole = await makeJpeg({ width: 800, height: 600 });
    await serve({ "/cut.jpg": { body: whole.subarray(0, whole.length >> 1) } });

    const response = await lookUp("/cut.jpg");

    expect(response.json()).toEqual({ width: 800, height: 600 });
    expect(response.headers["cache-control"]).toBe("public, max-age=60");
  });

  it.each<[string, string, string | null]>([
    ["an SVG", '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>', "image/svg+xml"],
    [
      "an SVG called a PNG",
      '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>',
      "image/png",
    ],
    [
      "an SVG without a type",
      '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>',
      null,
    ],
    ["a page", "<p>hi", "text/html"],
    ["bytes nothing decodes", "not an image", "image/jpeg"],
  ])("answers 415 for %s", async (_, body, contentType) => {
    await serve({ "/x": { body, contentType } });

    const response = await lookUp("/x");

    expect(response.statusCode).toBe(415);
    expect(response.json()).toEqual({ error: "could not read a size from the image" });
    expect(response.headers["cache-control"]).toBeUndefined();
  });

  it("refuses what a picture request refuses, before it asks anyone", async () => {
    await serve({ "/a.jpg": { body: await makeJpeg() } }, { trustedOrigins: [] });

    expect((await lookUp("/a.jpg")).statusCode).toBe(403);
    expect((await request({ image: "nope", meta: "1" })).statusCode).toBe(400);
    expect(origin!.totalHits()).toBe(0);
  });

  it("refuses an origin outside ALLOWED_IMAGE_ORIGINS", async () => {
    await serve({ "/a.jpg": { body: "" } }, { allowedOrigins: ["https://photos.example"] });

    expect((await lookUp("/a.jpg")).statusCode).toBe(403);
    expect(origin!.totalHits()).toBe(0);
  });

  it("reports a dead url, and asks again the next time", async () => {
    await serve({});

    expect((await lookUp("/dead.jpg")).statusCode).toBe(502);
    expect((await lookUp("/dead.jpg")).statusCode).toBe(502);
    expect(origin!.hits["/dead.jpg"]).toBe(2);
  });
});
