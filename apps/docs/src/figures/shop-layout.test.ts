import { describe, expect, it } from "vitest";
import { boxWidthAt, rangeAt, ranges } from "./shop-layout";

describe("boxWidthAt", () => {
  it.each([
    [375, 343],
    [639, 607],
    [640, 288],
    [1023, 479.5],
    [1024, (1024 - 384) / 3],
    [1440, 352],
  ])("puts the photo of a %dpx window in a %dpx box", (windowWidth, box) => {
    expect(boxWidthAt(windowWidth)).toBeCloseTo(box);
  });

  it("makes the photo wider when the window gets narrower than a breakpoint", () => {
    expect(boxWidthAt(1023)).toBeGreaterThan(boxWidthAt(1440));
    expect(boxWidthAt(639)).toBeGreaterThan(boxWidthAt(1440));
  });
});

describe("rangeAt", () => {
  it("names the clause of the hand-written sizes that applies", () => {
    expect(rangeAt(800).sizes).toBe("(min-width: 640px) calc((100vw - 64px) / 2)");
  });

  it("lists the clauses widest first, as a browser reads them", () => {
    const starts = ranges.map((range) => range.from);

    expect(starts).toEqual([...starts].sort((a, b) => b - a));
  });
});
