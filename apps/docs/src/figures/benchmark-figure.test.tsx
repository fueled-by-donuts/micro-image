// @vitest-environment jsdom
import { render } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { pick, resetBrowser, stubBrowser, term, visibleText } from "../test-helpers";
import BenchmarkFigure from "./benchmark-figure";

beforeEach(() => stubBrowser());
afterEach(resetBrowser);

const bar = (name: string) => term(name).nextElementSibling!.textContent;

describe("the benchmark, one cell at a time", () => {
  it("shows the cell for the screen, the layout and the measure picked", () => {
    const { container } = render(<BenchmarkFigure />);
    const caption = () => visibleText(container.querySelector("figcaption")!);

    expect([bar("micro-image"), bar("next/image, WebP")]).toEqual(["66 KB", "665 KB"]);
    expect(caption()).toContain("Kilobytes downloaded");

    pick("Screen", "Desktop");
    pick("Layout", "768px column");
    pick("What to compare", "Time");

    expect([bar("micro-image on imgproxy"), bar("@unpic/react")]).toEqual(["557 ms", "209 ms"]);
    expect(caption()).toContain("Milliseconds");
  });
});
