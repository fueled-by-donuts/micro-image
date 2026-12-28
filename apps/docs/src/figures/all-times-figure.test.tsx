// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { pick, resetBrowser, stubBrowser } from "../test-helpers";
import { layouts, rivals, screens, strategies } from "./benchmark";
import AllTimesFigure from "./all-times-figure";

beforeEach(() => stubBrowser());
afterEach(resetBrowser);

const ms = (tool: (typeof strategies)[number], on: string, column: number) =>
  screens.find(({ name }) => name === on)!.ms[strategies.indexOf(tool)][column];
const rows = (name: string) => within(screen.getByRole("list", { name })).getAllByRole("listitem");
const dots = (row: HTMLElement) =>
  Array.from(row.querySelectorAll<HTMLElement>("[data-ms]"), ({ dataset, style }) => [
    Number(dataset.ms),
    style.left,
  ]);

const cases = ["Desktop", "Laptop", "Phone"].flatMap((on) =>
  layouts.flatMap((_, layout) => rivals.map((tool) => [on, layout, tool] as const))
);

describe("every load time on one axis", () => {
  it("places both times of a test, and says which one is earlier", () => {
    render(<AllTimesFigure />);
    for (const [on, layout, tool] of cases) {
      pick("Compared with", tool);
      const row = rows(on)[layout];
      const [own, other] = [ms("micro-image", on, layout), ms(tool, on, layout)];
      expect(dots(row)).toEqual([
        [other, `${Number(((other / 800) * 100).toFixed(2))}%`],
        [own, `${Number(((own / 800) * 100).toFixed(2))}%`],
      ]);
      const gap = Math.abs(other - own);
      expect(row.textContent).toContain(
        gap === 0 ? "Same time" : `${gap} ms ${own < other ? "faster" : "slower"}`
      );
    }
  });
});
