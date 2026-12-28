import cx from "classnames";
import React from "react";
import { Segmented } from "../components/controls.component";
import Figure, { Steady } from "../components/figure.component";
import { keepName } from "../components/prose.component";
import { Key } from "./all-times-figure";
import { javascript, layouts, rivals, screens, strategies } from "./benchmark";
import measured from "./data/connections.json";

type Layout = (typeof layouts)[number];
type Rival = (typeof rivals)[number];

type ScreenName = keyof typeof measured.slow;

const tools = ["micro-image", ...rivals] as const;

/** The other figures' run, which has the rows in another order and one more. */
const usual = (on: ScreenName) => {
  const { ms } = screens.find(({ name }) => name === on)!;
  return tools.map((tool) => ms[strategies.indexOf(tool)]);
};

/** A row for each of `tools`, a column for each layout. */
const connections = [
  { name: "Slow 4G", speed: "1.6 Mbps", rows: (on: ScreenName) => measured.slow[on] },
  { name: "4G", speed: "10 Mbps", rows: usual },
  { name: "Wi-Fi", speed: "50 Mbps", rows: (on: ScreenName) => measured.fast[on] },
];

const time = (ms: number) => (ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(2)} s`);

const sizes = (rival: Rival, own: number, other: number) =>
  keepName(
    `micro-image: ${own} KB photo, ${javascript["micro-image"]} KB JavaScript. ${rival}: ${other} KB photo, ${javascript[rival]} KB JavaScript.`
  );

/** One photo on three connections, against one rival, all on one scale. */
export default function ConnectionFigure() {
  const [screenName, setScreenName] = React.useState<ScreenName>("Laptop");
  const [layout, setLayout] = React.useState<Layout>("768px column");
  const [rival, setRival] = React.useState<Rival>("next/image");
  const column = layouts.indexOf(layout);
  const { kb } = screens.find(({ name }) => name === screenName)!;
  const ms = connections.map(({ rows }) => {
    const time = (tool: (typeof tools)[number]) => rows(screenName)[tools.indexOf(tool)][column];
    return { own: time("micro-image"), other: time(rival) };
  });
  const longest = Math.max(...ms.flatMap(({ own, other }) => [own, other]));

  return (
    <Figure
      id="connection"
      title="K. Load the photo on a slower connection"
      controls={
        <Segmented
          label="Compared with"
          labelHidden
          paired
          options={rivals.map((name) => ({ value: name, label: name }))}
          value={rival}
          onChange={setRival}
        />
      }
      caption="Measured in Chromium with 150 ms of latency on slow 4G, 40 ms on 4G and 20 ms on Wi-Fi. The test page loads the same JavaScript for every tool, so the times don't include that difference."
    >
      <div className="flex flex-wrap gap-x-6 gap-y-3 border-b border-line px-4 py-3 sm:px-5">
        <Segmented
          label="Screen"
          options={(["Desktop", "Laptop", "Phone"] as const).map((name) => ({
            value: name,
            label: name,
          }))}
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
      <ul className="flex gap-x-4 border-b border-line px-4 py-3 text-sm sm:px-5">
        <Key className="bg-signal">micro-image</Key>
        <Key className="bg-line-strong">{rival}</Key>
      </ul>
      {connections.map((connection, index) => {
        const { own, other } = ms[index];
        const lead = other - own;
        return (
          <section
            key={connection.name}
            aria-label={connection.name}
            className="grid gap-x-6 gap-y-3 border-b border-line px-4 py-5 sm:grid-cols-[9rem_1fr] sm:items-center sm:px-5"
          >
            <div className="max-sm:flex max-sm:items-baseline max-sm:justify-between">
              <p className="font-semibold">
                {connection.name}{" "}
                <span className="text-sm font-normal whitespace-nowrap text-muted">
                  {connection.speed}
                </span>
              </p>
              <p className="text-sm whitespace-nowrap tabular-nums">
                {lead === 0
                  ? "Same time"
                  : `${time(Math.abs(lead))} ${lead > 0 ? "faster" : "slower"}`}
              </p>
            </div>
            <dl className="grid gap-y-1.5 text-sm">
              <Bar name="micro-image" ms={own} longest={longest} own />
              <Bar name={rival} ms={other} longest={longest} />
            </dl>
          </section>
        );
      })}
      <p className="px-4 py-4 text-sm text-muted tabular-nums sm:px-5">
        <Steady longest={sizes("next/image, AVIF", 117, 559)}>
          {sizes(
            rival,
            kb[strategies.indexOf("micro-image")][column],
            kb[strategies.indexOf(rival)][column]
          )}
        </Steady>
      </p>
    </Figure>
  );
}

function Bar({
  name,
  ms,
  longest,
  own = false,
}: {
  name: string;
  ms: number;
  longest: number;
  own?: boolean;
}) {
  return (
    <div className="flex items-center gap-2.5 [--room:4.5rem]">
      <dt className="sr-only">{name}</dt>
      <dd aria-hidden="true" className="w-[calc(100%-var(--room))]">
        <span
          className={cx(
            "block h-6 transition-[width] duration-300 ease-out motion-reduce:transition-none sm:h-7",
            own ? "bg-signal" : "bg-line-strong"
          )}
          style={{ width: `${((ms / longest) * 100).toFixed(2)}%` }}
        />
      </dd>
      <dd className={cx("whitespace-nowrap tabular-nums", own ? "font-semibold" : "text-muted")}>
        {time(ms)}
      </dd>
    </div>
  );
}
