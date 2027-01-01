// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, expect, it } from "vitest";
import { pick, resetBrowser, stubBrowser } from "../test-helpers";
import VersusFigure from "./versus-figure";

beforeEach(() => stubBrowser());
afterEach(resetBrowser);

/** Each list's numbers, in the order the tools are drawn. */
const lists = () =>
  Array.from(document.querySelectorAll("dl"), (list) =>
    Array.from(list.querySelectorAll("dd:last-child"), (value) => value.textContent)
  );

it("shows the recorded numbers for the screen and browser the reader picks", () => {
  render(
    <VersusFigure
      tools={[
        { name: "micro-image", recording: "micro-image-next" },
        { name: "next/image, AVIF", recording: "next-image-avif" },
      ]}
    />
  );
  expect(lists()).toEqual([
    ["174 ms", "175 ms"],
    ["107 KB", "107 KB"],
    ["136 KB", "139 KB"],
  ]);

  pick("Screen", "Phone");
  expect(lists()[0]).toEqual(["132 ms", "118 ms"]);
  expect(lists()[1]).toEqual(["54 KB", "38 KB"]);

  pick("Browser", "Firefox");
  expect(lists()[0]).not.toEqual(["132 ms", "118 ms"]);
});

it("shows all four photos in place of JavaScript when no page has any", () => {
  render(
    <VersusFigure
      tools={[
        { name: "micro-image", recording: "micro-image-proxy" },
        { name: "imgproxy", recording: "imgproxy" },
      ]}
    />
  );
  expect(screen.queryByText("JavaScript")).toBeNull();
  expect(screen.getByText("All four photos")).toBeDefined();
  expect(lists()[2]).toEqual(["150 KB", "197 KB"]);
});
