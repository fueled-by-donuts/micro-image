# AVIF quality match, rerun: micro-image vs next/image (2026-12-03)

This rerun replaces the first run (kept read-only in `final/`) with three changes:

- Next's targets come from Next 16.2.12's own `optimizeImage()` run under `NODE_ENV=production`, not a copy of its calls.
- A real skin-tone portrait was added. The set is now 10 images and 46 image×width cases.
- micro-image's sweep goes up to q100 on the two text images.

Nothing in the repo was changed, committed or pushed.

## Verdict

**Benchmark photo: the claim holds at equal quality.** On `neom-landscape`, micro-image's AVIF needs 0.81× (1920w) to 0.98× (256w) the bytes of next/image's AVIF at equal SSIMULACRA2.

- At 1920w the shipped files already score the same: ours is 120.4 KB at 64.4 and Next's is 149.6 KB at 64.5.
- So the comparison page's 117 KB vs 150 KB cell is an encoder-efficiency win, not a quality gap.
- butteraugli is less generous at 0.94–0.98×, but it still favours ours.
- Against WebP, ours needs 0.66–0.79× the bytes.

**Across 10 images, against next/image's AVIF, it is a tie.**

- At equal SSIMULACRA2, micro-image needs 0.98× the bytes of next/image's AVIF at the median over 46 cases, and 0.97–1.02× per width.
- Against next/image's WebP it needs 0.75×, and 0.67–0.83× per width.
- As shipped, our q50 scores lower than Next's q55 in 40 of 46 cases. Off the benchmark photo, most of the shipped byte gap is that quality difference.

**4:2:0 breaks on text.**

- On `flat-graphic-text`, 4:2:0 never reaches Next's score at 640w, 828w or 1920w, even at q100. The lower bounds are >2.48×, >2.50× and >2.10× the bytes.
- At 1200w, 4:2:0 reaches Next's score for 1.53× the bytes.
- `ui-text-light` needs 1.22× the bytes at 1200w and 1.24× at 1920w.

**On the default: 4:4:4 fixes text, costs about the same bytes, and costs about 17% more encode CPU.**

- **Quality on text.** At Next's quality, 4:4:4 is 0.95× Next AVIF at the median. Its worst case is 1.08×, and it reaches every target.
- **Bytes at our own quality.** At q50 4:2:0's own score, 4:4:4 needs 0.98× the bytes at the median, with a range of 0.90–1.03×. That is inside the ~3% thread-count noise, so on photos it is a wash.
- **The setting.** It would be 4:4:4 at q49, the median q where 4:4:4 matches q50 4:2:0's score (46.5–49.6 from p10 to p90).
- **Encode CPU.** Single-threaded, q50, encode only, median of 5 on this Mac (arm64), 4:4:4 costs 1.09–1.21× more than 4:2:0:

| source              | 4:2:0  | 4:4:4  | ratio |
| ------------------- | ------ | ------ | ----- |
| neom 1920w          | 559 ms | 655 ms | 1.17× |
| neom 828w           | 134 ms | 162 ms | 1.21× |
| foliage 1200w       | 420 ms | 457 ms | 1.09× |
| ui-text-light 1200w | 344 ms | 408 ms | 1.18× |

**Why this is not a clear switch.** The case for 4:4:4 rests on two text images, and it costs CPU, which the project ranks above ease. It is a proxy change that needs its own PR, a linux-x64 CPU measurement, and your go.

## Benchmark photo per width (neom-landscape, SSIMULACRA2 in brackets)

| width | ours q50 4:2:0, shipped | Next AVIF q55, shipped | Next WebP q75, shipped | ours at Next AVIF's score | ÷ Next AVIF | ours at Next WebP's score | ÷ Next WebP | ÷ Next AVIF on butteraugli |
| ----- | ----------------------- | ---------------------- | ---------------------- | ------------------------- | ----------- | ------------------------- | ----------- | -------------------------- |
| 1920  | 120.4 KB [64.4]         | 149.6 KB [64.5]        | 174.7 KB [63.3]        | 120.8 KB                  | 0.81×       | 114.6 KB                  | 0.66×       | 0.94×                      |
| 1200  | 51.2 KB [65.5]          | 65.5 KB [66.9]         | 75.0 KB [64.9]         | 54.4 KB                   | 0.83×       | 49.9 KB                   | 0.67×       | 0.95×                      |
| 828   | 25.6 KB [66.0]          | 34.0 KB [69.1]         | 38.1 KB [66.5]         | 30.0 KB                   | 0.88×       | 26.2 KB                   | 0.69×       | 0.98×                      |
| 640   | 16.4 KB [66.2]          | 22.2 KB [70.8]         | 24.9 KB [68.1]         | 20.3 KB                   | 0.92×       | 18.1 KB                   | 0.73×       | 0.97×                      |
| 256   | 3.7 KB [70.4]           | 5.5 KB [76.0]          | 5.7 KB [73.3]          | 5.4 KB                    | 0.98×       | 4.5 KB                    | 0.79×       | 0.95×                      |

KB = 1,024 B.

## What moved against `final/` (published on #99)

