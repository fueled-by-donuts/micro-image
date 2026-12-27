// @vitest-environment jsdom
import { render } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { pick, readout, resetBrowser, slide, stubBrowser, term } from "../test-helpers";
import TrafficFigure from "./traffic-figure";

beforeEach(() => stubBrowser());
afterEach(resetBrowser);

const drawing = (name: string) => term(name).parentElement!.querySelector("svg")!;
/** The widths of a tool's squares, added up. A whole one is 0.84. */
const squares = (name: string) =>
  Array.from(drawing(name).innerHTML.matchAll(/h([\d.]+)v/g), ([, width]) => Number(width)).reduce(
    (sum, width) => sum + width / 0.84,
    0
  );

describe("the downloads of a site's traffic", () => {
  it("multiplies one download by the page views", () => {
    render(<TrafficFigure />);
    slide("Page views", 1_000_000);
    pick("Layout", "240px thumbnail");

    // 15 KB and 665 KB, a million times
    expect(readout("micro-image")[0]).toBe("14 GB");
    expect(readout("next/image, WebP")[0]).toBe("634 GB");
    expect(squares("micro-image")).toBeCloseTo(14.3 / 10, 1);
    expect(squares("next/image, WebP")).toBeCloseTo(634.2 / 10, 1);
    // the largest total still fits the rows it holds
    const [, , across, down] = drawing("next/image, WebP").getAttribute("viewBox")!.split(" ");
    const starts = Array.from(drawing("next/image, WebP").innerHTML.matchAll(/M(\d+) (\d+)/g));
    expect(Math.max(...starts.map(([, x]) => Number(x)))).toBeLessThan(Number(across));
    expect(Math.max(...starts.map(([, , y]) => Number(y)))).toBeLessThan(Number(down));
  });

  it("holds its room, so nothing under it moves", () => {
    render(<TrafficFigure />);
    const room = () => drawing("next/image, WebP").getAttribute("viewBox");
    const before = room();
    slide("Page views", 10_000);
    pick("Screen", "Phone");
    expect(room()).toBe(before);
    expect(readout("micro-image")[0]).toBe("0.1 GB");
  });
});
