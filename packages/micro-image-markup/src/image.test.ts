import { describe, expect, it } from "vitest";
import {
  defaultSizes,
  generateSrcSet,
  resolveImage,
  viewportSizes,
  type SourceProps,
} from "./image";

const micro = { src: "https://example.com/hero.jpg", width: 2400, height: 1797 };
const lastCandidate = (width?: number) =>
  generateSrcSet(width, (candidate) => `/${candidate}`)
    .split(", ")
    .at(-1);

describe("resolveImage", () => {
  it("takes the source and size the build supplied", () => {
    expect(resolveImage({ _micro: micro })).toEqual(micro);
  });

  it("lets a written pair win, and ignores a lone width", () => {
    expect(resolveImage({ _micro: micro, width: 4, height: 3 })).toMatchObject({
      width: 4,
      height: 3,
    });
    expect(resolveImage({ _micro: micro, width: 4 })).toMatchObject({ width: 2400, height: 1797 });
  });

  it.each(["./hero.jpg", "../images/hero.jpg"] as const)(
    "refuses %s when the build never read it, rather than reserve an empty box",
    (src) => {
      expect(() => resolveImage({ src })).toThrow(
        /did not read "\.{1,2}\/.*plugin is in your config/
      );
    }
  );

  it("names the Next.js package, for an app that has another one of ours", () => {
    expect(() => resolveImage({ src: "./hero.jpg" })).toThrow("@micro-image/next/plugin");
  });

  it("lets an untyped caller through with no src, which breaks one image and not the page", () => {
    const props = { src: undefined, width: 4, height: 3 } as unknown as SourceProps;
    expect(resolveImage(props)).toEqual({ src: undefined, width: 4, height: 3 });
  });

  it("keeps a relative path whose size is written, which an ipx store can hold", () => {
    expect(resolveImage({ src: "./hero.jpg", width: 4, height: 3 }).src).toBe("./hero.jpg");
  });

  it("types a size as optional for a relative path only", () => {
    // Type-level only: `npm run typecheck` fails if this stops being an error.
    // @ts-expect-error width and height are missing
    const remote: SourceProps = { src: "https://example.com/hero.jpg" };
    const local: SourceProps = { src: "./hero.jpg" };
    expect([remote, local]).toHaveLength(2);
  });
});

describe("generateSrcSet", () => {
  it("ends at the intrinsic width, so no candidate is an upscale", () => {
    expect(lastCandidate(1234)).toBe("/1234 1234w");
  });

  it("stops at 1900px for a wider source or an unknown one", () => {
    expect(lastCandidate(2400)).toBe("/1900 1900w");
    expect(lastCandidate()).toBe("/1900 1900w");
  });
});

describe("sizes", () => {
  it("caps the viewport at the intrinsic width", () => {
    expect(viewportSizes(1200)).toBe("(max-width: 1200px) 100vw, 1200px");
    expect(viewportSizes(undefined)).toBe("100vw");
  });

  it("puts auto first for a lazy image", () => {
    expect(defaultSizes(1200)).toBe("auto, (max-width: 1200px) 100vw, 1200px");
  });
});
