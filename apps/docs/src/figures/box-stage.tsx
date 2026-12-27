import cx from "classnames";
import React from "react";
import Image from "@micro-image/image";
import { Dimension, Readout } from "../components/figure.component";
import ResizeHandle from "../components/resize-handle.component";
import { widthOf } from "./download";
import { formatBytes, ladder, photo, pickWidth, variantBytes, type Format } from "./ladder";
import LadderChart from "./ladder-chart";
import { useImageLoad } from "./use-image-load";
import { useElementWidth, useScreen, useServedFormat } from "./use-screen";

const smallestBox = 120;

/** The photo's shape. Any wider than this and the crop loses the rocks. */
const ratio = 2.15;

/** The photo's width, written under it, in px. */
const captionHeight = 28;
/** How close the photo comes to the note before the note goes, in px. */
const noteGap = 12;

/**
 * The real `<Image>`, on the real proxy, in a box the reader resizes. The striped
 * band is as wide as the reader's window, so the stripes are to scale: they are
 * the pixels `sizes="100vw"` would download for this photo and never show.
 */
export default function BoxStage() {
  const canvas = React.useRef<HTMLDivElement>(null);
  const canvasWidth = useElementWidth(canvas);
  const screen = useScreen();
  const format = useServedFormat();

  // a share of the canvas, so the server's HTML has the box at the right size
  const [share, setShare] = React.useState(0.46);
  const [touched, setTouched] = React.useState(false);
  // CSS stops the box there too, when the window gets narrower
  const boxWidth = canvasWidth && Math.max(smallestBox, Math.round(canvasWidth * share));

  /** Widths read off the photo itself, in the order they arrived. */
  const [downloads, setDownloads] = React.useState<number[]>([]);
  const [failed, setFailed] = React.useState(false);
  const picked = downloads.at(-1);
  useImageLoad(canvas, (image, loaded) => {
    setFailed(!loaded);
    const width = loaded ? widthOf(image.currentSrc) : undefined;
    if (width) setDownloads((all) => (all.includes(width) ? all : [...all, width]));
  });

  const viewportPick = screen.width ? pickWidth(screen.width * screen.density) : undefined;

  // a wide photo reaches the note, and would cut its text in half
  const box = React.useRef<HTMLDivElement>(null);
  const note = React.useRef<HTMLParagraphElement>(null);
  const [reached, setReached] = React.useState(false);
  React.useLayoutEffect(() => {
    if (!box.current || !note.current) return;
    const { right, bottom } = box.current.getBoundingClientRect();
    const { left, top } = note.current.getBoundingClientRect();
    setReached(right + noteGap > left && bottom + captionHeight + noteGap > top);
  }, [boxWidth, screen.width]);

  return (
    <div className="border-y border-line bg-panel">
      <div className="py-2">
        <Dimension tone="muted">
          your window{screen.width > 0 && <>, {screen.width} px</>}
        </Dimension>
      </div>

      <div className="hatch border-t border-line">
        <div className="relative mx-auto flow-root max-w-[88rem] px-5 sm:px-8">
          <p
            ref={note}
            className={cx(
              "absolute right-5 bottom-5 hidden max-w-[30ch] bg-panel px-4 py-3 text-sm leading-snug text-muted transition-opacity duration-150 sm:right-8 md:block",
              reached && "opacity-0"
            )}
          >
            The striped area is what <SizesCode /> downloads and never shows, drawn to scale.
          </p>
          {/* as tall as the photo at its widest, so resizing it never moves the page */}
          <div ref={canvas} className="relative mb-7 max-w-[70rem]" style={{ aspectRatio: ratio }}>
            <div
              ref={box}
              className="relative"
              style={{ width: `${share * 100}%`, minWidth: smallestBox }}
            >
              <Image
                _micro={{
                  src: photo.src,
                  width: photo.width,
                  height: photo.height,
                  placeholder: photo.placeholder,
                }}
                width={ratio}
                height={1}
                alt="Sandstone towers in a desert at sunset"
                objectFit="cover"
                loading="eager"
              />
              <div className="absolute inset-x-0 top-full bg-panel py-1.5">
                <Dimension tone="signal">
                  {boxWidth > 0 ? `the photo, ${boxWidth} px` : "the photo"}
                </Dimension>
              </div>
              <ResizeHandle
                label="Width of the photo"
                value={boxWidth}
                min={smallestBox}
                max={canvasWidth || smallestBox}
                onChange={(width) => {
                  setTouched(true);
                  setShare(width / canvasWidth);
                }}
              />
              {!touched && (
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 left-full ml-6 -translate-y-1/2 bg-panel px-3 py-1.5 text-sm font-medium whitespace-nowrap"
                >
                  Drag this edge
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-line">
        <dl className="mx-auto grid max-w-[88rem] grid-cols-2 lg:grid-cols-4 lg:px-3 [&>*:nth-child(even)]:border-l [&>*]:border-line max-lg:[&>*:nth-child(n+3)]:border-t max-lg:[&>*:nth-child(odd)]:pl-5 sm:max-lg:[&>*:nth-child(odd)]:pl-8 lg:[&>*:nth-child(3)]:border-l">
          <Readout
            label="The box"
            value={boxWidth > 0 ? `${boxWidth} px` : "…"}
            note={screen.width > 0 ? `in a ${screen.width} px window` : " "}
          />
          <Readout
            label="Your screen"
            value={screen.density > 0 ? `${formatDensity(screen.density)}×` : "…"}
            note={
              boxWidth > 0
                ? `so the box shows ${Math.round(boxWidth * screen.density)} pixels across`
                : " "
            }
          />
          <Readout
            mark="signal"
            label="micro-image downloaded"
            value={picked ? formatBytes(variantBytes(picked, format)) : failed ? "Nothing" : "…"}
            note={
              picked
                ? `the ${picked}px file, ${Math.round(photo.bytes / variantBytes(picked, format))}× smaller than the original`
                : failed
                  ? "the photo did not load"
                  : " "
            }
          />
          <Readout
            mark="hatch"
            label={`sizes="100vw" downloads`}
            value={viewportPick ? formatBytes(variantBytes(viewportPick, format)) : "…"}
            note={picked && viewportPick ? viewportNote(viewportPick, picked, format) : " "}
          />
        </dl>
      </div>

      <div className="border-t border-line">
        <div className="mx-auto max-w-[88rem] px-5 pt-5 pb-5 sm:px-8">
          <p className="max-w-[64ch] text-sm leading-relaxed text-muted">
            These are the {ladder.length} files the proxy can send for this photo, from{" "}
            {formatBytes(variantBytes(ladder[0], format))} to{" "}
            {formatBytes(variantBytes(ladder.at(-1)!, format))}. If you make the photo wider, the
            browser downloads a wider file. If you make it narrower, the browser keeps the file it
            has.
          </p>
          <LadderChart
            format={format}
            picked={picked}
            earlier={downloads.slice(0, -1)}
            viewportPick={viewportPick}
          />
        </div>
      </div>
    </div>
  );
}

/** How the file `sizes="100vw"` picks compares with the one that is here. */
function viewportNote(viewportPick: number, picked: number, format: Format): string {
  if (viewportPick > picked) {
    const extraBytes = variantBytes(viewportPick, format) - variantBytes(picked, format);
    return `the ${viewportPick}px file, ${formatBytes(extraBytes)} this box can't show`;
  }
  // the reader made the window narrower after the photo loaded
  if (viewportPick < picked) return `the ${viewportPick}px file, narrower than the one you have`;
  return picked === ladder.at(-1)
    ? "the same file, the widest there is"
    : "the same file: the box nearly fills the window";
}

const SizesCode = () => (
  <code className="text-[0.8125em] font-stretch-[80%] text-ink">sizes="100vw"</code>
);

const formatDensity = (density: number) => String(Math.round(density * 100) / 100);
