# Should micro-image's AVIF encode at 4:4:4?

Yes for anything that is not already a 4:2:0 JPEG, and probably for everything. At equal SSIMULACRA2, 4:4:4 needs 0.98–0.99× the bytes of 4:2:0 on photos and 0.95× on text and UI screenshots, and it reaches next/image's AVIF quality on every image, where 4:2:0 misses it by 2.1–2.6× on a text diagram. It costs 1.12× the encode CPU at one libvips thread on x86.

The jump from 1.53× to 1.79× on the text diagram at 1200w is not a regression in micro-image. next/image's own file scored 0.24 points higher on Linux than on the Mac. Near its ceiling, micro-image's 4:2:0 curve on that image gains 1.2 points per doubling of bytes, so a 0.24-point target shift moves the ratio by 15%.

**Proposal.** `AVIF_CHROMA=auto` encodes 4:4:4 at quality 49 unless the source is a JPEG that already stores chroma at half resolution. It fixes every text case, leaves 4:2:0 JPEG photos byte-identical, and so costs nothing on the most common photo input. The default stays 4:2:0 until JP decides. `AVIF_CHROMA=4:4:4` is the global variant.

**Measured on.** 2026-12-23, Intel i9-13900KS, Docker on WSL2 (linux/amd64), `node:24-bookworm`, Node 24.24.0. micro-image: sharp 0.35.3, libvips 8.18.3, libaom 3.14.1, libheif 1.23.1, effort 3, one libvips thread. next/image: Next 16.2.12's `optimizeImage()` at quality 75 (AVIF q55, sharp's default 4:4:4), its sharp 0.34.5 with libaom 3.13.1. Scorers: `ssimulacra2_rs` 0.5.2 and `butteraugli` 3-norm from `butteraugli-cli` 0.9.3, the same as the 2026-12-03 run.

## 1. Is 1.53× → 1.79× real?

Bytes micro-image's 4:2:0 needs to reach next/image's SSIMULACRA2, ÷ next/image's bytes. `>` means 4:2:0 never reached the score, even at quality 100.

| image             | width | Dec 3, arm64 | Dec 23, x86 | today, 1 thread | today, 32 threads | next/image score Dec 3 / Dec 23 / today | 4:2:0 score at q100 | points per doubling of bytes at the target |
| ----------------- | ----: | -----------: | ----------: | --------------: | ----------------: | --------------------------------------- | ------------------: | -----------------------------------------: |
| flat-graphic-text |  1920 |       >2.10× |      >2.12× |          >2.12× |            >2.15× | 86.5 / 86.9 / 86.9                      |                86.3 |                                          – |
| flat-graphic-text |  1200 |        1.53× |       1.79× |           1.79× |             1.90× | 85.7 / 86.0 / 86.0                      |                86.4 |                                       1.23 |
| flat-graphic-text |   828 |       >2.50× |      >2.54× |          >2.54× |            >2.57× | 86.4 / 86.0 / 86.0                      |                85.0 |                                          – |
| flat-graphic-text |   640 |       >2.48× |      >2.52× |          >2.52× |            >2.56× | 86.4 / 86.3 / 86.3                      |                85.7 |                                          – |
| flat-graphic-text |   256 |        1.16× |       1.19× |           1.19× |             1.20× | 86.2 / 86.3 / 86.3                      |                89.6 |                                       6.54 |
| ui-text-light     |  1920 |        1.24× |       1.26× |           1.26× |             1.26× | 83.5 / 83.5 / 83.5                      |                85.8 |                                       2.35 |
| ui-text-light     |  1200 |        1.22× |       1.23× |           1.23× |             1.29× | 83.0 / 83.4 / 83.4                      |                86.1 |                                       8.60 |

