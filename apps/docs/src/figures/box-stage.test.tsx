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
  const downloads = (width: number) =>
    photoArrives(photo, `https://images.example.com/cache?image=towers.jpg&width=${width}`);
  return { photo, downloads };
}

const boxWidth = "Width of the photo";
const downloaded = "micro-image downloaded";
const fullWidth = `sizes="100vw" downloads`;

describe("the photo on the home page", () => {
  it("compares the file that came with the one the window's width would bring", () => {
    const { downloads } = renderStage();
    downloads(1000);

    expect(readout("The box")).toEqual(["460 px", "in a 1440 px window"]);
    expect(readout("Your screen")).toEqual(["2×", "so the box shows 920 pixels across"]);
    expect(readout(downloaded)).toEqual([
      "35.1 KB",
      "the 1000px file, 100× smaller than the original",
    ]);
    expect(readout(fullWidth)).toEqual(["117 KB", "the 1900px file, 81.9 KB this box can't show"]);
  });

  it("says when the two files are the same, or the window's is the narrower one", () => {
    stubBrowser({ figureWidth: 500, windowWidth: 600, density: 1 });
    const { downloads } = renderStage();

    downloads(600);
    expect(readout(fullWidth)[1]).toBe("the same file: the box nearly fills the window");
    downloads(800);
    expect(readout(fullWidth)[1]).toBe("the 600px file, narrower than the one you have");
  });

  it("marks the last file to arrive in the chart", () => {
    const { downloads } = renderStage();
    const marked = () => screen.getAllByText(/, downloaded$/).map((bar) => bar.textContent);

    downloads(500);
    expect(marked()).toEqual(["500w, 10.6 KB, downloaded"]);
    downloads(1000);
    expect(marked()).toEqual(["1000w, 35.1 KB, downloaded"]);
  });

  it("counts in WebP for a browser that can't decode AVIF", () => {
    stubBrowser({ avif: false });
    const { downloads } = renderStage();
    downloads(1000);

    expect(readout(downloaded)[0]).toBe("52.6 KB");
  });

  it("says so when the photo does not load", () => {
    const { photo } = renderStage();
    fireEvent.error(photo);

    expect(readout(downloaded)).toEqual(["Nothing", "the photo did not load"]);
  });

  it("follows the edge the reader drags, and takes the hint away", () => {
    renderStage();
    expect(screen.getByText("Drag this edge")).toBeDefined();

    slide(boxWidth, 700);

    expect(readout("The box")[0]).toBe("700 px");
    expect(readout("Your screen")[1]).toBe("so the box shows 1400 pixels across");
    expect(screen.queryByText("Drag this edge")).toBeNull();
  });

  it("follows the reader's window", () => {
    const { downloads } = renderStage();
    downloads(1000);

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
