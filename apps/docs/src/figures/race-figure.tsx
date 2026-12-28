import cx from "classnames";
import React from "react";
import { Button, Segmented } from "../components/controls.component";
import Figure from "../components/figure.component";
import { keepName } from "../components/prose.component";
import { layouts, screens, strategies, type Screen } from "./benchmark";
import { photo, printAt } from "./ladder";
import { ClockSlider, useClock } from "./use-clock";

type Layout = (typeof layouts)[number];

const lanes = ["micro-image", "next/image", "@unpic/react", "Plain img"] as const;

const speeds = [
  { value: 1, label: "Real time" },
  { value: 5, label: "5× slower" },
];

/** The same page loading with four tools under one clock, at the speed it was measured. */
export default function RaceFigure() {
  const [screenName, setScreenName] = React.useState("Laptop");
  const [layout, setLayout] = React.useState<Layout>("768px column");
  const [slowdown, setSlowdown] = React.useState(1);
  const screen = screens.find(({ name }) => name === screenName)!;
  const column = layouts.indexOf(layout);
  const times = lanes.map((name) => screen.ms[strategies.indexOf(name)][column]);
  const clock = useClock(Math.max(...times), slowdown);

  return (
    <Figure
      id="race"
      title="F. Load the same page with four tools"
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="Speed"
            labelHidden
            options={speeds}
            value={slowdown}
            onChange={setSlowdown}
          />
          <Button tone="play" onClick={clock.play} disabled={clock.playing}>
            Load the Page
          </Button>
        </div>
      }
      caption="Each number is the time until the photo has downloaded, measured in Chromium at 10 Mbps with 40 ms of latency."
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
      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 px-4 py-6 sm:grid-cols-4 sm:gap-x-6 sm:px-5">
        {lanes.map((name, index) => {
          const own = name === "micro-image";
          const loaded = clock.time >= times[index];
          return (
            <li key={name} className="flex min-w-0 flex-col">
              <p className={cx("text-sm leading-snug", own ? "font-semibold" : "text-muted")}>
                {keepName(name)}
              </p>
              <p
                className={cx(
                  "mt-1 mb-3 text-3xl leading-tight font-semibold tracking-[-0.03em] whitespace-nowrap tabular-nums sm:mb-4 sm:text-[2.75rem]",
                  !loaded && "text-muted"
                )}
              >
                {Math.round(Math.min(clock.time, times[index]))}
                <span className="ml-1 text-sm font-medium tracking-normal sm:text-xl">ms</span>
              </p>
              <Page
                screen={screen}
                width={screen.boxes[column]}
                centered={layout === "768px column"}
                own={own}
                loaded={loaded}
              />
            </li>
          );
        })}
      </ul>
      <ClockSlider clock={clock} />
    </Figure>
  );
}

/** A page at the screen's own shape. The photo's box is there from the start, and empty. */
function Page({
  screen,
  width,
  centered,
  own,
  loaded,
}: {
  screen: Screen;
  width: number;
  centered: boolean;
  own: boolean;
  loaded: boolean;
}) {
  const tall = screen.width < screen.height;
  const share = `${((width / screen.width) * 100).toFixed(2)}%`;
  return (
    // every screen gets the same room, so changing it moves nothing
    <div aria-hidden="true" className="flex aspect-6/5 items-start justify-center sm:aspect-4/3">
      <div
        className={cx(
          "flex flex-col overflow-hidden border border-line-strong bg-paper",
          tall ? "h-full" : "w-full"
        )}
        style={{ aspectRatio: screen.width / screen.height }}
      >
        <div
          className={cx("shrink-0 bg-line", centered && "mx-auto")}
          style={{ width: share, aspectRatio: photo.width / photo.height }}
        >
          <div
            data-photo
            className={cx("size-full bg-cover", !own && "grayscale", !loaded && "invisible")}
            style={{ backgroundImage: printAt(800) }}
          />
        </div>
        <div className="flex flex-col gap-1.5 p-2 sm:gap-2 sm:p-3">
          <span className="h-1 w-3/5 bg-line-strong sm:h-1.5" />
          <span className="h-1 bg-line sm:h-1.5" />
          <span className="h-1 w-4/5 bg-line sm:h-1.5" />
        </div>
      </div>
    </div>
  );
}
