import cx from "classnames";
import React from "react";
import { Button, Segmented } from "../components/controls.component";
import Figure from "../components/figure.component";
import { keepName } from "../components/prose.component";
import {
  livePages,
  livePhotos,
  servers,
  withoutRun,
  type Component,
  type LiveScreen,
} from "../live/model";
import { components, formatKb } from "./benchmark";
import { photo, type Format } from "./ladder";
import { useElementWidth, useScreen, useServedFormat } from "./use-screen";

interface Load {
  /** From the first photo's request until the last photo is here. */
  ms: number;
  kb: number;
}

type Loads = Partial<Record<Component, Load[]>>;

const screens = Object.keys(livePages) as LiveScreen[];

const middle = (values: number[]) => {
  const sorted = values.toSorted((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) / 2)];
};

/** The page's photo requests, in the browser's own record of them. */
const requests = (frame: HTMLIFrameElement) =>
  (frame.contentWindow!.performance.getEntriesByType("resource") as PerformanceResourceTiming[])
    // the browser may also ask for an icon
    .filter(({ initiatorType }) => initiatorType === "img");

/** Connects to both servers, or whichever goes first would wait for that too. */
const connect = (run: number) =>
  Promise.allSettled(
    [
      `${servers.next}url=${encodeURIComponent(new URL(photo.src).pathname)}&w=256&q=75&run=${run}`,
      `${servers.proxy}image=${encodeURIComponent(photo.src)}&width=300&run=${run}`,
    ].map((url) => fetch(url, { mode: "no-cors", credentials: "include" }))
  );

async function readSizes(urls: string[], format: Format): Promise<number> {
  const files = [...new Set(urls)];
  const query = new URLSearchParams([
    ["format", format === "avif" ? "avif" : "webp"],
    ...files.map((url) => ["url", url]),
  ]);
  const response = await fetch(`/api/live-sizes?${query}`);
  if (!response.ok) throw new Error(`/api/live-sizes answered ${response.status}`);
  const bytes: number[] = await response.json();
  return urls.reduce((total, url) => total + bytes[files.indexOf(url)], 0);
}

