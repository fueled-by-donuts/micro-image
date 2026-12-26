// @vitest-environment jsdom
import { act, fireEvent, render } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { button, resetBrowser, stubBrowser } from "../test-helpers";
import PluginFigure from "./plugin-figure";

beforeEach(() => {
  stubBrowser();
  vi.useFakeTimers();
});
afterEach(resetBrowser);

function renderFigure() {
  const { container } = render(<PluginFigure />);
  return {
    photo: container.querySelector<HTMLImageElement>("img[srcset]")!,
    status: () => container.querySelector("[aria-live]")!.textContent,
  };
}

describe("the placeholder", () => {
  it("stands in for the photo for a moment", () => {
    const { status } = renderFigure();
    expect(status()).toBe("The photo has arrived.");

    fireEvent.click(button("Load It Again"));
    expect(status()).toBe("The placeholder, while the photo loads.");
    expect(button("Load It Again").disabled).toBe(true);

    act(() => vi.advanceTimersByTime(1500));
    expect(status()).toBe("The photo has arrived.");
    expect(button("Load It Again").disabled).toBe(false);
  });

  it("does not claim that a photo which failed has arrived", () => {
    const { photo, status } = renderFigure();
    fireEvent.error(photo);

    expect(status()).toBe("The photo did not load.");
  });
});
