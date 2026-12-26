import cx from "classnames";
import React from "react";
import { Button } from "../components/controls.component";
import Figure, { Steady } from "../components/figure.component";
import { ladder } from "./ladder";
import {
  answer,
  distinctStops,
  empty,
  restart,
  stopId,
  summarize,
  type ImageRequest,
  type ProxyState,
  type Stop,
} from "./proxy-model";

const everyWidth = (url: string): ImageRequest[] =>
  ladder.map((width) => ({ url, width, format: "avif" }));

const batches = {
  visitors: Array.from({ length: 50 }, () => everyWidth("towers.jpg")[7]),
  widths: everyWidth("towers.jpg"),
  newUrl: everyWidth("towers.jpg?v=2"),
};

interface Simulation {
  proxy: ProxyState;
  /** What the proxy held before these requests. */
  before: ProxyState;
  routes: Stop[][];
  summary: string;
  /** Goes up with every click, so the drawing replays. */
  run: number;
}

const begin: Simulation = {
  proxy: empty,
  before: empty,
  routes: [],
  summary: "The proxy has just started, and holds nothing.",
  run: 0,
};

const send = ({ proxy, run }: Simulation, requests: ImageRequest[]): Simulation => {
  const { state, routes } = answer(proxy, requests);
  return { proxy: state, before: proxy, routes, summary: summarize(routes), run: run + 1 };
};

/** The most it has to say about a batch. */
const longest = send(send(begin, batches.widths), batches.newUrl).summary;

/**
 * Batches of requests on their way through the proxy. Lines that need the same work
 * meet at one block, so the blocks are the work done and the lines are the answers.
 */
export default function ProxyFigure({ className }: { className?: string }) {
  const [simulation, setSimulation] = React.useState(() => ({
    ...send(begin, batches.visitors),
    run: 0,
  }));
  const { proxy, before, routes, summary, run } = simulation;

  return (
    <Figure
      className={className}
      title="Send requests to the proxy"
      controls={
        <Button
          onClick={() => setSimulation(begin)}
          disabled={simulation.summary === begin.summary}
        >
          Start Over
        </Button>
      }
      caption={
        <>
          A simulation that follows the proxy's code, with a disk cache and no memory limit. The
          running proxy drops what it used least recently once memory is full. A JPEG can be decoded
          at a half, a quarter or an eighth of its size, and those blocks are drawn to scale.
        </>
      }
    >
      <div className="flex flex-wrap gap-3 px-4 pt-4 sm:px-5">
        <Button onClick={() => setSimulation((now) => send(now, batches.visitors))}>
          50 Visitors, One File
        </Button>
        <Button onClick={() => setSimulation((now) => send(now, batches.widths))}>
          All 19 Widths
        </Button>
        <Button onClick={() => setSimulation((now) => send(now, batches.newUrl))}>
          Same Photo, New URL
        </Button>
        <Button
          onClick={() =>
            setSimulation((now) => ({
              proxy: restart(now.proxy),
              before: now.proxy,
              routes: [],
              summary:
                "The proxy restarted. Its memory is empty, and the files on disk are still there.",
              run: now.run + 1,
            }))
          }
        >
          Restart the Proxy
        </Button>
      </div>
      <p aria-live="polite" className="px-4 pt-4 text-[0.9375rem] leading-relaxed sm:px-5 sm:pb-3">
        <Steady longest={longest}>{summary}</Steady>
      </p>

      <Lanes key={run} routes={routes} proxy={proxy} before={before} animated={run > 0} />
      <Counts routes={routes} />
    </Figure>
  );
}

const height = 412;
const lanesTop = 118;
const lanesBottom = 372;

/** Column centres, in percent. The counts below use the same five columns. */
const columns = { requests: 10, download: 30, decode: 50, encode: 70, sent: 90 };
/** Where the two stores sit: over the work they save. */
const stores = { left: 22, right: 78, disk: 28, memory: 72 };

type Point = readonly [x: number, y: number];

const curve = ([x1, y1]: Point, [x2, y2]: Point) =>
  `M${x1} ${y1}C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}`;

