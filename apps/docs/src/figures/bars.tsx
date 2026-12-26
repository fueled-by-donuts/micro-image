import cx from "classnames";
import React from "react";
import { keepName } from "../components/prose.component";

export interface Bar {
  name: string;
  value: number;
  /** micro-image's own. */
  own?: boolean;
}

/** As long as a full bar, which leaves room for its number. */
const track = "absolute inset-y-0 right-20 left-0 transition-transform duration-200 ease-out";

/** Amounts side by side, each with its number. `max` is the length of a full bar. */
export default function Bars({
  bars,
  max,
  format,
}: {
  bars: readonly Bar[];
  max: number;
  format: (value: number) => string;
}) {
  return (
    <dl className="grid gap-y-2.5 text-sm sm:grid-cols-[auto_1fr] sm:gap-x-5 sm:gap-y-3">
      {bars.map(({ name, value, own }) => (
        <React.Fragment key={name}>
          <dt className={cx("sm:py-px", own ? "font-semibold" : "text-muted")}>{keepName(name)}</dt>
          {/* the number's box is as wide as the track, so its empty end leaves the page */}
          <dd className="relative h-5 overflow-x-clip max-sm:-mt-1.5 max-sm:mb-1 sm:self-center">
            <span
              className={cx(track, "origin-left", own ? "bg-signal" : "bg-line-strong")}
              style={{ transform: `scaleX(${value / max})` }}
            />
            <span
              className={cx(track, "pl-2.5 whitespace-nowrap tabular-nums", own && "font-semibold")}
              style={{ transform: `translateX(${(value / max) * 100}%)` }}
            >
              {format(value)}
            </span>
          </dd>
        </React.Fragment>
      ))}
    </dl>
  );
}
