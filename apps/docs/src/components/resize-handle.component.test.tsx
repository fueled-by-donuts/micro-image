/**
 * @vitest-environment jsdom
 */
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import ResizeHandle from "./resize-handle.component";

beforeEach(() => {
  // jsdom has pointer events and no pointer capture
  Element.prototype.setPointerCapture = vi.fn();
});

afterEach(cleanup);

/** Something 200 wide that can go from 120 to 400. */
function Box({ scale }: { scale?: number }) {
  const [width, setWidth] = React.useState(200);
  return (
    <ResizeHandle
      label="Width"
      value={width}
      min={120}
      max={400}
      scale={scale}
      onChange={setWidth}
    />
  );
}

const slider = () => screen.getByRole<HTMLInputElement>("slider", { name: "Width" });
const press = (key: string, shiftKey = false) => fireEvent.keyDown(slider(), { key, shiftKey });

describe("ResizeHandle", () => {
  it("moves by 10 pixels with an arrow key, and by 100 with Shift", () => {
    render(<Box />);

    press("ArrowRight");
    expect(slider().value).toBe("210");
    press("ArrowRight", true);
    expect(slider().value).toBe("310");
    press("ArrowLeft");
    expect(slider().value).toBe("300");
  });

  it("stops at both ends", () => {
    render(<Box />);

    press("ArrowLeft", true);
    expect(slider().value).toBe("120");
    press("ArrowRight", true);
    press("ArrowRight", true);
    press("ArrowRight", true);
    expect(slider().value).toBe("400");
  });

  it("follows the pointer that pressed it, until that pointer lets go", () => {
    render(<Box />);

    fireEvent.pointerDown(slider(), { pointerId: 1, button: 0, clientX: 500 });
    fireEvent.pointerMove(slider(), { pointerId: 1, clientX: 530 });
    expect(slider().value).toBe("230");
    // a second finger doesn't take over
    fireEvent.pointerDown(slider(), { pointerId: 2, button: 0, clientX: 900 });
    fireEvent.pointerMove(slider(), { pointerId: 2, clientX: 950 });
    expect(slider().value).toBe("230");

    fireEvent.lostPointerCapture(slider(), { pointerId: 1 });
    fireEvent.pointerMove(slider(), { pointerId: 1, clientX: 600 });
    expect(slider().value).toBe("230");
  });

  it("counts in the figure's units when it is drawn to scale", () => {
    render(<Box scale={0.5} />);

    fireEvent.pointerDown(slider(), { pointerId: 1, button: 0, clientX: 500 });
    fireEvent.pointerMove(slider(), { pointerId: 1, clientX: 530 });
    expect(slider().value).toBe("260");
  });
});
