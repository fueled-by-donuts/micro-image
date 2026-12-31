import cx from "classnames";
import React from "react";
import { Button, Segmented } from "../components/controls.component";
import Figure from "../components/figure.component";
import { keepName } from "../components/prose.component";
import type { Recording, Tool } from "../versus/results";
import { useElementWidth, useScreen } from "./use-screen";

interface Load {
  /** From the page's request until its large photo is here. */
  ms: number;
  photosKb: number;
  scriptsKb: number;
}

type Loads = Partial<Record<Recording, Load[]>>;

const pages = {
  Phone: { width: 375, height: 700 },
  Laptop: { width: 1280, height: 980 },
} as const;
type PageScreen = keyof typeof pages;
const pageScreens = Object.keys(pages) as PageScreen[];

const formatKb = (kb: number) => `${Math.round(kb).toLocaleString("en-US")} KB`;

const pageUrl = (recording: Recording) => `/versus-live/${recording}`;

const middle = (values: number[]) => {
  const sorted = values.toSorted((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) / 2)];
};

const arrival = (image: HTMLImageElement) =>
  image.complete
    ? undefined
    : new Promise((resolve) => {
        image.addEventListener("load", resolve, { once: true });
        image.addEventListener("error", resolve, { once: true });
      });

/** How many KB a photo is. WebKit sometimes notes 0 for one it did download. */
async function readKb(photo: string, entries: PerformanceResourceTiming[]) {
  const noted = Math.max(
    0,
    ...entries.filter(({ name }) => name === photo).map(({ encodedBodySize }) => encodedBodySize)
  );
  return (noted || (await (await fetch(photo)).blob()).size) / 1024;
}

/** What the page cost, out of the browser's own record of its requests. */
async function readLoad(frame: HTMLIFrameElement): Promise<Load> {
  // a browser hides its own error page from this one
  const images = Array.from(frame.contentDocument?.images ?? []);
  // the small photos wait until they are in view, and the figure may be out of view by now
  for (const image of images) image.loading = "eager";
  await Promise.all(images.map(arrival));
  if (!images.length || images.some((image) => !image.naturalWidth))
    throw new Error("a photo did not load");

  const entries = frame.contentWindow!.performance.getEntriesByType(
    "resource"
  ) as PerformanceResourceTiming[];
  const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
  const photos = [...new Set(images.map((image) => image.currentSrc))];
  const scripts = entries.filter(({ name }) => new URL(name).pathname.endsWith(".js"));
  return {
    ms: entries.find(({ name }) => name === images[0].currentSrc)!.responseEnd,
    photosKb: sum(await Promise.all(photos.map((photo) => readKb(photo, entries)))),
    scriptsKb: sum(scripts.map(({ encodedBodySize }) => encodedBodySize)) / 1024,
  };
}

