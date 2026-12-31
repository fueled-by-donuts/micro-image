import cx from "classnames";
import React from "react";
import { Segmented } from "../components/controls.component";
import Figure from "../components/figure.component";
import { keepName } from "../components/prose.component";
import { javascript, layouts, rivals, screens, strategies } from "./benchmark";

type Layout = (typeof layouts)[number];

const tools = ["micro-image", ...rivals] as const;

/** Load time, photo size and JavaScript for every tool, with load time the largest. */
export default function ThreeNumbersFigure() {
  const [screenName, setScreenName] = React.useState("Laptop");
  const [layout, setLayout] = React.useState<Layout>("768px column");
  const screen = screens.find(({ name }) => name === screenName)!;
  const column = layouts.indexOf(layout);
  const read = (measure: "ms" | "kb") =>
    tools.map((name) => screen[measure][strategies.indexOf(name)][column]);

  return (
    <Figure
      id="three-numbers"
      title="Compare load time, photo size and JavaScript"
      caption="Shorter is better in all three. JavaScript is what the tool adds to the page after gzip, without React. @unpic/react is its Next.js version, which includes next/image."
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
      <Measure name="Load time" unit="ms" tools={tools} values={read("ms")} large />
      <div className="grid border-t border-line sm:grid-cols-2 sm:[&>*+*]:border-l max-sm:[&>*+*]:border-t [&>*+*]:border-line">
        <Measure name="Photo" unit="KB" tools={tools} values={read("kb")} />
        <Measure
          name="JavaScript"
          unit="KB"
          tools={tools}
          values={tools.map((name) => javascript[name])}
        />
      </div>
    </Figure>
  );
}

/** One bar for each tool, with micro-image first and in the accent color. */
export function Measure({
  name,
  unit,
  tools,
  values,
  large = false,
}: {
  name: string;
  unit: string;
  tools: readonly string[];
  values: readonly number[];
  large?: boolean;
}) {
  const most = Math.max(...values);
  return (
    <section className="px-4 py-5 sm:px-5">
      <p className={cx("font-semibold", large ? "text-xl tracking-[-0.02em]" : "text-base")}>
        {name}
      </p>
      <dl className="mt-3 grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-1.5 text-sm">
        {tools.map((tool, index) => {
          const own = index === 0;
          return (
            <div key={tool} className="col-span-3 grid grid-cols-subgrid items-center">
              <dt className={cx("whitespace-nowrap", own ? "font-semibold" : "text-muted")}>
                {keepName(tool)}
              </dt>
              <dd aria-hidden="true">
                <span
                  className={cx(
                    "block transition-[width] duration-300 ease-out motion-reduce:transition-none",
                    large ? "h-7 sm:h-9" : "h-4",
                    own ? "bg-signal" : "bg-line-strong"
                  )}
                  style={{ width: `${((values[index] / most) * 100).toFixed(2)}%` }}
                />
              </dd>
              {/* the room for the longest number, so the bars keep their scale */}
              <dd
                className={cx(
                  "text-right whitespace-nowrap tabular-nums",
                  large ? "min-w-[4.5em] text-base sm:text-xl" : "min-w-[3.75em]",
                  own && "font-semibold"
                )}
              >
                {values[index]} {unit}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
