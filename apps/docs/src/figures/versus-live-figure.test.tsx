// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { button, pick, resetBrowser, stubBrowser } from "../test-helpers";
import type { Tool } from "../versus/results";
import VersusLiveFigure from "./versus-live-figure";

const tools: readonly Tool[] = [
  { name: "micro-image", recording: "micro-image" },
  { name: "unpic", recording: "unpic-ipx" },
];

const photo = (tool: string, index: number) => `https://docs.test/${tool}/photo-${index}.avif`;
const entry = (name: string, responseEnd: number, kb: number) => ({
  name,
  responseEnd,
  encodedBodySize: kb * 1024,
});

/** The tool's page is here: its photos and script, and what the browser noted about them. */
function pageLoads(
  tool: string,
  ms: number,
  { broken = false, missing = false, unsized = false } = {}
) {
  const frame = screen.getByTitle<HTMLIFrameElement>(`The page with ${tool}`);
  const images = [0, 1].map((index) => ({
    complete: true,
    naturalWidth: broken ? 0 : 100,
    currentSrc: photo(tool, index),
  }));
  Object.defineProperty(frame, "contentDocument", {
    value: { images: missing ? [] : images },
    configurable: true,
  });
  Object.defineProperty(frame, "contentWindow", {
    configurable: true,
    value: {
      performance: {
        getEntriesByType: () => [
          entry("https://docs.test/app.js", 20, 70),
          entry(photo(tool, 0), ms, 40),
          entry(photo(tool, 1), ms + 50, unsized ? 0 : 10),
        ],
      },
    },
  });
  fireEvent.load(frame);
}

const sourceOf = (tool: string) => screen.getByTitle(`The page with ${tool}`).getAttribute("src");
const loading = (tool: string) => waitFor(() => expect(sourceOf(tool)).not.toBeNull());

beforeEach(() => {
  stubBrowser();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response())
  );
});
afterEach(resetBrowser);

it("loads the pages one after the other, and shows what each one cost", async () => {
  render(<VersusLiveFigure tools={tools} />);
  expect(sourceOf("micro-image")).toBeNull();

  fireEvent.click(button("Load the Page"));
  await loading("micro-image");
  expect(sourceOf("micro-image")).toBe("/versus-live/micro-image");
  expect(sourceOf("unpic")).toBeNull();

  pageLoads("micro-image", 120);
  await loading("unpic");
  pageLoads("unpic", 1340);

  expect(await screen.findByText("1,340 ms")).toBeDefined();
  expect(screen.getByText("120 ms")).toBeDefined();
  expect(screen.getAllByText(/50 KB of photos/)).toHaveLength(2);
  expect(screen.getAllByText(/70 KB of JavaScript/)).toHaveLength(2);
});

it("counts a photo whose size the browser left out", async () => {
  render(<VersusLiveFigure tools={tools} />);
  vi.mocked(fetch).mockImplementation(async () => new Response(new Uint8Array(10 * 1024)));
  fireEvent.click(button("Load the Page"));
  await loading("micro-image");
  pageLoads("micro-image", 120, { unsized: true });

  expect(await screen.findByText(/50 KB of photos/)).toBeDefined();
});

it("starts the next press with the other tool, and shows the middle of all loads", async () => {
  render(<VersusLiveFigure tools={tools} />);
  const press = async (first: [string, number], second: [string, number]) => {
    fireEvent.click(button("Load the Page"));
    await loading(first[0]);
    expect(sourceOf(second[0])).toBeNull();
    pageLoads(...first);
    await loading(second[0]);
    pageLoads(...second);
    await waitFor(() => expect(button("Load the Page").disabled).toBe(false));
  };
  await press(["micro-image", 100], ["unpic", 200]);
  await press(["unpic", 260], ["micro-image", 180]);
  await press(["micro-image", 140], ["unpic", 220]);

  expect(screen.getByText("The middle of 3 loads with each.")).toBeDefined();
  expect(screen.getByText("140 ms")).toBeDefined();
  expect(screen.getByText("220 ms")).toBeDefined();
});

it("says so when the page itself is missing", async () => {
  render(<VersusLiveFigure tools={tools} />);
  fireEvent.click(button("Load the Page"));
  await loading("micro-image");
  pageLoads("micro-image", 120, { missing: true });

  expect(await screen.findByText(/A page did not load/)).toBeDefined();
  expect(button("Load the Page").disabled).toBe(false);
});

it("says so when a photo is broken, and lets the reader try again", async () => {
  render(<VersusLiveFigure tools={tools} />);
  fireEvent.click(button("Load the Page"));
  await loading("micro-image");
  pageLoads("micro-image", 120, { broken: true });

  expect(await screen.findByText(/A page did not load/)).toBeDefined();
  expect(button("Load the Page").disabled).toBe(false);
});

it("drops a load that is still running when the reader picks another screen", async () => {
  render(<VersusLiveFigure tools={tools} />);
  fireEvent.click(button("Load the Page"));
  await loading("micro-image");
  pick("Screen", "Phone");
  await act(async () => {});

  expect(sourceOf("micro-image")).toBeNull();
  expect(button("Load the Page").disabled).toBe(false);
});
