import { describe, expect, it } from "vitest";
import { ladder } from "./ladder";
import {
  answer,
  distinctStops,
  empty,
  restart,
  summarize,
  type ImageRequest,
  type ProxyState,
} from "./proxy-model";

const request = (width: number, url = "towers.jpg"): ImageRequest => ({
  url,
  width,
  format: "avif",
});
const everyWidth = ladder.map((width) => request(width));

/** What the proxy did for a batch. Requests that shared a stop count once. */
function work(state: ProxyState, requests: ImageRequest[]) {
  const { routes } = answer(state, requests);
  return {
    downloads: distinctStops(routes, "download").length,
    decodes: distinctStops(routes, "decode").map((stop) => stop.scale),
    encodes: distinctStops(routes, "encode").map((stop) => stop.width),
  };
}

describe("answer", () => {
  it("does the work once for identical requests that arrive together", () => {
    expect(work(empty, Array(50).fill(request(800)))).toEqual({
      downloads: 1,
      decodes: [4],
      encodes: [800],
    });
  });

  it("makes all 19 widths from one download and four decodes", () => {
    expect(work(empty, everyWidth)).toEqual({
      downloads: 1,
      decodes: [8, 4, 2, 1],
      encodes: ladder,
    });
  });

  it("answers a request it has seen from memory", () => {
    const { state } = answer(empty, [request(800)]);

    expect(answer(state, [request(800)]).routes).toEqual([[{ kind: "memory" }]]);
  });

  it("starts a new width from the pixels it still has", () => {
    const { state } = answer(empty, [request(800)]);

    // 900 is cut from the same quarter-size decode, 1200 is not
    expect(work(state, [request(900), request(1200)])).toEqual({
      downloads: 0,
      decodes: [2],
      encodes: [900, 1200],
    });
  });

  it("downloads the photo from a second url, then sends the file it already has", () => {
    const { state } = answer(empty, [request(800)]);

    expect(answer(state, [request(800, "copy.jpg")]).routes).toEqual([
      [{ kind: "download", url: "copy.jpg" }, { kind: "memory" }],
    ]);
  });
});

describe("restart", () => {
  const { state } = answer(empty, [request(800)]);

  it("keeps the files on disk", () => {
    expect(answer(restart(state), [request(800)]).routes).toEqual([[{ kind: "disk" }]]);
  });

  it("forgets the photo and its pixels, so a new width starts over", () => {
    expect(work(restart(state), [request(900)])).toEqual({
      downloads: 1,
      decodes: [4],
      encodes: [900],
    });
  });
});

describe("summarize", () => {
  const { state } = answer(empty, everyWidth);

  it("counts the work and the visitors who shared it", () => {
    expect(summarize(answer(empty, Array(50).fill(request(800))).routes)).toBe(
      "The proxy downloaded the photo once, decoded it once and made one file. All 50 visitors got it."
    );
  });

  it("names the one place every file came from", () => {
    expect(summarize(answer(state, everyWidth).routes)).toMatch(/^Every answer came from memory\./);
    expect(summarize(answer(restart(state), everyWidth).routes)).toMatch(
      /^Every answer came from disk\./
    );
  });

  it("names both places when the files came from two", () => {
    // after a restart, one request brings its file back into memory
    const afterOne = answer(restart(state), [request(800)]).state;

    expect(summarize(answer(afterOne, everyWidth).routes)).toMatch(
      /^The proxy sent 18 files from disk and 1 from memory\./
    );
  });
});