function Lanes({
  routes,
  proxy,
  before,
  animated,
}: Pick<Simulation, "routes" | "proxy" | "before"> & { animated: boolean }) {
  const rowAt = (index: number) =>
    lanesTop + ((lanesBottom - lanesTop) * (index + 0.5)) / routes.length;

  // a block sits at the middle of the requests that share it
  const rowsByStop = new Map<string, number[]>();
  routes.forEach((route, index) => {
    for (const stop of route) {
      rowsByStop.set(stopId(stop), [...(rowsByStop.get(stopId(stop)) ?? []), rowAt(index)]);
    }
  });
  const rowOf = (stop: Stop) => {
    const rows = rowsByStop.get(stopId(stop))!;
    return rows.reduce((sum, row) => sum + row, 0) / rows.length;
  };

  /** Lines shared by several requests are drawn once. */
  const lines = new Set<string>();
  routes.forEach((route, index) => {
    let from: Point = [columns.requests, rowAt(index)];
    for (const stop of route) {
      if (stop.kind === "memory" || stop.kind === "disk") {
        const y = stores[stop.kind];
        // coming from a download, the line enters the store from below
        if (from[0] === columns.requests) lines.add(curve(from, [stores.left, y]));
        else lines.add(`M${from[0]} ${from[1]}C50 ${from[1]} 50 ${from[1]} 50 ${y}`);
        from = [stores.right, y];
      } else {
        const to: Point = [columns[stop.kind], rowOf(stop)];
        lines.add(curve(from, to));
        from = to;
      }
    }
    lines.add(curve(from, [columns.sent, rowAt(index)]));
  });

  const work = [
    ...distinctStops(routes, "download").map((stop) => ({
      stop,
      size: [56, 42],
      label: undefined,
    })),
    ...distinctStops(routes, "decode").map((stop) => ({
      stop,
      size: [56 / stop.scale, 42 / stop.scale],
      label: stop.scale === 1 ? "full size" : `1/${stop.scale}`,
    })),
    ...distinctStops(routes, "encode").map((stop) => ({
      stop,
      size: [Math.max(4, stop.width / 38), routes.length === ladder.length ? 8 : 16],
      label: routes.length === ladder.length ? undefined : `${stop.width}px`,
    })),
  ];

  return (
    <div aria-hidden="true" className="relative mt-2" style={{ height }}>
      <div className={cx("absolute inset-0", animated && "animate-[sweep_900ms_linear]")}>
        <svg
          viewBox={`0 0 100 ${height}`}
          preserveAspectRatio="none"
          className="absolute inset-0 size-full"
          fill="none"
          stroke="var(--line-strong)"
        >
          {[...lines].map((line) => (
            <path key={line} d={line} vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
        {routes.map((_, index) =>
          [columns.requests, columns.sent].map((x) => (
            <span
              key={`${x} ${index}`}
              className="absolute -mt-0.5 -ml-1.5 h-1 w-3 bg-ink"
              style={{ left: `${x}%`, top: rowAt(index) }}
            />
          ))
        )}
        {work.map(({ stop, size: [blockWidth, blockHeight], label }) => (
          <span
            key={stopId(stop)}
            className="absolute -translate-1/2 bg-signal ring-3 ring-panel"
            style={{
              left: `${columns[stop.kind]}%`,
              top: rowOf(stop),
              width: blockWidth,
              height: blockHeight,
            }}
          >
            {label && (
              <span className="spec absolute top-full left-1/2 mt-1 -translate-x-1/2 bg-panel px-1 whitespace-nowrap text-ink">
                {label}
              </span>
            )}
          </span>
        ))}
      </div>

      <Store
        name="Disk"
        y={stores.disk}
        held={heldWidths(proxy.disk)}
        before={heldWidths(before.disk)}
        animated={animated}
      />
      <Store
        name="Memory"
        y={stores.memory}
        held={heldWidths(proxy.memory)}
        before={heldWidths(before.memory)}
        animated={animated}
      />
    </div>
  );
}

const heldWidths = (files: ReadonlySet<string>) =>
  ladder.filter((width) => [...files].some((id) => id.endsWith(`${width} avif`)));

/** A shelf with a slot for each width, filled when that file is held. */
function Store({
  name,
  y,
  held,
  before,
  animated,
}: {
  name: string;
  y: number;
  held: readonly number[];
  before: readonly number[];
  animated: boolean;
}) {
  return (
    <div
      className="absolute flex h-8 -translate-y-1/2 items-center gap-3 rounded-sm border border-line-strong bg-panel pr-2 pl-2.5"
      style={{ top: y, left: `${stores.left}%`, right: `${100 - stores.right}%` }}
    >
      <span className="w-13 shrink-0 text-[0.8125rem] font-medium">{name}</span>
      <span className="flex h-4 grow items-end gap-px sm:gap-0.5">
        {ladder.map((width) => (
          <span
            key={width}
            className="relative h-full min-w-0 border border-line"
            style={{ flexGrow: width }}
          >
            {held.includes(width) && (
              <span
                className={cx(
                  "absolute -inset-px bg-ink",
                  // a new file lands on the shelf once its line has passed
                  animated && !before.includes(width) && "animate-[appear_900ms_steps(1)]"
                )}
              />
            )}
          </span>
        ))}
      </span>
    </div>
  );
}

function Counts({ routes }: { routes: Stop[][] }) {
  const all = routes.length;
  const cells = [
    { count: all, one: "request", many: "requests" },
    { count: distinctStops(routes, "download").length, one: "download", many: "downloads" },
    { count: distinctStops(routes, "decode").length, one: "decode", many: "decodes" },
    { count: distinctStops(routes, "encode").length, one: "encode", many: "encodes" },
    { count: all, one: "answer", many: "answers" },
  ];

  return (
    <dl className="grid grid-cols-5 border-t border-line text-center">
      {cells.map(({ count, one, many }, index) => {
        const isWork = index > 0 && index < 4;
        return (
          <div key={many} className="flex flex-col-reverse justify-end px-0.5 py-3.5">
            <dt className="text-[0.8125rem] leading-snug text-muted">
              {count === 1 ? one : many}
              {/* two lines on a phone, where "instead of 50" doesn't fit on one */}
              <span className="block max-sm:min-h-[2lh]">
                {isWork && all > 0 && count < all ? `instead of ${all}` : "\u00a0"}
              </span>
            </dt>
            <dd
              className={cx(
                "text-2xl leading-tight font-semibold tracking-[-0.02em] tabular-nums",
                isWork && count > 0 && "text-signal-ink"
              )}
            >
              {count}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
