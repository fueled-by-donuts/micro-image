// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { pick, readout, resetBrowser, slide, stubBrowser } from "../test-helpers";
import WindowFigure from "./window-figure";

beforeEach(() => stubBrowser());
afterEach(resetBrowser);

describe("the window on How It Works", () => {
  it.each([
    { layout: "three columns", window: 1180, box: "265 px", own: 600, viewport: 1900 },
    { layout: "two columns", window: 700, box: "318 px", own: 700, viewport: 1400 },
    { layout: "one column", window: 400, box: "368 px", own: 800, viewport: 800 },
  ])("sizes the photo to its box in $layout", ({ window, box, own, viewport }) => {
    render(<WindowFigure />);
    slide("Width of the window", window);

    expect(readout("The window")).toEqual([`${window} px`, "2× screen"]);
    expect(readout("The photo's box")[0]).toBe(box);
    expect(readout("Sized to the box")[1]).toBe(`the ${own}px file`);
    expect(readout("Sized to the window")[1]).toBe(`the ${viewport}px file`);
  });

  it("picks a wider file for a denser screen", () => {
    render(<WindowFigure />);

    pick("Screen density", "1×");
    expect(readout("Sized to the box")).toEqual(["4.6 KB", "the 300px file"]);
    pick("Screen density", "3×");
    expect(readout("Sized to the box")).toEqual(["23.5 KB", "the 800px file"]);
  });

  it("marks the part of a hand-written sizes that applies", () => {
    render(<WindowFigure />);
    const marked = () =>
      screen.getAllByText(/100vw - \d+px/).filter((part) => part.matches(".bg-signal-soft"));

    expect(marked().map((part) => part.textContent)).toEqual([
      "(min-width: 1024px) calc((100vw - 384px) / 3)",
    ]);
    slide("Width of the window", 700);
    expect(marked().map((part) => part.textContent)).toEqual([
      "(min-width: 640px) calc((100vw - 64px) / 2)",
    ]);
  });
});