| median, bytes ÷ Next AVIF at equal SSIMULACRA2 | `final/` (n=41) | real Next targets, no portrait (n=41) | this rerun (n=46) |
| ---------------------------------------------- | --------------- | ------------------------------------- | ----------------- |
| ours 4:2:0                                     | 0.962×          | 0.978×                                | 0.979×            |
| ours 4:4:4                                     | 0.929×          | 0.938×                                | 0.946×            |
| ours 4:2:0 ÷ Next WebP                         | 0.75×           | 0.75×                                 | 0.75×             |

- **Overall medians moved by +0.017×**, which is under your 0.02× threshold. Most of the shift comes from Next's real targets: under production settings Next's AVIF is 0–3.2% smaller at the same score.
- **Medians per width moved by up to +0.03×.** For 4:2:0, 640w went from 0.96× to 0.99× and 1920w from 1.00× to 1.02×. For 4:4:4, 1920w went from 0.94× to 0.97× and 828w from 0.91× to 0.94×.
- **#99's page has five stale figures:**
  - "9 real images … (41 cases)" is now 10 images and 46 cases.
  - "lower quality … in 36 of them" is now 40 of 46.
  - "0.96× the bytes of next/image's AVIF" is now 0.98×.
  - "a light UI screenshot needed 1.17× the bytes at 1920px" is now 1.24×.
  - "never reached … at widths from 640px up" is wrong at 1200w, where 4:2:0 reaches Next's score at q≤100 for 1.53× the bytes.
- **One sentence on #99 is wrong regardless of the threshold:** "Most of its byte lead in this cell is that quality difference." In that cell (neom, 1920w) the shipped files score the same, 64.4 vs 64.5, and ours is 0.81× the bytes at equal score. The first run's own neom row already said 0.80×. The sentence should say the full-width lead holds at equal quality on the benchmark photo, and that across 10 images the two are about even.

## Headline: bytes of ours ÷ bytes of theirs at equal SSIMULACRA2 (10 real images)

`>` means 4:2:0 at q100 still scored below the target, so the true ratio is higher than the value shown. These cases stay in the medians. They sit above every median, so the medians are not affected.

| width | n   | 4:2:0 ÷ Next AVIF, median / worst  | 4:4:4 ÷ Next AVIF, median / worst | 4:2:0 ÷ Next WebP, median / worst | 4:4:4 ÷ Next WebP, median / worst |
| ----- | --- | ---------------------------------- | --------------------------------- | --------------------------------- | --------------------------------- |
| 1920  | 8   | 1.02× / >2.10× (flat-graphic-text) | 0.97× / 1.08× (ui-text-light)     | 0.67× / 0.79× (ui-text-light)     | 0.65× / 0.75× (ui-text-light)     |
| 1200  | 9   | 0.97× / 1.53× (flat-graphic-text)  | 0.96× / 1.06× (ui-text-light)     | 0.71× / 0.80× (foliage-mtb)       | 0.69× / 0.78× (foliage-mtb)       |
| 828   | 9   | 0.98× / >2.50× (flat-graphic-text) | 0.94× / 1.00× (skin-portrait)     | 0.72× / 0.80× (ui-text-light)     | 0.72× / 0.77× (ui-text-light)     |
| 640   | 10  | 0.99× / >2.48× (flat-graphic-text) | 0.94× / 1.05× (lowlight-render)   | 0.78× / 0.89× (lowlight-render)   | 0.77× / 0.89× (lowlight-render)   |
| 256   | 10  | 0.98× / 1.16× (flat-graphic-text)  | 0.93× / 1.01× (skin-portrait)     | 0.83× / 1.08× (ui-dark)           | 0.82× / 0.97× (ui-dark)           |

**Worst image:** `flat-graphic-text` at 4:2:0, a diagram of saturated flat bands with black text on white. On butteraugli, `ui-text-light` at 828–1920w also never reaches Next at 4:2:0.

**The portrait is neutral.** `skin-portrait` lands at 0.99–1.03× against Next AVIF at either chroma, and 4:4:4 gains nothing on skin.

Butteraugli 3-norm agrees in direction: 0.95× for 4:2:0 and 0.93× for 4:4:4 against Next AVIF, and 0.80× for 4:2:0 against WebP. Ten cases, mostly at 256w or within ±0.03× of 1.00×, fall on opposite sides of 1.00× under the two metrics. They are listed in `tables.md`.

## Rate-distortion: benchmark photo

![bytes vs SSIMULACRA2, neom-landscape at 1920w and 828w](rd-neom.png)

`rd-neom.html` is the same chart, with a tooltip on each point and a table view. The 4:2:0 and 4:4:4 curves overlap on this photo. At Next's shipped score, Next's AVIF needs 1.23× micro-image's bytes at 1920w and 1.14× at 828w. The large green dot is Next's real `optimizeImage()` output. The green line is the copied pipeline's q sweep, which differs from the real output by at most 1.1% on this photo. The column chart uses 828w, the width Next serves, rather than 800w.

## Checks

All of these were run in this session.

