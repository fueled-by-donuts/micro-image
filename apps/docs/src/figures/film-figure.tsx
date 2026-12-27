import cx from "classnames";
import React from "react";
import { Button, Segmented } from "../components/controls.component";
import Figure from "../components/figure.component";
import { keepName } from "../components/prose.component";
import { layouts, screens, strategies } from "./benchmark";
import { print } from "./ladder";
import { ClockSlider, useClock } from "./use-clock";

type Layout = (typeof layouts)[number];

/** Every strip is to one scale, on every screen. */
const longest = Math.max(...screens.flatMap(({ ms }) => ms.flat()));

/** The benchmark's milliseconds, as film that runs until the photo has downloaded. */
export default function FilmFigure() {
  const [screenName, setScreenName] = React.useState("Laptop");
  const [layout, setLayout] = React.useState<Layout>("Grid cell");
  const screen = screens.find(({ name }) => name === screenName)!;
  const times = screen.ms.map((row) => row[layouts.indexOf(layout)]);
  const clock = useClock(Math.max(...times), 5);

  return (
    <Figure
      id="load-time"
      title="Load the same page seven ways"
      controls={
        <Button tone="play" onClick={clock.play} disabled={clock.playing}>
          Load the Page
        </Button>
      }
      caption={`Each frame is a tenth of a second, and a strip ends when the photo has downloaded. "With sizes" means the page's author wrote how wide the photo is in each layout. The button plays it five times slower. Measured in Chromium, at 10 Mbps with 40 ms of latency.`}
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
      <dl className="grid gap-y-3 px-4 py-5 text-sm sm:grid-cols-[auto_1fr] sm:gap-x-5 sm:px-5">
        {strategies.map((name, row) => (
          <Strip
            key={name}
            name={name}
            own={name.startsWith("micro-image")}
            ms={times[row]}
            time={clock.time}
          />
        ))}
      </dl>
      <ClockSlider clock={clock} />
    </Figure>
  );
}

/** Blank frames for as long as the page waits, then the photo. */
function Strip({ name, own, ms, time }: { name: string; own: boolean; ms: number; time: number }) {
  const waited = Math.min(time, ms);
  const landed = time >= ms;

  return (
    // the number has room past the longest strip, and on a phone it sits on the name's line
    <div className="grid gap-y-1 [--photo:2.25rem] [--room:0px] sm:col-span-2 sm:grid-cols-subgrid sm:items-center sm:[--photo:3rem] sm:[--room:4.75rem]">
      <dt className={cx(own ? "font-semibold" : "text-muted")}>{keepName(name)}</dt>
      <dd
        className="@container relative flex items-center"
        style={
          {
            "--tenth": `calc((100cqw - var(--photo) - var(--room)) / ${longest / 100})`,
          } as React.CSSProperties
        }
      >
        <span
          aria-hidden="true"
          className={cx(
            "relative flex h-[calc(var(--photo)*0.75+0.75rem)] shrink-0 py-1.5",
            own ? "bg-signal" : "bg-line-strong"
          )}
        >
          <span
            style={{
              width: `calc(var(--tenth) * ${waited / 100})`,
              backgroundImage:
                "linear-gradient(to right, transparent 1px, var(--panel) 1px calc(100% - 1px), transparent 0)",
              backgroundSize: "var(--tenth) 100%",
            }}
          />
          <span className="mr-px w-(--photo) bg-panel">
            <span
              className={cx(
                "block size-full bg-cover bg-center",
                !own && "grayscale",
                !landed && "invisible"
              )}
              style={{ backgroundImage: print }}
            />
          </span>
          {["top-0.5", "bottom-0.5"].map((edge) => (
            <span
              key={edge}
              className={cx("absolute inset-x-0 h-0.5", edge)}
              style={{
                backgroundImage:
                  "linear-gradient(to right, transparent 25%, var(--panel) 0 75%, transparent 0)",
                backgroundSize: "calc(var(--tenth) / 5) 100%",
              }}
            />
          ))}
        </span>
        <span
          className={cx(
            "whitespace-nowrap tabular-nums max-sm:absolute max-sm:right-0 max-sm:bottom-full max-sm:mb-1 sm:pl-2.5",
            own && "font-semibold",
            !landed && "text-muted"
          )}
        >
          {Math.round(waited).toLocaleString("en-US")} ms
        </span>
      </dd>
    </div>
  );
}
