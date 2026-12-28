// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { pick, resetBrowser, stubBrowser } from "../test-helpers";
import ConnectionFigure from "./connection-figure";
import { layouts, rivals } from "./benchmark";
import measured from "./data/connections.json";

beforeEach(() => stubBrowser());
afterEach(resetBrowser);

const section = (name: string) => screen.getByRole("region", { name });
const widths = () =>
  Array.from(document.querySelectorAll<HTMLElement>("section [style]"), ({ style }) =>
    parseFloat(style.width)
  );

describe("one photo on three connections", () => {
  it("says which one is earlier, and by how much", () => {
    render(<ConnectionFigure />);
    for (const on of ["Desktop", "Laptop", "Phone"] as const) {
      pick("Screen", on);
      layouts.forEach((layout, column) => {
        pick("Layout", layout);
        rivals.forEach((rival, row) => {
          pick("Compared with", rival);
          const own = measured.fast[on][0][column];
          const other = measured.fast[on][row + 1][column];
          const text = within(section("Wi-Fi")).getByText(/faster|slower|Same time/).textContent;
          expect(text).toBe(
            own === other
              ? "Same time"
              : `${Math.abs(other - own)} ms ${own < other ? "faster" : "slower"}`
          );
        });
      });
    }
  });

  it("draws all three connections to one scale", () => {
    render(<ConnectionFigure />);
    const [own] = measured.slow.Laptop;
    expect(widths()).toHaveLength(6);
    expect(widths()[0]).toBeCloseTo((own[1] / measured.slow.Laptop[1][1]) * 100, 1);
    expect(widths()[1]).toBe(100);
    expect(widths()[2]).toBeCloseTo((280 / measured.slow.Laptop[1][1]) * 100, 1);
  });
});
