import cx from "classnames";
import React from "react";
import { Segmented, Slider } from "../components/controls.component";
import Figure from "../components/figure.component";
import { keepName } from "../components/prose.component";
import {
  components,
  componentsNote,
  formatKb,
  javascript,
  layouts,
  photoKb,
  screens,
} from "./benchmark";
import { photo, print } from "./ladder";

type Layout = (typeof layouts)[number];

/** Both in kilobytes. */
const step = 128;
const most = 2048;

/** How many whole photos fit in `budget` kilobytes, after the component's JavaScript. */
const photosIn = (budget: number, kb: number, js: number) =>
  Math.max(0, Math.floor((budget - js) / kb));

/** The same amount of data for each component, and the photos it buys. */
export default function BudgetFigure() {
  const [screenName, setScreenName] = React.useState("Laptop");
  const [layout, setLayout] = React.useState<Layout>("Grid cell");
  const [budget, setBudget] = React.useState(1024);
  const screen = screens.find(({ name }) => name === screenName)!;
  const count = (name: (typeof components)[number], data: number) =>
    photosIn(data, photoKb(screen, name, layout), javascript[name]);

  // as many columns as rows, and enough of them for the most photos the slider can reach
  const columns = Math.ceil(Math.sqrt(Math.max(...components.map((name) => count(name, most)))));

  return (
    <Figure
      id="budget"
      title="L. How many photos you get for the same data"
      caption={`Each component's JavaScript comes out of the data first. Only whole photos count. ${componentsNote}`}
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
        label="Data to spend"
        value={budget}
        min={step}
        max={most}
        step={step}
        onChange={setBudget}
        format={formatKb}
        className="border-b border-line px-4 pt-3 pb-1 sm:px-5"
      />
      <ul className="grid gap-x-6 gap-y-5 px-4 py-5 sm:grid-cols-3 sm:px-5">
        {components.map((name) => {
          const own = name === "micro-image";
          const photos = count(name, budget);
          return (
            <li
              key={name}
              className="grid grid-cols-[6.5rem_1fr] items-start gap-x-4 sm:grid-cols-1 sm:gap-y-3"
            >
              <div>
                <p className={cx("text-sm", own ? "font-semibold" : "text-muted")}>
                  {keepName(name)}
                </p>
                <p
                  className={cx(
                    "text-4xl leading-tight font-semibold tracking-[-0.03em] tabular-nums sm:text-5xl",
                    own && "text-signal-ink"
                  )}
                >
                  {photos}
                </p>
                <p className="text-[0.8125rem] leading-snug text-muted tabular-nums">
                  {photos === 1 ? "photo" : "photos"} of {photoKb(screen, name, layout)} KB
                </p>
              </div>
              <Prints count={photos} columns={columns} own={own} />
            </li>
          );
        })}
      </ul>
    </Figure>
  );
}

/** `count` prints in rows of `columns`, in a box with room for `columns` rows. */
function Prints({ count, columns, own }: { count: number; columns: number; own: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cx("grid w-full gap-px bg-well", !own && "grayscale")}
      style={{
        aspectRatio: photo.width / photo.height,
        gridTemplate: `repeat(${columns}, minmax(0, 1fr)) / repeat(${columns}, minmax(0, 1fr))`,
      }}
    >
      {Array.from({ length: count }, (_, index) => (
        <span
          key={index}
          className="bg-line-strong bg-cover bg-center"
          style={{ backgroundImage: print }}
        />
      ))}
    </span>
  );
}
