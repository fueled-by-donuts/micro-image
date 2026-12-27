// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { button, resetBrowser, stubBrowser, visibleText } from "../test-helpers";
import BlindTestFigure from "./blind-test-figure";

const across = () => screen.getByRole<HTMLInputElement>("slider", { name: /left to right/ });
const down = () => screen.getByRole<HTMLInputElement>("slider", { name: /top to bottom/ });
const frame = () => across().parentElement!;
const photo = () => frame().parentElement!;
/** Where the frame is, in percent of the way across and down. */
const spot = () =>
  [frame().style.left, frame().style.top].map((side) => Math.round(parseFloat(side)));

beforeEach(() => {
  stubBrowser();
  // jsdom has pointer events and no pointer capture
  Element.prototype.setPointerCapture = vi.fn();
  // and no layout: the photo is 1000 by 400, and the frame a square of 100 that its styles place
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    if (this !== frame()) return { left: 0, top: 0, width: 1000, height: 400 } as DOMRect;
    const { left, top } = (this as HTMLElement).style;
    const place = { left: parseFloat(left) * 9, top: parseFloat(top) * 3 };
    return { ...place, width: 100, height: 100 } as DOMRect;
  });
});
afterEach(resetBrowser);

const crop = (letter: string) =>
  screen.getByRole("button", { name: new RegExp(`^${letter} ?\\d`) });
const verdict = () => visibleText(document.querySelector("[aria-live]")!);

describe("the smallest of three files", () => {
  it("tells the files apart only after a pick", () => {
    render(<BlindTestFigure />);
    expect(["A", "B", "C"].map((letter) => visibleText(crop(letter)))).toEqual([
      "A51, 65 or 75 KB?Pick This One",
      "B51, 65 or 75 KB?Pick This One",
      "C51, 65 or 75 KB?Pick This One",
    ]);

    fireEvent.click(crop("B"));
    expect(["A", "B", "C"].map((letter) => visibleText(crop(letter)))).toEqual([
      "A75 KB, scores 65next/image, WebP",
      "B51 KB, scores 66micro-image, AVIF",
      "C65 KB, scores 67next/image, AVIF",
    ]);
    expect(verdict()).toBe("Yes, B is the smallest. It is the one micro-image sends.");
  });

  it("counts one pick a round", () => {
    render(<BlindTestFigure />);
    expect(button("Shuffle Them").disabled).toBe(true);
    fireEvent.click(crop("A"));
    fireEvent.click(crop("B"));
    expect(verdict()).toBe("No, B is the smallest. It is the one micro-image sends.");

    vi.spyOn(Math, "random").mockReturnValue(0);
    fireEvent.click(button("Shuffle Them"));
    expect(visibleText(crop("A"))).toBe("A51, 65 or 75 KB?Pick This One");
    fireEvent.click(crop("A"));
    expect(verdict()).toBe(
      "Yes, A is the smallest. It is the one micro-image sends. You got 1 of 2."
    );
  });

  it("says what to do when a file does not load", () => {
    const { container } = render(<BlindTestFigure />);
    fireEvent.error(container.querySelector(`[src$="next-image-1200.webp"]`)!);

    expect(verdict()).toBe("One of the files did not load. Reload the page to compare them.");
  });
});

describe("the frame on the photo", () => {
  it("moves both ways with the arrow keys, further with Shift, and stops at the edges", () => {
    render(<BlindTestFigure />);
    const press = (key: string, shiftKey = false) => fireEvent.keyDown(across(), { key, shiftKey });

    press("ArrowRight");
    press("ArrowDown", true);
    expect(spot()).toEqual([44, 52]);
    expect([across().value, down().value]).toEqual(["44", "52"]);
    for (let i = 0; i < 6; i++) {
      press("ArrowLeft", true);
      press("ArrowDown", true);
    }
    expect(spot()).toEqual([0, 100]);
  });

  it("follows the pointer that took it, by the point it was taken at", () => {
    render(<BlindTestFigure />);
    // the frame's top left corner is at 378, 126
    fireEvent.pointerDown(frame(), { pointerId: 1, button: 0, clientX: 388, clientY: 136 });
    fireEvent.pointerMove(photo(), { pointerId: 1, clientX: 388 + 90, clientY: 136 + 30 });
    expect(spot()).toEqual([52, 52]);

    // a second finger doesn't take over
    fireEvent.pointerDown(photo(), { pointerId: 2, button: 0, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(photo(), { pointerId: 2, clientX: 0, clientY: 0 });
    expect(spot()).toEqual([52, 52]);
    fireEvent.pointerMove(photo(), { pointerId: 1, clientX: 388, clientY: 136 });
    expect(spot()).toEqual([42, 42]);

    fireEvent.lostPointerCapture(photo(), { pointerId: 1 });
    fireEvent.pointerMove(photo(), { pointerId: 1, clientX: 0, clientY: 0 });
    expect(spot()).toEqual([42, 42]);
  });

  it("comes to where the reader clicks or taps, and not to a finger that scrolls the page", () => {
    render(<BlindTestFigure />);
    fireEvent.pointerDown(photo(), {
      pointerId: 1,
      button: 0,
      pointerType: "mouse",
      clientX: 950,
      clientY: 50,
    });
    expect(spot()).toEqual([100, 0]);
    fireEvent.lostPointerCapture(photo(), { pointerId: 1 });

    const touch = { pointerId: 2, button: 0, pointerType: "touch", clientX: 500 };
    fireEvent.pointerDown(photo(), { ...touch, clientY: 200 });
    fireEvent.pointerMove(photo(), { ...touch, clientY: 120 });
    fireEvent.lostPointerCapture(photo(), touch);
    expect(spot()).toEqual([100, 0]);

    fireEvent.pointerDown(photo(), { ...touch, clientY: 200 });
    fireEvent.pointerUp(photo(), { ...touch, clientY: 200 });
    expect(spot()).toEqual([50, 50]);
  });

  it("shows the same place in all three files", () => {
    render(<BlindTestFigure />);
    const places = () =>
      ["A", "B", "C"].map((letter) => crop(letter).querySelector("img")!.style.cssText);
    const [before] = places();

    fireEvent.keyDown(across(), { key: "ArrowRight" });
    const [after, ...others] = places();
    expect(after).not.toBe(before);
    expect(others).toEqual([after, after]);
  });
});
