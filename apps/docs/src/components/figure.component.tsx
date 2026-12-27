import cx from "classnames";
import React from "react";
import { keepName } from "./prose.component";

interface FigureProps {
  /** For a link that leads straight to the figure. */
  id?: string;
  /** What the reader can do here, or what the figure shows. */
  title: string;
  /** Sits on the title's line. */
  controls?: React.ReactNode;
  /** Where the numbers come from, or what the drawing leaves out. */
  caption?: React.ReactNode;
  className?: string;
}

/** The frame every figure sits in: a title edge, the drawing, a caption. */
export default function Figure({
  id,
  title,
  controls,
  caption,
  className,
  children,
}: React.PropsWithChildren<FigureProps>) {
  return (
    <figure id={id} className={cx("my-10", className)}>
      <div className="overflow-hidden rounded-xl border border-line bg-panel">
        <div className="flex min-h-13 flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line px-4 py-2 sm:px-5">
          <p className="text-sm font-semibold text-pretty">{keepName(title)}</p>
          {controls}
        </div>
        {children}
      </div>
      {caption && (
        <figcaption className="mt-3 max-w-[46rem] text-sm leading-relaxed text-pretty text-muted">
          {keepName(caption)}
        </figcaption>
      )}
    </figure>
  );
}

/**
 * Text that changes as the reader works the figure. The longest it can get is there
 * too, unseen, and holds the room for it, so nothing under it moves.
 */
export function Steady({
  longest,
  children,
}: React.PropsWithChildren<{ longest: React.ReactNode }>) {
  return (
    <span className="grid *:col-start-1 *:row-start-1 *:min-w-0">
      <span aria-hidden="true" className="invisible">
        {longest}
      </span>
      <span>{children}</span>
    </span>
  );
}

/** A length, drawn the way a plan draws one: a line between two ticks. */
export function Dimension({
  children,
  className,
  tone = "ink",
}: React.PropsWithChildren<{ className?: string; tone?: "ink" | "signal" | "muted" }>) {
  const colour = { ink: "text-ink", signal: "text-signal-ink", muted: "text-muted" }[tone];
  return (
    <div className={cx("spec flex h-4 items-center whitespace-nowrap", colour, className)}>
      <span className="h-2.5 w-px bg-current" />
      <span className="h-px min-w-1 grow bg-current opacity-60" />
      <span className="px-1.5">{children}</span>
      <span className="h-px min-w-1 grow bg-current opacity-60" />
      <span className="h-2.5 w-px bg-current" />
    </div>
  );
}

/** One measured value with its name under it. */
export function Readout({
  label,
  value,
  note,
  mark,
}: {
  label: string;
  value: React.ReactNode;
  note?: React.ReactNode;
  /** Ties the number to a fill in the drawing. */
  mark?: "signal" | "hatch";
}) {
  return (
    <div className="px-4 py-3.5 sm:px-5">
      <dt className="flex items-baseline gap-2 text-[0.8125rem] leading-snug text-muted">
        {mark && (
          <span
            aria-hidden="true"
            className={cx(
              "size-2.5 shrink-0",
              mark === "signal" ? "bg-signal" : "hatch border border-line-strong"
            )}
          />
        )}
        {/* one item in the row, also when it holds the name */}
        <span>{keepName(label)}</span>
      </dt>
      <dd className="mt-1 text-xl leading-tight font-semibold tracking-[-0.02em] tabular-nums">
        {value}
      </dd>
      {note && <dd className="mt-1 text-[0.8125rem] leading-snug text-muted">{note}</dd>}
    </div>
  );
}
