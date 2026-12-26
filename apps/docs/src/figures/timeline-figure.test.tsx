// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { button, pick, resetBrowser, slide, stubBrowser } from "../test-helpers";
import TimelineFigure from "./timeline-figure";

beforeEach(() => {
  stubBrowser();
  vi.useFakeTimers();
});
afterEach(resetBrowser);

const handle = "Or move the clock yourself";
/** Where the clock is, in ms of the measured load. */
const clock = () => screen.getByRole<HTMLInputElement>("slider", { name: handle }).valueAsNumber;
/** The fake clock draws a frame every 16 ms. */
const play = (frames: number) => act(() => vi.advanceTimersByTime(frames * 16));

describe("the page loaded three ways", () => {
  it("plays the load at the speed the reader picks, also halfway through", () => {
    render(<TimelineFigure />);
    fireEvent.click(button("Load the Page"));

    // five times slower
    play(50);
    expect(clock()).toBe(160);
    pick("Speed", "Real time");
    play(20);
    expect(clock()).toBe(160 + 320);
    expect(button("Load the Page").disabled).toBe(true);

    play(100);
    expect(clock()).toBe(1116);
    expect(button("Load the Page").disabled).toBe(false);
  });

  it("stops where the reader puts the clock", () => {
    render(<TimelineFigure />);
    fireEvent.click(button("Load the Page"));
    play(20);

    slide(handle, 630);
    play(20);

    expect(clock()).toBe(630);
    expect(button("Load the Page").disabled).toBe(false);
  });

  it("shows the photos that have arrived by then", () => {
    render(<TimelineFigure />);
    const arrived = () =>
      screen
        .getAllByText(/^On screen at/)
        .filter((line) => !line.classList.contains("opacity-0"))
        .map((line) => line.textContent);

    slide(handle, 630);
    expect(arrived()).toEqual(["On screen at 608 ms"]);
    slide(handle, 1116);
    expect(arrived()).toEqual([
      "On screen at 608 ms",
      "On screen at 648 ms",
      "On screen at 1,116 ms",
    ]);
  });
});
