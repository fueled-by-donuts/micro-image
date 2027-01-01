# Which widths should `srcset` offer above 1900px?

The scores of the enlarged 1900px file are superseded by [2026-12-31-paper-tree](../2026-12-31-paper-tree/README.md): sharp's enlargement cost them 10 to 25 points. The wider files still score higher.

2000 to 3600px every 200px, and 3840px, when the source's size is known. An image of unknown size should still stop at 1900px.

**Measured on.** 2026-12-31, commit `c7aa7f5`. The proxy was the published Rust image (`ghcr.io/fueled-by-donuts/micro-image-cache:latest`, AVIF quality 56) on Linux, an i9-13900KS with 32 threads, otherwise idle. Scores were computed on macOS with sharp 0.35.6 and `ssimulacra2`.

## Results

### Which steps

Five photos wider than 3840px. "Too heavy" is how much larger the chosen file is than one made for the exact width, in KB of AVIF, averaged over the photos. HTML is what the added widths cost one image, and a page of 12.

| Widths added                 | How many | HTML raw, per image | gzip, 1 / 12 images | brotli 4, 1 / 12 images | Too heavy, any width from 1910 to 3840px | Too heavy, full-width 2x screens | Too heavy, common content widths at 2x |
| ---------------------------- | -------- | ------------------- | ------------------- | ----------------------- | ---------------------------------------- | -------------------------------- | -------------------------------------- |
| 3840                         | 1        | 120 B               | 6 / 59 B            | 5 / 47 B                | 197 KB                                   | 148 KB                           | 282 KB                                 |
| 2560, 3840                   | 2        | 240 B               | 13 / 117 B          | 13 / 57 B               | 108 KB                                   | 116 KB                           | 108 KB                                 |
| 2400, 3000, 3840             | 3        | 360 B               | 18 / 168 B          | 22 / 91 B               | 67 KB                                    | 81 KB                            | 54 KB                                  |
| 2200, 2600, 3100, 3840       | 4        | 480 B               | 25 / 215 B          | 29 / 193 B              | 54 KB                                    | 37 KB                            | 37 KB                                  |
| every 400                    | 5        | 600 B               | 31 / 282 B          | 33 / 219 B              | 37 KB                                    | 20 KB                            | 37 KB                                  |
| every 300                    | 7        | 840 B               | 43 / 378 B          | 47 / 274 B              | 27 KB                                    | 25 KB                            | 26 KB                                  |
| 2100 to 3700 every 200, 3840 | 10       | 1200 B              | 59 / 522 B          | 52 / 374 B              | 18 KB                                    | 15 KB                            | 16 KB                                  |
| 2000 to 3600 every 200, 3840 | 10       | 1200 B              | 60 / 522 B          | 52 / 365 B              | 18 KB                                    | 18 KB                            | 13 KB                                  |
| every 100                    | 20       | 2400 B              | 109 / 1038 B        | 61 / 907 B              | 9 KB                                     | 8 KB                             | 6 KB                                   |

The browser's file changes size by tens of KB between these sets, and the compressed HTML by tens of bytes. Going from 400px to 200px steps halves the waste and costs 600 bytes of raw HTML. Going on to 100px steps saves 9 KB more, and doubles the HTML and the number of files the proxy may have to make. That choice is a judgment, not a measured optimum.

### What the 1900px limit costs

Median SSIMULACRA2 score of the same five photos (100 is identical to the original):

| Pixels the box shows | File   | 1900px file, enlarged | New file |
| -------------------- | ------ | --------------------- | -------- |
| 2000                 | 2000px | 38.6                  | 70.7     |
| 2560                 | 2600px | 38.4                  | 68.7     |
| 2880                 | 3000px | 35.5                  | 68.3     |
| 3456                 | 3600px | 31.5                  | 69.0     |
| 3840                 | 3840px | 27.5                  | 72.3     |

### What the proxy does for a wider file

The time to make one AVIF with the source already downloaded, one request each:

| Width  | Smallest of the five | Largest of the five |
| ------ | -------------------- | ------------------- |
| 1900px | 331 ms               | 721 ms              |
| 2600px | 546 ms               | 1,195 ms            |
| 3000px | 688 ms               | 1,527 ms            |
| 3840px | 992 ms               | 2,126 ms            |

### Why an image of unknown size stays at 1900px

The proxy never enlarges, so it can answer `width=3000` with a 2000px file. A browser takes the image's own size from the `3000w` label. With `object-fit: none`, which is `<Image>`'s default, Chromium and Firefox then painted that photo 1000px wide in a 1500px box. WebKit filled the box. With `cover`, all three filled it.

The same happens to a known but tall photo, because the proxy caps the height at 4096px. A 4000×6000 photo therefore stops at 2730px.

### On a page with 12 photos

A photography page at 10 Mbit/s with 40 ms of delay, quality 62, the first photo, median of 9 loads in Chromium. The scores and totals are over all 12 photos, 10 of them 3000px wide and 2 of them 1600px.

| 2x screen | Widths to 1900px | With the wider widths |
| --------- | ---------------- | --------------------- |
| 1440×900  | 269 KB, 618 ms   | 304 KB, 642 ms        |
| 1920×1080 | 269 KB, 619 ms   | 611 KB, 978 ms        |
| 2560×1440 | 269 KB, 619 ms   | 747 KB, 1,107 ms      |

| 2x screen | Median score to 1900px | With the wider widths | All 12 photos, before and after |
| --------- | ---------------------- | --------------------- | ------------------------------- |
| 1440×900  | 50.6                   | 78.3                  | 2,366 → 2,545 KB                |
| 1920×1080 | 51.0                   | 78.9                  | 2,506 → 4,139 KB                |
| 2560×1440 | 61.0                   | 78.3                  | 2,607 → 4,992 KB                |

The HTML of that page went from 54,257 to 61,997 bytes, 6,998 to 7,406 after gzip and 6,411 to 6,701 after brotli.

## Checked and not checked

- Both proxies answer all ten widths with the same bytes as WebP, and 3840px as AVIF (`apps/cache-rust/parity.mjs`).
- Which widths visitors really need was not measured. The averages count every width, or every screen in the list, once.
- The sharpness gain is a score. Two photos compared side by side at the 1440×900 size looked the same to one reader.
- Only photos were measured. The page is not in this repo, so its tables can't be reproduced from here.

## Reproduce

Put wide photos in `scratch/src` and serve them at `ORIGIN`. Four of the five came from Wikimedia Commons: "AB BDe 4-4 Jakobsbad - Urnäsch", "Dominostein edelherb", "Brazil Belém Las Docas 02" and "San marcos bullfight 04". The fifth is the docs photo.

```sh
PROXY=http://localhost:4000/cache ORIGIN=http://localhost:8080 node harness/variants.mjs
node harness/ladders.mjs
node harness/scores.mjs
PLAYWRIGHT=<path to playwright-core> node harness/narrow-file.mjs
```
