// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { pick, resetBrowser, slide, stubBrowser } from "../test-helpers";
import BudgetFigure from "./budget-figure";

beforeEach(() => stubBrowser());
afterEach(resetBrowser);

const photos = () =>
  screen
    .getAllByRole("listitem")
    .map((item) => Array.from(item.querySelectorAll("p"), (line) => line.textContent).slice(1));

describe("the photos the same data buys", () => {
  it("counts whole photos after the component's JavaScript", () => {
    render(<BudgetFigure />);
    // 1024 KB: 1021.8 / 58, 1017.5 / 175 and 1014.9 / 175
    expect(photos()).toEqual([
      ["17", "photos of 58 KB"],
      ["5", "photos of 175 KB"],
      ["5", "photos of 175 KB"],
    ]);

    pick("Layout", "Full width");
    slide("Data to spend", 128);
    expect(photos()).toEqual([
      ["1", "photo of 117 KB"],
      ["0", "photos of 665 KB"],
      ["0", "photos of 665 KB"],
    ]);
  });
});