- **Today reproduces Dec 23 exactly.** Every file matched in bytes and score (360 of 360).
- **The target moved, not micro-image.** next/image's 1200w file went from 41,652 B at 85.72 (Mac) to 40,790 B at 85.96 (Linux). Today's micro-image curve against Dec 3's target gives 1.50×. Dec 3's curve against today's target gives 1.73×.
- **The curve is flat there.** 4:2:0 tops out at 86.4 on this image at quality 100. At 85.7–86.0 it gains 1.23 points per doubling of bytes, so the ratio is ill-conditioned.
- **Threads.** sharp on glibc runs one libvips thread unless `MALLOC_ARENA_MAX` is set, so "default threads" on Linux is already one thread. With `MALLOC_ARENA_MAX=2` (32 threads), the same quality gives files 3.4% larger (median) and SSIMULACRA2 0.17 points different (median, p90 0.71).
- **Architecture.** arm64 Dec 3 (multi-threaded) against x86 at one thread: median 0.19 points, p90 0.84, x86 files 2.3% smaller. That matches the thread effect alone, so arm64 against x86 adds nothing measurable.
- next/image's file did not change with `MALLOC_ARENA_MAX=2` on Linux. Its sharp reported a concurrency of 1 there. On the Mac it ran 6 threads.

## 2. Bytes at equal score

Each option was swept over quality on 81 cases: the 10 images of the earlier runs at up to five widths (46 cases), and a held-out set of 35 cases scored once: 6 Kodak photos stored as PNG, the two `apps/example-vite` photos, and three screenshots of public pages (GitHub light, MDN dark, Wikipedia light). Bytes are log-interpolated on each option's Pareto frontier at the target score. Graphics are flat-graphic-text, ui-text-light, ui-dark, saturated-gradient-graphic and the three screenshots. The rest are photos.

### Target: the score micro-image ships today (4:2:0 q50), ÷ 4:2:0's bytes at that score

| option           | metric      | photos median, main / held-out | photos worst | graphics median, main / held-out | graphics worst |
| ---------------- | ----------- | -----------------------------: | -----------: | -------------------------------: | -------------: |
| **4:4:4**        | SSIMULACRA2 |                  0.99× / 0.98× |        1.02× |                    0.95× / 0.95× |          1.01× |
| **4:4:4**        | butteraugli |                  1.02× / 1.00× |        1.03× |                    0.97× / 0.97× |          1.03× |
| 4:2:0, tune ssim | SSIMULACRA2 |                  1.10× / 1.12× |        1.20× |                    1.04× / 1.04× |          1.14× |
| 4:4:4, tune ssim | SSIMULACRA2 |                  1.05× / 1.10× |        1.25× |                    0.94× / 0.96× |          1.14× |
| 4:2:0, sharp-YUV | SSIMULACRA2 |                  1.01× / 1.01× |        1.06× |                    1.02× / 0.98× |          1.10× |
| 4:2:0, sharp-YUV | butteraugli |                  1.01× / 1.01× |        1.15× |                    1.01× / 0.98× |          1.47× |

### Target: next/image's AVIF score, ÷ next/image's bytes (SSIMULACRA2)

| set      | option | median | worst                          | not reached |
| -------- | ------ | -----: | ------------------------------ | ----------: |
| main     | 4:2:0  |  0.97× | >2.54× (flat-graphic-text 828) |     3 of 46 |
| main     | 4:4:4  |  0.93× | 1.06× (ui-text-light 1200)     |     0 of 46 |
| held-out | 4:2:0  |  0.97× | 1.31× (GitHub screenshot 1920) |     0 of 35 |
| held-out | 4:4:4  |  0.94× | 1.07× (MDN screenshot 640)     |     0 of 35 |

On butteraugli, 4:2:0 misses next/image's score on 7 main and 5 held-out cases. 4:4:4 misses none.

- **tune.** sharp 0.35.3 exposes libaom's tune. Its default `auto` lets libheif pick `iq` for YCbCr stills with libaom ≥ 3.13, which is what micro-image ships today (identical files in 81 of 81 cases). `ssim` needs 4–12% more bytes. `psnr` was not tried.
- **sharp-YUV.** libheif can downsample chroma with libsharpyuv. sharp cannot select it, and sharp-libvips builds libheif before libwebp, so libheif never finds libsharpyuv. Tested through a libheif built with it (`harness/henc.cc`), against the same build with average downsampling. It gains nothing at equal score and costs 1.14× the encode CPU.
- **4:2:2** is not offered by sharp and was not tested.

