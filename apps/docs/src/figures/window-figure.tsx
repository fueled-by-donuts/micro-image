import cx from "classnames";
import React from "react";
import Image from "@micro-image/image";
import { Segmented } from "../components/controls.component";
import Figure, { Dimension, Readout } from "../components/figure.component";
import { keepName } from "../components/prose.component";
import ResizeHandle from "../components/resize-handle.component";
import Scroll from "../components/scroll.component";
import { formatBytes, photo, pickWidth, variantBytes } from "./ladder";
import { boxWidthAt, narrowest, rangeAt, ranges, widest } from "./shop-layout";
import { useElementWidth } from "./use-screen";

const densities = [
  { value: 1, label: "1×" },
  { value: 2, label: "2×" },
  { value: 3, label: "3×" },
];

/**
 * A page in a window the reader resizes. The page is laid out by CSS at its full
 * size and scaled down to fit, and the chart under it shares the window's x axis,
 * so the edge being dragged is also the chart's cursor.
 */
export default function WindowFigure() {
  const canvas = React.useRef<HTMLDivElement>(null);
  const scale = useElementWidth(canvas) / widest;
  const [windowWidth, setWindowWidth] = React.useState(1180);
  const [density, setDensity] = React.useState(2);

  const boxWidth = boxWidthAt(windowWidth);
  const picked = pickWidth(boxWidth * density);
  const viewportPick = pickWidth(windowWidth * density);

  return (
    <Figure
      title="Drag the window's edge"
      controls={
        <Segmented
          label="Screen density"
          options={densities}
          value={density}
          onChange={setDensity}
        />
      }
      caption="The files are AVIF, cut from the docs photo by the live proxy."
    >
      <div className="bg-well">
        <div className="dotted px-4 pt-4 pb-5 sm:px-8 sm:pt-5">
          <div ref={canvas} className="relative">
            <div className="relative" style={{ width: `${(windowWidth / widest) * 100}%` }}>
              <Dimension tone="muted" className="bg-well">
                window, {windowWidth} px
              </Dimension>
              <div className="relative mt-1.5 h-60 border border-line-strong bg-paper sm:h-[22.5rem]">
                <div className="absolute inset-0 overflow-hidden">
                  <Page width={windowWidth} scale={scale} />
                </div>
                <ResizeHandle
                  label="Width of the window"
                  value={windowWidth}
                  min={narrowest}
                  max={widest}
                  scale={scale}
                  onChange={setWindowWidth}
                />
              </div>
            </div>
          </div>
        </div>
        <div className="px-4 pb-4 sm:px-8">
          <WidthChart windowWidth={windowWidth} scale={scale} />
        </div>
      </div>

      <dl className="grid grid-cols-2 border-t border-line sm:grid-cols-4 [&>*]:border-line [&>*:nth-child(even)]:border-l max-sm:[&>*:nth-child(n+3)]:border-t sm:[&>*:nth-child(3)]:border-l">
        <Readout label="The window" value={`${windowWidth} px`} note={`${density}× screen`} />
        <Readout
          label="The photo's box"
          value={`${Math.round(boxWidth)} px`}
          note={
            <>
              so {Math.round(boxWidth * density)} pixels
              {/* on a phone a fourth digit would wrap the line, and move the page */}
              <span className="max-sm:hidden"> across</span>
            </>
          }
        />
        <Readout
          mark="signal"
          label="Sized to the box"
          value={formatBytes(variantBytes(picked, "avif"))}
          note={`the ${picked}px file`}
        />
        <Readout
          mark="hatch"
          label="Sized to the window"
          value={formatBytes(variantBytes(viewportPick, "avif"))}
          note={`the ${viewportPick}px file`}
        />
      </dl>

      <div className="grid border-t border-line lg:grid-cols-[1.6fr_1fr]">
        <SizesPanel title="What you write by hand for this layout">
          sizes="
          {ranges.map((range, index) => (
            <React.Fragment key={range.from}>
              {index > 0 && "\n       "}
              <span
                className={cx(
                  "transition-colors duration-150",
                  range === rangeAt(windowWidth) ? "bg-signal-soft text-ink" : "text-muted"
                )}
              >
                {range.sizes}
              </span>
              {index < ranges.length - 1 && ","}
            </React.Fragment>
          ))}
          "
        </SizesPanel>
        <SizesPanel
          title="What micro-image writes for any layout"
          className="border-line max-lg:border-t lg:border-l"
        >
          sizes="<span className="bg-signal-soft text-ink">auto</span>, 100vw"
        </SizesPanel>
      </div>
    </Figure>
  );
}

function SizesPanel({
  title,
  className,
  children,
}: React.PropsWithChildren<{ title: string; className?: string }>) {
  return (
    <div className={cx("min-w-0 px-4 py-4 sm:px-5", className)}>
      <p className="mb-2.5 text-[0.8125rem] text-muted">{keepName(title)}</p>
      <Scroll as="pre" className="text-xs leading-6 font-stretch-[78%] text-muted">
        {children}
      </Scroll>
    </div>
  );
}

/** Text as a bar: at this scale it could not be read. */
const Bar = ({ className }: { className: string }) => (
  <div className={cx("h-3 rounded-full bg-line", className)} />
);

