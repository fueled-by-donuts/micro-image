import cx from "classnames";
import React from "react";
import Image from "@micro-image/image";
import { Dimension, Readout } from "../components/figure.component";
import ResizeHandle from "../components/resize-handle.component";
import { widthOf } from "./download";
import { formatBytes, ladder, photo, pickWidth, variantBytes, type Format } from "./ladder";
import LadderChart from "./ladder-chart";
import { useImageLoad } from "./use-image-load";
import { progressOf, usePinned, valueAt } from "./use-pinned-scroll";
import { useElementWidth, useScreen, useServedFormat } from "./use-screen";

const smallestBox = 120;

/** The photo's shape. Any wider than this and the crop loses the rocks. */
const ratio = 2.15;

/** The photo's share of the canvas before the reader moves it. The classes below repeat it. */
const startShare = 0.46;
const pinnedStartShare = 0.3;

/** The photo's width, written under it, in px. */
const captionHeight = 28;
/** How close the photo comes to the note before the note goes, in px. */
const noteGap = 12;

/**
 * The real `<Image>`, on the real proxy, in a box the reader resizes. It is lazy, the
 * default, so the browser reads the box's width itself. Eager would put the window's
 * width in the server's HTML, and download what this figure says it saves. The striped
 * band is as wide as the reader's window, so the stripes are to scale: they are
 * the pixels `sizes="100vw"` would download for this photo and never show.
 */
export default function BoxStage() {
  const canvas = React.useRef<HTMLDivElement>(null);
  const canvasWidth = useElementWidth(canvas);
  const screen = useScreen();
  const format = useServedFormat();

  // a share of the canvas, so the server's HTML has the box at the right size
  const pinned = usePinned();
  const start = pinned ? pinnedStartShare : startShare;
  const [moved, setShare] = React.useState<number>();
  const share = moved ?? start;
  const [touched, setTouched] = React.useState(false);

  // scrolling through the track widens the photo, from where the reader last left the handle
  const track = React.useRef<HTMLDivElement>(null);
  const figure = React.useRef<HTMLDivElement>(null);
  const held = React.useRef<{ progress: number; value: number }>(undefined);
  React.useEffect(() => {
    if (!pinned) return;
    let last = 0;
    const follow = () => {
      if (!track.current || !figure.current) return;
      const progress = progressOf(track.current, figure.current);
      if (progress === last) return;
      last = progress;
      setShare(valueAt(progress, pinnedStartShare, held.current));
    };
    // the browser may have put the reader back in the middle of the track
    follow();
    window.addEventListener("scroll", follow, { passive: true });
    return () => {
      window.removeEventListener("scroll", follow);
      held.current = undefined;
      setShare(undefined);
    };
  }, [pinned]);

  // CSS stops the box there too, when the window gets narrower
  const boxWidth = canvasWidth && Math.max(smallestBox, Math.round(canvasWidth * share));

  /**
   * The file this box needs. It is worked out, not read off the photo: Chrome shows a
   * wider file it has cached, even after a reload, and that is not what the box costs.
   */
  const picked =
    boxWidth > 0 && screen.density > 0 ? pickWidth(boxWidth * screen.density) : undefined;
  const viewportPick = screen.width ? pickWidth(screen.width * screen.density) : undefined;

  /** The width read off the photo itself. Null if it did not load. */
  const [shown, setShown] = React.useState<number | null>();
  useImageLoad(canvas, (image, loaded) => setShown(loaded ? widthOf(image.currentSrc) : null));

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
    <div ref={track} className="pin:h-[calc(100svh+74rem)]">
      <div
        ref={figure}
        className="border-y border-line bg-panel pin:sticky pin:top-14 pin:flex pin:h-[calc(100svh-3.5rem)] pin:flex-col"
      >
        <div className="py-2">
          <Dimension tone="muted">
            your window{screen.width > 0 && <>, {screen.width} px</>}
          </Dimension>
        </div>

        <div className="hatch border-t border-line pin:grow">
          <div className="relative mx-auto flow-root h-full max-w-[88rem] px-5 sm:px-8">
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
            <div
              ref={canvas}
              className="relative mb-7 max-w-[70rem] pin:max-w-[min(70rem,calc((100svh-25.5rem)*2.15))]"
              style={{ aspectRatio: ratio }}
            >
              <div
                ref={box}
                className="relative w-[46%] pin:w-[30%]"
                style={{ width: moved && `${moved * 100}%`, minWidth: smallestBox }}
              >
                <Image
                  src={photo.src}
                  width={ratio}
                  height={1}
                  alt="Sandstone towers in a desert at sunset"
                  objectFit="cover"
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
                    const value = width / canvasWidth;
                    setShare(value);
                    if (pinned && track.current && figure.current) {
                      held.current = { progress: progressOf(track.current, figure.current), value };
                    }
                  }}
                />
                {!touched && share === start && (
                  <span
                    aria-hidden="true"
                    className="absolute top-1/2 left-full ml-6 -translate-y-1/2 bg-panel px-3 py-1.5 text-sm font-medium whitespace-nowrap"
                  >
                    {pinned ? "Scroll, or drag this edge" : "Drag this edge"}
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
              label="micro-image downloads"
              value={picked ? formatBytes(variantBytes(picked, format)) : "…"}
              note={
                picked
                  ? `the ${picked}px file, ${Math.round(photo.bytes / variantBytes(picked, format))}× smaller than the original`
                  : " "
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
          <div className="relative mx-auto max-w-[88rem] px-5 pt-5 pb-5 sm:px-8">
            {/* pinned, the text sits over the short bars to leave the photo more height */}
            <div className="pin:absolute">
              <p className="max-w-[64ch] text-sm leading-relaxed text-muted">
                These are the {ladder.length} files the proxy can send for this photo, from{" "}
                {formatBytes(variantBytes(ladder[0], format))} to{" "}
                {formatBytes(variantBytes(ladder.at(-1)!, format))}. The orange one is the file this
                box needs.
              </p>
              {/* two lines on a phone, so a longer sentence never moves the chart */}
              <p className="mt-1 min-h-[2lh] max-w-[64ch] text-sm leading-relaxed text-muted sm:min-h-[1lh]">
                {picked && shown !== undefined ? shownNote(shown, picked) : " "}
              </p>
            </div>
            <LadderChart
              format={format}
              picked={picked}
              shown={shown ?? undefined}
              viewportPick={viewportPick}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Which file is on screen. It can differ from the one the box needs. */
function shownNote(shown: number | null, picked: number): string {
  if (shown === null) return "The photo did not load.";
  if (shown > picked) {
    return `Your browser already has the ${shown}px file, so it shows that one instead.`;
  }
  if (shown < picked) return `Your browser is loading the ${picked}px file.`;
  return `Your browser is showing the ${picked}px file.`;
}

/** How the file `sizes="100vw"` picks compares with the one the box needs. */
function viewportNote(viewportPick: number, picked: number, format: Format): string {
  if (viewportPick > picked) {
    const extraBytes = variantBytes(viewportPick, format) - variantBytes(picked, format);
    return `the ${viewportPick}px file, ${formatBytes(extraBytes)} this box can't show`;
  }
  return picked === ladder.at(-1)
    ? "the same file, the widest there is"
    : "the same file: the box nearly fills the window";
}

const SizesCode = () => (
  <code className="text-[0.8125em] font-stretch-[80%] text-ink">sizes="100vw"</code>
);

const formatDensity = (density: number) => String(Math.round(density * 100) / 100);
