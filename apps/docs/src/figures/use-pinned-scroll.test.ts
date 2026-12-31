import { describe, expect, it } from "vitest";
import { valueAt } from "./use-pinned-scroll";

describe("valueAt", () => {
  it("goes from the start to the widest", () => {
    expect(valueAt(0, 0.3)).toBe(0.3);
    expect(valueAt(0.5, 0.3)).toBeCloseTo(0.65);
    expect(valueAt(1, 0.3)).toBe(1);
  });

  it("carries on from where the reader let go, both ways", () => {
    const held = { progress: 0.5, value: 0.8 };
    expect(valueAt(0.5, 0.3, held)).toBe(0.8);
    expect(valueAt(0.75, 0.3, held)).toBeCloseTo(0.9);
    expect(valueAt(0.25, 0.3, held)).toBeCloseTo(0.55);
    expect(valueAt(0, 0.3, held)).toBe(0.3);
    expect(valueAt(1, 0.3, held)).toBe(1);
  });

  it("holds a drag made at either end", () => {
    expect(valueAt(0, 0.3, { progress: 0, value: 0.7 })).toBe(0.7);
    expect(valueAt(1, 0.3, { progress: 1, value: 0.4 })).toBe(0.4);
  });
});
