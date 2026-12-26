// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { button, resetBrowser, stubBrowser } from "../test-helpers";
import ShiftFigure from "./shift-figure";

beforeEach(() => {
  stubBrowser();
  vi.useFakeTimers();
  // the photo starts 40 px down each article, and the text 270
  vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function (
    this: HTMLElement
  ) {
    return this.tagName === "P" ? 270 : 40;
  });
});
afterEach(resetBrowser);

describe("one article with and without a reserved box", () => {
  it("loads both photos again, and says how far each text moved", () => {
    render(<ShiftFigure />);
    fireEvent.click(button("Load Both Again"));

    expect(screen.getAllByText("Loading the photo…")).toHaveLength(2);
    expect(button("Load Both Again").disabled).toBe(true);

    act(() => vi.advanceTimersByTime(1400));

    expect(screen.getAllByText(/^The text moved/).map((line) => line.textContent)).toEqual([
      "The text moved 230 pixels.",
      "The text moved 0 pixels.",
    ]);
    expect(button("Load Both Again").disabled).toBe(false);
  });
});
