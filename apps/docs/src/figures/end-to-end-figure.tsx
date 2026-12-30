import cx from "classnames";
import React from "react";
import { Segmented } from "../components/controls.component";
import Figure from "../components/figure.component";
import { keepName } from "../components/prose.component";
import {
  components,
  componentsNote,
  formatKb,
  javascript,
  photoKb,
  screens,
  type layouts,
  type Screen,
} from "./benchmark";
import { printAt } from "./ladder";

type Component = (typeof components)[number];

/** What is on the page, from the top down. */
const photos: Array<{ part: string; layout: (typeof layouts)[number]; count: number }> = [
  { part: "Header", layout: "Full width", count: 1 },
  { part: "Article", layout: "768px column", count: 1 },
  { part: "Grid", layout: "Grid cell", count: 4 },
  { part: "Thumbnails", layout: "240px thumbnail", count: 6 },
];

const everything = "Whole page";
const script = "JavaScript";
const choices = [everything, ...photos.map(({ part }) => part), script];

interface Piece {
  part: string;
  kb: number;
}

/** Every download of the page, in order. */
function downloads(screen: Screen, name: Component): Piece[] {
  const pieces = photos.flatMap(({ part, layout, count }) =>
    Array.from({ length: count }, () => ({ part, kb: photoKb(screen, name, layout) }))
  );
  return [...pieces, { part: script, kb: javascript[name] }];
}

const sum = (pieces: Piece[]) => pieces.reduce((total, { kb }) => total + kb, 0);

/** One page's downloads in a row, each as long as its file is large. */
export default function EndToEndFigure() {
  const [screenName, setScreenName] = React.useState("Laptop");
  const [picked, setPicked] = React.useState(everything);
  const screen = screens.find(({ name }) => name === screenName)!;
  const longest = Math.max(...components.map((name) => sum(downloads(screen, name))));

  return (
    <Figure
      id="end-to-end"
      title="M. One page's downloads, laid end to end"
      controls={
        <Segmented
          label="Screen"
          labelHidden
          options={screens.map(({ name }) => ({ value: name, label: name }))}
          value={screenName}
          onChange={setScreenName}
        />
      }
      caption={`A longer strip means more data. The page has one photo as wide as the window, one in the article, four in a grid and six thumbnails. JavaScript is what the component adds, after gzip. ${componentsNote}`}
    >
      <div className="border-b border-line px-4 py-3 sm:px-5">
        <Segmented
          label="Show"
          paired
          options={choices.map((name) => ({ value: name, label: name }))}
          value={picked}
          onChange={setPicked}
        />
      </div>
      <ul className="flex flex-col gap-6 px-4 py-5 sm:px-5 sm:py-6">
        {components.map((name) => {
          const own = name === "micro-image";
          const pieces = downloads(screen, name);
          const shown = pieces.filter(({ part }) => picked === everything || part === picked);
          return (
            <li key={name}>
              <p className="flex items-baseline justify-between gap-4">
                <span className={cx("text-sm", own ? "font-semibold" : "text-muted")}>
                  {keepName(name)}
                </span>
                <span
                  className={cx(
                    "text-2xl leading-tight font-semibold tracking-[-0.02em] tabular-nums sm:text-3xl",
                    own && "text-signal-ink"
                  )}
                >
                  {formatKb(sum(shown))}
                </span>
              </p>
              <span aria-hidden="true" className="mt-2 flex h-16 sm:h-24">
                {pieces.map(({ part, kb }, index) => (
                  <span
                    key={index}
                    className={cx(
                      "h-full shrink-0 border-r border-panel bg-cover bg-center transition-opacity duration-150",
                      part === script ? (own ? "bg-signal" : "bg-muted") : "bg-line-strong",
                      !own && "grayscale",
                      picked !== everything && part !== picked && "opacity-15"
                    )}
                    style={{
                      width: `${((kb / longest) * 100).toFixed(3)}%`,
                      ...(part !== script && { backgroundImage: printAt(600) }),
                    }}
                  />
                ))}
              </span>
            </li>
          );
        })}
      </ul>
    </Figure>
  );
}
