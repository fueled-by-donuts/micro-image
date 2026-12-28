import cx from "classnames";
import React from "react";
import Figure, { Steady } from "../components/figure.component";
import { keepName } from "../components/prose.component";
import { layouts, rivals, screens, strategies } from "./benchmark";

type Layout = (typeof layouts)[number];
type Strategy = (typeof strategies)[number];

const photos: ReadonlyArray<{ value: Layout; label: string }> = [
  { value: "Full width", label: "full-width photo" },
  { value: "768px column", label: "photo in an article" },
  { value: "Grid cell", label: "photo in a grid" },
  { value: "240px thumbnail", label: "240px thumbnail" },
];
const devices = screens.map(({ name }) => ({ value: name, label: name.toLowerCase() }));
/** How the sentence says a tool's name. */
const inWords = (name: Strategy) =>
  name === "Plain img" ? "a plain img" : name.replace(", AVIF", " with AVIF");

const downloads = (own: number, other: number) =>
  keepName(`micro-image downloads ${own}\u00a0KB, and the other downloads ${other}\u00a0KB.`);

/** The benchmark as one sentence, in which the reader changes the words. */
export default function SentenceFigure() {
  const [layout, setLayout] = React.useState<Layout>("768px column");
  const [screenName, setScreenName] = React.useState("Laptop");
  const [rival, setRival] = React.useState<Strategy>("next/image");

  const screen = screens.find(({ name }) => name === screenName)!;
  const measured = (name: Strategy) => {
    const row = strategies.indexOf(name);
    const column = layouts.indexOf(layout);
    return { ms: screen.ms[row][column], kb: screen.kb[row][column] };
  };
  const mine = measured("micro-image");
  const theirs = measured(rival);
  const slowest = Math.max(mine.ms, theirs.ms);

  return (
    <Figure
      id="sentence"
      title="G. Change the underlined words"
      caption="The time is from the page request until the photo has downloaded."
    >
      <div className="px-4 py-8 text-2xl leading-[1.55] max-[23.4rem]:text-lg font-semibold tracking-[-0.02em] sm:px-8 sm:pt-12 sm:text-4xl sm:leading-[1.5]">
        <Steady
          longest={
            <>
              A <Blank>photo in an article</Blank> on a <Blank>desktop</Blank> loads in{" "}
              <span className="whitespace-nowrap">1,000 ms</span> with {keepName("micro-image")},
              and in <span className="whitespace-nowrap">1,000 ms</span> with{" "}
              <Blank>next/image with AVIF</Blank>.
            </>
          }
        >
          A <Word label="Photo" options={photos} value={layout} onChange={setLayout} /> on a{" "}
          <Word label="Screen" options={devices} value={screenName} onChange={setScreenName} />{" "}
          loads in{" "}
          <strong className="font-semibold whitespace-nowrap text-signal-ink tabular-nums">
            {mine.ms} ms
          </strong>{" "}
          with {keepName("micro-image")}, and in{" "}
          <span className="whitespace-nowrap tabular-nums">{theirs.ms} ms</span> with{" "}
          <Word
            label="Compared with"
            options={rivals.map((name) => ({ value: name, label: inWords(name) }))}
            value={rival}
            onChange={setRival}
          />
          .
        </Steady>
      </div>
      <div aria-hidden="true" className="flex flex-col gap-1.5 px-4 sm:px-8">
        <Bar share={mine.ms / slowest} own />
        <Bar share={theirs.ms / slowest} />
      </div>
      <p className="px-4 pt-5 pb-6 text-[1.0625rem] text-muted tabular-nums sm:px-8 sm:pb-8">
        <Steady longest={downloads(1000, 1000)}>{downloads(mine.kb, theirs.kb)}</Steady>
      </p>
    </Figure>
  );
}

const Bar = ({ share, own = false }: { share: number; own?: boolean }) => (
  <div
    className={cx(
      "h-8 transition-[width] duration-300 ease-out motion-reduce:transition-none sm:h-10",
      own ? "bg-signal" : "bg-line-strong"
    )}
    style={{ width: `${(share * 100).toFixed(2)}%` }}
  />
);

/** What a word that can change looks like. */
const Blank = ({ children }: { children: string }) => (
  <span aria-hidden="true" className="inline-block">
    <span className="underline decoration-signal decoration-2 underline-offset-[0.18em]">
      {keepName(children)}
    </span>
    <svg
      viewBox="0 0 18 18"
      className="ml-0.5 inline-block size-[0.6em] fill-none stroke-muted"
      strokeWidth="2.5"
    >
      <path d="m3 6 6 6 6-6" />
    </svg>
  </span>
);

/** A word in the sentence that opens the browser's own menu. */
function Word<Value extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: ReadonlyArray<{ value: Value; label: string }>;
  value: Value;
  onChange: (value: Value) => void;
}) {
  return (
    <span className="relative inline-block rounded-sm outline-offset-2 outline-ink has-[:focus-visible]:outline-2">
      <Blank>{options.find((option) => option.value === value)!.label}</Blank>
      {/* invisible and on top of the word, so the word is only as wide as itself */}
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value as Value)}
        className="absolute inset-0 size-full cursor-pointer appearance-none text-base opacity-0"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </span>
  );
}
