# Which default AVIF quality matches next/image?

Quality 56 at 4:2:0, and 55 at 4:4:4. Over 46 cases, micro-image then scores 1.2 SSIMULACRA2 points higher than next/image's AVIF at the median, at 0.98× the bytes. At the old default, 50, it scored 3.2 points lower, at 0.81× the bytes. The new AVIF files are 1.23× the size of the old ones.

**Measured on.** 2026-12-31, commit `99b481d` with the new defaults, Intel i9-13900KS, Docker on WSL2, amd64, Node 24, Chromium 141 (Playwright 1.56.1), Next 16.2.12, imgproxy 4.0.26, ipx 4.1.0. "Old" is the published container of the day before. SSIMULACRA2 comes from libjxl's `ssimulacra2`.

## Quality and size

10 images at widths from 256px to 1920px, 46 cases, the same as in [`2026-12-24-comparison-rust-proxy`](../2026-12-24-comparison-rust-proxy/README.md). next/image's files and scores are from there: AVIF at quality 55 and 4:4:4, WebP at quality 75. Each cell is the median, with the range in brackets.

| Comparison                     | Cases |             Bytes |                 Score | Lower score in |
| ------------------------------ | ----: | ----------------: | --------------------: | -------------: |
| new against old                |    46 | 1.23× (1.07–1.34) |   +4.6 (+1.1 to +7.3) |              0 |
| new against old, 4:2:0 photos  |    19 | 1.25× (1.22–1.28) |   +5.1 (+3.5 to +7.3) |              0 |
| new against old, other sources |    27 | 1.16× (1.07–1.34) |   +3.6 (+1.1 to +5.6) |              0 |
| old against next/image's AVIF  |    46 | 0.81× (0.45–1.33) |  −3.2 (−16.2 to +5.6) |             40 |
| new against next/image's AVIF  |    46 | 0.98× (0.55–1.76) | +1.2 (−10.8 to +11.1) |             18 |
| old against next/image's WebP  |    46 | 0.71× (0.49–1.22) |  +0.7 (−10.4 to +9.2) |             21 |
| new against next/image's WebP  |    46 | 0.84× (0.61–1.55) |  +4.7 (−5.3 to +12.4) |              6 |

WebP and JPEG files didn't change.

**The 4:4:4 quality.** `AVIF_CHROMA=auto` uses 4:4:4 for PNG, WebP and 4:4:4 JPEG sources. Its quality should give a photo the same score as 4:2:0 at 56. Measured on the 19 cases with a 4:2:0 JPEG source:

| 4:4:4 quality | Bytes against 4:2:0 at 56 |                Score |
| ------------: | ------------------------: | -------------------: |
|            53 |                     0.88× | −2.36 (−4.2 to −0.9) |
|            54 |                     0.93× | −1.13 (−2.5 to +0.3) |
|        **55** |                 **0.99×** | −0.02 (−0.6 to +0.9) |
|            56 |                     1.04× | +1.09 (+0.7 to +1.6) |
|            57 |                     1.04× | +1.09 (+0.7 to +1.6) |

56 and 57 make the same files.

## Load times

The 12 tests of [`2026-12-28-comparison-sizes`](../2026-12-28-comparison-sizes/README.md), median of 9 loads, 10 Mbps, 40 ms of latency. Milliseconds until the photo has arrived:

| Screen and layout     | micro-image, old | micro-image, new | next/image WebP | next/image AVIF |
| --------------------- | ---------------: | ---------------: | --------------: | --------------: |
| Desktop, full width   |              311 |              345 |             364 |             338 |
| Desktop, 768px column |              165 |              194 |             212 |             199 |
| Desktop, grid cell    |              152 |              164 |             166 |             156 |
| Desktop, thumbnail    |              109 |              116 |             112 |             109 |
| Laptop, full width    |              315 |              342 |             773 |             680 |
| Laptop, 768px column  |              284 |              306 |             363 |             339 |
| Laptop, grid cell     |              252 |              275 |             359 |             339 |
| Laptop, thumbnail     |              132 |              138 |             163 |             157 |
| Phone, full width     |              246 |              266 |             276 |             267 |
| Phone, 768px column   |              231 |              249 |             264 |             250 |
| Phone, grid cell      |              134 |              142 |             168 |             160 |
| Phone, thumbnail      |              169 |              195 |             202 |             182 |

