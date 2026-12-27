// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { button, pick, resetBrowser, slide, stubBrowser, term } from "../test-helpers";
import FilmFigure from "./film-figure";

beforeEach(() => {
  stubBrowser();
  vi.useFakeTimers();
});
afterEach(resetBrowser);

const handle = "Or move the clock yourself";
const clock = () => screen.getByRole<HTMLInputElement>("slider", { name: handle }).valueAsNumber;
/** The fake clock draws a frame every 16 ms. */
const play = (frames: number) => act(() => vi.advanceTimersByTime(frames * 16));

/** How long a strip has run, and whether it has its photo. */
function strip(name: string) {
  const film = term(name).nextElementSibling!;
  return `${film.textContent}${film.querySelector(".invisible") ? "" : ", photo"}`;
}

describe("the page loaded seven ways", () => {
  it("runs each strip until its photo has downloaded", () => {
    render(<FilmFigure />);
    expect(strip("micro-image")).toBe("358 ms, photo");
    expect(strip("next/image, WebP")).toBe("739 ms, photo");

    slide(handle, 300);
    expect(strip("micro-image")).toBe("300 ms");
    expect(strip("micro-image, sizes written")).toBe("246 ms, photo");
    expect(strip("next/image, WebP")).toBe("300 ms");
  });

  it("carries on when the reader changes the screen, and ends with that screen's last photo", () => {
    render(<FilmFigure />);
    fireEvent.click(button("Load the Page"));

    // five times slower
    play(50);
    expect(clock()).toBe(160);
    pick("Screen", "Phone");
    play(20);
    expect(clock()).toBe(160 + 64);
    expect(button("Load the Page").disabled).toBe(true);

    play(100);
    expect(clock()).toBe(501);
    expect(strip("micro-image on imgproxy")).toBe("501 ms, photo");

    // and it can be played again
    fireEvent.click(button("Load the Page"));
    play(50);
    expect(clock()).toBe(160);
  });

  it("stays at the end when the reader changes the page, or where they stopped it", () => {
    render(<FilmFigure />);
    fireEvent.click(button("Load the Page"));
    play(300);
    expect(clock()).toBe(823);
    pick("Layout", "Full width");
    expect(clock()).toBe(1092);

    slide(handle, 200);
    pick("Layout", "240px thumbnail");
    expect(clock()).toBe(200);

    slide(handle, 741);
    pick("Layout", "Full width");
    expect(clock()).toBe(1092);
  });
});
