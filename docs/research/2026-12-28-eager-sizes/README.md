# How long does an eager image take without a written `sizes`, now that the server's HTML carries one?

236 ms on a phone and 299–301 ms on a laptop or desktop, in every layout. That is 22–441 ms before
next/image with `sizes="100vw"`. Before the change, micro-image finished after next/image on a phone.

**Measured on.** 2026-12-28, the change merged as `eee66aa` (`head`) against its parent `0475452`
(`base`), Intel i9-13900KS, Docker on WSL2, Node 24, Chromium 141 (Playwright 1.56.1), the published
amd64 proxy container. Median of 3 loads after a warm-up, 10 Mbps, 40 ms of latency, two rounds of
each side. The JavaScript sizes are from 2026-12-30.

## Results

Milliseconds until the eager image finished, the average of two rounds, with its download size.

| Screen, layout      | Before       | After        | `sizes` written | next/image, WebP |
| ------------------- | ------------ | ------------ | --------------- | ---------------- |
| Phone, full width   | 344 · 51 KB  | 236 · 51 KB  | 236 · 51 KB     | 269 · 75 KB      |
| Phone, grid cell    | 318 · 15 KB  | 236 · 51 KB  | 135 · 11 KB     | 268 · 75 KB      |
| Laptop, full width  | 397 · 117 KB | 300 · 117 KB | 298 · 117 KB    | 735 · 665 KB     |
| Laptop, thumbnail   | 316 · 15 KB  | 300 · 117 KB | 132 · 11 KB     | 750 · 665 KB     |
| Desktop, full width | 397 · 117 KB | 300 · 117 KB | 302 · 117 KB    | 349 · 175 KB     |
| Desktop, thumbnail  | 302 · 5 KB   | 301 · 117 KB | 110 · 5 KB      | 346 · 175 KB     |

The other cells are in `raw/`. Without a written `sizes`, the file is as wide as the window, so a
narrow image downloads more than before for about the same time.

`harness/javascript.mjs` bundles each published package with one image, minified and without React:
`@micro-image/image` 0.0.7 is 4.7 KB, 2.2 KB after gzip and 2.0 KB after brotli.

## Checked and not checked

- next/image with WebP ran in every round. Its times are within 9 ms of the 2026-12-24 ones on the
  comparison page, so the new rows can sit beside the old ones.
- next/image with AVIF and imgproxy did not run again. The 22 ms above compares with the AVIF times
  of 2026-12-24.

## Reproduce

Start the proxy's container with `TRUSTED_ORIGINS` set to the docs app's address, then:

```sh
BENCH_PROXY_RUNNING=1 BENCH_STRATEGIES=shipped,shipped+sizes,exact,next-image,unpic \
npm run benchmark -w @micro-image/docs
```

For the JavaScript sizes, in an empty folder:
`npm i @micro-image/image@0.0.7 @unpic/react@1.0.2 next@16.2.12 react@19 react-dom@19 rolldown@1.2.1`,
then `node javascript.mjs`.

## Feeds

`apps/docs/src/pages/comparison.tsx` and ADR 0015.