/** The page in the window. Its media queries are container queries, so its own width drives it. */
function Page({ width, scale }: { width: number; scale: number }) {
  return (
    <div
      aria-hidden="true"
      className="@container origin-top-left"
      style={{ width, transform: `scale(${scale})` }}
    >
      <div className="flex h-16 items-center gap-6 border-b-2 border-line px-4 @min-[640px]:px-6 @min-[1024px]:px-8">
        <Bar className="mr-auto w-28 bg-line-strong" />
        <Bar className="w-14" />
        <Bar className="w-14" />
        <Bar className="hidden w-14 @min-[640px]:block" />
      </div>
      <div className="p-4 @min-[640px]:p-6 @min-[1024px]:flex @min-[1024px]:gap-8 @min-[1024px]:p-8">
        <div className="hidden w-60 shrink-0 flex-col gap-6 pt-2 @min-[1024px]:flex">
          {["w-40", "w-28", "w-44", "w-32", "w-36", "w-24"].map((bar) => (
            <Bar key={bar} className={bar} />
          ))}
        </div>
        <div className="grid grow gap-4 @min-[640px]:grid-cols-2 @min-[1024px]:grid-cols-3 @min-[1024px]:gap-6">
          {/* enough to fill the window at every width */}
          {Array.from({ length: 12 }, (_, index) => (
            <div key={index}>
              {index === 0 ? (
                <div className="outline-6 outline-signal">
                  <Image
                    src={photo.src}
                    width={4}
                    height={3}
                    alt=""
                    objectFit="cover"
                    sizes="300px"
                  />
                </div>
              ) : (
                <div className="aspect-[4/3] bg-line/60" />
              )}
              <Bar className="mt-5 w-3/4 bg-line-strong" />
              <Bar className="mt-3 mb-4 w-1/2" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** How wide the photo is at every window width, against how wide `100vw` says it is. */
function WidthChart({ windowWidth, scale }: { windowWidth: number; scale: number }) {
  const patternId = React.useId();
  const height = 190;
  const x = (width: number) => width * scale;
  const y = (width: number) => height - (width / widest) * height;

  // each range as its two ends, narrowest first
  const segments = [...ranges].reverse().map((range, index, ordered) => {
    const to = ordered[index + 1]?.from ?? widest;
    return [
      [range.from, range.boxWidth(range.from)],
      [to, range.boxWidth(to)],
    ];
  });
  const point = ([width, box]: number[]) => `${x(width)} ${y(box)}`;
  const boxLine = segments.map(([from, to]) => `M${point(from)}L${point(to)}`).join("");
  const wasted = `M${segments.flat().map(point).join("L")}L${x(widest)} ${y(widest)}L${x(narrowest)} ${y(narrowest)}Z`;

  return (
    <div className="relative h-[212px]">
      {scale > 0 && (
        <svg
          width={x(widest)}
          height={height + 22}
          className="absolute inset-0 overflow-visible"
          aria-hidden="true"
        >
          <pattern
            id={patternId}
            width="7"
            height="7"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(-45)"
          >
            <path d="M0 0h7" stroke="var(--hatch)" strokeWidth="1.4" />
          </pattern>
          <path d={wasted} fill={`url(#${patternId})`} />
          <path d={`M0 ${height}H${x(widest)}`} stroke="var(--line-strong)" />

          <path
            d={`M${x(narrowest)} ${y(narrowest)}L${x(widest)} ${y(widest)}`}
            stroke="var(--muted)"
            strokeWidth="1.5"
          />
          <path d={boxLine} stroke="var(--signal)" strokeWidth="2.5" fill="none" />

          {[narrowest, 640, 1024, widest].map((width) => (
            <React.Fragment key={width}>
              <path d={`M${x(width)} ${height}v5`} stroke="var(--line-strong)" />
              <text
                x={x(width)}
                y={height + 18}
                textAnchor={width === widest ? "end" : "middle"}
                className="spec fill-muted"
              >
                {width}
              </text>
            </React.Fragment>
          ))}

          <path
            d={`M${x(windowWidth)} -20V${height}`}
            stroke="var(--signal)"
            strokeDasharray="3 3"
          />
          <circle
            cx={x(windowWidth)}
            cy={y(windowWidth)}
            r="5"
            fill="var(--muted)"
            stroke="var(--well)"
            strokeWidth="2"
          />
          <circle
            cx={x(windowWidth)}
            cy={y(boxWidthAt(windowWidth))}
            r="5"
            fill="var(--signal)"
            stroke="var(--well)"
            strokeWidth="2"
          />
        </svg>
      )}
      <p className="sr-only">
        A chart of two widths against the window's. The photo's box stays between 213 and 607
        pixels, and 100vw grows with the window up to 1440.
      </p>
      {/* named where the two lines begin */}
      <p
        className="spec absolute text-right"
        style={{ right: `${100 - (narrowest / widest) * 100}%`, top: y(narrowest) - 18 }}
      >
        <span className="block pr-2">
          <span className="max-sm:hidden">what </span>100vw
          <span className="max-sm:hidden"> says</span>
        </span>
        <span className="mt-1 block pr-2 text-signal-ink">
          <span className="max-sm:hidden">the photo's</span> box
        </span>
      </p>
    </div>
  );
}
