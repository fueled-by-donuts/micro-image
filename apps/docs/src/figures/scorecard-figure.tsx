import cx from "classnames";
import React from "react";
import { Segmented } from "../components/controls.component";
import Figure from "../components/figure.component";
import { layouts, screens, strategies } from "./benchmark";
import { LayoutName } from "./contact-sheet-figure";

type Strategy = (typeof strategies)[number];

const rivals: ReadonlyArray<{ value: Strategy; label: string }> = [
  { value: "next/image, WebP", label: "next/image" },
  { value: "next/image, AVIF", label: "next/image, AVIF" },
  { value: "Plain img with sizes", label: "Plain img with sizes" },
  { value: "@unpic/react", label: "@unpic/react" },
];
const ours: ReadonlyArray<{ value: Strategy; label: string }> = [
  { value: "micro-image", label: "Without sizes" },
  { value: "micro-image with sizes", label: "With sizes" },
];

interface Score {
  text: string;
  won: boolean;
}

function sizeScore(own: number, other: number): Score {
  const times = other / own;
  const shown = times < 9.95 ? Number(times.toFixed(1)) : Math.round(times);
  if (own === other) return { text: "Same size", won: false };
  return own < other
    ? { text: `${shown}× smaller`, won: true }
    : { text: `${Number((own / other).toFixed(1))}× larger`, won: false };
}

function timeScore(own: number, other: number): Score {
  if (own === other) return { text: "Same time", won: false };
  return own < other
    ? { text: `${other - own} ms faster`, won: true }
    : { text: `${own - other} ms slower`, won: false };
}

/** Both of the benchmark's measures, for every screen and layout, against one rival. */
export default function ScorecardFigure() {
  const [rival, setRival] = React.useState<Strategy>("next/image, WebP");
  const [own, setOwn] = React.useState<Strategy>("micro-image");

  const rows = screens.map((screen) => ({
    screen,
    cells: layouts.map((layout, column) => {
      const pair = (measure: "kb" | "ms") =>
        [own, rival].map((name) => screen[measure][strategies.indexOf(name)][column]);
      const [ownKb, rivalKb] = pair("kb");
      const [ownMs, rivalMs] = pair("ms");
      return { layout, scores: [sizeScore(ownKb, rivalKb), timeScore(ownMs, rivalMs)] };
    }),
  }));
  const scores = rows.flatMap(({ cells }) => cells.flatMap((cell) => cell.scores));

  return (
    <Figure
      id="scorecard"
      title={`E. micro-image wins ${scores.filter(({ won }) => won).length} of ${scores.length}`}
      caption="Orange is a win for micro-image, on download size or on load time."
    >
      <div className="flex flex-wrap gap-x-6 gap-y-3 border-b border-line px-4 py-3 sm:px-5">
        <Segmented label="Against" paired options={rivals} value={rival} onChange={setRival} />
        <Segmented label="micro-image" options={ours} value={own} onChange={setOwn} />
      </div>
      <div
        aria-hidden="true"
        className="grid grid-cols-[7rem_repeat(4,minmax(0,1fr))] gap-x-2 border-b border-line px-5 py-3 text-sm font-semibold max-sm:hidden"
      >
        <span />
        {layouts.map((layout) => (
          <LayoutName key={layout} layout={layout} />
        ))}
      </div>
      {rows.map(({ screen, cells }) => (
        <section
          key={screen.name}
          className="grid gap-x-2 gap-y-3 border-line px-4 py-4 not-last:border-b sm:grid-cols-[7rem_1fr] sm:px-5"
        >
          <p className="font-semibold sm:self-center">{screen.name}</p>
          <ul aria-label={screen.name} className="grid grid-cols-2 gap-x-2 gap-y-4 sm:grid-cols-4">
            {cells.map((cell) => (
              <li key={cell.layout} className="text-[0.8125rem]">
                <span className="mb-1.5 block sm:sr-only">
                  <LayoutName layout={cell.layout} />
                </span>
                {cell.scores.map(({ text, won }) => (
                  <span
                    key={text}
                    className={cx(
                      "mb-0.5 block rounded-sm px-2.5 py-1.5 whitespace-nowrap tabular-nums transition-colors duration-150",
                      won ? "bg-signal-soft font-medium" : "bg-well text-muted"
                    )}
                  >
                    {text}
                  </span>
                ))}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Figure>
  );
}