/** One page, loaded in the reader's browser with each component, one after the other. */
export default function LiveFigure() {
  const window = useScreen();
  const format = useServedFormat();
  const [picked, setPicked] = React.useState<LiveScreen>();
  // a phone gets the phone's page until its reader asks for the other one
  const screen = picked ?? (window.width > 0 && window.width < 640 ? "Phone" : "Laptop");

  const [loads, setLoads] = React.useState<Loads>({});
  const [presses, setPresses] = React.useState(0);
  const [failed, setFailed] = React.useState(false);
  /** Who loads now, and who is still to come. Empty between two presses. */
  const [queue, setQueue] = React.useState<Component[]>([]);
  /** The number in every address of this press. Set once the servers are connected. */
  const [run, setRun] = React.useState<number>();
  /** Whose page has loaded in this press. */
  const [here, setHere] = React.useState<Component[]>([]);
  const busy = queue.length > 0;
  /** Changes when a press or a pick makes an earlier press's answers stale. */
  const attempt = React.useRef(0);

  const reset = () => {
    setFailed(false);
    setRun(undefined);
    setHere([]);
    return ++attempt.current;
  };

  const start = async () => {
    const next = Date.now();
    const mine = reset();
    // each press starts with another component, so none of them always goes first
    const first = presses % components.length;
    setQueue([...components.slice(first), ...components.slice(0, first)]);
    setPresses(presses + 1);
    try {
      const ready = await fetch(`/api/live-warm?format=${format}`);
      if (!ready.ok) throw new Error(`/api/live-warm answered ${ready.status}`);
      await connect(next);
      if (mine === attempt.current) setRun(next);
    } catch {
      if (mine !== attempt.current) return;
      setFailed(true);
      setQueue([]);
    }
  };

  const finish = async (component: Component, frame: HTMLIFrameElement) => {
    const mine = attempt.current;
    try {
      const entries = requests(frame);
      const images = Array.from(frame.contentDocument!.images);
      if (entries.length < livePhotos || images.some((image) => !image.naturalWidth)) {
        throw new Error("a photo did not load");
      }
      const ms =
        Math.max(...entries.map(({ responseEnd }) => responseEnd)) -
        Math.min(...entries.map(({ startTime }) => startTime));
      // the browser says how large a file from this site is, and hides one from the proxy
      const told = entries.reduce((total, { encodedBodySize }) => total + encodedBodySize, 0);
      const bytes = images[0].currentSrc.startsWith(servers.proxy)
        ? await readSizes(
            images.map((image) => withoutRun(image.currentSrc)),
            format
          )
        : told;
      if (mine !== attempt.current) return;
      setLoads((all) => ({
        ...all,
        [component]: [...(all[component] ?? []), { ms, kb: bytes / 1024 }],
      }));
      setHere((all) => [...all, component]);
      setQueue((all) => all.slice(1));
    } catch {
      if (mine !== attempt.current) return;
      setFailed(true);
      setQueue([]);
    }
  };

  const done = Math.min(...components.map((name) => loads[name]?.length ?? 0));
  const status = failed
    ? "A photo did not load. Press the button to try again."
    : busy
      ? run === undefined
        ? "Getting both servers ready…"
        : `Loading the page with ${queue[0]}…`
      : done === 0
        ? "Press the button to load the page three times, once with each component."
        : done === 1
          ? "Loaded once with each. Press again, and the figure shows the middle of all your loads."
          : `The middle of ${done} loads with each.`;

  return (
    <Figure
      id="live"
      title="O. Load a real page in your browser"
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="Screen"
            labelHidden
            options={screens.map((name) => ({ value: name, label: name }))}
            value={screen}
            onChange={(name) => {
              setPicked(name);
              setLoads({});
              setQueue([]);
              reset();
            }}
          />
          <Button tone="play" onClick={start} disabled={busy}>
            Load the Page
          </Button>
        </div>
      }
      caption="These times are not recorded. Your browser downloads twelve photos with each component, from the micro-image proxy and from this site's next/image server, which @unpic/react uses too. The files are ready on both servers, and your browser connects to both before it starts. The times change with your connection. One press downloads up to 5 MB."
    >
      <p
        aria-live="polite"
        className="min-h-21 border-b border-line px-4 py-3 text-sm text-pretty text-muted sm:min-h-0 sm:px-5"
      >
        {keepName(status)}
      </p>
      <ul className="grid grid-cols-3 gap-x-3 px-4 py-5 sm:gap-x-6 sm:px-5">
        {components.map((name) => {
          const own = name === "micro-image";
          const results = loads[name];
          const loading = queue[0] === name && run !== undefined;
          return (
            <li key={name} className="min-w-0">
              <p
                className={cx(
                  "text-[0.8125rem] whitespace-nowrap sm:text-sm",
                  own ? "font-semibold" : "text-muted"
                )}
              >
                {keepName(name)}
              </p>
              <p
                className={cx(
                  "mt-1 text-xl leading-tight font-semibold tracking-[-0.03em] whitespace-nowrap tabular-nums sm:text-4xl",
                  own && "text-signal-ink"
                )}
              >
                {results
                  ? `${Math.round(middle(results.map(({ ms }) => ms))).toLocaleString("en-US")} ms`
                  : "…"}
              </p>
              <p className="mt-0.5 mb-3 text-[0.8125rem] text-muted tabular-nums sm:text-sm">
                {results ? formatKb(results.at(-1)!.kb) : "…"}
              </p>
              <Frame
                // a new frame for each press, which starts out empty
                key={`${screen} ${presses}`}
                screen={screen}
                title={`The page with ${name}`}
                src={
                  loading || here.includes(name)
                    ? `/api/live-page?component=${encodeURIComponent(name)}&run=${run}`
                    : undefined
                }
                onLoad={(frame) => loading && finish(name, frame)}
              />
            </li>
          );
        })}
      </ul>
    </Figure>
  );
}

/** The page at its real size, scaled down to fit the column. */
function Frame({
  screen,
  title,
  src,
  onLoad,
}: {
  screen: LiveScreen;
  title: string;
  src: string | undefined;
  onLoad: (frame: HTMLIFrameElement) => void;
}) {
  const room = React.useRef<HTMLDivElement>(null);
  const roomWidth = useElementWidth(room);
  const { width, height } = livePages[screen];
  // as tall for a phone as for a laptop, so a pick moves nothing
  const shape = livePages.Laptop.width / livePages.Laptop.height;
  const scale = Math.min(roomWidth / width, roomWidth / shape / height);

  return (
    <div
      ref={room}
      className="relative w-full overflow-hidden bg-well"
      style={{ aspectRatio: shape }}
    >
      {roomWidth > 0 && (
        // here before its page is, or the browser picks files for a frame 0px wide
        <iframe
          title={title}
          src={src}
          tabIndex={-1}
          className="pointer-events-none absolute top-0 left-1/2 origin-top-left border-0"
          style={{ width, height, transform: `scale(${scale}) translateX(-50%)` }}
          onLoad={(event) => {
            // an empty frame reports a load too
            if (event.currentTarget.contentDocument?.images.length) onLoad(event.currentTarget);
          }}
        />
      )}
    </div>
  );
}
