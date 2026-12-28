// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resetBrowser, stubBrowser } from "../test-helpers";
import { screens, strategies } from "./benchmark";
import SentenceFigure from "./sentence-figure";

beforeEach(() => stubBrowser());
afterEach(resetBrowser);

const ms = (tool: (typeof strategies)[number], on: string, column: number) =>
  screens.find(({ name }) => name === on)!.ms[strategies.indexOf(tool)][column];
const choose = (name: string, option: string) => {
  const menu = screen.getByRole<HTMLSelectElement>("combobox", { name });
  const { value } = Array.from(menu.options).find(({ text }) => text === option)!;
  fireEvent.change(menu, { target: { value } });
};
const times = () => screen.getAllByText(/^\d+ ms$/).map((element) => element.textContent);
const bars = () =>
  Array.from(
    document.querySelectorAll<HTMLElement>('[style*="width"]'),
    ({ style }) => style.width
  );

describe("the benchmark as a sentence", () => {
  it("follows the words the reader picks", () => {
    render(<SentenceFigure />);
    const laptop = [ms("micro-image", "Laptop", 1), ms("next/image", "Laptop", 1)];
    expect(times()).toEqual(laptop.map((time) => `${time} ms`));
    expect(bars()).toEqual([`${Number(((laptop[0] / laptop[1]) * 100).toFixed(2))}%`, "100%"]);

    choose("Photo", "photo in a grid");
    choose("Screen", "desktop");
    choose("Compared with", "a plain img");
    expect(times()).toEqual([
      `${ms("micro-image", "Desktop", 2)} ms`,
      `${ms("Plain img", "Desktop", 2)} ms`,
    ]);
    expect(document.body.textContent).toContain(
      "downloads 19\u00a0KB, and the other downloads 25\u00a0KB"
    );
  });
});
