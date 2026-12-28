import cx from "classnames";
import React from "react";
import { Segmented, Slider } from "../components/controls.component";
import Figure from "../components/figure.component";
import { keepName } from "../components/prose.component";
import { javascript, layouts, screens, strategies } from "./benchmark";

type Layout = (typeof layouts)[number];

const tools = ["micro-image", "next/image", "@unpic/react", "Plain img"] as const;

const kilobytes = (kb: number) =>
  `${(kb < 100 ? Number(kb.toFixed(1)) : Math.round(kb)).toLocaleString("en-US")} KB`;

/** A page with some photos on it, added up as a receipt for each tool. */
export default function ReceiptsFigure() {
  const [screenName, setScreenName] = React.useState("Laptop");
  const [layout, setLayout] = React.useState<Layout>("Grid cell");
  const [photos, setPhotos] = React.useState(6);
  const screen = screens.find(({ name }) => name === screenName)!;
  const column = layouts.indexOf(layout);

  return (
    <Figure
      id="receipts"
      title="J. Add up a page with several photos"
      caption="The load time is the first photo's, as measured. The total counts every photo at the size of the first one, and the tool's JavaScript once, after gzip."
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
        label="Photos on the page"
        value={photos}
        min={1}
        max={20}
        onChange={setPhotos}
        format={String}
        className="border-b border-line px-4 pt-3 pb-1 sm:px-5"
      />
      <ul className="grid grid-cols-2 gap-3 bg-well px-4 py-5 max-[23.4rem]:grid-cols-1 sm:gap-5 sm:px-5 sm:py-6 lg:grid-cols-4">
        {tools.map((name) => {
          const row = strategies.indexOf(name);
          const photo = screen.kb[row][column];
          const own = name === "micro-image";
          return (
            <li key={name} className="receipt bg-panel px-3 pt-3 pb-6 sm:px-4 sm:pt-4 sm:pb-7">
              <p className={cx("text-sm", own ? "font-semibold" : "text-muted")}>
                {keepName(name)}
              </p>
              <p
                className={cx(
                  "mt-1 text-3xl leading-tight sm:text-4xl font-semibold tracking-[-0.03em] tabular-nums",
                  own && "text-signal-ink"
                )}
              >
                {screen.ms[row][column]}
                <span className="ml-1 text-lg font-medium tracking-normal">ms</span>
              </p>
              <p className="text-[0.8125rem] text-muted">First photo loaded</p>
              <dl className="mt-4 border-t border-dashed border-line-strong pt-3 text-[0.8125rem] tabular-nums sm:text-sm">
                <Line name="One photo" value={kilobytes(photo)} />
                <Line
                  name={photos === 1 ? "1 photo" : `${photos} photos`}
                  value={kilobytes(photo * photos)}
                />
                <Line name="JavaScript" value={kilobytes(javascript[name])} />
                <div className="mt-3 border-t border-dashed border-line-strong pt-3 font-semibold">
                  <Line name="Total" value={kilobytes(photo * photos + javascript[name])} />
                </div>
              </dl>
            </li>
          );
        })}
      </ul>
    </Figure>
  );
}

const Line = ({ name, value }: { name: string; value: string }) => (
  <div className="flex justify-between gap-2 leading-relaxed whitespace-nowrap">
    <dt>{name}</dt>
    <dd>{value}</dd>
  </div>
);
