/**
 * @vitest-environment jsdom
 */
import React from "react";
import { describe, it, expect, afterEach, vi } from "vitest";
import { render, renderHook, cleanup } from "@testing-library/react";
import { imgproxy, ipx } from "./providers";
import { ImageCacheProvider, useImageCacheConfig, defaultConfig } from "./image-cache-provider";

afterEach(() => {
  cleanup();
});

const SRC = "https://example.com/cat.jpg";

function configIn(ui: Partial<React.ComponentProps<typeof ImageCacheProvider>>) {
  return renderHook(() => useImageCacheConfig(), {
    wrapper: ({ children }) => <ImageCacheProvider {...ui}>{children}</ImageCacheProvider>,
  }).result.current;
}

describe("useImageCacheConfig — current behaviour", () => {
  it("falls back to the default config outside a provider", () => {
    const { result } = renderHook(() => useImageCacheConfig());

    expect(result.current.provider).toBe(defaultConfig.provider);
    expect(result.current.cacheProxyUrl).toBe(defaultConfig.cacheProxyUrl);
  });

  it("returns a micro-image generator by default", () => {
    const { result } = renderHook(() => useImageCacheConfig());

    expect(result.current.urlBuilder({ url: "http://p", src: SRC })(300)).toContain("?image=");
  });

  it("selects the ipx generator", () => {
    const config = configIn({ provider: ipx, cacheProxyUrl: "http://ipx" });

    expect(config.urlBuilder({ url: "http://ipx", src: SRC })(300)).toContain("/width_300,");
  });

  it("selects the imgproxy generator", () => {
    const config = configIn({ provider: imgproxy, cacheProxyUrl: "http://ip" });

    expect(config.urlBuilder({ url: "http://ip", src: SRC })(300)).toContain("/insecure/");
  });

  it("accepts a provider of the caller's own", () => {
    const config = configIn({ provider: () => (width) => `/own/${width}` });

    expect(config.urlBuilder({ url: "", src: SRC })(300)).toBe("/own/300");
  });

  it("tells an untyped caller that still passes a name what to import", () => {
    expect(() => configIn({ provider: "ipx" as never })).toThrow(
      /provider is "ipx", but it takes a function.*"@micro-image\/image\/providers"/
    );
  });

  it("keeps the default proxy url when the provider supplies none", () => {
    const config = configIn({ provider: ipx });

    expect(config.cacheProxyUrl).toBe(defaultConfig.cacheProxyUrl);
  });

  it("passes defaultGeneratorOptions through untouched", () => {
    const config = configIn({ defaultGeneratorOptions: { quality: 42 } });

    expect(config.defaultGeneratorOptions).toEqual({ quality: 42 });
  });

  it("treats an empty-string proxy url as absent", () => {
    // `config.cacheProxyUrl || defaultConfig.cacheProxyUrl` is a truthiness
    // check, so "" silently becomes the default rather than being honoured
    const config = configIn({ cacheProxyUrl: "" });

    expect(config.cacheProxyUrl).toBe(defaultConfig.cacheProxyUrl);
  });
});

describe("ImageCacheProvider — re-renders", () => {
  it("re-renders its consumers only when a value in the config changes", () => {
    const onRender = vi.fn();
    function Consumer() {
      onRender(useImageCacheConfig().defaultGeneratorOptions?.quality);
      return null;
    }
    const consumer = <Consumer />;
    // the options are written inline, so each page holds a new object
    const page = (value: number) => (
      <ImageCacheProvider provider={ipx} defaultGeneratorOptions={{ quality: value }}>
        {consumer}
      </ImageCacheProvider>
    );

    const { rerender } = render(page(60));
    rerender(page(60));
    rerender(page(70));

    expect(onRender.mock.calls).toEqual([[60], [70]]);
  });
});
