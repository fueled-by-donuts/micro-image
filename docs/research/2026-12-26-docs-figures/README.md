# When does `<Image>` start its download, and how big is the file?

On a phone, an eager `<Image>` with a written `sizes` asks for its photo 170 ms into the page load, and the default lazy one at 195 ms. When React builds the page in the browser, the same eager `<Image>` asks at 644 ms, so its photo appears 364 ms later. For a 412px screen at DPR 1.75, the first two fetch a 24,100 B AVIF of a 3,580,492 B JPEG.

**Newer numbers.** On 2026-12-31 the proxy's default AVIF quality went from 50 to 56, so the timeline and the AVIF sizes were measured again. The docs figures read those: [`2026-12-31-avif-default-quality`](../2026-12-31-avif-default-quality/README.md). The numbers below are for quality 50.

**Measured on.** 2026-12-26, commit `f1e0983`, Apple M2 Max (12 cores), macOS 26.5.1, Node 24.22.3, React 19.2.8, Chromium 161.0.8219.4 (headless shell, driven by playwright-core 1.56.1). The timeline was measured again on 2026-12-30 with `@micro-image/image` 0.0.7 (commit `849de84`), Node 26.13.1 and Chromium 161.0.8219.4 (headless shell). File sizes come from the proxy deployed at `images.sirois.xyz` that day.

## Results

One page with one photo above the text, with the published component. The first two are server-rendered and hydrated. The last one's HTML is an empty element, and React builds the page in the browser. The browser is a 412×823 phone at DPR 1.75 with a CPU slowed 4×, 1.6 Mbps and 150 ms of latency. Each row is the median of 15 loads by paint time, in milliseconds from the document request:

| `<Image>`                                    | photo requested | photo downloaded | React hydrated | photo painted | painted, all 15 loads | file |
| -------------------------------------------- | --------------: | ---------------: | -------------: | ------------: | --------------------: | ---: |
| `loading="eager" sizes="100vw"`              |          170 ms |           568 ms |         783 ms |        576 ms |            572–580 ms | 800w |
| the default, `loading="lazy"`                |          195 ms |           584 ms |         782 ms |        592 ms |            584–604 ms | 800w |
| the first row, built by React in the browser |          644 ms |           919 ms |         681 ms |        940 ms |            928–952 ms | 800w |

Until 0.0.7, an eager `<Image>` without `sizes` waited for React even in server-rendered HTML. The 2026-12-26 runs in `raw/load-timeline.txt` show it. ADR 0015 changed that.

Bytes the proxy sends for the docs photo (5272×3948), six of the 19 widths:

| Width |      AVIF |      WebP |      JPEG |
| ----- | --------: | --------: | --------: |
| 100w  |     985 B |   1,486 B |   2,022 B |
| 400w  |   7,534 B |  11,670 B |  14,394 B |
| 800w  |  24,100 B |  36,698 B |  45,140 B |
| 1200w |  51,755 B |  76,760 B |  92,711 B |
| 1600w |  85,868 B | 125,340 B | 153,013 B |
| 1900w | 119,806 B | 175,092 B | 211,367 B |

HTML that `<Image>` adds over a plain `<img>`, most of it the 19 URLs of the srcset:

| Images on the page |      raw |    gzip |
| ------------------ | -------: | ------: |
| 1                  |  2,335 B |   284 B |
| 12                 | 28,056 B | 1,126 B |

## Checked and not checked

- The first two rows were 608 and 648 ms on 2026-12-26 with 0.0.5 (`raw/load-timeline.txt`), so they keep their order.
- `photo-bytes.mjs` stops if the proxy answers in another format than the one asked for. A second run gave the same bytes for all 57 files.
- The photo is served from the page's own server, already encoded. A proxy on its own domain adds a connection to all three rows. That was not measured.
- The page's only JavaScript is React and the component, 60 KB gzip. A real app hydrates later, and only the last row waits for that. This is reasoning from the mechanism, not a measurement.
- Chromium only. Safari and Firefox were not timed.

## Reproduce

```sh
npm run build
node docs/research/2026-12-26-docs-figures/harness/photo-bytes.mjs
node docs/research/2026-12-26-docs-figures/harness/load-timeline.mjs
node docs/research/2026-12-26-docs-figures/harness/srcset-cost.mjs
npm run format
```

`CHROMIUM=<path>` picks the browser for the timeline. The first two write the JSON files that the docs figures read, in `apps/docs/src/figures/data/`.

## Feeds

The figures on the docs home page, How It Works, Usage, The Proxy and Comparison.
