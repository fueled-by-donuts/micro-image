import { describe, expect, it } from "vitest";
import measured from "./data/photo-bytes.json";
import { decodeScale, formatBytes, ladder, measuredSize, pickWidth, variantBytes } from "./ladder";

describe("the measured bytes", () => {
  it("has every width of the component's ladder in every format", () => {
    expect(ladder).toEqual(Array.from({ length: 19 }, (_, step) => (step + 1) * 100));
    for (const bytes of Object.values(measured.bytes)) expect(bytes).toHaveLength(19);
  });

  it("reads one variant, and refuses a width nobody measured", () => {
    expect(variantBytes(600, "avif")).toBe(measured.bytes.avif[5]);
    expect(() => variantBytes(650, "avif")).toThrow("650 is not on the ladder");
  });
});

describe("pickWidth", () => {
  it.each([
    [1, 100],
    [100, 100],
    [101, 200],
    [824, 900],
    [1900, 1900],
    [2560, 1900],
  ])("covers %dpx with the %dw file", (pixels, width) => {
    expect(pickWidth(pixels)).toBe(width);
  });

  it("picks from another set of widths", () => {
    expect(pickWidth(824, [640, 828, 1920])).toBe(828);
  });
});

describe("measuredSize", () => {
  it.each([
    [300, 300],
    [300.5, 400],
    [412, 500],
  ])("writes %dpx as %dpx", (box, size) => {
    expect(measuredSize(box)).toBe(size);
  });
});

describe("decodeScale", () => {
  it("covers the whole ladder of the docs photo with four decodes", () => {
    const byScale = Map.groupBy(ladder, (width) => decodeScale(5272, width));

    expect(Object.fromEntries(byScale)).toEqual({
      8: [100, 200, 300, 400, 500],
      4: [600, 700, 800, 900, 1000],
      2: [1100, 1200, 1300, 1400, 1500, 1600, 1700],
      1: [1800, 1900],
    });
  });

  it("does not shrink a source that is already small", () => {
    expect(decodeScale(800, 1900)).toBe(1);
  });
});

describe("formatBytes", () => {
  it.each([
    [985, "1.0 KB"],
    [15_209, "14.9 KB"],
    [119_806, "117 KB"],
    [3_580_492, "3.4 MB"],
  ])("writes %d as %s", (bytes, text) => {
    expect(formatBytes(bytes)).toBe(text);
  });
});
