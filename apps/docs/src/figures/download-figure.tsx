import React from "react";
import { Button, Segmented, Slider } from "../components/controls.component";
import Figure from "../components/figure.component";
import { layouts, screens, strategies } from "./benchmark";
import { print } from "./ladder";
import { useClock } from "./use-clock";

type Layout = (typeof layouts)[number];

const tools = [
  "micro-image",
  "Plain img with sizes",
  "@unpic/react",
  "next/image, AVIF",
  "next/image, WebP",
] as const;

const sizesOf = (screenName: string, layout: Layout) => {
  const { kb } = screens.find(({ name }) => name === screenName)!;
  return tools.map((name) => kb[strategies.indexOf(name)][layouts.indexOf(layout)]);
};

/** Every download takes this long to play, whatever its size. */
const playMs = 5000;

/** The benchmark's kilobytes, as photos that fill up while they download. */
export default function DownloadFigure() {
  const [screenName, setScreenName] = React.useState("Laptop");
  const [layout, setLayout] = React.useState<Layout>("Grid cell");
  const sizes = sizesOf(screenName, layout);
  const largest = Math.max(...sizes);
  // the clock counts kilobytes here, and first rests where micro-image's photo is complete
  const clock = useClock(largest, playMs / largest, sizes[0]);
  const received = Math.round(clock.time);

  return (
    <Figure
      id="download"
      title="C. Download the same photo with five tools"
      controls={
        <Button tone="play" onClick={clock.play} disabled={clock.playing}>
          Start the Downloads
        </Button>
      }
      caption="All five download at the same speed, and each photo fills from the top as its file arrives."
    >
      <div className="flex flex-wrap gap-x-6 gap-y-3 border-b border-line px-4 py-3 sm:px-5">
        <Segmented
          label="Screen"
          options={screens.map(({ name }) => ({ value: name, label: name }))}
          value={screenName}
          onChange={(name) => {
            setScreenName(name);
            clock.moveTo(sizesOf(name, layout)[0]);
          }}
        />
        <Segmented
          label="Layout"
          paired
          options={layouts.map((name) => ({ value: name, label: name }))}
          value={layout}
          onChange={(name) => {
            setLayout(name);
            clock.moveTo(sizesOf(screenName, name)[0]);
          }}
        />
      </div>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 px-4 py-5 sm:grid-cols-3 sm:px-5 lg:grid-cols-5">
        {tools.map((name, index) => {
          const size = sizes[index];
          const own = index === 0;
          const share = Math.min(1, clock.time / size);
          return (
            <li key={name} className="text-sm">
              <span
                aria-hidden="true"
                className="block aspect-4/3 border border-line-strong bg-well"
              >
                <span
                  className={
                    own ? "block size-full bg-cover" : "block size-full bg-cover grayscale"
                  }
                  style={{
                    backgroundImage: print,
                    clipPath: `inset(0 0 ${((1 - share) * 100).toFixed(2)}% 0)`,
                  }}
                />
              </span>
              <span className={own ? "mt-2.5 block font-semibold" : "mt-2.5 block text-muted"}>
                {name}
              </span>
              <span className="block tabular-nums">
                {share === 1 ? `Done, ${size} KB` : `${received} of ${size} KB`}
              </span>
            </li>
          );
        })}
      </ul>
      <Slider
        label="Downloaded so far"
        value={received}
        min={0}
        max={largest}
        onChange={clock.moveTo}
        format={(kb) => `${kb} KB`}
        className="border-t border-line px-4 pt-3 pb-1 sm:px-5"
      />
    </Figure>
  );
}
