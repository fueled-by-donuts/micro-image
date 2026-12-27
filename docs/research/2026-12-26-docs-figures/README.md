# When does `<Image>` start its download, and how big is the file?

On a phone, an eager `<Image>` with a written `sizes` asks for its photo 184 ms into the page load, and the default lazy one at 227 ms. An eager `<Image>` without `sizes` waits for React and asks at 777 ms, so its photo appears 508 ms later. For a 412px screen at DPR 1.75, the first two fetch a 24,100 B AVIF of a 3,580,492 B JPEG.

**Measured on.** 2026-12-26, commit `f1e0983`, Apple M2 Max (12 cores), macOS 26.5.1, Node 24.22.3, React 19.2.8, Chromium 161.0.8219.4 (headless shell, driven by playwright-core 1.56.1). File sizes come from the proxy deployed at `images.sirois.xyz` that day.

## Results

One page with one photo above the text, server-rendered and hydrated with the published component. The browser is a 412×823 phone at DPR 1.75 with a CPU slowed 4×, 1.6 Mbps and 150 ms of latency. Each row is the median of 15 loads by paint time, in milliseconds from the document request:

| `<Image>`                       | photo requested | photo downloaded | React hydrated | photo painted | painted, all 15 loads | file |
| ------------------------------- | --------------: | ---------------: | -------------: | ------------: | --------------------: | ---: |
| `loading="eager" sizes="100vw"` |          184 ms |           587 ms |         863 ms |        608 ms |            604–620 ms | 800w |
| the default, `loading="lazy"`   |          227 ms |           621 ms |         826 ms |        648 ms |            632–672 ms | 800w |
| `loading="eager"`               |          777 ms |          1083 ms |         754 ms |       1116 ms |          1092–1408 ms | 900w |

The last row fetches a wider file because the component rounds the box it measures up to the next 100px: 412px becomes 500px, which is 875 device pixels.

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

The three files the comparison page lets a reader compare up close, the docs photo at 1200px. The score is SSIMULACRA2 against a lossless 1200px resize of the original. The page's tables come from [the run of 2026-12-24](../2026-12-24-comparison-rust-proxy/) on an amd64 machine, where next/image's AVIF is 389 B smaller:

| File                                          |     Size | Score | Size on 2026-12-24 | Score on 2026-12-24 |
| --------------------------------------------- | -------: | ----: | -----------------: | ------------------: |
| micro-image, AVIF from the deployed proxy     | 51,755 B |  65.7 |           51,755 B |                65.7 |
| next/image, AVIF, `quality={75}` (encodes 55) | 67,045 B |  66.9 |           66,656 B |                66.7 |
| next/image, WebP, `quality={75}`              | 76,760 B |  64.9 |           76,760 B |                64.9 |

## Checked and not checked

- A second run of the timeline two hours later kept the order and painted the photo at 592, 628 and 1056 ms (`raw/load-timeline.txt`).
- `photo-bytes.mjs` stops if the proxy answers in another format than the one asked for. A second run gave the same bytes for all 57 files.
- The photo is served from the page's own server, already encoded. A proxy on its own domain adds a connection to all three rows. That was not measured.
- The page's only JavaScript is React and the component, 60 KB gzip. A real app hydrates later, and only the last row waits for that. This is reasoning from the mechanism, not a measurement.
- Chromium only. Safari and Firefox were not timed.
- `quality-files.mjs` calls the optimizer inside Next.js 16.2.12 directly, and a second run gave the same bytes for all three files. The figure prints the scores as whole numbers, which are the same in both runs.

## Reproduce

```sh
npm run build
node docs/research/2026-12-26-docs-figures/harness/photo-bytes.mjs
node docs/research/2026-12-26-docs-figures/harness/load-timeline.mjs
node docs/research/2026-12-26-docs-figures/harness/srcset-cost.mjs
node docs/research/2026-12-26-docs-figures/harness/quality-files.mjs
npm run format
```

`CHROMIUM=<path>` picks the browser for the timeline. The first two write the JSON files that the docs figures read, in `apps/docs/src/figures/data/`. The last one writes the three images in `apps/docs/public/comparison/`; `quality/run.sh` in the 2026-12-24 folder holds the scoring.

## Feeds

The figures on the docs home page, How It Works, Usage, The Proxy and Comparison.
