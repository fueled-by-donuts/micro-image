// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { pick, resetBrowser, stubBrowser } from "../test-helpers";
import EndToEndFigure from "./end-to-end-figure";

beforeEach(() => stubBrowser());
afterEach(resetBrowser);

const totals = () =>
  screen.getAllByRole("listitem").map((item) => item.querySelector("p")!.lastChild!.textContent);

describe("one page's downloads end to end", () => {
  it("adds the photos and the JavaScript", () => {
    render(<EndToEndFigure />);
    // 117 + 84 + 4 × 58 + 6 × 11 + 2.2, and the same for the others
    expect(totals()).toEqual(["501 KB", "1.7 MB", "1.7 MB"]);

    pick("Screen", "Phone");
    expect(totals()).toEqual(["284 KB", "443 KB", "657 KB"]);
  });

  it("shows one part of the page at a time", () => {
    render(<EndToEndFigure />);
    pick("Show", "Grid");
    expect(totals()).toEqual(["232 KB", "700 KB", "700 KB"]);
    pick("Show", "JavaScript");
    expect(totals()).toEqual(["2.2 KB", "6.5 KB", "9.1 KB"]);
  });
});
