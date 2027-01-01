# How fast is micro-image over HTTP/2, against Next.js 16.5.3?

Ahead of next/image's default WebP by more than 3 ms in 9 of 12 tests, and level in the other three. With AVIF on, next/image is ahead by 5–34 ms in six, level in four, and behind in two. At the same SSIMULACRA2 score, both make AVIF files of the same size.

**Measured on.** 2027-01-01, the branch of this folder on top of `d642d8c`, Intel i9-13900KS, Docker on WSL2, amd64, 16 hardware threads for everything, Node 24, Chromium 141 (Playwright 1.56.1), Next 16.5.3 (sharp 0.35.6), imgproxy 4.0.26. The proxy is the published container of revision `0a140c8`, with AVIF at quality 56. The load average was under 2 at the start of every run.

## Load times

Milliseconds until the first photo has arrived. Median of 9 loads, 10 Mbps, 40 ms of latency, HTTP/2 with urgent files first. Every tool has the right `sizes` and a high fetch priority.

| Screen and layout     | micro-image | next/image WebP | next/image AVIF | Plain img WebP | @unpic/react |
| --------------------- | ----------: | --------------: | --------------: | -------------: | -----------: |
| Desktop, full width   |         210 |             228 |             176 |            229 |          230 |
| Desktop, 768px column |         116 |             123 |             111 |            122 |          123 |
| Desktop, grid cell    |         112 |             115 |             104 |            120 |          112 |
| Desktop, thumbnail    |          98 |              97 |              96 |             97 |           97 |
| Laptop, full width    |         211 |             611 |             415 |            611 |          612 |
| Laptop, 768px column  |         176 |             229 |             176 |            229 |          230 |
| Laptop, grid cell     |         151 |             231 |             176 |            236 |          229 |
| Laptop, thumbnail     |         103 |             112 |             104 |            112 |          112 |
| Phone, full width     |         144 |             152 |             130 |            152 |          153 |
| Phone, 768px column   |         137 |             143 |             123 |            143 |          153 |
| Phone, grid cell      |         105 |             123 |             106 |            114 |          152 |
| Phone, thumbnail      |         116 |             119 |             109 |            120 |          119 |

Two repeats of 5 loads (`raw/browser-repeat-*`) without imgproxy point the same way for every gap over 3 ms between micro-image and another tool. The 123 ms of next/image in the phone's grid cell was 113 ms in both.

At full width on the laptop, micro-image's lead comes from a file that is too narrow: 1900px for a box of 2560px. The benchmark doesn't use the build plugin, which adds wider files.

## What moved the numbers since 2026-12-31

The same 12 tests, one change at a time. 5 loads each, micro-image and next/image's WebP:

| Run                                                  | Phone, full width | Laptop, 768px column | Laptop, full width | Desktop, full width |
| ---------------------------------------------------- | ----------------: | -------------------: | -----------------: | ------------------: |
| Published on 2026-12-31                              |         266 / 276 |            306 / 363 |          342 / 773 |           345 / 364 |
| Commit before `36c24dc`, Next 16.2.12, HTTP/1.1      |         262 / 274 |            297 / 350 |          334 / 740 |           332 / 351 |
| Commit `99b481d`, Next 16.5.3, HTTP/1.1              |         162 / 199 |            282 / 357 |          339 / 750 |           342 / 357 |
| This branch, HTTP/1.1, next/image with `preload`     |         162 / 193 |            281 / 358 |          341 / 751 |           339 / 357 |
| This branch, HTTP/2, next/image with `preload`       |         144 / 221 |            176 / 345 |          211 / 727 |           210 / 345 |
| This branch, HTTP/2, next/image with a high priority |         144 / 152 |            176 / 229 |          211 / 611 |           210 / 228 |

