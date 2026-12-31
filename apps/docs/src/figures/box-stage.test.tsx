// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { photoArrives, readout, resetBrowser, slide, stubBrowser } from "../test-helpers";
import BoxStage from "./box-stage";

beforeEach(() => stubBrowser());
afterEach(resetBrowser);

function renderStage() {
  const { container } = render(<BoxStage />);
  const photo = container.querySelector("img")!;
  const shows = (width: number) =>
    photoArrives(photo, `https://images.example.com/cache?image=towers.jpg&width=${width}`);
  return { photo, shows };
}

const boxWidth = "Width of the photo";
const downloads = "micro-image downloads";
const fullWidth = `sizes="100vw" downloads`;

describe("the photo on the home page", () => {
  it("compares the file the box needs with the one the window's width would bring", () => {
    renderStage();

    expect(readout("The box")).toEqual(["460 px", "in a 1440 px window"]);
    expect(readout("Your screen")).toEqual(["2×", "so the box shows 920 pixels across"]);
    expect(readout(downloads)).toEqual([
      "35.1 KB",
      "the 1000px file, 100× smaller than the original",
    ]);
    expect(readout(fullWidth)).toEqual(["117 KB", "the 1900px file, 81.9 KB this box can't show"]);
  });

  it("says when the two files are the same", () => {
    stubBrowser({ figureWidth: 560, windowWidth: 600, density: 1 });
    renderStage();
    expect(readout(fullWidth)[1]).toMatch(/^the 600px file, .* this box can't show$/);

    slide(boxWidth, 560);
    expect(readout(fullWidth)[1]).toBe("the same file: the box nearly fills the window");
  });

  it("keeps counting the file the box needs when the browser shows a wider one it had", () => {
    const { shows } = renderStage();
    shows(1700);

    expect(readout(downloads)[1]).toMatch(/^the 1000px file/);
    expect(screen.getByText(/^Your browser/).textContent).toBe(
      "Your browser already has the 1700px file, so it shows that one instead."
    );
    expect(screen.getByText(/, on screen$/).textContent).toBe("1700w, 94.2 KB, on screen");
  });

  it("follows the photo as a wider file loads and arrives", () => {
    const { shows } = renderStage();
    const note = () => screen.getByText(/^Your browser/).textContent;
    shows(1000);
    expect(note()).toBe("Your browser is showing the 1000px file.");

    slide(boxWidth, 700);
    expect(note()).toBe("Your browser is loading the 1400px file.");
    shows(1400);
    expect(note()).toBe("Your browser is showing the 1400px file.");
    expect(screen.queryByText(/, on screen$/)).toBeNull();
  });

  it("marks the file the box needs in the chart, both ways", () => {
    renderStage();
    const marked = () => screen.getAllByText(/, for this box$/).map((bar) => bar.textContent);

    slide(boxWidth, 850);
    expect(marked()).toEqual(["1700w, 94.2 KB, for this box"]);
    slide(boxWidth, 250);
    expect(marked()).toEqual(["500w, 10.6 KB, for this box"]);
  });

  it("counts in WebP for a browser that can't decode AVIF", () => {
    stubBrowser({ avif: false });
    renderStage();

    expect(readout(downloads)[0]).toBe("52.6 KB");
  });

  it("says so when the photo does not load", () => {
    const { photo } = renderStage();
    fireEvent.error(photo);

    expect(screen.getByText("The photo did not load.")).toBeDefined();
  });

  it("follows the edge the reader drags, and takes the hint away", () => {
    renderStage();
    expect(screen.getByText("Drag this edge")).toBeDefined();

    slide(boxWidth, 700);

    expect(readout("The box")[0]).toBe("700 px");
    expect(readout("Your screen")[1]).toBe("so the box shows 1400 pixels across");
    expect(screen.queryByText("Drag this edge")).toBeNull();
  });

  it("starts narrower when scrolling is what widens it", () => {
    stubBrowser({ pinned: true });
    renderStage();

    expect(readout("The box")[0]).toBe("300 px");
    expect(screen.getByText("Scroll, or drag this edge")).toBeDefined();
  });

  it("follows the reader's window", () => {
    renderStage();

    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(700);
    fireEvent(window, new Event("resize"));

    expect(readout("The box")[1]).toBe("in a 700 px window");
    expect(readout(fullWidth)[1]).toMatch(/^the 1400px file/);
  });

  it("hides the note before a wide photo covers it", () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement
    ) {
      // the note starts at 700 px, and the box is a share of a 1000 px canvas
      return this.tagName === "P"
        ? ({ left: 700, top: 380 } as DOMRect)
        : ({ right: parseFloat(this.style.width) * 10, bottom: 465 } as DOMRect);
    });
    renderStage();
    const note = screen.getByText(/^The striped area is what/);
    expect(note.classList).not.toContain("opacity-0");

    slide(boxWidth, 690);
    expect(note.classList).toContain("opacity-0");
    slide(boxWidth, 600);
    expect(note.classList).not.toContain("opacity-0");
  });
});
