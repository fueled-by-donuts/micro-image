import type { NextApiRequest, NextApiResponse } from "next";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const proxy = "https://images.example.com/cache?";
const next = "/_next/image?";

/** Every file is 2,000 bytes, unless a test says otherwise. */
const upstream = vi.fn(
  async (_url: string, _options: RequestInit) =>
    new Response("body", { headers: { "content-length": "2000" } })
);

type Handler = (req: NextApiRequest, res: NextApiResponse) => unknown;

async function call(handler: Handler, query: Record<string, string | string[]>) {
  const answer: { status?: number; body?: unknown } = {};
  const res = {
    setHeader: () => res,
    status: (code: number) => ((answer.status = code), res),
    json: (body: unknown) => ((answer.body = body), res),
    send: (body: unknown) => ((answer.body = body), res),
    end: () => res,
  };
  await handler({ method: "GET", query } as unknown as NextApiRequest, res as never);
  return answer;
}

beforeEach(() => {
  // the warm-up remembers when it last ran
  vi.resetModules();
  upstream.mockClear();
  vi.stubGlobal("fetch", upstream);
});
afterEach(() => vi.unstubAllGlobals());

describe("/api/live-page", () => {
  const page = async (component: string, run = "7") =>
    call((await import("../pages/api/live-page")).default, { component, run });
  const srcsets = (html: unknown) =>
    Array.from(String(html).matchAll(/srcset="([^"]+)"/gi), ([, value]) => value);

  it.each([
    ["micro-image", proxy],
    ["next/image", next],
    ["@unpic/react", next],
  ])("writes twelve photos with %s, each at an address of its own", async (component, server) => {
    const { status, body } = await page(component);

    expect(status).toBe(200);
    expect(srcsets(body)).toHaveLength(12);
    srcsets(body).forEach((srcset, index) => {
      for (const file of srcset.split(", ")) {
        expect(file.startsWith(`${server}run=7-${index}&amp;`)).toBe(true);
      }
    });
    // a preload would start a photo before the component's own tag does
    expect(body).not.toContain("<link");
    expect(body).not.toContain("<script");
  });

  it("refuses another component, and a run that isn't a number", async () => {
    expect((await page("plain")).status).toBe(400);
    expect((await page("micro-image", `1"><script>`)).status).toBe(400);
  });
});

describe("/api/live-sizes", () => {
  const sizes = async (url: string[], format = "avif") =>
    call((await import("../pages/api/live-sizes")).default, { url, format });

  it("answers in the order it was asked, for the format the browser decodes", async () => {
    upstream.mockResolvedValueOnce(new Response("", { headers: { "content-length": "11" } }));
    const answer = await sizes([`${proxy}width=100`, `${proxy}width=200`], "webp");

    expect(answer).toEqual({ status: 200, body: [11, 2000] });
    expect(upstream.mock.calls[0][1].headers).toEqual({ Accept: "image/webp,*/*" });
  });

  it("asks no other server", async () => {
    for (const url of ["http://169.254.169.254/", "https://images.example.com.evil.test/cache?"]) {
      expect((await sizes([`${proxy}width=100`, url])).status).toBe(400);
    }
    expect((await sizes([])).status).toBe(400);
    expect(upstream).not.toHaveBeenCalled();
  });

  it("says so when a file has no size", async () => {
    upstream.mockResolvedValueOnce(new Response("", { status: 500 }));
    expect((await sizes([`${proxy}width=100`])).status).toBe(502);
  });
});

describe("/api/live-warm", () => {
  it("asks for every file once an hour, without the number the browser adds", async () => {
    const { default: warm } = await import("../pages/api/live-warm");
    expect((await call(warm, { format: "avif" })).status).toBe(204);

    const asked = upstream.mock.calls.map(([url]) => url);
    expect(new Set(asked).size).toBe(asked.length);
    expect(asked.some((url) => url.includes("width=1900"))).toBe(true);
    expect(asked.every((url) => url.startsWith(proxy) && !url.includes("run="))).toBe(true);

    await call(warm, { format: "avif" });
    expect(upstream).toHaveBeenCalledTimes(asked.length);
  });

  it("tries again after a failure", async () => {
    const { default: warm } = await import("../pages/api/live-warm");
    upstream.mockResolvedValueOnce(new Response("", { status: 500 }));

    expect((await call(warm, { format: "avif" })).status).toBe(502);
    expect((await call(warm, { format: "avif" })).status).toBe(204);
  });
});