- **The dependency update of `36c24dc`**, with Next 16.5.3 in it, took about 100 ms off the phone. Which package did it was not tested.
- **HTTP/2** took most of the rest off the large photos, because the server sends them before the scripts.
- **`fetchPriority="high"` for next/image.** `preload` alone asks for the photo at a low priority. Over HTTP/2, that costs next/image up to 117 ms. Its docs recommend `loading="eager"` with `fetchPriority="high"`, so the benchmark now uses that.
- **Bytes.** micro-image's and the WebP files are within 1 KB of 2026-12-31, and that kilobyte is response headers. next/image's AVIF is 26–42% smaller: Next 16.5.3 encodes at `quality × 50/80`, which is 47 by default, and 16.2.12 at `quality − 20`, which is 55.
- **Widths above 1900px** changed nothing here. They need a photo whose size is known, and the benchmark's component doesn't know it.

## Quality and size

10 images at widths from 256px to 1920px, 46 cases, the same as in [`2026-12-24-comparison-rust-proxy`](../2026-12-24-comparison-rust-proxy/README.md). Each cell is the median, with the range in brackets.

| micro-image's AVIF against             | next/image AVIF (47, 4:4:4) | next/image WebP (75) |
| -------------------------------------- | --------------------------: | -------------------: |
| Bytes, default files                   |           1.32× (1.08–1.45) |    0.84× (0.61–1.55) |
| SSIMULACRA2, default files             |        +6.0 (+1.5 to +10.9) | +4.7 (−5.3 to +12.4) |
| Scores higher in                       |                    46 of 46 |             40 of 46 |
| Bytes at the same SSIMULACRA2          |           1.00× (0.98–1.04) |    0.72× (0.43–0.95) |
| Bytes at the same butteraugli (3-norm) |           0.99× (0.96–1.02) |    0.77× (0.40–0.99) |
| SSIMULACRA2 at the same bytes          |         −0.1 (−1.2 to +0.6) | +7.3 (+1.3 to +15.1) |

Against Next 16.2.12, micro-image needed 0.93× the bytes of the AVIF at the same score. That lead is gone. ADR 0009 chose quality 56 to match 16.2.12's score, so the default is now 6 points above next/image's.

## JavaScript

`javascript.mjs` of [`2026-12-28-comparison-sizes`](../2026-12-28-comparison-sizes/README.md), after gzip: `@micro-image/image` 0.0.14 is 2.1 KB, `next/image` 16.5.3 is 6.6 KB, `@unpic/react` 1.0.2 is 7.8 KB and its Next.js entry is 9.3 KB.

## Other connections

Median of 5 loads, without the lazy grid, for the 768px photo on the laptop:

| Connection       | micro-image | next/image WebP | next/image AVIF |
| ---------------- | ----------: | --------------: | --------------: |
| 1.6 Mbps, 150 ms |         868 |           1,202 |             868 |
| 10 Mbps, 40 ms   |         176 |             229 |             176 |
| 50 Mbps, 20 ms   |          64 |              75 |              64 |

## Checked and not checked

- No cell failed, needed a retry, or fetched different files between loads.
- Two other containers each used CPU in one of the samples taken every 45 seconds. The repeats agree with the main run.
- One photo in the browser tests. Chromium only.
- The proxy's CPU and memory were not measured again. Those numbers are against Next 16.2.12.
- `@micro-image/image` 0.0.13 in the browser. 0.0.14 adds a `className` prop.

## Reproduce

Start the proxy and imgproxy as in [`2026-12-28-comparison-sizes`](../2026-12-28-comparison-sizes/README.md), with `avif=56` in `IMGPROXY_FORMAT_QUALITY`, and run its browser commands. For the AVIF row, add `formats: ["image/avif", "image/webp"]` to `images` in `apps/docs/next.config.js` and build again.

For the quality numbers, give the proxy `UPSTREAM_MAX_BYTES=100000000`, because one source is 63 MB:

```sh
H=docs/research/2027-01-01-comparison-http2/harness
NODE_ENV=production node $H/encode.mjs <images> <output> $PWD/apps/docs
node $H/score.mjs <images> <output> docs/research/2027-01-01-comparison-http2/raw/scores.tsv
python3 $H/analyse.py
```

The images' hashes are in `../2026-12-23-encoder-cpu/harness/sources.sha256`.

## Feeds

`apps/docs/src/figures/benchmark.ts`, the comparison page and the home page.
