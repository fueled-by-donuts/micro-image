// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { pick, resetBrowser, stubBrowser } from "../test-helpers";
import ContactSheetFigure from "./contact-sheet-figure";

beforeEach(() => stubBrowser());
afterEach(resetBrowser);

const cells = (on: string) =>
  within(screen.getByRole("list", { name: on })).getAllByRole("listitem");
const everyCell = () => ["Desktop", "Laptop", "Phone"].flatMap(cells);

const numbers = (css: string) => css.match(/[\d.]+/g)!.map(Number);

/** The area inside a `polygon()`, as a part of its box. The pixel cut off at an end doesn't count. */
function shareShown(polygon: string): number {
  const points = numbers(polygon.replace(/calc\((.*?)% - 1px\)/g, "$1"));
  let twice = 0;
  for (let i = 0; i < points.length; i += 2) {
    const [x, y, nextX, nextY] = [0, 1, 2, 3].map((step) => points[(i + step) % points.length]);
    twice += x * nextY - nextX * y;
  }
  return Math.abs(twice) / 2 / 100 ** 2;
}

/** How wide a cell draws a sheet, and the areas of the whole sheet and of micro-image's print. */
function measure(cell: Element) {
  const [box, sheet, print] = cell.querySelectorAll<HTMLElement>("[style]");
  const area = ({ style }: HTMLElement) => numbers(style.width)[0] * height(style.height);
  // the print is a pixel shorter than its place
  const height = (css: string) => numbers(css.replace("-1px", "")).at(-1)!;
  return {
    width: numbers(box.style.width)[0],
    room: box.style.cssText,
    sheet: area(box) * shareShown(sheet.style.clipPath),
    print: area(print),
  };
}

describe("the contact sheets", () => {
  it("divide a rival's download by micro-image's", () => {
    render(<ContactSheetFigure />);
    const thumbnail = () => cells("Laptop")[3].textContent;

    expect(thumbnail()).toBe("240px thumbnail44×15 KB, not 665");
    pick("Compared with", "@unpic/react");
    expect(thumbnail()).toBe("240px thumbnail1.7×15 KB, not 25");
  });

  it("draw every download to one scale, inside its column", () => {
    render(<ContactSheetFigure />);

    const scales = ["next/image", "Plain img with sizes", "@unpic/react"].flatMap((rival) => {
      pick("Compared with", rival);
      return everyCell().flatMap((cell) => {
        const { width, print, sheet } = measure(cell);
        expect(width).toBeLessThanOrEqual(100);
        const [own, other] = cell.lastElementChild!.textContent!.match(/\d+/g)!.map(Number);
        return [print / own, sheet / other];
      });
    });

    expect(scales).toHaveLength(3 * 12 * 2);
    expect(Math.max(...scales) / Math.min(...scales)).toBeCloseTo(1, 2);
  });

  it("hold their room when the rival changes, so nothing under them moves", () => {
    render(<ContactSheetFigure />);
    const rooms = () => everyCell().map((cell) => measure(cell).room);
    const before = rooms();

    pick("Compared with", "@unpic/react");
    expect(rooms()).toEqual(before);
  });
});
