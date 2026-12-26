import React from "react";
import Image from "@micro-image/image";
import { Segmented } from "../components/controls.component";
import Figure, { Steady } from "../components/figure.component";
import Bars from "./bars";
import { layouts, screens, strategies, type Screen } from "./benchmark";
import { photo } from "./ladder";

type Layout = (typeof layouts)[number];

const measures = [
  { value: "kb", label: "Downloaded" },
  { value: "ms", label: "Time" },
] as const;

const captions = {
  kb: "Kilobytes downloaded for the first, eager image.",
  ms: "Milliseconds from the document request until the eager image finished downloading.",
};

const format = {
  kb: (value: number) => `${value} KB`,
  ms: (value: number) => `${value.toLocaleString("en-US")} ms`,
};

const toOption = (value: string) => ({ value, label: value });

/** The benchmark's tables, one cell at a time, beside the page that cell measured. */
export default function BenchmarkFigure() {
  const [screenName, setScreenName] = React.useState("Laptop");
  const [layout, setLayout] = React.useState<Layout>("Grid cell");
  const [measure, setMeasure] = React.useState<"kb" | "ms">("kb");

  const screen = screens.find(({ name }) => name === screenName)!;
  const column = layouts.indexOf(layout);
  const cells = screen[measure];

  return (
    <Figure
      title="Pick a screen and a layout"
      controls={
        <Segmented
          label="What to compare"
          labelHidden
          options={measures}
          value={measure}
          onChange={setMeasure}
        />
      }
      caption={<Steady longest={captions.ms}>{captions[measure]}</Steady>}
    >
      <div className="flex flex-wrap gap-x-6 gap-y-2 border-b border-line px-4 py-3 sm:px-5">
        <Segmented
          label="Screen"
          options={screens.map(({ name }) => toOption(name))}
          value={screenName}
          onChange={setScreenName}
        />
        <Segmented
          label="Layout"
          options={layouts.map((name) => ({ value: name, label: name }))}
          value={layout}
          onChange={setLayout}
        />
      </div>
      <div className="grid items-center gap-x-10 gap-y-6 px-4 py-6 sm:px-5 lg:grid-cols-[19rem_1fr]">
        <div>
          <Viewport screen={screen} layout={layout} />
          <p className="spec mt-3 text-center text-muted">
            {screen.width}×{screen.height} at {screen.density}×
          </p>
        </div>
        <Bars
          bars={strategies.map((name, row) => ({
            name,
            value: cells[row][column],
            own: name.startsWith("micro-image"),
          }))}
          // one scale for the whole screen, so changing the layout moves only what depends on it
          max={Math.max(...cells.flat())}
          format={format[measure]}
        />
      </div>
    </Figure>
  );
}

/** The widths the benchmark's page gives the photo. `layouts` in src/bench/model.ts has the CSS. */
function boxAt(layout: Layout, screenWidth: number) {
  const container = Math.min(1280, screenWidth - 32);
  switch (layout) {
    case "Full width":
      return { width: screenWidth, left: 0 };
    case "768px column": {
      const width = Math.min(768, screenWidth - 32);
      return { width, left: (screenWidth - width) / 2 };
    }
    case "Grid cell":
      return { width: (container - 16) / 2, left: 16 };
    case "240px thumbnail":
      return { width: 240, left: 0 };
  }
}

function Viewport({ screen, layout }: { screen: Screen; layout: Layout }) {
  const box = boxAt(layout, screen.width);

  return (
    <div className="flex h-52 items-center justify-center" aria-hidden="true">
      <div
        className="relative max-h-full max-w-full overflow-hidden rounded-md border border-line-strong bg-paper"
        style={{
          aspectRatio: screen.width / screen.height,
          [screen.width > screen.height ? "width" : "height"]: "100%",
        }}
      >
        <div
          className="absolute inset-x-0 top-0 origin-top-left transition-transform duration-200 ease-out"
          style={{
            transform: `translateX(${(box.left / screen.width) * 100}%) scale(${box.width / screen.width})`,
          }}
        >
          <Image src={photo.src} width={4} height={3} alt="" objectFit="cover" sizes="300px" />
        </div>
      </div>
    </div>
  );
}