- **Our encode is the proxy's encode.** The sweep's q50 4:2:0 output is byte-identical to `apps/cache`'s `compress()` in 46/46 cases. Neom at 1900w is 120,486 B from both, the page's 117 KB. `apps/cache/src` has no diff between 72d3f5f and ca28f53. I called `compress()` directly rather than going through HTTP.
- **Next's encode is Next's encode.** `optimizeImage()` from `next/dist/server/image-optimizer` was called with q75 under `NODE_ENV=production`, which sets sharp concurrency to 6 on this 12-core Mac.
  - WebP is byte-identical to the first run's copy of the pipeline in 46/46 cases.
  - AVIF differs by 0 to −3.2% in bytes and −0.9 to +0.4 in SSIMULACRA2, because libaom's output depends on the thread count.
  - Neom at 1920w is 153,234 B (149.6 KB), and the page says 150 KB.
  - I did not fetch through `/_next/image` over HTTP. The docs app is not built with `images.formats`, and calling the function avoids building it. As a cross-check, the page's browser-measured figures match these files: Next AVIF 150 KB against 149.6 KB, Next WebP 175 KB against 174.7 KB, and micro-image 117 KB against 117.7 KB at 1900w.
- **Chroma.** Each file's `av1C` box gives ours `4:2:0` (profile 0) or `4:4:4` (profile 1), and Next `4:4:4` (profile 1).
- **Reference fairness.** Next's own lossless resize scored 100.00 against `ref.png` at every pair checked, so Next pays no resize penalty.
- **Scores.** Every encode has a numeric `.s2` and `.ba`, and every decode has the reference's dimensions.

## Setup

- **Code.** A detached worktree of `docs/comparison-latest` at 72d3f5f, in `./repo`, installed with `npm ci`.
- **Our sharp.** 0.35.3, with libvips 8.18.3 and aom 3.14.1.
- **Next's sharp.** Next 16.2.12's bundled sharp 0.34.5, with libvips 8.17.3 and aom 3.13.1.
- **Sweeps.**
  - ours 4:2:0 and 4:4:4: q30–80 in steps of 2, effort 3, plus q82–100 on `flat-graphic-text` and `ui-text-light`.
  - Next AVIF: q35–80 in steps of 5.
  - Next WebP: q50–95 in steps of 5.
- **Widths.** 1920, 1200, 828, 640 and 256, capped at each source's own width.
- **Metrics.** `ssimulacra2_rs` 0.5.2 is the primary and `butteraugli-cli` 0.9.3 (`pnorm_3`) the secondary. These are the Rust ports. libjxl's reference tools are not installed on this Mac.
- **Matching.** I interpolate log(bytes) linearly in score along the Pareto frontier of our sweep, with no extrapolation.

## Images

| name                       | size (px) | what it is                                                                                                                                                                                                                                                                |
| -------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| neom-landscape             | 5272×3948 | benchmark photo (`apps/docs/public/neom-bA32w6lebJg-unsplash.jpg`)                                                                                                                                                                                                        |
| foliage-mtb                | 2000×1333 | backlit foliage, fine detail                                                                                                                                                                                                                                              |
| dirt-texture-mtb           | 2000×1333 | dirt and rock texture                                                                                                                                                                                                                                                     |
| ice-sky                    | 1500×844  | ice, sky and water: smooth blues                                                                                                                                                                                                                                          |
| lowlight-render            | 658×438   | dark rendered scene (640w and 256w only)                                                                                                                                                                                                                                  |
| ui-text-light              | 2880×1800 | light UI screenshot with small text                                                                                                                                                                                                                                       |
| ui-dark                    | 2000×1621 | dark UI screenshot                                                                                                                                                                                                                                                        |
| flat-graphic-text          | 1920×1080 | saturated flat bands with black text                                                                                                                                                                                                                                      |
| saturated-gradient-graphic | 6016×6016 | saturated wallpaper gradients                                                                                                                                                                                                                                             |
| skin-portrait              | 3212×2691 | close-up of an elderly woman's face; skin texture, flat light background. [Wikimedia Commons, "Venezuelan woman of 94 years old from Margarita island"](https://commons.wikimedia.org/wiki/File:Venezuelan_woman_of_94_years_old_from_Margarita_island.jpg), CC BY-SA 3.0 |

The Dec 1 `portrait.jpg` is the same desert location as neom, shot in portrait orientation. I scored it and then moved it to `excluded/`, so it is not in any number above. There is still no real low-light photo, and `lowlight-render` covers only 640w and 256w. The synthetic fixture is left out. Its `final/` numbers still stand, because the rerun did not touch it.

## Caveats

- Thread count moves libaom's output by up to about 3% in bytes on both sides. A deployed proxy or Next server with fewer cores will not match these files byte for byte.
- These are the Rust metric ports. The ranking should hold, but absolute scores may differ from libjxl's reference tools.
- With 10 images, a median shift of 0.02× is close to the noise from thread count and image choice.
- Leftovers on this Mac:
  - `out/` is 4.0 GB.
  - The `./repo` worktree is registered in `~/Projects/micro-image`. Remove it with `git worktree remove ~/micro-image-perceptual/qm-2026-12-03/repo`.

## Files