### Fixed settings against today's 4:2:0 q50

| setting   | group    | bytes, main / held-out | Δ SSIMULACRA2, main / held-out | Δ butteraugli, main / held-out |
| --------- | -------- | ---------------------: | -----------------------------: | -----------------------------: |
| 4:4:4 q49 | photos   |        0.967× / 0.979× |                  −0.61 / −0.14 |                +0.056 / +0.045 |
| 4:4:4 q49 | graphics |        0.993× / 0.977× |                  +1.09 / +1.04 |                −0.042 / −0.024 |
| 4:4:4 q50 | photos   |        1.032× / 1.043× |                  +1.07 / +1.34 |                −0.015 / −0.036 |
| 4:4:4 q50 | graphics |        1.024× / 1.020× |                  +2.24 / +2.19 |                −0.105 / −0.085 |

Medians. Butteraugli is lower-is-better. q49 is the integer quality closest to equal SSIMULACRA2 on photos. Per case it ranges from 0.95× to 1.09× in bytes and from −1.2 to +3.0 points.

## 3. Choosing chroma per source

The label: 4:4:4 needs fewer bytes than 4:2:0 to reach today's q50 score. It is true in 36 of 46 main cases and 29 of 35 held-out cases, photos included. Where it is false, 4:4:4 costs at most 2.4% more. So flipping a photo to 4:4:4 wastes CPU, not bytes.

| rule                             | set      | flipped to 4:4:4 | precision | photos flipped | bytes ÷ today at today's score, median / worst | ÷ next/image at its score, median / worst |
| -------------------------------- | -------- | ---------------: | --------: | -------------: | ---------------------------------------------: | ----------------------------------------: |
| always 4:2:0 (today)             | main     |          0 of 46 |         – |              0 |                                  1.000 / 1.000 |                            0.97× / >2.54× |
| always 4:2:0 (today)             | held-out |          0 of 35 |         – |              0 |                                  1.000 / 1.000 |                             0.97× / 1.31× |
| always 4:4:4                     | main     |         46 of 46 |       78% |             26 |                                  0.985 / 1.024 |                             0.93× / 1.06× |
| always 4:4:4                     | held-out |         35 of 35 |       83% |             20 |                                  0.974 / 1.023 |                             0.94× / 1.07× |
| **not a 4:2:0 JPEG (`auto`)**    | main     |         27 of 46 |       67% |              7 |                                  1.000 / 1.024 |                             0.94× / 1.06× |
| **not a 4:2:0 JPEG (`auto`)**    | held-out |         26 of 35 |       88% |             11 |                                  0.981 / 1.023 |                             0.94× / 1.07× |
| chroma edges in > 0.5% of blocks | main     |         22 of 46 |       91% |              9 |                                  1.000 / 1.013 |                             0.93× / 1.06× |
| chroma edges in > 0.5% of blocks | held-out |         18 of 35 |       83% |              9 |                                  1.000 / 1.023 |                             0.95× / 1.19× |
| mean chroma detail > 1           | main     |          7 of 46 |      100% |              6 |                                  1.000 / 1.000 |                            0.95× / >2.54× |

- **`auto` reads one field.** sharp's `metadata()` already reports a JPEG's `chromaSubsampling`, and the proxy already calls it once per source. The photos it flips are skin-portrait (a 4:4:4 JPEG), lowlight-render and the Kodak images (PNGs). On those, 4:4:4 needs 0.96–1.02× of 4:2:0's bytes.
- **Content detectors fail.** Text and UI screenshots carry the least chroma detail of the whole set (0.09–0.88 code values per pixel, against 0.22–3.08 for photos), yet gain the most from 4:4:4. A chroma-energy threshold flips photos and misses text. The best edge threshold matches `auto` on the main set and does worse on the held-out one (1.19× against next/image on a screenshot). It also costs a pass over the pixels: 3 ms median, 47 ms at worst in JavaScript.

