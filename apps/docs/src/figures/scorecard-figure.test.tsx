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
  it("scores the size and the time of every test", () => {
    render(<ScorecardFigure />);
    expect(cell("Laptop", 3)).toBe("240px thumbnail2.3× smaller43 ms faster");
    expect(cell("Phone", 0)).toBe("Full width1.5× smaller33 ms faster");
  });

  it("is right to say that micro-image wins them all", () => {
    render(<ScorecardFigure />);
    for (const rival of ["next/image", "next/image, AVIF", "Plain img", "@unpic/react"]) {
      pick("Against", rival);
      expect(title()).toBe("E. micro-image wins 24 of 24");
    }
  });
});
