// @vitest-environment jsdom
import { render } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { pick, resetBrowser, stubBrowser } from "../test-helpers";
import ThreeNumbersFigure from "./three-numbers-figure";

beforeEach(() => stubBrowser());
afterEach(resetBrowser);

/** Each list's numbers, in the order the tools are drawn. */
const lists = () =>
  Array.from(document.querySelectorAll("dl"), (list) =>
    Array.from(list.querySelectorAll("dd:last-child"), (value) => value.textContent)
  );

describe("load time, photo size and JavaScript", () => {
  it("shows all three for the screen and layout the reader picks", () => {
    render(<ThreeNumbersFigure />);
    expect(lists()).toEqual([
      ["176 ms", "229 ms", "176 ms", "229 ms", "230 ms"],
      ["107 KB", "175 KB", "106 KB", "175 KB", "175 KB"],
      ["2.1 KB", "6.6 KB", "6.6 KB", "0 KB", "9.3 KB"],
    ]);

    pick("Screen", "Phone");
    pick("Layout", "Grid cell");
    expect(lists()[0]).toEqual(["105 ms", "123 ms", "106 ms", "114 ms", "152 ms"]);
    expect(lists()[1][0]).toBe("13 KB");
  });

  it("draws the largest number across the whole line", () => {
    render(<ThreeNumbersFigure />);
    const [time] = document.querySelectorAll("dl");
    const widths = Array.from(time.querySelectorAll<HTMLElement>("[style]"), (bar) =>
      parseFloat(bar.style.width)
    );
    expect(Math.max(...widths)).toBe(100);
    expect(widths[0]).toBeCloseTo((176 / 230) * 100, 1);
  });
});