- **Results.** `results.md` (this file), `tables.md` (full tables), `scores.json` (raw bytes, s2 and ba for every encode, plus the matched ratios), `rd-neom.png`, `rd-neom.svg` and `rd-neom.html`.
- **New scripts in `scripts/`.**
  - `next-real-all.cjs`: Next's real `optimizeImage()`.
  - `next-real.cjs`: byte check on neom.
  - `enc-ext.cjs`: the q82–100 sweep.
  - `scoreall.sh`: replaces the xargs pipe in `score.sh`.
  - `attribute.cjs`: splits the median shift by cause.
  - `chart.cjs`: draws the chart.
- **Changed scripts.**
  - `analyse.cjs` now targets the `nextreal-*` files.
  - `report.cjs` labels lower bounds, marks a median as ≥ where needed, and excludes not-reached cases from "best".
- **The first run.** `final/`, unchanged.

## Full tables

### Matched on SSIMULACRA2: bytes of ours ÷ bytes of theirs at equal score

#### ours AVIF 4:2:0 vs next AVIF q55 (shipped)

| width | n   | median (≥ = a not-reached case sits at or below it) | worst (image)              | best, excluding not-reached (image) | not reached (4:2:0 swept to q100 on the two text images, q80 elsewhere) |
| ----- | --- | --------------------------------------------------- | -------------------------- | ----------------------------------- | ----------------------------------------------------------------------- |
| 1920  | 8   | 1.02×                                               | >2.10× (flat-graphic-text) | 0.81× (neom-landscape)              | flat-graphic-text                                                       |
| 1200  | 9   | 0.97×                                               | 1.53× (flat-graphic-text)  | 0.83× (neom-landscape)              | 0                                                                       |
| 828   | 9   | 0.98×                                               | >2.50× (flat-graphic-text) | 0.88× (neom-landscape)              | flat-graphic-text                                                       |
| 640   | 10  | 0.99×                                               | >2.48× (flat-graphic-text) | 0.92× (neom-landscape)              | flat-graphic-text                                                       |
| 256   | 10  | 0.98×                                               | 1.16× (flat-graphic-text)  | 0.91× (ui-text-light)               | 0                                                                       |
| all   | 46  | 0.98×                                               |                            |                                     | 3                                                                       |

#### ours AVIF 4:4:4 vs next AVIF q55 (shipped)

| width | n   | median (≥ = a not-reached case sits at or below it) | worst (image)           | best, excluding not-reached (image) | not reached (4:2:0 swept to q100 on the two text images, q80 elsewhere) |
| ----- | --- | --------------------------------------------------- | ----------------------- | ----------------------------------- | ----------------------------------------------------------------------- |
| 1920  | 8   | 0.97×                                               | 1.08× (ui-text-light)   | 0.73× (flat-graphic-text)           | 0                                                                       |
| 1200  | 9   | 0.96×                                               | 1.06× (ui-text-light)   | 0.82× (neom-landscape)              | 0                                                                       |
| 828   | 9   | 0.94×                                               | 1.00× (skin-portrait)   | 0.86× (neom-landscape)              | 0                                                                       |
| 640   | 10  | 0.94×                                               | 1.05× (lowlight-render) | 0.88× (flat-graphic-text)           | 0                                                                       |
| 256   | 10  | 0.93×                                               | 1.01× (skin-portrait)   | 0.86× (saturated-gradient-graphic)  | 0                                                                       |
| all   | 46  | 0.95×                                               |                         |                                     | 0                                                                       |

#### ours AVIF 4:2:0 vs next WebP q75 (shipped)

| width | n   | median (≥ = a not-reached case sits at or below it) | worst (image)           | best, excluding not-reached (image) | not reached (4:2:0 swept to q100 on the two text images, q80 elsewhere) |
| ----- | --- | --------------------------------------------------- | ----------------------- | ----------------------------------- | ----------------------------------------------------------------------- |
| 1920  | 8   | 0.67×                                               | 0.79× (ui-text-light)   | 0.42× (saturated-gradient-graphic)  | 0                                                                       |
| 1200  | 9   | 0.71×                                               | 0.80× (foliage-mtb)     | 0.48× (saturated-gradient-graphic)  | 0                                                                       |
| 828   | 9   | 0.72×                                               | 0.80× (ui-text-light)   | 0.54× (saturated-gradient-graphic)  | 0                                                                       |
| 640   | 10  | 0.78×                                               | 0.89× (lowlight-render) | 0.57× (saturated-gradient-graphic)  | 0                                                                       |
| 256   | 10  | 0.83×                                               | 1.08× (ui-dark)         | 0.73× (saturated-gradient-graphic)  | 0                                                                       |
| all   | 46  | 0.75×                                               |                         |                                     | 0                                                                       |

#### ours AVIF 4:4:4 vs next WebP q75 (shipped)

| width | n   | median (≥ = a not-reached case sits at or below it) | worst (image)           | best, excluding not-reached (image) | not reached (4:2:0 swept to q100 on the two text images, q80 elsewhere) |
| ----- | --- | --------------------------------------------------- | ----------------------- | ----------------------------------- | ----------------------------------------------------------------------- |
| 1920  | 8   | 0.65×                                               | 0.75× (ui-text-light)   | 0.45× (saturated-gradient-graphic)  | 0                                                                       |
| 1200  | 9   | 0.69×                                               | 0.78× (foliage-mtb)     | 0.50× (saturated-gradient-graphic)  | 0                                                                       |
| 828   | 9   | 0.72×                                               | 0.77× (ui-text-light)   | 0.56× (saturated-gradient-graphic)  | 0                                                                       |
| 640   | 10  | 0.77×                                               | 0.89× (lowlight-render) | 0.58× (saturated-gradient-graphic)  | 0                                                                       |
| 256   | 10  | 0.82×                                               | 0.97× (ui-dark)         | 0.69× (saturated-gradient-graphic)  | 0                                                                       |
| all   | 46  | 0.74×                                               |                         |                                     | 0                                                                       |

