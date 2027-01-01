import { readFileSync } from "node:fs";
import ClientImage, { type IImageProps } from "@micro-image/image";
import type { IProviderOptions } from "@micro-image/markup";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Image from "./server";
import ImageInClient from "./server-in-client";

const src = "https://photos.example/a.jpg";
const fetchStub = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchStub);
  vi.stubEnv("MICRO_IMAGE_PROXY_URL", "http://proxy.internal/cache");
  fetchStub.mockReset();
  fetchStub.mockImplementation(async () => Response.json({ width: 1200, height: 600 }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("<Image> in a server component", () => {
  it("hands the client component the size, and lets Next cache the lookup", async () => {
    const element = await Image({ src, alt: "A" });

    expect(element.type).toBe(ClientImage);
    expect(element.props).toEqual({ alt: "A", _micro: { src, width: 1200, height: 600 } });
    const [url, init] = fetchStub.mock.calls[0];
    expect(url).toMatch(/^http:\/\/proxy\.internal\/cache\?meta=1&image=/);
    expect(init).toMatchObject({ next: { revalidate: 86400 }, signal: expect.any(AbortSignal) });
  });

  it("keeps the class through the size lookup", async () => {
    expect((await Image({ src, className: "hero" })).props).toMatchObject({ className: "hero" });
  });

  it("asks nobody when the size is written, and needs no proxy for it", async () => {
    vi.stubEnv("MICRO_IMAGE_PROXY_URL", "");

    expect((await Image({ src, width: 3, height: 2 })).props).toEqual({ src, width: 3, height: 2 });
    expect(fetchStub).not.toHaveBeenCalled();
  });

  it("renders when the proxy is down", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    fetchStub.mockRejectedValue(new TypeError("fetch failed"));

    expect((await Image({ src })).props).toMatchObject({ src, width: 4, height: 3 });
  });

  it("lets Next stop a render", async () => {
    // what cookies() or an uncached fetch throws while Next prerenders a static page
    const bailout = Object.assign(new Error("dynamic"), { digest: "DYNAMIC_SERVER_USAGE" });
    fetchStub.mockRejectedValue(bailout);

    await expect(Image({ src })).rejects.toBe(bailout);
  });

  it("asks the local proxy in dev, and names the option in production", async () => {
    vi.stubEnv("MICRO_IMAGE_PROXY_URL", "");
    vi.stubEnv("NODE_ENV", "production");
    await expect(Image({ src })).rejects.toThrow("Pass `cacheProxyUrl` to withMicroImage");

    vi.stubEnv("NODE_ENV", "development");
    await Image({ src });
    expect(fetchStub.mock.calls[0][0]).toContain("http://localhost:4000/cache?");
  });
});

describe("outside a server component", () => {
  it("says which import to use", () => {
    expect(() => ImageInClient()).toThrow(
      /works in server components only.*Import it from "@micro-image\/next"/
    );
  });

  it("is what every bundle but the server component one resolves", () => {
    const manifest = JSON.parse(
      readFileSync(new URL("../package.json", import.meta.url), "utf8")
    ) as { exports: Record<string, Record<string, string>> };

    expect(Object.entries(manifest.exports["./server"])).toEqual([
      ["types", "./dist/server.d.mts"],
      ["react-server", "./dist/server.mjs"],
      ["default", "./dist/server-in-client.mjs"],
    ]);
  });

  it("still requires a size, by type", () => {
    // @ts-expect-error a browser cannot reserve the box before it knows the shape
    const props: IImageProps<IProviderOptions> = { src: src as string };
    expect(props).toBeDefined();
  });
});