/** The page each tool built, loaded in the reader's browser, one after the other. */
export default function VersusLiveFigure({ tools }: { tools: readonly Tool[] }) {
  const window = useScreen();
  const [picked, setPicked] = React.useState<PageScreen>();
  // a phone gets the phone's page until its reader asks for the other one
  const screen = picked ?? (window.width > 0 && window.width < 640 ? "Phone" : "Laptop");

  const [loads, setLoads] = React.useState<Loads>({});
  const [presses, setPresses] = React.useState(0);
  const [failed, setFailed] = React.useState(false);
  /** Whose page loads now, and whose are still to come. Empty between two presses. */
  const [queue, setQueue] = React.useState<readonly Tool[]>([]);
  /** Whose page has loaded in this press. */
  const [here, setHere] = React.useState<Recording[]>([]);
  const [connected, setConnected] = React.useState(false);
  const busy = queue.length > 0;
  /** Changes when a press or a pick makes an earlier press's answers stale. */
  const attempt = React.useRef(0);

  const reset = () => {
    setFailed(false);
    setHere([]);
    setConnected(false);
    return ++attempt.current;
  };
  const fail = (mine: number) => {
    if (mine !== attempt.current) return;
    setFailed(true);
    setQueue([]);
  };

  const start = async () => {
    const mine = reset();
    // each press starts with another tool, so none of them always goes first
    const first = presses % tools.length;
    setQueue([...tools.slice(first), ...tools.slice(0, first)]);
    setPresses(presses + 1);
    try {
      // or whoever goes first would wait for the connection too
      const ready = await Promise.all(tools.map(({ recording }) => fetch(pageUrl(recording))));
      if (ready.some(({ ok }) => !ok)) throw new Error("a page is missing");
      if (mine === attempt.current) setConnected(true);
    } catch {
      fail(mine);
    }
  };

  const finish = async (recording: Recording, frame: HTMLIFrameElement) => {
    const mine = attempt.current;
    try {
      const load = await readLoad(frame);
      if (mine !== attempt.current) return;
      setLoads((all) => ({ ...all, [recording]: [...(all[recording] ?? []), load] }));
      setHere((all) => [...all, recording]);
      setQueue((all) => all.slice(1));
    } catch {
      fail(mine);
    }
  };

  const done = Math.min(...tools.map(({ recording }) => loads[recording]?.length ?? 0));
  const status = failed
    ? "A page did not load. Press the button to try again."
    : busy
      ? connected
        ? `Loading the page with ${queue[0].name}…`
        : "Connecting…"
      : done === 0
        ? "Press the button to load the same page with each tool, one after the other."
        : done === 1
          ? "Loaded once with each. Press again, and the figure shows the middle of all your loads."
          : `The middle of ${done} loads with each.`;

  return (
    <Figure
      id="live"
      title="Load the pages in your browser"
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="Screen"
            labelHidden
            options={pageScreens.map((name) => ({ value: name, label: name }))}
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
      caption="Each tool built this page and made its photos. This site stores the result and sends it to your browser, so every tool has the same server and the same connection. The time runs until the large photo has arrived, and it changes with your connection."
    >
      <p
        aria-live="polite"
        className="min-h-21 border-b border-line px-4 py-3 text-sm text-pretty text-muted sm:min-h-0 sm:px-5"
      >
        {keepName(status)}
      </p>
      <ul
        className={cx(
          "grid gap-x-3 px-4 py-5 sm:gap-x-6 sm:px-5",
          tools.length === 2 ? "grid-cols-2" : "grid-cols-3"
        )}
      >
        {tools.map(({ name, recording }, index) => {
          const own = index === 0;
          const results = loads[recording];
          const latest = results?.at(-1);
          const loading = connected && queue[0]?.recording === recording;
          return (
            <li key={recording} className="min-w-0">
              <p
                className={cx(
                  "text-[0.8125rem] leading-snug max-sm:min-h-9 sm:text-sm",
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
                {latest ? `${formatKb(latest.photosKb)} of photos` : "…"}
                <br />
                {latest
                  ? latest.scriptsKb > 0
                    ? `${formatKb(latest.scriptsKb)} of JavaScript`
                    : "No JavaScript"
                  : "…"}
              </p>
              <Frame
                // a new frame for each press, which starts out empty
                key={`${screen} ${presses}`}
                screen={screen}
                title={`The page with ${name}`}
                src={loading || here.includes(recording) ? pageUrl(recording) : undefined}
                onLoad={(frame) => loading && finish(recording, frame)}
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
  screen: PageScreen;
  title: string;
  src: string | undefined;
  onLoad: (frame: HTMLIFrameElement) => void;
}) {
  const room = React.useRef<HTMLDivElement>(null);
  const roomWidth = useElementWidth(room);
  const { width, height } = pages[screen];
  // as tall for a phone as for a laptop, so a pick moves nothing
  const shape = pages.Laptop.width / pages.Laptop.height;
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
            if (src && event.currentTarget.contentDocument?.URL !== "about:blank") {
              onLoad(event.currentTarget);
            }
          }}
        />
      )}
    </div>
  );
}
