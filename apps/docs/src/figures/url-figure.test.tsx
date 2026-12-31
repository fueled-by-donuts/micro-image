// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  photoArrives,
  pick,
  resetBrowser,
  slide,
  stubBrowser,
  stubFileSizes,
} from "../test-helpers";
import UrlFigure from "./url-figure";

beforeEach(() => {
  stubBrowser();
  vi.useFakeTimers();
});
afterEach(resetBrowser);

const image = encodeURIComponent("https://docs.example.com/neom-bA32w6lebJg-unsplash.jpg");
const address = (options: string) => `https://images.example.com/cache?image=${image}&${options}`;

/** Long enough for the figure to ask the proxy, and to hear back. */
const settle = () => act(() => vi.advanceTimersByTimeAsync(250));

function renderFigure() {
  const { container } = render(<UrlFigure />);
  return {
    photo: screen.getByRole<HTMLImageElement>("img"),
    written: () => container.querySelector("pre code")!.textContent,
    status: () => container.querySelector("[aria-live]")!.textContent,
  };
}

describe("a proxy URL put together by hand", () => {
  it("writes the parameters that are set, and no others", () => {
    stubFileSizes(3_580_492, 7534);
    const { written } = renderFigure();
    expect(written()).toBe(address("width=400"));

    pick("quality", "90");
    pick("format", "webp");
    pick("blur", "5");
    expect(written()).toBe(address("width=400&quality=90&format=webp&blur=5"));

    pick("format", "Not set");
    expect(written()).toBe(address("width=400&quality=90&blur=5"));
  });

  it("asks the proxy once, when the reader stops", async () => {
    stubFileSizes(3_580_492, 7534);
    const { photo } = renderFigure();

    slide("width", 800);
    act(() => vi.advanceTimersByTime(200));
    slide("width", 1200);
    act(() => vi.advanceTimersByTime(200));
    expect(photo.src).toBe(address("width=400"));

    await settle();
    expect(photo.src).toBe(address("width=1200"));
  });

  it("asks the proxy at once when the reader picks an option", () => {
    stubFileSizes(3_580_492, 7534);
    const { photo } = renderFigure();

    pick("format", "webp");
    expect(photo.src).toBe(address("width=400&format=webp"));
  });

  it("shows the size and the type of the file, until the URL changes", async () => {
    stubFileSizes(3_580_492, 7534);
    const { photo, status } = renderFigure();
    expect(status()).toBe("Asking the proxy…");

    photoArrives(photo, photo.src, { width: 400, height: 300 });
    await settle();
    expect(status()).toBe("7.4 KB, 400×300, image/avif");

    pick("format", "png");
    expect(status()).toBe("Asking the proxy…");
  });

  it("says what went wrong", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 502 }))
    );
    const { photo, status } = renderFigure();

    photoArrives(photo, photo.src, { width: 400, height: 300 });
    await settle();
    expect(status()).toBe("The file's size could not be read.");

    fireEvent.error(photo);
    expect(status()).toBe("The photo did not load.");
  });
});
