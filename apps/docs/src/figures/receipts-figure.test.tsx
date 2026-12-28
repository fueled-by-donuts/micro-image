// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { pick, resetBrowser, slide, stubBrowser } from "../test-helpers";
import ReceiptsFigure from "./receipts-figure";

beforeEach(() => stubBrowser());
afterEach(resetBrowser);

const receipt = (index: number) =>
  Array.from(
    screen.getAllByRole("listitem")[index].querySelectorAll("dt, dd"),
    (part) => part.textContent
  );

describe("the receipts", () => {
  it("add the photos and the tool's JavaScript", () => {
    render(<ReceiptsFigure />);
    // 6 photos of 58 KB, and 2.2 KB once
    expect(receipt(0)).toEqual([
      "One photo",
      "58 KB",
      "6 photos",
      "348 KB",
      "JavaScript",
      "2.2 KB",
      "Total",
      "350 KB",
    ]);

    slide("Photos on the page", 1);
    pick("Screen", "Desktop");
    pick("Layout", "240px thumbnail");
    expect(receipt(0).slice(-1)).toEqual(["7.2 KB"]);
    expect(receipt(1).slice(-1)).toEqual(["12.5 KB"]);
    // a plain img has no JavaScript, so with one small photo it is the lightest
    expect(receipt(3).slice(-1)).toEqual(["6 KB"]);
  });
});
