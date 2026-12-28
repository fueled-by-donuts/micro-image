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
    expect(photos()[0]).toBe("micro-imageDone, 58 KB");
    expect(photos()[4]).toBe("next/image58 of 175 KB");
    expect(hidden(0)).toBe(0);
    expect(hidden(4)).toBeCloseTo((1 - 58 / 175) * 100, 1);

    pick("Layout", "240px thumbnail");
    expect(photos()[0]).toBe("micro-imageDone, 11 KB");
    expect(photos()[4]).toBe("next/image11 of 25 KB");
    pick("Screen", "Phone");
    expect(photos()[4]).toBe("next/image24 of 33 KB");
  });

  it("plays from nothing to every photo complete", () => {
    render(<DownloadFigure />);
    fireEvent.click(button("Start the Downloads"));
    act(() => vi.advanceTimersByTime(160));
    expect(photos()[0]).toBe("micro-image6 of 58 KB");

    act(() => vi.advanceTimersByTime(6000));
    expect(photos().every((text) => text!.includes("Done"))).toBe(true);
    expect(button("Start the Downloads").disabled).toBe(false);
  });

  it("follows the slider", () => {
    render(<DownloadFigure />);
    slide("Downloaded so far", 29);
    expect(hidden(0)).toBe(50);
  });
});