### Matched on butteraugli 3-norm: bytes of ours ÷ bytes of theirs at equal score

#### ours AVIF 4:2:0 vs next AVIF q55 (shipped)

| width | n   | median (≥ = a not-reached case sits at or below it) | worst (image)              | best, excluding not-reached (image) | not reached (4:2:0 swept to q100 on the two text images, q80 elsewhere) |
| ----- | --- | --------------------------------------------------- | -------------------------- | ----------------------------------- | ----------------------------------------------------------------------- |
| 1920  | 8   | 0.96×                                               | >1.50× (ui-text-light)     | 0.91× (dirt-texture-mtb)            | flat-graphic-text, ui-text-light                                        |
| 1200  | 9   | 0.95×                                               | >2.11× (ui-text-light)     | 0.88× (foliage-mtb)                 | flat-graphic-text, ui-text-light                                        |
| 828   | 9   | 0.95×                                               | >2.68× (ui-text-light)     | 0.87× (foliage-mtb)                 | flat-graphic-text, ui-text-light                                        |
| 640   | 10  | 0.96×                                               | >1.28× (flat-graphic-text) | 0.85× (foliage-mtb)                 | flat-graphic-text                                                       |
| 256   | 10  | 0.95×                                               | >1.75× (flat-graphic-text) | 0.85× (ui-dark)                     | flat-graphic-text                                                       |
| all   | 46  | 0.95×                                               |                            |                                     | 8                                                                       |

#### ours AVIF 4:4:4 vs next AVIF q55 (shipped)

| width | n   | median (≥ = a not-reached case sits at or below it) | worst (image)           | best, excluding not-reached (image) | not reached (4:2:0 swept to q100 on the two text images, q80 elsewhere) |
| ----- | --- | --------------------------------------------------- | ----------------------- | ----------------------------------- | ----------------------------------------------------------------------- |
| 1920  | 8   | 0.93×                                               | 1.06× (ui-text-light)   | 0.72× (flat-graphic-text)           | 0                                                                       |
| 1200  | 9   | 0.93×                                               | 1.07× (ui-text-light)   | 0.89× (ui-dark)                     | 0                                                                       |
| 828   | 9   | 0.94×                                               | 1.00× (ui-text-light)   | 0.85× (flat-graphic-text)           | 0                                                                       |
| 640   | 10  | 0.94×                                               | 1.25× (lowlight-render) | 0.86× (foliage-mtb)                 | 0                                                                       |
| 256   | 10  | 0.94×                                               | 1.07× (lowlight-render) | 0.84× (foliage-mtb)                 | 0                                                                       |
| all   | 46  | 0.93×                                               |                         |                                     | 0                                                                       |

#### ours AVIF 4:2:0 vs next WebP q75 (shipped)

| width | n   | median (≥ = a not-reached case sits at or below it) | worst (image)           | best, excluding not-reached (image) | not reached (4:2:0 swept to q100 on the two text images, q80 elsewhere) |
| ----- | --- | --------------------------------------------------- | ----------------------- | ----------------------------------- | ----------------------------------------------------------------------- |
| 1920  | 8   | 0.75×                                               | 0.81× (neom-landscape)  | 0.40× (saturated-gradient-graphic)  | 0                                                                       |
| 1200  | 9   | 0.75×                                               | 0.86× (foliage-mtb)     | 0.48× (saturated-gradient-graphic)  | 0                                                                       |
| 828   | 9   | 0.79×                                               | 0.86× (foliage-mtb)     | 0.53× (saturated-gradient-graphic)  | 0                                                                       |
| 640   | 10  | 0.80×                                               | 0.98× (lowlight-render) | 0.57× (saturated-gradient-graphic)  | 0                                                                       |
| 256   | 10  | 0.85×                                               | 1.03× (ui-dark)         | 0.70× (saturated-gradient-graphic)  | 0                                                                       |
| all   | 46  | 0.80×                                               |                         |                                     | 0                                                                       |

#### ours AVIF 4:4:4 vs next WebP q75 (shipped)

| width | n   | median (≥ = a not-reached case sits at or below it) | worst (image)           | best, excluding not-reached (image) | not reached (4:2:0 swept to q100 on the two text images, q80 elsewhere) |
| ----- | --- | --------------------------------------------------- | ----------------------- | ----------------------------------- | ----------------------------------------------------------------------- |
| 1920  | 8   | 0.74×                                               | 0.82× (foliage-mtb)     | 0.42× (saturated-gradient-graphic)  | 0                                                                       |
| 1200  | 9   | 0.75×                                               | 0.87× (foliage-mtb)     | 0.48× (saturated-gradient-graphic)  | 0                                                                       |
| 828   | 9   | 0.79×                                               | 0.88× (foliage-mtb)     | 0.54× (saturated-gradient-graphic)  | 0                                                                       |
| 640   | 10  | 0.81×                                               | 1.01× (lowlight-render) | 0.56× (saturated-gradient-graphic)  | 0                                                                       |
| 256   | 10  | 0.84×                                               | 1.03× (ui-dark)         | 0.69× (saturated-gradient-graphic)  | 0                                                                       |
| all   | 46  | 0.79×                                               |                         |                                     | 0                                                                       |

