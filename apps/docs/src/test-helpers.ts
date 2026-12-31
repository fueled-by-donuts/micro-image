/**
 * jsdom lays nothing out and downloads no images, so a test says how wide a figure is
 * and when its photo arrives.
 */
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { vi } from "vitest";

interface FakeBrowser {
  /** Every element a figure measures is this wide. */
  figureWidth?: number;
  windowWidth?: number;
  density?: number;
  /** Whether it can decode the AVIF the figures try it with. */
  avif?: boolean;
  /** Whether the window has room to keep the home page's figure on screen. */
  pinned?: boolean;
}

export function stubBrowser({
  figureWidth = 1000,
  windowWidth = 1440,
  density = 2,
  avif = true,
  pinned = false,
}: FakeBrowser = {}) {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private report: ResizeObserverCallback) {}
      observe() {
        const entry = { contentRect: { width: figureWidth } } as ResizeObserverEntry;
        this.report([entry], this as unknown as ResizeObserver);
      }
      unobserve() {}
      disconnect() {}
    }
  );
  vi.stubGlobal(
    "Image",
    class {
      onerror?: () => void;
      set src(_url: string) {
        if (!avif) this.onerror?.();
      }
    }
  );
  vi.stubGlobal("devicePixelRatio", density);
  vi.stubGlobal("matchMedia", () => ({
    matches: pinned,
    addEventListener() {},
    removeEventListener() {},
  }));
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(windowWidth);
}

export function resetBrowser() {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
}

/** What `/api/meta` answers for a photo and the file cut from it, in bytes. */
export function stubFileSizes(original: number, file: number) {
  const fetchMock = vi.fn(async (..._args: Parameters<typeof fetch>) =>
    Response.json({ original: { contentLength: original }, processed: { contentLength: file } })
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

/** The browser picked `url` out of what the photo offers, and the file has arrived. */
export function photoArrives(
  photo: HTMLImageElement,
  url: string,
  { width = 0, height = 0 }: { width?: number; height?: number } = {}
) {
  Object.defineProperties(photo, {
    currentSrc: { value: url, configurable: true },
    naturalWidth: { value: width, configurable: true },
    naturalHeight: { value: height, configurable: true },
  });
  fireEvent.load(photo);
}

/** Moves a slider, or the edge of something the reader can resize. */
export function slide(name: string, value: number) {
  fireEvent.change(screen.getByRole("slider", { name }), { target: { value } });
}

export function pick(group: string, option: string) {
  const options = within(screen.getByRole("radiogroup", { name: group }));
  fireEvent.click(options.getByRole("radio", { name: option }));
}

export const button = (name: string) => screen.getByRole<HTMLButtonElement>("button", { name });

/** An element's text without the copies that only hold its room. */
export function visibleText(element: Element): string {
  const copy = element.cloneNode(true) as Element;
  copy.querySelectorAll("[aria-hidden=true]").forEach((hidden) => hidden.remove());
  return copy.textContent ?? "";
}

/** The name a figure gives a value. It can be in pieces, because micro-image is one of its own. */
export const term = (name: string) =>
  screen.getByText((_, element) => element?.textContent === name, { selector: "dt" });

/** The value and the note a figure shows under a label. */
export function readout(label: string): string[] {
  const cell = term(label).parentElement!;
  return Array.from(cell.querySelectorAll("dd"), (line) => line.textContent ?? "");
}
