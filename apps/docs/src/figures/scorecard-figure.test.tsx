// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { pick, resetBrowser, stubBrowser } from "../test-helpers";
import ScorecardFigure from "./scorecard-figure";

beforeEach(() => stubBrowser());
afterEach(resetBrowser);

const cell = (on: string, column: number) =>
  within(screen.getByRole("list", { name: on })).getAllByRole("listitem")[column].textContent;
const title = () =>
  screen.getByText((_, node) => /^E\. .*wins/.test(node?.textContent ?? ""), {
    selector: "p",
  }).textContent;

describe("the scorecard", () => {
  it("says where micro-image wins and where it loses", () => {
    render(<ScorecardFigure />);
    expect(cell("Laptop", 3)).toBe("240px thumbnail44× smaller426 ms faster");
    expect(cell("Phone", 0)).toBe("Full width1.5× smaller79 ms slower");
    // behind on time in all four phone layouts, and at full width on desktop
    expect(title()).toBe("E. micro-image wins 19 of 24");
  });

  it("wins every cell once sizes is set", () => {
    render(<ScorecardFigure />);
    pick("micro-image", "With sizes");
    for (const rival of [
      "next/image",
      "next/image, AVIF",
      "Plain img with sizes",
      "@unpic/react",
    ]) {
      pick("Against", rival);
      expect(title()).toBe("E. micro-image wins 24 of 24");
    }
  });
});