### Per image and width (SSIMULACRA2 primary; butteraugli 3-norm in brackets)

| image                      | width | next AVIF q55: B / s2 [ba] | next WebP q75: B / s2 [ba] | ours q50 4:2:0 shipped: B / s2 [ba] | 420÷nextAVIF | 444÷nextAVIF | 420÷WebP | 444÷WebP | ba: 420÷nextAVIF | ba: 420÷WebP |
| -------------------------- | ----- | -------------------------- | -------------------------- | ----------------------------------- | ------------ | ------------ | -------- | -------- | ---------------- | ------------ |
| dirt-texture-mtb           | 1920  | 182327 / 66.5 [1.44]       | 231618 / 65.6 [1.36]       | 152697 / 63.1 [1.52]                | 0.95×        | 0.93×        | 0.72×    | 0.71×    | 0.91×            | 0.79×        |
| dirt-texture-mtb           | 1200  | 93799 / 67.8 [1.37]        | 112340 / 67.0 [1.31]       | 68693 / 61.1 [1.58]                 | 0.93×        | 0.92×        | 0.75×    | 0.75×    | 0.89×            | 0.80×        |
| dirt-texture-mtb           | 828   | 53039 / 69.1 [1.33]        | 60768 / 67.9 [1.30]        | 36943 / 60.5 [1.58]                 | 0.91×        | 0.91×        | 0.76×    | 0.76×    | 0.89×            | 0.79×        |
| dirt-texture-mtb           | 640   | 34128 / 69.3 [1.33]        | 37706 / 67.1 [1.34]        | 23884 / 60.4 [1.61]                 | 0.92×        | 0.91×        | 0.78×    | 0.77×    | 0.89×            | 0.80×        |
| dirt-texture-mtb           | 256   | 7751 / 72.4 [1.31]         | 8004 / 68.9 [1.37]         | 4953 / 61.4 [1.71]                  | 0.95×        | 0.93×        | 0.79×    | 0.77×    | 0.92×            | 0.85×        |
| flat-graphic-text          | 1920  | 74233 / 86.5 [0.92]        | 84058 / 81.0 [1.08]        | 51160 / 82.3 [1.04]                 | >2.10×       | 0.73×        | 0.57×    | 0.55×    | >1.06×           | 0.57×        |
| flat-graphic-text          | 1200  | 41652 / 85.7 [0.85]        | 46146 / 79.1 [1.17]        | 33498 / 77.7 [1.15]                 | 1.53×        | 1.00×        | 0.75×    | 0.69×    | >1.44×           | 0.72×        |
| flat-graphic-text          | 828   | 26466 / 86.4 [0.75]        | 28046 / 77.7 [1.62]        | 19869 / 80.0 [1.19]                 | >2.50×       | 0.92×        | 0.67×    | 0.62×    | >1.31×           | 0.61×        |
| flat-graphic-text          | 640   | 18480 / 86.4 [0.71]        | 19508 / 79.0 [1.54]        | 13962 / 77.7 [1.35]                 | >2.48×       | 0.88×        | 0.74×    | 0.69×    | >1.28×           | 0.65×        |
| flat-graphic-text          | 256   | 4291 / 86.2 [0.76]         | 4346 / 83.4 [1.10]         | 3191 / 75.5 [1.40]                  | 1.16×        | 1.00×        | 0.94×    | 0.88×    | >1.75×           | 0.87×        |
| foliage-mtb                | 1920  | 295314 / 79.4 [1.25]       | 336454 / 76.6 [1.24]       | 194619 / 70.3 [1.65]                | 1.01×        | 0.98×        | 0.77×    | 0.75×    | 0.91×            | 0.81×        |
| foliage-mtb                | 1200  | 173222 / 80.5 [1.18]       | 180162 / 77.4 [1.17]       | 96067 / 68.5 [1.74]                 | 0.98×        | 0.95×        | 0.80×    | 0.78×    | 0.88×            | 0.86×        |
| foliage-mtb                | 828   | 107499 / 81.1 [1.10]       | 106762 / 77.4 [1.11]       | 54194 / 67.2 [1.75]                 | 0.98×        | 0.94×        | 0.79×    | 0.77×    | 0.87×            | 0.86×        |
| foliage-mtb                | 640   | 73767 / 81.6 [1.04]        | 71592 / 77.5 [1.08]        | 35713 / 67.1 [1.74]                 | 0.98×        | 0.95×        | 0.79×    | 0.77×    | 0.85×            | 0.85×        |
| foliage-mtb                | 256   | 19404 / 83.8 [0.83]        | 16860 / 77.5 [1.03]        | 8791 / 68.0 [1.64]                  | 0.98×        | 0.93×        | 0.80×    | 0.78×    | 0.87×            | 0.83×        |
| ice-sky                    | 1200  | 27896 / 71.7 [1.31]        | 33882 / 68.2 [1.42]        | 26508 / 71.2 [1.31]                 | 0.97×        | 0.98×        | 0.69×    | 0.69×    | 0.95×            | 0.71×        |
| ice-sky                    | 828   | 17670 / 71.9 [1.33]        | 21132 / 69.5 [1.38]        | 15887 / 70.8 [1.38]                 | 0.95×        | 0.96×        | 0.72×    | 0.72×    | 0.93×            | 0.75×        |
| ice-sky                    | 640   | 13012 / 72.7 [1.33]        | 14592 / 70.2 [1.40]        | 11135 / 70.2 [1.43]                 | 0.96×        | 0.94×        | 0.76×    | 0.77×    | 0.94×            | 0.78×        |
| ice-sky                    | 256   | 4064 / 75.7 [1.28]         | 4160 / 75.2 [1.30]         | 3053 / 70.4 [1.50]                  | 0.92×        | 0.90×        | 0.88×    | 0.86×    | 0.93×            | 0.90×        |
| lowlight-render            | 640   | 6281 / 58.5 [0.98]         | 7674 / 59.2 [0.99]         | 8795 / 65.2 [0.91]                  | 1.05×        | 1.05×        | 0.89×    | 0.89×    | 1.22×            | 0.98×        |
| lowlight-render            | 256   | 1482 / 59.0 [1.00]         | 1480 / 58.8 [1.04]         | 1904 / 66.2 [0.88]                  | 0.96×        | 0.96×        | 0.96×    | 0.96×    | 1.03×            | 0.97×        |
| neom-landscape             | 1920  | 153234 / 64.5 [1.38]       | 178896 / 63.3 [1.37]       | 123265 / 64.4 [1.49]                | 0.81×        | 0.80×        | 0.66×    | 0.65×    | 0.94×            | 0.81×        |
| neom-landscape             | 1200  | 67045 / 66.9 [1.34]        | 76760 / 64.9 [1.36]        | 52407 / 65.5 [1.52]                 | 0.83×        | 0.82×        | 0.67×    | 0.66×    | 0.95×            | 0.81×        |
| neom-landscape             | 828   | 34777 / 69.1 [1.31]        | 39058 / 66.5 [1.35]        | 26259 / 66.0 [1.56]                 | 0.88×        | 0.86×        | 0.69×    | 0.67×    | 0.98×            | 0.86×        |
| neom-landscape             | 640   | 22738 / 70.8 [1.30]        | 25454 / 68.1 [1.33]        | 16837 / 66.2 [1.57]                 | 0.92×        | 0.89×        | 0.73×    | 0.70×    | 0.97×            | 0.84×        |
| neom-landscape             | 256   | 5649 / 76.0 [1.23]         | 5798 / 73.3 [1.33]         | 3835 / 70.4 [1.57]                  | 0.98×        | 0.92×        | 0.79×    | 0.76×    | 0.95×            | 0.84×        |
| saturated-gradient-graphic | 1920  | 37974 / 80.7 [1.12]        | 63510 / 76.0 [1.47]        | 40892 / 82.1 [0.98]                 | 0.92×        | 0.96×        | 0.42×    | 0.45×    | 0.91×            | 0.40×        |
| saturated-gradient-graphic | 1200  | 23704 / 81.4 [1.14]        | 35110 / 75.9 [1.49]        | 24320 / 82.2 [1.04]                 | 0.97×        | 0.96×        | 0.48×    | 0.50×    | 0.92×            | 0.48×        |
| saturated-gradient-graphic | 828   | 17346 / 81.7 [1.17]        | 22916 / 75.4 [1.50]        | 16971 / 82.3 [1.07]                 | 0.95×        | 0.96×        | 0.54×    | 0.56×    | 0.91×            | 0.53×        |
| saturated-gradient-graphic | 640   | 14015 / 81.7 [1.14]        | 17206 / 75.5 [1.56]        | 12940 / 81.5 [1.16]                 | 0.95×        | 0.94×        | 0.57×    | 0.58×    | 0.93×            | 0.57×        |
| saturated-gradient-graphic | 256   | 6759 / 83.0 [1.21]         | 6516 / 77.5 [1.59]         | 4646 / 77.3 [1.57]                  | 1.02×        | 0.86×        | 0.73×    | 0.69×    | 0.94×            | 0.70×        |
| skin-portrait              | 1920  | 79489 / 70.6 [1.35]        | 108174 / 68.1 [1.38]       | 82388 / 70.8 [1.34]                 | 1.03×        | 1.03×        | 0.67×    | 0.65×    | 1.02×            | 0.72×        |
| skin-portrait              | 1200  | 42394 / 72.2 [1.32]        | 51760 / 69.0 [1.37]        | 39204 / 70.7 [1.36]                 | 1.00×        | 1.01×        | 0.71×    | 0.70×    | 0.97×            | 0.75×        |
| skin-portrait              | 828   | 24561 / 73.0 [1.29]        | 28050 / 69.8 [1.36]        | 21802 / 70.9 [1.37]                 | 0.99×        | 1.00×        | 0.74×    | 0.74×    | 0.97×            | 0.79×        |
| skin-portrait              | 640   | 16096 / 73.9 [1.29]        | 17574 / 71.0 [1.38]        | 14024 / 71.4 [1.39]                 | 1.00×        | 0.99×        | 0.78×    | 0.78×    | 0.98×            | 0.80×        |
| skin-portrait              | 256   | 4262 / 77.5 [1.25]         | 4310 / 74.7 [1.34]         | 3316 / 72.6 [1.45]                  | 1.01×        | 1.01×        | 0.87×    | 0.85×    | 0.98×            | 0.86×        |
| ui-dark                    | 1920  | 42069 / 83.5 [0.81]        | 51126 / 78.1 [0.99]        | 39908 / 81.2 [0.90]                 | 1.03×        | 0.98×        | 0.68×    | 0.62×    | 0.99×            | 0.69×        |
| ui-dark                    | 1200  | 26463 / 81.2 [0.86]        | 29354 / 78.1 [0.96]        | 22754 / 79.0 [0.94]                 | 0.92×        | 0.87×        | 0.75×    | 0.70×    | 0.91×            | 0.76×        |
| ui-dark                    | 828   | 16283 / 81.4 [0.86]        | 17664 / 70.9 [1.33]        | 14359 / 78.7 [1.00]                 | 0.99×        | 0.90×        | 0.64×    | 0.59×    | 0.95×            | 0.67×        |
| ui-dark                    | 640   | 10832 / 80.4 [0.87]        | 11662 / 77.0 [1.03]        | 9926 / 78.1 [0.97]                  | 1.01×        | 0.95×        | 0.82×    | 0.78×    | 1.05×            | 0.82×        |
| ui-dark                    | 256   | 2803 / 78.2 [1.15]         | 2630 / 77.4 [1.04]         | 2412 / 74.2 [1.14]                  | 1.03×        | 0.95×        | 1.08×    | 0.97×    | 0.85×            | 1.03×        |
| ui-text-light              | 1920  | 78434 / 83.5 [0.79]        | 98598 / 79.6 [1.07]        | 74730 / 78.6 [1.12]                 | 1.24×        | 1.08×        | 0.79×    | 0.75×    | >1.50×           | 0.80×        |
| ui-text-light              | 1200  | 45569 / 83.0 [0.82]        | 54424 / 72.0 [1.38]        | 42441 / 77.4 [1.20]                 | 1.22×        | 1.06×        | 0.68×    | 0.65×    | >2.11×           | 0.71×        |
| ui-text-light              | 828   | 27924 / 82.7 [0.84]        | 31576 / 77.5 [1.15]        | 24342 / 76.0 [1.18]                 | 1.07×        | 1.00×        | 0.80×    | 0.77×    | >2.68×           | 0.82×        |
| ui-text-light              | 640   | 19454 / 79.8 [1.04]        | 21090 / 75.0 [1.18]        | 16857 / 75.8 [1.20]                 | 0.99×        | 0.95×        | 0.78×    | 0.76×    | 0.95×            | 0.81×        |
| ui-text-light              | 256   | 4668 / 79.6 [0.96]         | 4830 / 77.3 [1.11]         | 3599 / 75.3 [1.15]                  | 0.91×        | 0.92×        | 0.80×    | 0.80×    | 0.95×            | 0.76×        |

