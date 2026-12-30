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
  photoKb,
  screens,
  type layouts,
} from "./benchmark";
import { photo, print } from "./ladder";

/** The page has this many photos on either screen. */
const photos = 24;

/** The page on each screen, in the screen's own CSS px. */
const pages: Record<string, { layout: (typeof layouts)[number]; columns: number; gap: number }> = {
  Laptop: { layout: "Grid cell", columns: 2, gap: 16 },
  Phone: { layout: "Full width", columns: 1, gap: 0 },
};
/** The heading above the photos, and the line of text under each one. */
const heading = 120;
const text = 70;

const aspect = photo.width / photo.height;

/** A page the reader scrolls, and what each component has downloaded by then. */
export default function ScrollFigure() {
  const [screenName, setScreenName] = React.useState("Laptop");
  /** In percent of the way down. */
  const [scrolled, setScrolled] = React.useState(40);
  const screen = screens.find(({ name }) => name === screenName)!;
  const { layout, columns, gap } = pages[screenName];

  const photoWidth = (screen.width - gap * (columns + 1)) / columns;
  const row = photoWidth / aspect + text;
  const rows = photos / columns;
  const scrollTop = (scrolled / 100) * (heading + rows * row - screen.height);
  const rowsSeen = Math.min(rows, Math.ceil((scrollTop + screen.height - heading) / row));
  const seen = rowsSeen * columns;

  const downloaded = (name: (typeof components)[number], count: number) =>
    count * photoKb(screen, name, layout) + javascript[name];
  const most = Math.max(...components.map((name) => downloaded(name, photos)));
  const length = (px: number) => `${((px / screen.width) * 100).toFixed(3)}cqw`;

  return (
    <Figure
      id="scroll"
      title="N. Scroll a page and watch the downloads add up"
      controls={
        <Segmented
          label="Screen"
          labelHidden
          options={Object.keys(pages).map((name) => ({ value: name, label: name }))}
          value={screenName}
          onChange={setScreenName}
        />
      }
      caption={`A photo counts as soon as part of it is on the screen. Real browsers start a little earlier. Each total includes the component's JavaScript, after gzip. ${componentsNote}`}
    >
      <div className="grid gap-x-8 gap-y-6 px-4 py-5 sm:px-5 md:grid-cols-[1fr_1fr] md:items-center">
        {/* as tall on either screen, so a pick moves nothing */}
        <div
          aria-hidden="true"
          className="flex h-60 items-center justify-center bg-well p-4 sm:h-80"
        >
          <div
            className="@container relative max-h-full max-w-full overflow-hidden rounded-md border-2 border-line-strong bg-paper"
            style={{
              aspectRatio: screen.width / screen.height,
              ...(screen.width > screen.height ? { width: "100%" } : { height: "100%" }),
            }}
          >
            <div
              className="absolute inset-x-0 top-0"
              style={{ transform: `translateY(-${length(scrollTop)})` }}
            >
              <div className="flex items-center" style={{ height: length(heading) }}>
                <span className="ml-[4%] h-[35%] w-2/5 rounded-full bg-ink" />
              </div>
              <div
                className="grid"
                style={{
                  gridTemplateColumns: `repeat(${columns}, 1fr)`,
                  columnGap: length(gap),
                  paddingInline: length(gap),
                }}
              >
                {Array.from({ length: photos }, (_, index) => (
                  <span key={index} className="block" style={{ height: length(row) }}>
                    <span
                      className="block bg-line-strong bg-cover"
                      style={{ height: length(photoWidth / aspect), backgroundImage: print }}
                    />
                    <span
                      className="block w-1/2 rounded-full bg-line-strong"
                      style={{ height: length(16), margin: `${length(18)} 4%` }}
                    />
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div>
          <p className="text-sm text-muted tabular-nums">
            {seen} of {photos} photos downloaded
          </p>
          <dl className="mt-4 flex flex-col gap-5">
            {components.map((name) => {
              const own = name === "micro-image";
              const kb = downloaded(name, seen);
              return (
                <div key={name}>
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className={cx("text-sm", own ? "font-semibold" : "text-muted")}>
                      {keepName(name)}
                    </dt>
                    <dd
                      className={cx(
                        "text-2xl leading-tight font-semibold tracking-[-0.02em] tabular-nums sm:text-3xl",
                        own && "text-signal-ink"
                      )}
                    >
                      {formatKb(kb)}
                    </dd>
                  </div>
                  <span aria-hidden="true" className="mt-1.5 block h-5 bg-well">
                    <span
                      className={cx("block h-full", own ? "bg-signal" : "bg-line-strong")}
                      style={{ width: `${((kb / most) * 100).toFixed(2)}%` }}
                    />
                  </span>
                </div>
              );
            })}
          </dl>
        </div>
      </div>
      <Slider
        label="Scroll the page"
        value={scrolled}
        min={0}
        max={100}
        onChange={setScrolled}
        format={(value) => `${value}%`}
        className="border-t border-line px-4 pt-3 pb-1 sm:px-5"
      />
    </Figure>
  );
}
