import React from "react";
import { Segmented } from "../components/controls.component";
import Figure, { Steady } from "../components/figure.component";
import { keepName } from "../components/prose.component";
import { layouts, screens, strategies } from "./benchmark";
import { photo, print } from "./ladder";

type Layout = (typeof layouts)[number];
type Strategy = (typeof strategies)[number];

/** Whose downloads the sheets are. */
const rivals: ReadonlyArray<{ value: Strategy; label: string; downloads: string }> = [
  {
    value: "next/image, WebP",
    label: "next/image",
    downloads: `next/image downloads with sizes="100vw"`,
  },
  {
    value: "next/image, AVIF",
    label: "next/image, AVIF",
    downloads: `next/image downloads as AVIF, with sizes="100vw"`,
  },
  {
    value: "Plain img with sizes",
    label: "Plain img with sizes",
    downloads: "a plain img downloads when you write its sizes for each layout",
  },
  { value: "@unpic/react", label: "@unpic/react", downloads: "@unpic/react downloads" },
];

const Key = ({ downloads }: { downloads: string }) =>
  keepName(
    `The print in color is what micro-image downloads. The whole sheet is what ${downloads}.`
  );

/** The benchmark's kilobytes: one download by a rival, cut into prints the size of micro-image's. */
export default function ContactSheetFigure() {
  const [strategy, setStrategy] = React.useState<Strategy>("next/image, WebP");
  const rival = rivals.find(({ value }) => value === strategy)!;

  return (
    <Figure
      id="size"
      title="A. How many micro-image downloads fit in one of theirs"
      controls={
        <Segmented
          label="Compared with"
          labelHidden
          paired
          options={rivals}
          value={strategy}
          onChange={setStrategy}
        />
      }
      caption="Kilobytes downloaded for the first, eager image, from the same source photo everywhere. A print's area is its bytes, and all twelve sheets are at one scale. On the laptop at full width, part of micro-image's saving is a smaller image: 1900px wide, where the screen can show 2560px."
    >
      <div className="border-b border-line px-4 py-3 text-sm text-pretty text-muted sm:px-5">
        <Steady longest={<Key downloads={rivals[2].downloads} />}>
          <Key downloads={rival.downloads} />
        </Steady>
      </div>
      <div
        aria-hidden="true"
        className="grid grid-cols-[7rem_repeat(4,minmax(0,1fr))] gap-x-4 border-b border-line px-5 py-3 text-sm font-semibold max-sm:hidden"
      >
        <span />
        {layouts.map((layout) => (
          <LayoutName key={layout} layout={layout} />
        ))}
      </div>
      {screens.map((screen) => (
        <section
          key={screen.name}
          className="grid gap-x-4 gap-y-4 border-line px-4 py-5 not-last:border-b sm:grid-cols-[7rem_1fr] sm:px-5"
        >
          <div className="max-sm:flex max-sm:items-baseline max-sm:gap-3 sm:self-end">
            <p className="font-semibold">{screen.name}</p>
            <p className="spec text-muted">
              {screen.width}×{screen.height} at {screen.density}×
            </p>
          </div>
          <ul aria-label={screen.name} className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">
            {layouts.map((layout, column) => {
              const kb = (name: Strategy) => screen.kb[strategies.indexOf(name)][column];
              return (
                <Cell
                  key={layout}
                  layout={layout}
                  own={kb("micro-image")}
                  other={kb(strategy)}
                  most={Math.max(...rivals.map(({ value }) => kb(value)))}
                />
              );
            })}
          </ul>
        </section>
      ))}
    </Figure>
  );
}

function Cell({
  layout,
  own,
  other,
  most,
}: {
  layout: Layout;
  own: number;
  other: number;
  most: number;
}) {
  const times = other / own;
  return (
    <li className="@container flex flex-col justify-end">
      <Sheet own={own} other={other} most={most} />
      <span className="mt-2 text-[0.8125rem] sm:sr-only">
        <LayoutName layout={layout} />
      </span>
      <span className="text-xl leading-tight font-semibold tracking-[-0.02em] tabular-nums sm:mt-2">
        {times < 9.95 ? Number(times.toFixed(1)) : Math.round(times)}×
      </span>
      <span className="text-[0.8125rem] leading-snug text-muted tabular-nums">
        {own} KB, not {other}
      </span>
    </li>
  );
}

const aspect = photo.width / photo.height;
/** The widest a sheet gets. A print of 1 KB has an area of 1. */
const sheetWidth = 34;

/** `other` kilobytes as a sheet of prints of `own`. It holds the room for one of `most`. */
function Sheet({ own, other, most }: { own: number; other: number; most: number }) {
  const height = Math.sqrt(own / aspect);
  const width = height * aspect;
  const columns = Math.floor(sheetWidth / width);
  const rows = Math.ceil(most / own / columns);
  const size = (length: number) => `calc(${(length / sheetWidth).toFixed(5)} * 100cqw)`;

  // Full rows from the bottom up, then the row that is only part of one. The gap after a
  // sheet's last print is cut off, or a dense screen shows a sliver of the next one.
  const prints = other / own;
  const full = Math.floor(prints / columns);
  const rest = prints / columns - full;
  const end = "calc(100% - 1px)";
  const top = (row: number) => (row > 0 ? `${(1 - row / rows) * 100}%` : end);
  const partTop = top(full + 1);
  const partEnd = Number.isInteger(prints) ? `calc(${rest * 100}% - 1px)` : `${rest * 100}%`;

  return (
    <span
      aria-hidden="true"
      className="relative block"
      style={{ width: size(columns * width), height: size(rows * height) }}
    >
      <span
        className="absolute inset-0 bg-line-strong grayscale transition-[clip-path] duration-200 ease-out"
        style={{
          clipPath: `polygon(0 ${partTop}, ${partEnd} ${partTop}, ${partEnd} ${top(full)}, ${end} ${top(full)}, ${end} ${end}, 0 ${end})`,
          backgroundImage: `linear-gradient(to right, transparent calc(100% - 1px), var(--panel) 0), linear-gradient(to bottom, transparent calc(100% - 1px), var(--panel) 0), ${print}`,
          backgroundSize: `${size(width)} ${size(height)}`,
          backgroundPosition: "0 100%",
        }}
      />
      <span
        className="absolute bottom-px left-0 bg-signal bg-cover outline-2 -outline-offset-2 outline-signal"
        style={{
          width: size(width),
          height: `calc(${size(height)} - 1px)`,
          backgroundImage: print,
        }}
      />
    </span>
  );
}

/** Where each layout puts the photo on a 1280×800 page: x, y, width. */
const boxes: Record<Layout, readonly [number, number, number]> = {
  "Full width": [0, 0, 1280],
  "768px column": [256, 0, 768],
  "Grid cell": [16, 0, 616],
  "240px thumbnail": [0, 0, 240],
};

export function LayoutName({ layout }: { layout: Layout }) {
  const [x, y, width] = boxes[layout];
  return (
    <span className="flex items-center gap-2">
      <svg
        viewBox="-40 -40 1360 880"
        className="h-[15px] w-[23px] shrink-0 overflow-visible"
        aria-hidden="true"
      >
        <rect width="1280" height="800" className="fill-none stroke-line-strong" strokeWidth="70" />
        <rect
          x={x}
          y={y}
          width={width}
          height={Math.min(800, width / aspect)}
          className="fill-muted"
        />
      </svg>
      {layout}
    </span>
  );
}
