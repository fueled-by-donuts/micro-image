# How fast is micro-image when every tool knows how wide the image is?

micro-image finishes first in all 12 tests against next/image (WebP and AVIF), a plain img and @unpic/react. Its lead over next/image is 8–435 ms, and 6–352 ms over next/image with AVIF.

**Measured on.** 2026-12-28, Intel i9-13900KS, Docker on WSL2, Node 24, Chromium 141 (Playwright 1.56.1), imgproxy 4.0.26, Next 16.2.12. The proxy is the published container, `ghcr.io/fueled-by-donuts/micro-image-cache:latest`, for amd64. Median of 9 loads per cell, 10 Mbps, 40 ms of latency.

## What changed since 2026-12-24

**Every row has the right `sizes`.** The next/image rows used `sizes="100vw"`, so a 240px thumbnail on the laptop took 741 ms. With `sizes="240px"` it takes 171 ms, and micro-image takes 128 ms.

**The page and every image server share one address.** Chromium opens six HTTP/1.1 connections to each address. next/image's photo came from the page's own server and took one of the six, so one script fewer shared the 10 Mbps. Every other row's photo came from a second server and shared it with six scripts. For the same 25 KB in the desktop grid cell, a plain img took 190 ms and next/image 167 ms. Behind one address, they take 168 ms and 166 ms.

The first run with the right `sizes` still used two addresses. In it, micro-image finished after next/image's AVIF in two cells: 165 against 156 ms for the desktop grid cell, and 189 against 184 ms for the phone thumbnail. Behind one address, it is 149 against 157 ms, and 167 against 186 ms. Both runs are in `raw/`.

## Other connections

The same 12 tests, without the lazy grid, median of 5 loads. micro-image finishes first in every one, against every tool.

| Connection       | 768px photo on the laptop: micro-image | next/image | next/image, AVIF | Lead over next/image, all 12 |
| ---------------- | -------------------------------------: | ---------: | ---------------: | ---------------------------: |
| 1.6 Mbps, 150 ms |                               1,523 ms |   1,967 ms |         1,845 ms |                  43–2,668 ms |
| 10 Mbps, 40 ms   |                                 280 ms |     353 ms |           332 ms |                     8–435 ms |
| 50 Mbps, 20 ms   |                                  86 ms |     104 ms |            98 ms |                      1–91 ms |

A lead of 1 or 2 ms, for the desktop thumbnail at 50 Mbps, is within the noise. These runs shared the machine: up to three benchmarks ran at once, each on its own ports. The 10 Mbps cells of the same session came within 5 ms of the run above.

## JavaScript

`javascript.mjs` bundles each published package with one image, minified and without React. After gzip: `@micro-image/image` 0.0.6 and 0.0.7 are 2.2 KB, `next/image` 16.2.12 is 6.5 KB, `@unpic/react` 1.0.2 is 7.8 KB and its Next.js entry is 9.1 KB. The page said 1.8 KB for micro-image, measured before 0.0.6. The benchmark page loads the same JavaScript for every row, so the load times don't include these differences.

To run it: `npm i @micro-image/image@0.0.6 @unpic/react@1.0.2 next@16.2.12 react@19 react-dom@19 rolldown@1.2.1`, then `node javascript.mjs`.

## Checked and not checked

- No cell failed or needed a retry.
- The order holds outside the noise in 11 of 12 cells: micro-image's slowest load beats the fastest load of next/image's AVIF. In the desktop thumbnail the two overlap (103–111 against 102–114 ms).
- A proxy on its own domain needs a second connection, with DNS and TLS. This benchmark doesn't include that cost, and didn't before either: DevTools throttling adds latency to requests, not to connections.
- Another container used about two CPU threads of the same machine during the run.

## Reproduce

Start the proxy's container on port 4100 with `TRUSTED_ORIGINS=http://127.0.0.1:3101`, and imgproxy with `IMGPROXY_AUTO_AVIF=true`, `IMGPROXY_AUTO_WEBP=true`, `IMGPROXY_QUALITY=75`, `IMGPROXY_FORMAT_QUALITY=webp=75,avif=50` and `IMGPROXY_AVIF_SPEED=6`. Then:

```sh
BENCH_PROXY_RUNNING=1 BENCH_IMGPROXY_URL=http://127.0.0.1:4300 BENCH_RUNS=9 \
BENCH_LAYOUTS=full,column,grid,thumb BENCH_VIEWPORTS=375@3,1280@2,1920@1 \
BENCH_STRATEGIES=shipped+sizes,next-image+sizes,exact,unpic,shipped-imgproxy+sizes \
npm run benchmark -w @micro-image/docs
```

For the other connections, add `BENCH_LAZY=off BENCH_RUNS=5` with `BENCH_MBPS=1.6 BENCH_LATENCY=150` or `BENCH_MBPS=50 BENCH_LATENCY=20`.

For the AVIF row, add `images: { formats: ["image/avif", "image/webp"] }` to `apps/docs/next.config.js`, build again, and run only `next-image+sizes`.

## Feeds

`apps/docs/src/figures/benchmark.ts`, which the comparison page and the home page read.
