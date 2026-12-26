/**
 * What the proxy keeps, and which work a batch of requests makes it do. It follows
 * `App::answer` in apps/cache-rust/src/server.rs: memory, then disk, then download,
 * decode and encode, each one shared by every request that needs it. The memory and
 * disk budgets are left out, so nothing is ever evicted.
 */
import { decodeScale, photo, type Format } from "./ladder";

export interface ImageRequest {
  /** Where the photo is. The model knows one photo, which can have several URLs. */
  url: string;
  width: number;
  format: Format;
}

export interface ProxyState {
  /** Finished files, by the request and by the photo's content. */
  memory: ReadonlySet<string>;
  /** Finished files, by the request. They outlive a restart. */
  disk: ReadonlySet<string>;
  /** URLs whose original is still in memory. */
  originals: ReadonlySet<string>;
  /** Scales at which the decoded pixels are still in memory. */
  decoded: ReadonlySet<number>;
}

export const empty: ProxyState = {
  memory: new Set(),
  disk: new Set(),
  originals: new Set(),
  decoded: new Set(),
};

/** One piece of work, or one place a finished file was found. */
export type Stop =
  | { kind: "memory" | "disk" }
  | { kind: "download"; url: string }
  /** 8 decodes the photo at an eighth of its width. */
  | { kind: "decode"; scale: number }
  | { kind: "encode"; width: number };

const requestId = ({ url, width, format }: ImageRequest) => `${url} ${width} ${format}`;
/** The proxy hashes the photo's bytes for this, so the URL plays no part. */
const outputId = ({ width, format }: ImageRequest) => `${width} ${format}`;

function route(state: ProxyState, request: ImageRequest): Stop[] {
  if (state.memory.has(requestId(request))) return [{ kind: "memory" }];
  if (state.disk.has(requestId(request))) return [{ kind: "disk" }];

  const stops: Stop[] = [];
  if (!state.originals.has(request.url)) stops.push({ kind: "download", url: request.url });
  if (state.memory.has(outputId(request))) return [...stops, { kind: "memory" }];

  const scale = decodeScale(photo.width, request.width);
  if (!state.decoded.has(scale)) stops.push({ kind: "decode", scale });
  stops.push({ kind: "encode", width: request.width });
  return stops;
}

/**
 * Answers requests that arrive together. Two of them that need the same stop share
 * it: the second waits for the first.
 */
export function answer(
  state: ProxyState,
  requests: readonly ImageRequest[]
): { state: ProxyState; routes: Stop[][] } {
  const routes = requests.map((request) => route(state, request));
  const stops = routes.flat();
  const answered = requests.map(requestId);

  return {
    routes,
    state: {
      memory: new Set([...state.memory, ...answered, ...requests.map(outputId)]),
      disk: new Set([...state.disk, ...answered]),
      originals: new Set([
        ...state.originals,
        ...stops.flatMap((stop) => (stop.kind === "download" ? stop.url : [])),
      ]),
      decoded: new Set([
        ...state.decoded,
        ...stops.flatMap((stop) => (stop.kind === "decode" ? stop.scale : [])),
      ]),
    },
  };
}

/** A new process on the same disk. */
export function restart(state: ProxyState): ProxyState {
  return { ...empty, disk: state.disk };
}

export const stopId = (stop: Stop) => Object.values(stop).join(" ");

/** The distinct stops of one kind, in the order they were first needed. */
export function distinctStops<Kind extends Stop["kind"]>(routes: readonly Stop[][], kind: Kind) {
  const stops = new Map(routes.flat().map((stop) => [stopId(stop), stop]));
  return [...stops.values()].filter(
    (stop): stop is Extract<Stop, { kind: Kind }> => stop.kind === kind
  );
}

/** What the proxy did for a batch, in a sentence or two. */
export function summarize(routes: readonly Stop[][]): string {
  const downloads = distinctStops(routes, "download").length;
  const decodes = distinctStops(routes, "decode").length;
  const encodes = distinctStops(routes, "encode").length;
  const held = routes.filter((route) => !route.some(({ kind }) => kind === "encode")).length;

  if (encodes === 0) {
    if (downloads > 0) {
      return "The proxy downloaded the photo from its new URL, saw it was one it had, and sent the files it already made.";
    }
    const fromDisk = routes.filter(([stop]) => stop.kind === "disk").length;
    const source =
      fromDisk === 0
        ? "Every answer came from memory."
        : fromDisk === routes.length
          ? "Every answer came from disk."
          : `The proxy sent ${fromDisk} files from disk and ${routes.length - fromDisk} from memory.`;
    return `${source} Nothing was downloaded, decoded or encoded.`;
  }

  const work = [
    downloads > 0 ? "downloaded the photo once" : "still had the photo",
    decodes > 0
      ? `decoded it ${["once", "twice", "three times", "four times"][decodes - 1]}`
      : "still had its pixels",
  ];
  const files = encodes === 1 ? "one file" : `${encodes} files`;
  const rest =
    held > 0
      ? ` ${held === 1 ? "One file was" : `${held} files were`} already there.`
      : routes.length > encodes
        ? ` All ${routes.length} visitors got it.`
        : "";
  return `The proxy ${work.join(", ")} and made ${files}.${rest}`;
}
