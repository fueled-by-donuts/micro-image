// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { pick, resetBrowser, slide, stubBrowser } from "../test-helpers";
import ScrollFigure from "./scroll-figure";

beforeEach(() => stubBrowser());
afterEach(resetBrowser);

const totals = () => screen.getAllByRole("definition").map((total) => total.textContent);

describe("the page the reader scrolls", () => {
  it("downloads a photo once it is on the screen", () => {
    render(<ScrollFigure />);

    slide("Scroll the page", 0);
    // two rows of two fit under the heading
    expect(screen.getByText("4 of 24 photos downloaded")).toBeDefined();
    expect(totals()).toEqual(["234 KB", "707 KB", "709 KB"]);

    slide("Scroll the page", 100);
    expect(screen.getByText("24 of 24 photos downloaded")).toBeDefined();
    expect(totals()).toEqual(["1.4 MB", "4.1 MB", "4.1 MB"]);
  });

  it("puts the photos in one column on a phone", () => {
    render(<ScrollFigure />);
    pick("Screen", "Phone");
    slide("Scroll the page", 0);

    expect(screen.getByText("2 of 24 photos downloaded")).toBeDefined();
    expect(totals()).toEqual(["104 KB", "157 KB", "159 KB"]);
  });
});
