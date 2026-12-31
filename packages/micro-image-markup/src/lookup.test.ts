import http, { type RequestListener } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { lookUpImage, sizeImage } from "./lookup";

const src = "https://photos.example/a b.jpg?x=1&y=2";
const placeholder = "data:image/webp;base64,UklGRg==";

let server: http.Server | undefined;
let warn: MockInstance<typeof console.warn>;

beforeEach(() => {
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(async () => {
  warn.mockRestore();
  server?.closeAllConnections();
  server?.close();
  server = undefined;
});

async function proxy(listener: RequestListener) {
  server = http.createServer(listener).listen(0, "127.0.0.1");
  await new Promise((resolve) => server!.once("listening", resolve));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}/cache`;
}

const answer = (status: number, body: unknown): Promise<string> =>
  proxy((_, response) => {
    response.writeHead(status, { "content-type": "application/json; charset=utf-8" });
    response.end(JSON.stringify(body));
  });

describe("lookUpImage", () => {
  it("returns what a ?micro import holds", async () => {
    let asked: string | undefined;
    const cacheProxyUrl = await proxy((request, response) => {
      asked = request.url;
      response.writeHead(200, { "content-type": "application/json" });
      response.end(JSON.stringify({ width: 1200, height: 600, placeholder }));
    });

    expect(await lookUpImage(src, { cacheProxyUrl })).toEqual({
      src,
      width: 1200,
      height: 600,
      placeholder,
    });
    expect(asked).toBe(`/cache?meta=1&image=${encodeURIComponent(src)}`);
  });

  it("drops a placeholder that could end the CSS url() it goes into", async () => {
    const cacheProxyUrl = await answer(200, { width: 2, height: 1, placeholder: '");color:red' });

    expect(await lookUpImage(src, { cacheProxyUrl })).toEqual({ src, width: 2, height: 1 });
  });

  it("repeats the reason the proxy gave", async () => {
    const cacheProxyUrl = await answer(403, { error: "10.0.0.1 is not an allowed destination" });

    await expect(lookUpImage(src, { cacheProxyUrl })).rejects.toThrow(
      "the proxy answered 403, 10.0.0.1 is not an allowed destination"
    );
  });

  it.each([
    ["ipx or imgproxy, which know no such path", 404, "text/plain", "not found"],
    ["an older proxy, which sends the picture", 200, "image/jpeg", "ÿØÿ"],
    ["a size that is not one", 200, "application/json", '{"width":0,"height":"4"}'],
  ])("says which proxies can answer when it reaches %s", async (_, status, type, body) => {
    const cacheProxyUrl = await proxy((_request, response) => {
      response.writeHead(status, { "content-type": type }).end(body);
    });

    await expect(lookUpImage(src, { cacheProxyUrl })).rejects.toThrow(
      /without a size\..*With ipx or imgproxy, pass width and height/
    );
  });

  it.each<[string, RequestListener]>([
    ["never answers", () => {}],
    [
      "stops half way through",
      (_, response) => {
        response.writeHead(200, { "content-type": "application/json" });
        response.write('{"width":');
      },
    ],
  ])("gives up on a proxy that %s", async (_, listener) => {
    const cacheProxyUrl = await proxy(listener);

    await expect(lookUpImage(src, { cacheProxyUrl, timeout: 60 })).rejects.toThrow(
      "did not answer within 60 ms"
    );
  });
});

describe("how long a lookup may take", () => {
  it.each([
    ["a page someone waits for", {}, 2000],
    ["a page built ahead of time", { prerender: true }, 15_000],
    ["a written limit", { timeout: 300, prerender: true }, 300],
    ["a limit of 0, which is no limit anyone can meet", { timeout: 0 }, 2000],
  ])("for %s", async (_, options, expected) => {
    const timeout = vi.spyOn(AbortSignal, "timeout");
    const cacheProxyUrl = await answer(200, { width: 2, height: 1 });

    await lookUpImage(src, { cacheProxyUrl, ...options });

    expect(timeout).toHaveBeenCalledWith(expected);
    timeout.mockRestore();
  });
});

describe("sizeImage", () => {
  const found = { src, width: 1200, height: 600, placeholder };
  const lookUp = vi.fn(async (_src: string) => found);
  beforeEach(() => lookUp.mockClear());

  it("gives a url its size and keeps the other props", async () => {
    expect(await sizeImage({ src, alt: "A", loading: "eager" }, lookUp)).toEqual({
      alt: "A",
      loading: "eager",
      _micro: found,
    });
  });

  it("asks when a database had only one of the two", async () => {
    await sizeImage({ src, width: 100, height: undefined }, lookUp);
    await sizeImage({ src, width: null, height: null }, lookUp);

    expect(lookUp.mock.calls).toEqual([[src], [src]]);
  });

  it.each([
    ["a written size", { src, width: 4, height: 3 }],
    ["the build's", { _micro: found }],
    ["a relative path, which the build should have read", { src: "./hero.jpg" }],
  ])("asks nobody for %s", async (_, props) => {
    expect(await sizeImage(props, lookUp)).toBe(props);
    expect(lookUp).not.toHaveBeenCalled();
  });

  it("reserves a 4:3 box when the lookup fails, shows the whole picture in it, and logs", async () => {
    const fail = async () => {
      throw new Error("fetch failed", { cause: { code: "ECONNREFUSED" } });
    };

    expect(await sizeImage({ src, alt: "A" }, fail)).toEqual({
      src,
      alt: "A",
      width: 4,
      height: 3,
      objectFit: "contain",
    });
    expect(await sizeImage({ src, objectFit: "cover" }, fail)).toMatchObject({
      objectFit: "cover",
    });
    expect(warn).toHaveBeenCalledWith(
      `micro-image: no size for ${JSON.stringify(src)}, so it renders in a 4:3 box: ` +
        `fetch failed (ECONNREFUSED).`
    );
  });

  it("asks nobody about a missing src", async () => {
    const props = { src: undefined } as unknown as { src: string };

    expect(await sizeImage(props, lookUp)).toMatchObject({ width: 4, height: 3 });
    expect(lookUp).not.toHaveBeenCalled();
  });

  it("lets a framework's own error through", async () => {
    const bailout = new Error("the framework stops this render");
    const rethrow = (error: unknown) => {
      if (error === bailout) throw error;
    };

    await expect(sizeImage({ src }, () => Promise.reject(bailout), rethrow)).rejects.toBe(bailout);
  });
});
