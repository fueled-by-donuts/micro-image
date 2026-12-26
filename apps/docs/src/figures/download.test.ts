import { describe, expect, it } from "vitest";
import { widthOf, withFormat } from "./download";

const source = encodeURIComponent("https://example.com/a b.jpg?v=2");
const proxy = `https://images.example.com/cache?image=${source}&width=800`;
const imgproxy = "https://imgproxy.example.com/insecure/w:800/aHR0cHM6Ly9leGFtcGxl";

describe("widthOf", () => {
  it("reads the width out of either proxy's url", () => {
    expect(widthOf(proxy)).toBe(800);
    expect(widthOf(imgproxy)).toBe(800);
  });

  it("has none for an original", () => {
    expect(widthOf("https://example.com/photo.jpg")).toBeUndefined();
  });
});

describe("withFormat", () => {
  it("adds the format and leaves the source as it was", () => {
    const { searchParams } = new URL(withFormat(proxy, "avif"));

    expect(Object.fromEntries(searchParams)).toEqual({
      image: "https://example.com/a b.jpg?v=2",
      width: "800",
      format: "avif",
    });
  });

  it("adds it to an imgproxy url as an extension", () => {
    expect(withFormat(imgproxy, "webp")).toBe(`${imgproxy}.webp`);
  });

  it("keeps a format the url already has", () => {
    expect(withFormat(`${proxy}&format=jpeg`, "avif")).toContain("format=jpeg");
    expect(withFormat(`${imgproxy}.png`, "avif")).toBe(`${imgproxy}.png`);
  });

  it("leaves a url with no address alone, as in a build with no proxy set", () => {
    expect(withFormat(`?image=${source}&width=800`, "avif")).toBe(`?image=${source}&width=800`);
  });
});