## 4. CPU

Encode-only CPU (user + system) at one libvips thread, ÷ 4:2:0 q50 on the same pixels. 35 cases (every image at 1200w and 640w), 5 alternated rounds, each process pinned to its own physical core.

| option          | photos median | photos range | graphics median | graphics range | total |
| --------------- | ------------: | -----------: | --------------: | -------------: | ----: |
| **4:4:4 q49**   |         1.12× |    0.95–1.17 |           1.13× |      1.01–1.23 | 1.12× |
| 4:4:4 q50       |         1.15× |    0.94–1.19 |           1.13× |      1.01–1.22 | 1.12× |
| 4:2:0 tune ssim |         0.83× |    0.66–0.93 |           0.85× |      0.74–0.91 | 0.83× |
| 4:2:0 sharp-YUV |         1.14× |    0.93–1.27 |           1.14× |      1.08–1.27 | 1.15× |

4:2:0 q50 takes 232 ms of CPU per encode at the median case, 727 ms at most. The whole request also decodes and resizes, so its ratio is smaller than the encode's. Under `auto`, a 4:2:0 JPEG source costs exactly what it does today.

The 2026-12-03 run measured 1.09–1.21× on arm64 with sharp's default threads.

## Method

- **Encodes** (`harness/sweep.cjs`): `sharp(src).resize({width}).avif({quality, effort: 3, chromaSubsampling, tune})`, micro-image's pipeline. 4:2:0 and 4:4:4 at q30–100 in steps of 2, 4:4:4 also at 45–53 odd. tune ssim and sharp-YUV in steps of 4.
- **Reference**: the same resize, saved losslessly. Every file is decoded by sharp 0.35.3 and scored against it.
- **next/image** (`harness/next.cjs`): `optimizeImage()` with `NODE_ENV=production`, as `next start` runs it.
- **Detector features** (`harness/features.cjs`) are computed on the resized pixels the encoder receives.
- **CPU** (`harness/cpu.cjs`) encodes from one raw buffer per case, so decode and resize are excluded.
- **Analysis** (`harness/analyse.cjs raw`) prints every table above into `raw/analysis.md`.
- **Checks.** henc at 4:4:4 reproduced sharp's file in 81 of 81 cases. tune `iq` reproduced tune `auto` in 81 of 81. No decoded file differed in size from its reference.

## Limits

- **Held-out graphics are three screenshots** taken for this study, because the encoder-cpu study's screenshots were no longer on disk. They were scored once, after the rules were written.
- **One quality step.** Only q49 was proposed for 4:4:4. A finer search, or per-format defaults, was not done.
- **The CPU run shared the host** with a game server and, for its first minute, with the thread study on other cores. Differences under about 5% are not established.
- **No visual check.** SSIMULACRA2 and butteraugli stand in for eyes. Neither was checked against a viewer on these images.
- **arm64 CPU** was not measured in this run.
- AVIF with alpha was not tested. Every source is opaque.

## Reproduce

Build `harness/Dockerfile` (it compiles libaom 3.14.1, libsharpyuv and libheif 1.23.1 for henc), then in the container put the 10 sources in `/x/src` (hashes in `../2026-12-23-encoder-cpu/harness/sources.sha256`), the held-out images in `/x/holdsrc`, and this harness in `/x/h`:

```sh
bash h/run.sh                                       # encode, next/image, decode, score, collect
node h/features.cjs src features.json
VIPS_CONCURRENCY=1 CPU_WIDTHS=1200,640 taskset -c 0 node h/cpu.cjs src 5 cpu.tsv
node harness/analyse.cjs raw > raw/analysis.md      # on the host, with the JSON in raw/
```

The screenshot hashes: `shot-github-light.png` 979c8456…, `shot-mdn-dark.png` 8b7a6df8…, `shot-wiki-light.png` ee860433….
