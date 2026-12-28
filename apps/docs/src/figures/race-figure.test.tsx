// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { button, pick, resetBrowser, slide, stubBrowser } from "../test-helpers";
import { layouts, screens, strategies } from "./benchmark";
import RaceFigure from "./race-figure";

beforeEach(() => {
  stubBrowser();
  vi.useFakeTimers();
});
afterEach(resetBrowser);

const measured = (on: string, layout: (typeof layouts)[number]) => {
  const { ms } = screens.find(({ name }) => name === on)!;
  return (["micro-image", "next/image", "@unpic/react", "Plain img"] as const).map(
    (tool) => ms[strategies.indexOf(tool)][layouts.indexOf(layout)]
  );
};
const lanes = () => screen.getAllByRole("listitem");
const times = () => lanes().map((lane) => lane.querySelectorAll("p")[1].textContent);
const loaded = () =>
  lanes().map((lane) => !lane.querySelector("[data-photo]")!.classList.contains("invisible"));

describe("the same page loading with four tools", () => {
  it("shows each photo when its own time has come", () => {
    render(<RaceFigure />);
    expect(times()).toEqual(measured("Laptop", "768px column").map((ms) => `${ms}ms`));
    expect(loaded()).toEqual([true, true, true, true]);

    slide("Or move the clock yourself", 300);
    expect(times().slice(1)).toEqual(["300ms", "300ms", "300ms"]);
    expect(loaded()).toEqual([true, false, false, false]);
  });

  it("plays at the speed that was measured", () => {
    render(<RaceFigure />);
    fireEvent.click(button("Load the Page"));
    act(() => vi.advanceTimersByTime(320));
    expect(loaded()).toEqual([true, false, false, false]);
    act(() => vi.advanceTimersByTime(100));
    expect(loaded()).toEqual([true, true, true, true]);
    expect(button("Load the Page").disabled).toBe(false);
  });

  it("follows the screen and the layout", () => {
    render(<RaceFigure />);
    pick("Screen", "Phone");
    pick("Layout", "Grid cell");
    expect(times()).toEqual(measured("Phone", "Grid cell").map((ms) => `${ms}ms`));
  });
});
