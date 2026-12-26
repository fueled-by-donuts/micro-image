// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resetBrowser, slide, stubBrowser } from "../test-helpers";
import RulerFigure, { averageExcess } from "./ruler-figure";

beforeEach(() => stubBrowser());
afterEach(resetBrowser);

/** What each ruler says about the file it has, micro-image's first. */
const files = () => screen.getAllByText(/^the file, /).map((text) => text.textContent);

describe("the two sets of widths", () => {
  it("names the file each one has for the box, and how much of it is too wide", () => {
    render(<RulerFigure />);
    expect(files()).toEqual([
      "the 1300px file, 60 pixels too wide",
      "the 1920px file, 680 pixels too wide",
    ]);

    slide("Pixels the box can show", 1200);
    expect(files()).toEqual(["the 1200px file, an exact fit", "the 1200px file, an exact fit"]);
  });

  it("averages the pixels too many over every width", () => {
    expect(averageExcess([1900])).toBe(949.5);
    expect(averageExcess([950, 1900])).toBe(474.5);
  });
});
