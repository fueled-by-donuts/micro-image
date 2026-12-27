import cx from "classnames";
import React from "react";
import Image from "@micro-image/image";
import { Button } from "../components/controls.component";
import Figure, { Steady } from "../components/figure.component";
import { keepName } from "../components/prose.component";
import { photo } from "./ladder";
import { useImageLoad } from "./use-image-load";

/** The docs photo, 1200px wide, as each of them sends it. The smallest file is first. */
const files = [
  { name: "micro-image, AVIF", kb: 51, score: 66, src: "/comparison/micro-image-1200.avif" },
  { name: "next/image, AVIF", kb: 65, score: 67, src: "/comparison/next-image-1200.avif" },
  { name: "next/image, WebP", kb: 75, score: 65, src: "/comparison/next-image-1200.webp" },
];
const fileWidth = 1200;

const letters = ["A", "B", "C"];
/** Every way to lay three files under three letters. */
const orders = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
];

/** How far across and down the photo the frame is, from 0 to 1. */
interface Spot {
  x: number;
  y: number;
}

/** The three files up close, with their names off until the reader has picked one. */
export default function BlindTestFigure() {
  const [spot, setSpot] = React.useState<Spot>({ x: 0.42, y: 0.42 });
  const [order, setOrder] = React.useState(orders[4]);
  /** The file the reader took for the smallest. */
  const [pick, setPick] = React.useState<number>();
  const [tally, setTally] = React.useState({ right: 0, picks: 0 });
  const [failed, setFailed] = React.useState(false);

  const crops = React.useRef<HTMLDivElement>(null);
  useImageLoad(crops, (_, loaded) => {
    if (!loaded) setFailed(true);
  });

  const answer = letters[order.indexOf(0)];
  const picked = pick !== undefined;

  return (
    <Figure
      title="Pick the smallest of these three files"
      caption="All three are this photo at 1200px, enlarged, each at the quality its tool uses by default. The score is SSIMULACRA2, and a higher one is closer to the original."
    >
      {/* --band is how tall the photo above is for its width, --share the part of that width a crop shows */}
      <div className="[--band:0.6667] [--crop:3/4] [--share:0.083] sm:[--band:0.375] sm:[--crop:4/3] sm:[--share:0.123]">
        <FramedPhoto spot={spot} onMove={setSpot} />
        <div ref={crops} className="grid grid-cols-3 gap-2 p-4 sm:gap-4 sm:p-5">
          {order.map((index, place) => {
            const file = files[index];
            return (
              <button
                key={index}
                type="button"
                aria-disabled={picked}
                onClick={() => {
                  if (picked) return;
                  setPick(index);
                  setTally({
                    right: tally.right + (index === 0 ? 1 : 0),
                    picks: tally.picks + 1,
                  });
                }}
                className="group block cursor-pointer text-left text-[0.8125rem] leading-snug transition-[scale] duration-150 not-aria-disabled:active:scale-[0.97] aria-disabled:cursor-default sm:text-sm"
              >
                <span
                  className={cx(
                    "relative block aspect-(--crop) overflow-clip bg-well outline-line-strong",
                    picked && index === 0
                      ? "outline-2 outline-signal"
                      : "outline-1 group-not-aria-disabled:group-hover:outline-2 group-not-aria-disabled:group-hover:outline-ink"
                  )}
                >
                  <Crop src={file.src} spot={spot} />
                </span>
                <span className="mt-3 block font-semibold">{letters[place]}</span>
                <Steady longest={<Reveal file={files[0]} />}>
                  {picked ? (
                    <Reveal file={file} />
                  ) : (
                    <>
                      51, 65 or 75 KB?
                      <span className="block font-medium underline decoration-signal underline-offset-[3px] group-hover:decoration-2">
                        Pick This One
                      </span>
                    </>
                  )}
                </Steady>
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex items-center justify-between gap-x-6 gap-y-3 border-t border-line px-4 py-3 max-sm:flex-wrap sm:px-5">
        <p className="text-sm text-pretty" aria-live="polite">
          <Steady longest={<Verdict right answer="B" tally={{ right: 10, picks: 10 }} />}>
            {failed ? (
              "One of the files did not load. Reload the page to compare them."
            ) : picked ? (
              <Verdict right={pick === 0} answer={answer} tally={tally} />
            ) : (
              "Move the frame over the photo to compare them up close."
            )}
          </Steady>
        </p>
        <Button
          disabled={!picked}
          onClick={() => {
            setPick(undefined);
            setOrder(orders[Math.floor(Math.random() * orders.length)]);
          }}
        >
          Shuffle Them
        </Button>
      </div>
    </Figure>
  );
}

const Reveal = ({ file }: { file: (typeof files)[number] }) => (
  <>
    {file.kb} KB, <span className="whitespace-nowrap">scores {file.score}</span>
    <span className="block text-muted">{keepName(file.name)}</span>
  </>
);

function Verdict({
  right,
  answer,
  tally,
}: {
  right: boolean;
  answer: string;
  tally: { right: number; picks: number };
}) {
  const score = tally.picks > 1 ? ` You got ${tally.right} of ${tally.picks}.` : "";
  return keepName(
    `${right ? "Yes" : "No"}, ${answer} is the smallest. It is the one micro-image sends.${score}`
  );
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

const directions: Record<string, Spot> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

/** The whole photo, with the part the crops show in a frame the reader moves. */
function FramedPhoto({ spot, onMove }: { spot: Spot; onMove: (spot: Spot) => void }) {
  const canvas = React.useRef<HTMLDivElement>(null);
  const frame = React.useRef<HTMLDivElement>(null);
  const slider = React.useRef<HTMLInputElement>(null);
  /** What moves the frame, and which point of the frame it has. Null when nothing does. */
  const grip = React.useRef<(Spot & { pointer: number; tap: boolean }) | null>(null);
  const [moved, setMoved] = React.useState(false);

  const moveTo = (next: Spot) => {
    setMoved(true);
    onMove({ x: clamp(next.x), y: clamp(next.y) });
  };

  const follow = (event: React.PointerEvent, hold: Spot) => {
    const room = canvas.current!.getBoundingClientRect();
    const own = frame.current!.getBoundingClientRect();
    moveTo({
      x: (event.clientX - room.left - hold.x * own.width) / (room.width - own.width),
      y: (event.clientY - room.top - hold.y * own.height) / (room.height - own.height),
    });
  };

  return (
    <div
      ref={canvas}
      onPointerDown={(event) => {
        // a second finger would make the frame jump
        if (grip.current || event.button !== 0) return;
        // the browser would move the focus off the slider again
        event.preventDefault();
        // the ring is for the keyboard
        slider.current?.focus({ preventScroll: true, focusVisible: false });
        event.currentTarget.setPointerCapture(event.pointerId);

        const pointer = event.pointerId;
        if (frame.current!.contains(event.target as Node)) {
          const own = frame.current!.getBoundingClientRect();
          const x = (event.clientX - own.left) / own.width;
          const y = (event.clientY - own.top) / own.height;
          grip.current = { pointer, tap: false, x, y };
        } else {
          // on the rest of the photo, a finger that moves is scrolling the page
          grip.current = { pointer, tap: event.pointerType !== "mouse", x: 0.5, y: 0.5 };
          if (!grip.current.tap) follow(event, grip.current);
        }
      }}
      onPointerMove={(event) => {
        const held = grip.current;
        if (held?.pointer === event.pointerId && !held.tap) follow(event, held);
      }}
      onPointerUp={(event) => {
        if (grip.current?.pointer === event.pointerId) follow(event, grip.current);
      }}
      onLostPointerCapture={() => {
        grip.current = null;
      }}
      className="relative aspect-[1/var(--band)] cursor-pointer touch-pan-y overflow-clip select-none"
    >
      <div className="absolute inset-x-0 top-1/2 -translate-y-1/2">
        <Image
          src={photo.src}
          width={photo.width}
          height={photo.height}
          alt=""
          objectFit="cover"
          sizes="960px"
        />
      </div>
      <div
        ref={frame}
        className="absolute aspect-(--crop) cursor-grab touch-none shadow-[0_0_0_5px_var(--panel)] outline-2 outline-signal before:absolute before:-inset-2.5 active:cursor-grabbing has-focus-visible:shadow-[0_0_0_5px_var(--panel),0_0_0_7px_var(--ink)]"
        style={{
          width: "calc(100% * var(--share))",
          left: `${spot.x * 100}%`,
          top: `${spot.y * 100}%`,
          translate: `${spot.x * -100}% ${spot.y * -100}%`,
        }}
      >
        {/* real sliders for the keyboard and for screen readers, one for each way it moves */}
        {(["x", "y"] as const).map((axis) => (
          <input
            key={axis}
            ref={axis === "x" ? slider : undefined}
            type="range"
            aria-label={axis === "x" ? "Frame, from left to right" : "Frame, from top to bottom"}
            aria-valuetext={`${Math.round(spot[axis] * 100)}%`}
            min={0}
            max={100}
            value={Math.round(spot[axis] * 100)}
            onChange={(event) => moveTo({ ...spot, [axis]: Number(event.target.value) / 100 })}
            onKeyDown={(event) => {
              const direction = directions[event.key];
              if (!direction) return;
              event.preventDefault();
              const step = event.shiftKey ? 0.1 : 0.02;
              moveTo({ x: spot.x + direction.x * step, y: spot.y + direction.y * step });
            }}
            className="pointer-events-none absolute inset-0 m-0 size-full opacity-0"
          />
        ))}
        {!moved && (
          <span
            aria-hidden="true"
            className="absolute top-1/2 left-full ml-4 -translate-y-1/2 bg-panel px-3 py-1.5 text-sm font-medium whitespace-nowrap"
          >
            Drag this frame
          </span>
        )}
      </div>
    </div>
  );
}

/** One file, enlarged, at the same spot as the others. */
function Crop({ src, spot }: { src: string; spot: Spot }) {
  // each is a part of the crop's own width or height
  const width = "100% / var(--share)";
  const height = `100% * var(--crop) * ${photo.height / photo.width} / var(--share)`;
  // the photo above shows only the middle of its height
  const shown = "100% * var(--crop) * var(--band) / var(--share)";
  return (
    <img
      src={src}
      width={fileWidth}
      height={Math.round((fileWidth * photo.height) / photo.width)}
      alt=""
      loading="lazy"
      className="pointer-events-none absolute max-w-none"
      style={{
        width: `calc(${width})`,
        height: `calc(${height})`,
        left: `calc((100% - ${width}) * ${spot.x})`,
        top: `calc((100% - ${shown}) * ${spot.y} - (${height} - ${shown}) / 2)`,
      }}
    />
  );
}
