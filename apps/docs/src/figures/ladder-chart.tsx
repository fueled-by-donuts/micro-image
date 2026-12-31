import cx from "classnames";
import React from "react";
import { formatBytes, ladder, variantBytes, type Format } from "./ladder";

interface LadderChartProps {
  format: Format;
  /** The width the box needs. */
  picked?: number;
  /** The width on screen. It is wider when the browser had that file already. */
  shown?: number;
  /** What a viewport-wide `sizes` picks instead. */
  viewportPick?: number;
}

/**
 * Every width the proxy can send for the docs photo, each as tall as its bytes.
 * The picked one is solid, a wider one on screen is tinted, and the one `100vw` would
 * pick is striped.
 */
export default function LadderChart({ format, picked, shown, viewportPick }: LadderChartProps) {
  const tallest = variantBytes(ladder.at(-1)!, format);

  const named = [picked, viewportPick].filter((width) => width !== undefined);
  /** On a phone a label is about three bars wide. */
  const hasRoom = (width: number) =>
    (width === ladder[0] || width === ladder.at(-1)) &&
    named.every((other) => Math.abs(width - other) > 200);

  return (
    <ol
      className="flex h-44 items-end pin:h-36 gap-px sm:gap-1"
      aria-label={`The photo's 19 widths and their size as ${format.toUpperCase()}`}
    >
      {ladder.map((width) => {
        const bytes = variantBytes(width, format);
        const isPicked = width === picked;
        const isViewportPick = width === viewportPick && !isPicked;
        const isNamed = isPicked || isViewportPick;
        // a narrower one is on its way out: the picked file is still loading
        const isReused = width === shown && picked !== undefined && width > picked;
        return (
          <li
            key={width}
            className="group relative flex h-full min-w-0 flex-1 flex-col justify-end"
          >
            <span className="sr-only">
              {width}w, {formatBytes(bytes)}
              {isPicked && ", for this box"}
              {isReused && ", on screen"}
            </span>
            <span
              aria-hidden="true"
              className="spec pointer-events-none absolute bottom-full left-1/2 z-10 hidden -translate-x-1/2 translate-y-6 bg-ink px-2 py-1 whitespace-nowrap text-paper group-hover:block"
            >
              {width}w, {formatBytes(bytes)}
            </span>
            <span
              className={cx(
                "block min-h-0.5 border-x border-t",
                isPicked && "border-signal bg-signal",
                isViewportPick && "hatch",
                isReused && "border-signal",
                isReused && !isViewportPick && "bg-signal-soft",
                !isPicked && !isReused && "border-line-strong",
                !isNamed && !isReused && "group-hover:bg-well"
              )}
              style={{ height: `${(bytes / tallest) * 78}%` }}
            />
            <span
              aria-hidden="true"
              className={cx(
                "spec mt-2 h-4 text-center transition-colors duration-150",
                isNamed ? "text-ink" : "text-muted",
                // every label fits from `md` up; below it, the named ones and the far ends
                !isNamed && !hasRoom(width) && "invisible md:visible"
              )}
            >
              <span className="absolute left-1/2 -translate-x-1/2">{width}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
