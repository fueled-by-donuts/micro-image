import cx from "classnames";
import React from "react";
import Image from "@micro-image/image";
import { Button, Segmented } from "../components/controls.component";
import Figure from "../components/figure.component";
import { keepName } from "../components/prose.component";
import measured from "./data/load-timeline.json";
import { photo } from "./ladder";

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
    note: "The request starts at the first layout, before any script has run.",
  },
  {
    mode: "eager",
    code: `loading="eager"`,
    note: "micro-image has to measure the box first, so the request waits for the script.",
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
  const [time, setTime] = React.useState(end);
  const [playing, setPlaying] = React.useState(false);
  const [slowdown, setSlowdown] = React.useState(5);
  /** The clock while it plays, so that a change of speed carries on from there. */
  const played = React.useRef(0);

  React.useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      // a frame can be stamped a few milliseconds before the click that asked for it
      played.current += Math.max(0, now - last) / slowdown;
      last = Math.max(last, now);
      setTime(Math.min(played.current, end));
      if (played.current < end) frame = requestAnimationFrame(tick);
      else setPlaying(false);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing, slowdown]);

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
          <Button
            tone="play"
            onClick={() => {
              played.current = 0;
              setPlaying(true);
            }}
            disabled={playing}
          >
            Load the Page
          </Button>
        </div>
      }
      caption="Measured in Chromium with Lighthouse's phone settings: 1.6 Mbps, 150 ms of latency and a processor four times slower than a laptop's. Each row is the median of 15 loads of a page with one photo and 60 KB of React."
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

      <label className="block border-t border-line px-4 pt-3 pb-1 sm:px-5">
        <span className="flex justify-between text-sm text-muted">
          Or move the clock yourself
          <span aria-hidden="true" className="spec text-xs text-ink">
            {Math.round(time)} ms
          </span>
        </span>
        <input
          type="range"
          min={0}
          max={end}
          value={Math.round(time)}
          aria-valuetext={`${Math.round(time)} milliseconds`}
          onChange={(event) => {
            setPlaying(false);
            setTime(Number(event.target.value));
          }}
          className="range block"
          style={{ "--fill": `${(time / end) * 100}%` } as React.CSSProperties}
        />
      </label>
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
