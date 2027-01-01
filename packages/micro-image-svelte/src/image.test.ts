import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import Image from "../components/Image.svelte";
import type { ImageProps } from "./markup";
import { ipx } from "./providers";
import { _micro } from "./test-image";
import Page from "./test-page.svelte";

/** The server's HTML for one image. */
const html = (props: Partial<ImageProps> = {}) =>
  render(Image, { props: { _micro, ...props } as ImageProps }).body;

const attribute = (body: string, name: string) =>
  body.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1].replaceAll("&amp;", "&");

describe("the server's HTML", () => {
  it("carries the candidates, the sizes and the reserved box", () => {
    const body = html({ alt: "Hero" });

    expect(body).toContain("--ratio: 2;");
    expect(body).toContain("padding-bottom: calc((1 / var(--ratio)) * 100%);");
    expect(attribute(body, "srcset")!.split(", ").at(-1)).toBe(
      "http://localhost:4000/cache?image=https%3A%2F%2Fsite.example%2Fhero.jpg&width=1200 1200w"
    );
    expect(attribute(body, "sizes")).toBe("auto, (max-width: 1200px) 100vw, 1200px");
    expect(attribute(body, "loading")).toBe("lazy");
    expect(attribute(body, "alt")).toBe("Hero");
    expect(body).not.toContain("background-image");
  });

  it("gives an eager image the viewport, capped at its own width, over its placeholder", () => {
    const body = html({ loading: "eager" });

    expect(attribute(body, "srcset")).toContain("1200w");
    expect(attribute(body, "sizes")).toBe("(max-width: 1200px) 100vw, 1200px");
    expect(body).toContain("data:image/webp;base64,AAAA");
  });

  it("asks for an eager image before the page's scripts, and not for a lazy one", () => {
    expect(attribute(html({ loading: "eager" }), "fetchpriority")).toBe("high");
    expect(attribute(html(), "fetchpriority")).toBeUndefined();
  });

  it("lets a written sizes win", () => {
    expect(attribute(html({ loading: "eager", sizes: "50vw" }), "sizes")).toBe("50vw");
  });

  it("writes no inline script, which a content security policy would block", () => {
    expect(html({ loading: "eager" })).not.toMatch(/\son\w+=|<script/);
  });

  it("says what to do when the build did not read a relative path", () => {
    expect(() => html({ _micro: undefined, src: "./hero.jpg" })).toThrow("the build did not read");
  });

  it("offers files above 1900px, up to where the proxy would narrow a tall photo", () => {
    const body = html({ _micro: { src: "x", width: 4000, height: 6000 } });

    expect(attribute(body, "srcset")).toMatch(/ 2600w, \S+ 2730w$/);
  });

  it("puts a class on the outer element, and writes none without one", () => {
    expect(html({ class: ["hero", { wide: true }] })).toMatch(
      /<div class="hero wide" style="--ratio:/
    );
    expect(html({})).not.toContain("class");
  });

  it("does not cap the srcset at a written width, which only sets the ratio", () => {
    const body = html({ _micro: undefined, src: "x", width: 183, height: 90 });

    expect(attribute(body, "srcset")).toMatch(/ 1900w$/);
  });

  it("reads the proxy and the defaults from ImageCacheProvider", () => {
    const { body } = render(Page, {
      props: {
        provider: {
          cacheProxyUrl: "https://i.example/cache",
          defaultGeneratorOptions: { quality: 60 },
        },
        image: { _micro },
      },
    });

    expect(attribute(body, "srcset")).toMatch(/^https:\/\/i\.example\/cache\?.*quality=60 100w/);
  });

  it("builds the urls with the provider it was given", () => {
    const provider = { provider: ipx, cacheProxyUrl: "https://ipx.example" };
    const { body } = render(Page, { props: { provider, image: { _micro } } });

    expect(attribute(body, "srcset")).toMatch(/^https:\/\/ipx\.example\/width_100\S* 100w/);
  });

  it("says what to import when the provider is a name", () => {
    const props = { provider: { provider: "ipx" as never }, image: { _micro } };

    expect(() => render(Page, { props }).body).toThrow('from "@micro-image/svelte/providers"');
  });

  it("falls back to the local proxy for an unset environment variable", () => {
    const props = { provider: { cacheProxyUrl: undefined }, image: { _micro } };

    expect(attribute(render(Page, { props }).body, "srcset")).toContain(
      "http://localhost:4000/cache"
    );
  });
});
