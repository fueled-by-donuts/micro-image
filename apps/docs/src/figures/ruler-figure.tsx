import cx from "classnames";
import React from "react";
import { ladder as nextLadder } from "../bench/model";
import Figure from "../components/figure.component";
import { keepName } from "../components/prose.component";
import ResizeHandle from "../components/resize-handle.component";
import { ladder, pickWidth } from "./ladder";
import { useElementWidth } from "./use-screen";

const widest = 1920;
/** `next/image` offers these unless its config says otherwise. The bench page uses the same list. */
const nextWidths = nextLadder.filter((width) => width <= widest);

/** Pixels too wide, averaged over every width from 1 to 1900. */
export function averageExcess(widths: readonly number[]): number {
  const needs = Array.from({ length: 1900 }, (_, index) => index + 1);
  const excess = needs.map((need) => pickWidth(need, widths) - need);
  return excess.reduce((sum, value) => sum + value, 0) / excess.length;
}

/**
 * Two sets of file widths as rulers, and one line for the pixels a box can show.
 * The stripes run from that line to the file each ruler has for it.
 */
export default function RulerFigure() {
  const canvas = React.useRef<HTMLDivElement>(null);
  const scale = useElementWidth(canvas) / widest;
  const [need, setNeed] = React.useState(1240);

  return (
    <Figure
      title="Drag the line to change how many pixels the box can show"
      caption={`Averaged over every width up to 1900 pixels, micro-image's file is ${Math.round(averageExcess(ladder))} pixels too wide. With next/image's default widths it is ${Math.round(averageExcess(nextWidths))}.`}
    >
      <div className="px-4 py-6 sm:px-8">
        <div ref={canvas} className="relative">
          <Ruler name="micro-image, every 100 pixels" widths={ladder} need={need} own />
          {/* the handle sits here, clear of both labels */}
          <div className="h-16" />
          <Ruler name="next/image, its default widths" widths={nextWidths} need={need} />
          <div className="absolute inset-y-0 left-0" style={{ width: `${(need / widest) * 100}%` }}>
            <span className="absolute inset-y-0 right-0 w-0.5 translate-x-1/2 bg-signal" />
            <ResizeHandle
              label="Pixels the box can show"
              value={need}
              min={40}
              max={1900}
              scale={scale}
              onChange={setNeed}
            />
          </div>
        </div>
      </div>
    </Figure>
  );
}

function Ruler({
  name,
  widths,
  need,
  own = false,
}: {
  name: string;
  widths: readonly number[];
  need: number;
  own?: boolean;
}) {
  const picked = pickWidth(need, widths);
  const at = (width: number) => `${(width / widest) * 100}%`;

  return (
    <div>
      {/* In front of the line, which runs over the rulers only. Both rulers wrap at the same
          width, so the handle stays halfway between them. */}
      <p className="relative z-[1] flex flex-col bg-panel pb-2 text-sm shadow-[0_-4px_var(--panel)] sm:flex-row sm:items-baseline sm:justify-between">
        <span className="font-medium">{keepName(name)}</span>
        <span className="text-muted tabular-nums">
          the <span className="font-medium text-ink">{picked}px</span> file,{" "}
          {picked === need ? "an exact fit" : `${picked - need} pixels too wide`}
        </span>
      </p>
      <div className="relative h-16 border-b border-line-strong">
        <span
          className={cx("absolute inset-y-0 left-0", own ? "bg-signal-soft" : "bg-line/70")}
          style={{ width: at(need) }}
        />
        <span
          className="hatch absolute inset-y-0"
          style={{ left: at(need), width: at(picked - need) }}
        />
        {widths.map((width) => (
          <span
            key={width}
            className={cx(
              "absolute bottom-0 w-px",
              width === picked ? "h-full bg-ink" : "h-4 bg-line-strong"
            )}
            style={{ left: at(width) }}
          />
        ))}
      </div>
    </div>
  );
}
