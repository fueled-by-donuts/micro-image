// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resetBrowser, slide, stubBrowser } from "../test-helpers";
import SplitFigure from "./split-figure";

beforeEach(() => stubBrowser());
afterEach(resetBrowser);

const line = "Where the JPEG ends and the AVIF begins";
const tag = (format: string) => screen.getByText(format).parentElement!;
const hidden = (format: string) => tag(format).classList.contains("opacity-0");

describe("the JPEG and the AVIF", () => {
  it("shows the JPEG up to the line", () => {
    const { container } = render(<SplitFigure />);
    slide(line, 250);

    const jpeg = container.querySelector(`[srcset*="format=jpeg"]`)!;
    expect(jpeg.closest<HTMLElement>("[style*=clip-path]")!.style.clipPath).toBe(
      "inset(0px 75% 0px 0px)"
    );
  });

  it("names both sizes, until the line leaves no room for one", () => {
    render(<SplitFigure />);
    expect(tag("JPEG").textContent).toBe("JPEG 44.1 KB");
    expect(tag("AVIF").textContent).toBe("AVIF 29.8 KB");
    expect([hidden("JPEG"), hidden("AVIF")]).toEqual([false, false]);

    slide(line, 100);
    expect([hidden("JPEG"), hidden("AVIF")]).toEqual([true, false]);
    slide(line, 900);
    expect([hidden("JPEG"), hidden("AVIF")]).toEqual([false, true]);
  });
});
