import cx from "classnames";
import React from "react";
import Image from "@micro-image/image";
import { Button, Segmented } from "../components/controls.component";
import Figure from "../components/figure.component";
import { keepName } from "../components/prose.component";
import measured from "./data/load-timeline.json";
import { photo } from "./ladder";
import { ClockSlider, useClock } from "./use-clock";

type Mode = keyof typeof measured;

const modes: Array<{ mode: Mode; code: string; note: string }> = [
  {
    mode: "eager-sizes",
    code: `loading="eager"\nsizes="100vw"`,
    note: "The request starts while the browser reads the HTML.",
  },
  {
    mode: "lazy",
    code: `(the default)`,
    note: "The request starts after the first layout, before any JavaScript runs.",
  },
  {
    mode: "in-browser",
    code: `(built in\nthe browser)`,
    note: "The first photo again, on a page that React builds in the browser. The request starts after JavaScript runs.",
  },
];

const end = Math.max(...modes.map(({ mode }) => measured[mode].imagePainted));
/** A little past the last event, so the last label fits. */
const axis = Math.ceil(end / 100) * 100 + 100;

const speeds = [
  { value: 1, label: "Real time" },
  { value: 5, label: "5× slower" },
];

/** One page loaded three ways, side by side on one clock. Every bar was measured. */
export default function TimelineFigure() {
  const [slowdown, setSlowdown] = React.useState(5);
  const clock = useClock(end, slowdown);
  const { time } = clock;

  return (
    <Figure
      title="Load the same page three ways"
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
      caption="Measured in Chromium with Lighthouse's phone settings: 1.6 Mbps, 150 ms of latency and a processor four times slower than a laptop's. Each one is the median of 15 loads of a page with one photo and 68 KB of React. The server sends the first two pages as finished HTML."
    >
      <div className="grid sm:grid-cols-3">
        {modes.map(({ mode, code, note }, index) => (
          <div
            key={mode}
            className={cx(
              "grid grid-cols-[6.5rem_1fr] gap-x-5 border-line px-4 py-5 sm:block sm:px-5",
              index > 0 && "max-sm:border-t sm:border-l"
            )}
          >
            <Phone mode={mode} time={time} />
            <div className="min-w-0 sm:mt-5">
              <pre className="text-xs leading-5 font-stretch-[80%] sm:h-10">{code}</pre>
              <Lanes mode={mode} time={time} />
              <p className="mt-3 text-[0.8125rem] leading-snug text-pretty text-muted">
                {keepName(note)}
              </p>
            </div>
          </div>
        ))}
      </div>

      <ClockSlider clock={clock} />
    </Figure>
  );
}

/** What the phone shows at `time`. */
function Phone({ mode, time }: { mode: Mode; time: number }) {
  const { firstPaint, imagePainted } = measured[mode];
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto aspect-[9/16] w-full max-w-44 overflow-hidden rounded-[10%/6%] border-2 border-line-strong bg-paper"
    >
      <div className={cx("p-[8%]", time < firstPaint && "invisible")}>
        <div className="h-2.5 w-3/5 rounded-full bg-ink" />
      </div>
      <div className={cx("bg-well", time < firstPaint && "invisible")}>
        <div className={cx(time < imagePainted && "invisible")}>
          <Image src={photo.src} width={4} height={3} alt="" objectFit="cover" sizes="176px" />
        </div>
      </div>
      <div className={cx("flex flex-col gap-2 p-[8%]", time < firstPaint && "invisible")}>
        {["w-full", "w-11/12", "w-full", "w-2/3"].map((bar, index) => (
          <div key={index} className={cx("h-1.5 rounded-full bg-line-strong", bar)} />
        ))}
      </div>
    </div>
  );
}

function Lanes({ mode, time }: { mode: Mode; time: number }) {
  const { html, script, image, imagePainted } = measured[mode];
  const at = (moment: number) => `${(moment / axis) * 100}%`;
  const between = (from: number, to: number) => ({
    left: at(from),
    width: at(Math.max(0, Math.min(time, to) - from)),
  });
  const lanes = [
    { name: "HTML", ...html, colour: "bg-muted" },
    { name: "script", ...script, colour: "bg-muted" },
    { name: "photo", ...image, colour: "bg-signal" },
  ];

  return (
    <div className="mt-3">
      {lanes.map((lane) => (
        <div key={lane.name} className="flex h-6 items-center border-b border-line">
          <span className="spec w-12 shrink-0 text-muted">{lane.name}</span>
          <span className="relative h-3 grow">
            {lane.name === "photo" && (
              // the page is here, and its photo has not been asked for
              <span
                className="absolute inset-y-0 my-auto h-0 border-t border-dashed border-muted"
                style={between(html.end, image.start)}
              />
            )}
            <span
              className={cx("absolute inset-y-0", lane.colour)}
              style={between(lane.start, lane.end)}
            />
          </span>
        </div>
      ))}
      <p
        className={cx(
          "mt-2 text-sm font-medium tabular-nums transition-opacity duration-150",
          time < imagePainted && "opacity-0"
        )}
      >
        On screen at {imagePainted.toLocaleString("en-US")} ms
      </p>
    </div>
  );
}
