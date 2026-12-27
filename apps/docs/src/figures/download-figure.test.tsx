// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { button, pick, resetBrowser, slide, stubBrowser } from "../test-helpers";
import DownloadFigure from "./download-figure";

beforeEach(() => {
  stubBrowser();
  vi.useFakeTimers();
});
afterEach(resetBrowser);

const photos = () => screen.getAllByRole("listitem").map((item) => item.textContent);
/** How much of a photo is hidden, in percent. */
const hidden = (index: number) =>
  Number(
    screen
      .getAllByRole("listitem")
      [index].querySelector<HTMLElement>("[style]")!
      .style.clipPath.match(/[\d.]+(?=%)/)![0]
  );

describe("the same photo downloaded with five tools", () => {
  it("rests where micro-image is done, also in another layout", () => {
    render(<DownloadFigure />);
    expect(photos()[0]).toBe("micro-imageDone, 66 KB");
    expect(photos()[4]).toBe("next/image, WebP66 of 665 KB");
    expect(hidden(0)).toBe(0);
    expect(hidden(4)).toBeCloseTo((1 - 66 / 665) * 100, 1);

    pick("Layout", "240px thumbnail");
    expect(photos()[0]).toBe("micro-imageDone, 15 KB");
    expect(photos()[4]).toBe("next/image, WebP15 of 665 KB");
    pick("Screen", "Phone");
    expect(photos()[4]).toBe("next/image, WebP30 of 75 KB");
  });

  it("plays from nothing to every photo complete", () => {
    render(<DownloadFigure />);
    fireEvent.click(button("Start the Downloads"));
    act(() => vi.advanceTimersByTime(160));
    expect(photos()[0]).toBe("micro-image21 of 66 KB");

    act(() => vi.advanceTimersByTime(6000));
    expect(photos().every((text) => text!.includes("Done"))).toBe(true);
    expect(button("Start the Downloads").disabled).toBe(false);
  });

  it("follows the slider", () => {
    render(<DownloadFigure />);
    slide("Downloaded so far", 33);
    expect(hidden(0)).toBe(50);
  });
});
