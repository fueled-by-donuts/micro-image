import { describe, expect, it } from "vitest";
import { imageMarkup, type ImageCacheConfig } from "./markup";
import { ipx, microImage } from "./providers";

const config: ImageCacheConfig = {
  provider: microImage,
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
  });

  it("gives an eager image a sizes that needs no JavaScript", () => {
    const { image } = imageMarkup({ _micro, loading: "eager" }, config);

    expect(image.srcset).toContain("1200w");
    expect(image.sizes).toBe("(max-width: 1200px) 100vw, 1200px");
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