### Shipped vs shipped: ours AVIF q50 4:2:0 minus next AVIF q55 (4:4:4)

| width | median Δ SSIMULACRA2 | min Δ (image)        | median Δ butteraugli (+ = ours worse) | median bytes ours÷next |
| ----- | -------------------- | -------------------- | ------------------------------------- | ---------------------- |
| 1920  | -2.86                | -9.05 (foliage-mtb)  | 0.102                                 | 0.89×                  |
| 1200  | -2.21                | -11.94 (foliage-mtb) | 0.174                                 | 0.86×                  |
| 828   | -3.14                | -13.93 (foliage-mtb) | 0.242                                 | 0.87×                  |
| 640   | -3.31                | -14.52 (foliage-mtb) | 0.129                                 | 0.86×                  |
| 256   | -5.41                | -15.82 (foliage-mtb) | 0.281                                 | 0.75×                  |

### Metric disagreements (ratio on opposite sides of 1.00×)

- foliage-mtb 1920 ours420_vs_avif: s2 1.01×, ba 0.91×
- lowlight-render 256 ours420_vs_avif: s2 0.96×, ba 1.03×
- lowlight-render 256 ours444_vs_avif: s2 0.96×, ba 1.07×
- saturated-gradient-graphic 256 ours420_vs_avif: s2 1.02×, ba 0.94×
- skin-portrait 256 ours420_vs_avif: s2 1.01×, ba 0.98×
- skin-portrait 1200 ours420_vs_avif: s2 1.00×, ba 0.97×
- skin-portrait 1200 ours444_vs_avif: s2 1.01×, ba 0.98×
- ui-dark 256 ours420_vs_avif: s2 1.03×, ba 0.85×
- ui-dark 1920 ours420_vs_avif: s2 1.03×, ba 0.99×
- ui-text-light 828 ours444_vs_avif: s2 1.00×, ba 1.00×
