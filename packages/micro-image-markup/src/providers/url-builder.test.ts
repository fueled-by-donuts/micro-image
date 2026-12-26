import { afterEach, describe, expect, it, vi } from "vitest";
import * as microImage from "./micro-image";
import * as ipx from "./ipx";
import * as imgproxy from "./imgproxy";

const URL_BASE = "http://proxy";
const SRC = "https://example.com/cat.jpg";

afterEach(() => {
  vi.restoreAllMocks();
});

/** `urlBuilder` is what the srcset uses; `generateUrl` is pinned by each provider's own tests. */
describe.each([
  ["micro-image", microImage],
  ["ipx", ipx],
  ["imgproxy", imgproxy],
])("%s urlBuilder", (_, provider) => {
  it("builds the same url as generateUrl at every width, whatever the options", () => {
    const optionSets = [
      {},
      { quality: 60 },
      { format: "webp", blur: 3 },
      { format: "original", quality: 0 },
      // the builder takes the width per call, so one left in the options is not used
      { width: 7 },
    ];
    for (const src of [SRC, "https://example.com/ñ a.gif?v=1#x"]) {
      for (const options of optionSets) {
        const urlForWidth = provider.urlBuilder({ ...options, url: URL_BASE, src });
        for (const width of [100, 850, 1900, undefined]) {
          expect(urlForWidth(width)).toBe(
            provider.generateUrl({ ...options, url: URL_BASE, src, width })
          );
        }
      }
    }
  });

  it("encodes the source once, not once per width", () => {
    const encoder = vi.spyOn(globalThis, provider === imgproxy ? "btoa" : "encodeURIComponent");

    const urlForWidth = provider.urlBuilder({ url: URL_BASE, src: SRC });
    for (let width = 100; width <= 1900; width += 100) urlForWidth(width);

    expect(encoder.mock.calls.filter(([value]) => value === SRC)).toHaveLength(1);
  });
});
