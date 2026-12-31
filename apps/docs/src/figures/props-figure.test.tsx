// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { photoArrives, pick, resetBrowser, stubBrowser, stubFileSizes } from "../test-helpers";
import PropsFigure from "./props-figure";

beforeEach(() => {
  stubBrowser();
  stubFileSizes(3_580_492, 24_100);
});
afterEach(resetBrowser);

function renderFigure() {
  const { container } = render(<PropsFigure />);
  return {
    photo: () => container.querySelector("img")!,
    code: () => container.querySelector("pre code")!.textContent!.split("\n"),
    status: () => container.querySelector("[aria-live]")!.textContent,
  };
}

const file = "https://images.example.com/cache?image=towers.jpg&width=800";

describe("the component with its props on switches", () => {
  it("writes the props that differ from the defaults", () => {
    const { code } = renderFigure();
    const always = [
      "<Image",
      `  src="https://example.com/towers.jpg"`,
      `  alt="Sandstone towers in a desert"`,
    ];
    expect(code()).toEqual([...always, "  width={3}", "  height={2}", `  objectFit="cover"`, "/>"]);

    pick("Shape", "21 : 9");
    pick("objectFit", "none");
    pick("loading", "eager");
    pick("quality", "30");
    pick("format", "webp");
    pick("blur", "10");

    expect(code()).toEqual([
      ...always,
      "  width={21}",
      "  height={9}",
      `  loading="eager"`,
      `  sizes="700px"`,
      `  generatorOptions={{ quality: 30, format: "webp", blur: 10 }}`,
      "/>",
    ]);
  });

  it("names the file the browser downloaded", async () => {
    const { photo, status } = renderFigure();
    photoArrives(photo(), file);
    await act(async () => {});

    expect(status()).toBe("Your browser downloaded 23.5 KB: the 800px file, as AVIF.");
  });

  it("loads the photo again for an option that changes the file, and not for its shape", async () => {
    const { photo, status } = renderFigure();
    const first = photo();
    photoArrives(first, file);
    await act(async () => {});

    pick("Shape", "1 : 1");
    expect(photo()).toBe(first);

    pick("quality", "10");
    expect(photo()).not.toBe(first);
    expect(status()).toBe("Loading the photo…");
  });

  it("says so when the photo does not load", () => {
    const { photo } = renderFigure();
    fireEvent.error(photo());

    expect(screen.getByText("The photo did not load.")).toBeDefined();
  });
});