At quality 50, micro-image was first in all 12. At 56 it is ahead of next/image's WebP in 11. Against its AVIF, it is 5–338 ms ahead in six, within 1 ms in two, and 7–13 ms behind in four. Two repeats of 5 loads (`raw/browser-repeat-*`) put the same tool first wherever the gap is over 2 ms.

At 1.6 Mbps and 150 ms (`raw/slow*`), the photo in the laptop's 768px column takes 1,630 ms, 1,959 ms with next/image's WebP and 1,837 ms with its AVIF. The desktop grid cell takes 893 ms, against 844 ms with its AVIF. At 50 Mbps and 20 ms (`raw/fast*`), the photo takes 95, 114 and 104 ms.

## CPU

CPU per image against quality 50, both containers in the same run:

| Work                                  |               CPU |
| ------------------------------------- | ----------------: |
| One AVIF at 800px, 12 kinds of source | 1.05× (0.97–1.13) |
| 19 AVIF widths of a 5272px photo      |             1.02× |

For the 19 widths, micro-image uses 0.41× imgproxy's CPU with both at quality 56. It was 0.39× at 50. next/image uses more CPU than micro-image in all 34 conversions, as before, and its AVIF files are 1.00–1.14× the size.

## The docs figures

`raw/load-timeline.txt` has the page load on a phone, old and new in the same session. The photo grew from 24,270 to 30,657 B with its headers, and is on screen at 640 ms instead of 584 ms (eager), 656 instead of 604 ms (lazy), and 1,084 instead of 1,060 ms (built in the browser). The page's JavaScript is 68 KB in this run and was 60 KB on 2026-12-30.

## Checked and not checked

- The old container made files of the same size as on 2026-12-24 in all 46 cases, and the scores agree within 0.26 points. The two dates used two builds of the metric.
- The old container's 12 load times came within 8 ms of the ones published on 2026-12-28.
- Another container used about 16 of the machine's 32 threads during every run. The other servers took 1.48× the CPU time of 2026-12-27, so `raw/cpu.tsv` is good for ratios only, and the docs keep the older times.
- imgproxy encodes each photo again for every load, so the busy machine slowed its row to 287–1,264 ms, from 221–868 ms. The docs keep its older times. Its file sizes are new.
- The pages against one tool each (`apps/docs/src/pages/vs/`) showed recordings at quality 50 when this was written. They were recorded and measured again at 56 later the same day.
- One metric. Butteraugli was not measured again.
- Chromium only.

## Reproduce

Start three proxy containers with `ALLOWED_IMAGE_ORIGINS=http://127.0.0.1:7100`: this branch's on port 4201, the same with `AVIF_CHROMA=4:4:4` on 4202, and the older one on 4203. The images are the ones of the 2026-12-24 folder.

```sh
H=docs/research/2026-12-31-avif-default-quality/harness
node $H/encode.mjs <images> <output>
node $H/score.mjs <images> <output> docs/research/2026-12-31-avif-default-quality/raw/scores.tsv
python3 $H/analyse.py
python3 $H/cpu.py
```

The browser commands are in the 2026-12-28 folder, with `avif=56` in imgproxy's `IMGPROXY_FORMAT_QUALITY`. The CPU commands are in [`2026-12-27-comparison-faster-libraries`](../2026-12-27-comparison-faster-libraries/README.md), with the older container as `main`, this branch's as `pr` and `AVIF_QUALITY=56`. The timeline and the photo's sizes come from `2026-12-26-docs-figures/harness`, with `PROXY` set to this branch's container.

## Feeds

`avifQuality` and `avifQuality444` in `apps/cache/src/server.ts`, the same two in `apps/cache-rust/src/options.rs`, ADR 0009, and the figures and the comparison page of the docs.
