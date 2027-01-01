import { afterEach, describe, expect, it, vi } from "vitest";
import {
  frameAttributes,
  imageMarkup,
  sizeProps,
  type ComponentConfig,
  type ImageProps,
} from "./markup";
import { ipx, microImage } from "./providers";

const config: ComponentConfig = {
  provider: microImage,
  providerName: "microImage",
  cacheProxyUrl: "https://images.example/cache",
  defaultGeneratorOptions: { quality: 60 },
};
const _micro = { src: "https://site.example/hero.jpg", width: 1200, height: 600 };

describe("imageMarkup", () => {
  it("ships the candidates, the sizes and the reserved box in the markup", () => {
    const { frame, image } = imageMarkup({ _micro, alt: "Hero" }, config);

    expect(frame["--ratio"]).toBe(2);
    expect(image.srcset.split(", ").at(-1)).toBe(
      "https://images.example/cache?image=https%3A%2F%2Fsite.example%2Fhero.jpg&width=1200&quality=60 1200w"
    );
    expect(image.sizes).toBe("auto, (max-width: 1200px) 100vw, 1200px");
    expect(image).toMatchObject({ loading: "lazy", alt: "Hero" });
    expect(image.fetchpriority).toBeUndefined();
  });

  it("offers files above 1900px, up to where the proxy would narrow a tall photo", () => {
    const { image } = imageMarkup({ _micro: { ..._micro, width: 4000, height: 6000 } }, config);

    expect(image.srcset).toMatch(/ 2600w, \S+ 2730w$/);
  });

  it("gives an eager image a sizes that needs no JavaScript", () => {
    const { image } = imageMarkup({ _micro, loading: "eager" }, config);

    expect(image.srcset).toContain("1200w");
    expect(image.sizes).toBe("(max-width: 1200px) 100vw, 1200px");
  });

  it("asks for an eager image before the page's other files", () => {
    const { image } = imageMarkup({ _micro, loading: "eager" }, config);

    expect(image.fetchpriority).toBe("high");
  });

  it("lets a written sizes and generator options win", () => {
    const { image } = imageMarkup(
      { _micro, sizes: "50vw", generatorOptions: { quality: 80 } },
      config
    );

    expect(image.sizes).toBe("50vw");
    expect(image.srcset).toContain("quality=80");
    expect(image.srcset).not.toContain("quality=60");
  });

  it("builds URLs with the provider the integration was given", () => {
    const { image } = imageMarkup({ _micro }, { ...config, provider: ipx });

    expect(image.srcset).not.toContain("?image=");
  });
});

describe("frameAttributes", () => {
  it("adds nothing without a class, even on a page with scoped styles", () => {
    expect(frameAttributes({ _micro })).toEqual({});
    expect(frameAttributes({ _micro, "data-astro-cid-abc": true } as ImageProps)).toEqual({});
  });

  it("carries the page's scope with a class, and no other prop", () => {
    const props = { _micro, class: "hero", "data-astro-cid-abc": true, title: "x" } as ImageProps;

    expect(frameAttributes(props)).toEqual({ class: "hero", "data-astro-cid-abc": true });
  });
});

describe("sizeProps", () => {
  const src = "https://photos.example/a.jpg";
  afterEach(() => vi.unstubAllGlobals());

  it("puts the size the proxy answers with in the markup", async () => {
    const fetchStub = vi.fn(async (_url: string) => Response.json({ width: 1200, height: 600 }));
    vi.stubGlobal("fetch", fetchStub);

    const { frame, image } = imageMarkup(await sizeProps({ src }, config), config);

    expect(fetchStub.mock.calls[0][0]).toMatch(/^https:\/\/images\.example\/cache\?meta=1&image=/);
    expect(frame["--ratio"]).toBe(2);
    expect(image.srcset).toMatch(/ 1200w$/);
    expect(image.sizes).toBe("auto, (max-width: 1200px) 100vw, 1200px");
  });

  it("asks for a size with a provider that cannot look one up", async () => {
    const withIpx = { ...config, provider: ipx, providerName: "ipx" };

    await expect(sizeProps({ src }, withIpx)).rejects.toThrow(
      /no width and height, and ipx cannot look them up\. Pass both/
    );
    const written = { src, width: 3, height: 2 };
    expect(await sizeProps(written, withIpx)).toBe(written);
  });
});
