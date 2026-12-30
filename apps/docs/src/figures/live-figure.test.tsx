// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { button, pick, resetBrowser, stubBrowser } from "../test-helpers";
import LiveFigure from "./live-figure";

const file = (component: string) =>
  component === "micro-image"
    ? "https://images.example.com/cache?image=a"
    : "https://docs.example.com/_next/image?url=a";

/** Answers the warm-up, the connections, and 10 KB for each file. */
const servers = vi.fn(async (url: string, _options?: RequestInit) => {
  if (url.startsWith("/api/live-sizes")) return Response.json([10_240]);
  return new Response(null, { status: url.startsWith("/api/") ? 204 : 200 });
});

beforeEach(() => {
  stubBrowser();
  servers.mockClear();
  vi.stubGlobal("fetch", servers);
});
afterEach(resetBrowser);

const frame = (component: string) =>
  screen.getByTitle<HTMLIFrameElement>(`The page with ${component}`);
const page = (component: string) => frame(component).getAttribute("src");
const status = () => document.querySelector("[aria-live]")!.textContent;
const results = () =>
  screen
    .getAllByRole("listitem")
    .map((item) => Array.from(item.querySelectorAll("p"), (line) => line.textContent).slice(1));

/** The frame's page has its twelve photos, `ms` after it asked for the first one. */
const arrives = (component: string, ms: number, naturalWidth = 100) =>
  act(async () => {
    const photos = Array.from({ length: 12 }, () => ({
      naturalWidth,
      currentSrc: `${file(component)}&run=1`,
    }));
    Object.defineProperties(frame(component), {
      contentDocument: { value: { images: photos }, configurable: true },
      contentWindow: {
        value: {
          performance: {
            getEntriesByType: () =>
              photos.map((_, index) => ({
                initiatorType: "img",
                startTime: 20,
                encodedBodySize: component === "micro-image" ? 0 : 20_480,
                responseEnd: index === 5 ? 20 + ms : 30,
              })),
          },
        },
        configurable: true,
      },
    });
    fireEvent.load(frame(component));
  });

const press = () => act(async () => fireEvent.click(button("Load the Page")));

describe("the page loaded for real", () => {
  it("loads one component after the other, and shows what the browser measured", async () => {
    render(<LiveFigure />);
    expect(page("micro-image")).toBeNull();

    await press();
    expect(page("micro-image")).toMatch(/^\/api\/live-page\?component=micro-image&run=\d+$/);
    expect(page("next/image")).toBeNull();
    expect(button("Load the Page").disabled).toBe(true);

    await arrives("micro-image", 120);
    expect(page("next/image")).toContain("component=next%2Fimage");
    await arrives("next/image", 240);
    await arrives("@unpic/react", 1250);

    expect(results()).toEqual([
      ["120 ms", "120 KB"],
      ["240 ms", "240 KB"],
      ["1,250 ms", "240 KB"],
    ]);
    expect(button("Load the Page").disabled).toBe(false);
  });

  it("starts the next press with another component, and shows the middle load", async () => {
    render(<LiveFigure />);
    for (const [ms, order] of [
      [100, ["micro-image", "next/image", "@unpic/react"]],
      [900, ["next/image", "@unpic/react", "micro-image"]],
      [200, ["@unpic/react", "micro-image", "next/image"]],
    ] as const) {
      await press();
      for (const component of order) await arrives(component, ms);
    }
    expect(results()[0][0]).toBe("200 ms");
    expect(status()).toBe("The middle of 3 loads with each.");
  });

  it("says so when a photo does not load, and lets the reader try again", async () => {
    render(<LiveFigure />);
    await press();
    await arrives("micro-image", 100, 0);

    expect(status()).toBe("A photo did not load. Press the button to try again.");
    expect(button("Load the Page").disabled).toBe(false);
  });

  it("drops the results when the reader picks another screen", async () => {
    render(<LiveFigure />);
    await press();
    await arrives("micro-image", 100);
    pick("Screen", "Phone");

    expect(results()[0]).toEqual(["…", "…"]);
    expect(page("next/image")).toBeNull();
  });
});
