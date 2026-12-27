// @vitest-environment jsdom
import { cleanup, fireEvent, render } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useImageLoad } from "./use-image-load";

type Settled = Parameters<typeof useImageLoad>[1];

interface PhotoProps {
  src?: string;
  /** A second photo in the same box. */
  also?: string;
  onSettled: Settled;
}

function Photo({ src, also, onSettled }: PhotoProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  useImageLoad(ref, onSettled);
  return (
    <div ref={ref}>
      <img key={src} src={src} alt="" />
      {also && <img src={also} alt="" />}
    </div>
  );
}

const photo = (container: HTMLElement) => container.querySelector("img")!;

/** Every image the page starts with, as the browser left it before React ran. */
function alreadyThere(naturalWidth: number, currentSrc: string) {
  vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(true);
  vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(naturalWidth);
  vi.spyOn(HTMLImageElement.prototype, "currentSrc", "get").mockReturnValue(currentSrc);
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("useImageLoad", () => {
  it("reports a photo when it loads, and when it fails", () => {
    const onSettled = vi.fn<Settled>();
    const { container } = render(<Photo src="/a.jpg" onSettled={onSettled} />);
    expect(onSettled).not.toHaveBeenCalled();

    fireEvent.load(photo(container));
    fireEvent.error(photo(container));

    expect(onSettled.mock.calls).toEqual([
      [photo(container), true],
      [photo(container), false],
    ]);
  });

  it("reports a photo that loaded before React started", () => {
    alreadyThere(300, "https://example.com/a.jpg");
    const onSettled = vi.fn<Settled>();
    const { container } = render(<Photo src="/a.jpg" onSettled={onSettled} />);

    expect(onSettled.mock.calls).toEqual([[photo(container), true]]);
  });

  it("reports a photo that failed before React started", () => {
    alreadyThere(0, "https://example.com/a.jpg");
    const onSettled = vi.fn<Settled>();
    const { container } = render(<Photo src="/a.jpg" onSettled={onSettled} />);

    expect(onSettled.mock.calls).toEqual([[photo(container), false]]);
  });

  it("reports each of several photos that were there before React started", () => {
    alreadyThere(300, "https://example.com/a.jpg");
    const onSettled = vi.fn<Settled>();
    const { container } = render(<Photo src="/a.jpg" also="/b.jpg" onSettled={onSettled} />);

    const photos = Array.from(container.querySelectorAll("img"));
    expect(onSettled.mock.calls).toEqual(photos.map((image) => [image, true]));
  });

  it("waits for a photo that has no address yet", () => {
    alreadyThere(0, "");
    const onSettled = vi.fn<Settled>();
    render(<Photo onSettled={onSettled} />);

    expect(onSettled).not.toHaveBeenCalled();
  });

  it("follows the photo that replaces the first one", () => {
    const onSettled = vi.fn<Settled>();
    const { container, rerender } = render(<Photo src="/a.jpg" onSettled={onSettled} />);
    rerender(<Photo src="/b.jpg" onSettled={onSettled} />);

    fireEvent.load(photo(container));

    expect(onSettled.mock.calls).toEqual([[photo(container), true]]);
    expect(photo(container).getAttribute("src")).toBe("/b.jpg");
  });
});
