// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { button, resetBrowser, stubBrowser, visibleText } from "../test-helpers";
import ProxyFigure from "./proxy-figure";

beforeEach(() => stubBrowser());
afterEach(resetBrowser);

function renderFigure() {
  const { container } = render(<ProxyFigure />);
  return {
    message: () => visibleText(container.querySelector("[aria-live]")!),
    /** Requests, downloads, decodes, encodes, answers. */
    counts: () => screen.getAllByRole("definition").map((count) => Number(count.textContent)),
  };
}

describe("requests on their way through the proxy", () => {
  it("does the work once for 50 visitors", () => {
    const { counts, message } = renderFigure();

    expect(counts()).toEqual([50, 1, 1, 1, 50]);
    expect(message()).toContain("All 50 visitors got it.");
  });

  it("makes every width from one download, and nothing for the same photo at a new URL", () => {
    const { counts } = renderFigure();
    fireEvent.click(button("Start Over"));

    fireEvent.click(button("All 19 Widths"));
    expect(counts()).toEqual([19, 1, 4, 19, 19]);
    fireEvent.click(button("Same Photo, New URL"));
    expect(counts()).toEqual([19, 1, 0, 0, 19]);
  });

  it("answers from disk after a restart", () => {
    const { counts, message } = renderFigure();
    fireEvent.click(button("All 19 Widths"));
    fireEvent.click(button("Restart the Proxy"));
    expect(message()).toContain("Its memory is empty");

    fireEvent.click(button("All 19 Widths"));

    expect(counts()).toEqual([19, 0, 0, 0, 19]);
    expect(message()).toContain("Every answer came from disk.");
  });

  it("starts over with a proxy that holds nothing", () => {
    const { counts, message } = renderFigure();
    fireEvent.click(button("Start Over"));

    expect(counts()).toEqual([0, 0, 0, 0, 0]);
    expect(message()).toBe("The proxy has just started, and its cache is empty.");
    expect(button("Start Over").disabled).toBe(true);
  });
});
