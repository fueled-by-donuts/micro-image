import cx from "classnames";
import React from "react";
import { Segmented, Slider } from "../components/controls.component";
import Figure from "../components/figure.component";
import { keepName } from "../components/prose.component";
import { layouts, screens, strategies } from "./benchmark";

type Layout = (typeof layouts)[number];

const tools = [
  "micro-image",
  "Plain img with sizes",
  "@unpic/react",
  "next/image, AVIF",
  "next/image, WebP",
] as const;

const mostViews = 1_000_000;
/** What one square stands for. */
const squareGb = 10;
const perRow = 32;
/** The largest download at the most page views is 64 squares. */
const rows = 2;

const gigabytes = (kb: number, views: number) => (kb * views) / 1024 ** 2;

/** The benchmark's kilobytes times a number of page views, as squares of 10 GB. */
export default function TrafficFigure() {
  const [screenName, setScreenName] = React.useState("Laptop");
  const [layout, setLayout] = React.useState<Layout>("Grid cell");
  const [views, setViews] = React.useState(500_000);
  const screen = screens.find(({ name }) => name === screenName)!;

  return (
    <Figure
      id="traffic"
      title="D. Add up the downloads for your traffic"
      caption={`One square is ${squareGb} GB. Each page view downloads one photo, with nothing in the browser's cache.`}
    >
      <div className="flex flex-wrap gap-x-6 gap-y-3 border-b border-line px-4 py-3 sm:px-5">
        <Segmented
          label="Screen"
          options={screens.map(({ name }) => ({ value: name, label: name }))}
          value={screenName}
          onChange={setScreenName}
        />
        <Segmented
          label="Layout"
          paired
          options={layouts.map((name) => ({ value: name, label: name }))}
          value={layout}
          onChange={setLayout}
        />
      </div>
      <Slider
        label="Page views"
        value={views}
        min={10_000}
        max={mostViews}
        step={10_000}
        onChange={setViews}
        format={(count) => count.toLocaleString("en-US")}
        className="border-b border-line px-4 pt-3 pb-1 sm:px-5"
      />
      <dl className="grid gap-y-5 px-4 py-5 text-sm sm:px-5">
        {tools.map((name) => {
          const row = strategies.indexOf(name);
          const own = name === "micro-image";
          const total = gigabytes(screen.kb[row][layouts.indexOf(layout)], views);
          return (
            <div
              key={name}
              className="grid grid-cols-[1fr_auto] gap-x-5 gap-y-1.5 sm:grid-cols-[10rem_1fr_5rem]"
            >
              <dt className={cx(own ? "font-semibold" : "text-muted")}>{keepName(name)}</dt>
              <dd className={cx("text-right tabular-nums sm:order-last", own && "font-semibold")}>
                {total < 10 ? total.toFixed(1) : Math.round(total)} GB
              </dd>
              <dd aria-hidden="true" className="max-sm:col-span-2">
                <Squares
                  count={total / squareGb}
                  className={own ? "fill-signal" : "fill-line-strong"}
                />
              </dd>
            </div>
          );
        })}
      </dl>
    </Figure>
  );
}

/** `count` squares, the last one cut to what is left. It always holds the room for `rows`. */
function Squares({ count, className }: { count: number; className: string }) {
  const side = 0.84;
  const squares = Array.from({ length: Math.ceil(count) }, (_, index) => {
    const width = side * Math.min(1, count - index);
    return `M${index % perRow} ${Math.floor(index / perRow)}h${width.toFixed(3)}v${side}h-${width.toFixed(3)}z`;
  });
  return (
    <svg viewBox={`0 0 ${perRow} ${rows}`} className={cx("block w-full", className)}>
      <path d={squares.join("")} />
    </svg>
  );
}
