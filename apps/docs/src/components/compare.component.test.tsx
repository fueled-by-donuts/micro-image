/**
 * @vitest-environment jsdom
 */
import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, act, cleanup, fireEvent, screen } from "@testing-library/react";
import Compare from "./compare.component";

const ORIGINAL = "https://example.com/cat.jpg";

function stubMetaFetch(body: unknown) {
  // The implementation ignores its arguments, but `fetch` is really called with
  // a URL and the call-args assertions below read it. Declare the parameters so
  // `mock.calls` is typed as what is actually passed, not as an empty tuple.
  const fetchMock = vi.fn(async (..._args: Parameters<typeof fetch>) => ({
    json: async () => body,
  }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

beforeEach(() => {
  vi.unstubAllGlobals();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** Renders Compare wrapping a single img the effect will attach to. */
function renderCompare(originalSrc = ORIGINAL) {
  const result = render(
    <Compare originalSrc={originalSrc}>
      <img src="http://localhost:4000/cache?image=cat.jpg&width=300" alt="" />
    </Compare>
  );
  // the child img the effect targets is the first one in the container
  const target = () => result.container.querySelector("img") as HTMLImageElement;
  return { ...result, target };
}

const META = {
  original: { src: ORIGINAL, contentLength: 100_000 },
  processed: { src: "http://localhost:4000/cache?image=cat.jpg&width=300", contentLength: 25_000 },
};

describe("Compare — current behaviour", () => {
  it("shows loading until the meta request resolves", () => {
    stubMetaFetch(META);
    renderCompare();

    expect(screen.getAllByText("loading...")).toHaveLength(2);
  });

  it("renders both sizes once meta resolves", async () => {
    stubMetaFetch(META);
    const { target } = renderCompare();

    await act(async () => {
      fireEvent.load(target());
    });

    expect(screen.getByText("97.7 kB")).toBeDefined();
    expect(screen.getByText("24.4 kB")).toBeDefined();
  });

  it("reports the percentage saved", async () => {
    stubMetaFetch(META);
    const { target } = renderCompare();

    await act(async () => {
      fireEvent.load(target());
    });

    expect(screen.getByText("(75.0% smaller)")).toBeDefined();
  });

  it("stays on loading forever when content-length was absent", async () => {
    // /api/meta reports 0 for a missing content-length, and 0 is falsy here
    stubMetaFetch({
      original: { src: ORIGINAL, contentLength: 0 },
      processed: { src: "x", contentLength: 0 },
    });
    const { target } = renderCompare();

    await act(async () => {
      fireEvent.load(target());
    });

    expect(screen.getAllByText("loading...")).toHaveLength(2);
  });
});

describe("Compare — load handling", () => {
  it("measures an image that finished before the effect ran", async () => {
    const fetchMock = stubMetaFetch(META);
    vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(true);
    vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(300);

    await act(async () => {
      renderCompare();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getByText("24.4 kB")).toBeDefined();
  });

  it("does not measure an image that failed before the effect ran", async () => {
    const fetchMock = stubMetaFetch(META);
    vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(true);
    vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(0);

    await act(async () => {
      renderCompare();
    });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("ignores a response for the previous originalSrc", async () => {
    let answer = (_body: unknown) => {};
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ json: () => new Promise((resolve) => (answer = resolve)) }))
    );
    const { target, rerender } = renderCompare();
    await act(async () => {
      fireEvent.load(target());
    });

    rerender(
      <Compare originalSrc="https://example.com/dog.jpg">
        <img src="http://localhost:4000/cache?image=dog.jpg&width=300" alt="" />
      </Compare>
    );
    await act(async () => {
      answer(META);
    });

    expect(screen.getAllByText("loading...")).toHaveLength(2);
  });
});

describe("bug ledger", () => {
  it("BUG-12: unmount should detach the load handler", () => {
    const fetchMock = stubMetaFetch(META);
    const { target, unmount } = renderCompare();
    const img = target();

    unmount();
    fireEvent.load(img);

    expect(img.onload).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("BUG-12: the effect should attach with addEventListener, not assignment", async () => {
    stubMetaFetch(META);
    const previous = vi.fn();

    const { container } = render(
      <Compare originalSrc={ORIGINAL}>
        <img
          src="http://localhost:4000/cache?image=cat.jpg"
          alt=""
          ref={(el) => {
            if (el) el.onload = previous;
          }}
        />
      </Compare>
    );

    const img = container.querySelector("img") as HTMLImageElement;
    await act(async () => {
      fireEvent.load(img);
    });

    expect(previous).toHaveBeenCalled();
  });

  it.fails("BUG-13c: a zero content-length should render as unknown, not loading", async () => {
    stubMetaFetch({
      original: { src: ORIGINAL, contentLength: 0 },
      processed: { src: "x", contentLength: 0 },
    });
    const { target } = renderCompare();

    await act(async () => {
      fireEvent.load(target());
    });

    expect(screen.queryAllByText("loading...")).toHaveLength(0);
  });
});
