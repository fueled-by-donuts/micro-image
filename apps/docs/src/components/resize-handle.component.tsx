import cx from "classnames";
import React from "react";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const directions: Record<string, number> = {
  ArrowLeft: -1,
  ArrowDown: -1,
  ArrowRight: 1,
  ArrowUp: 1,
};

interface ResizeHandleProps {
  /** What dragging changes: "Width of the photo". */
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  /** Screen pixels per unit, for a figure drawn to scale. */
  scale?: number;
  className?: string;
}

/**
 * The right edge of something the reader can resize, in CSS pixels. Put it in a
 * `relative` box. The arrow keys move it by 10, or by 100 with Shift.
 */
export default function ResizeHandle({
  label,
  value,
  min,
  max,
  onChange,
  scale = 1,
  className,
}: ResizeHandleProps) {
  const slider = React.useRef<HTMLInputElement>(null);
  /** Where the drag began. Null when none is under way. */
  const drag = React.useRef<{ pointer: number; x: number; value: number } | null>(null);

  const moveTo = (next: number) => onChange(Math.round(clamp(next, min, max)));

  return (
    <div
      onPointerDown={(event) => {
        // a second finger would make the edge jump
        if (drag.current || event.button !== 0) return;
        // the browser would move the focus off the slider again
        event.preventDefault();
        // the ring is for the keyboard
        slider.current?.focus({ preventScroll: true, focusVisible: false });
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { pointer: event.pointerId, x: event.clientX, value };
      }}
      onPointerMove={(event) => {
        const start = drag.current;
        if (start?.pointer !== event.pointerId) return;
        moveTo(start.value + (event.clientX - start.x) / scale);
      }}
      onLostPointerCapture={() => {
        drag.current = null;
      }}
      className={cx(
        // a vertical swipe that starts here still scrolls the page
        "group absolute top-0 bottom-0 left-full z-10 -ml-5 flex w-10 cursor-ew-resize touch-pan-y items-center justify-center select-none",
        className
      )}
    >
      <span className="relative flex h-14 max-h-[70%] w-3 items-center justify-center gap-0.5 rounded-[4px] bg-signal shadow-[0_0_0_3px_var(--panel)] transition-[scale] duration-150 ease-out group-hover:scale-110 group-active:scale-95 group-has-focus-visible:shadow-[0_0_0_3px_var(--panel),0_0_0_5px_var(--ink)]">
        {/*
         * A real slider for the keyboard and for screen readers; the pointer drags the edge
         * itself. It is as big as the grip, so focusing it scrolls the grip into view.
         */}
        <input
          ref={slider}
          type="range"
          aria-label={label}
          aria-valuetext={`${Math.round(value)} pixels`}
          min={Math.round(min)}
          max={Math.round(max)}
          value={Math.round(value)}
          onChange={(event) => moveTo(Number(event.target.value))}
          onKeyDown={(event) => {
            const direction = directions[event.key];
            if (!direction) return;
            event.preventDefault();
            moveTo(value + direction * (event.shiftKey ? 100 : 10));
          }}
          className="pointer-events-none absolute inset-0 m-0 size-full opacity-0"
        />
        <span className="h-4 w-px bg-on-signal" />
        <span className="h-4 w-px bg-on-signal" />
      </span>
    </div>
  );
}
