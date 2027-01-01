# Browser benchmark

Chromium over HTTP/2, 5 runs per cell after one warm-up, throttled to 10 Mbps / 40 ms.
Fit = delivered width ÷ needed width (box CSS px × DPR); 1.00 is exact, above wastes bytes, below is blurry.
Eager cell: fit · widths fetched (ph = blurred placeholder) · KB · ms until the last real fetch finished (LCP ms). Times are medians. ⚠ = fetches differed between runs.

## full

| strategy         | 375@3                        | 1280@2                      | 1920@1                      | lazy KB · fit (1920@1) |
| ---------------- | ---------------------------- | --------------------------- | --------------------------- | ---------------------- |
| next-image+sizes | 1.07 · 1200 · 75 · 221 (236) | 1.50 · 3840 · 664 · 727 (–) | 1.00 · 1920 · 175 · 345 (–) | 0 · –                  |

## column

| strategy         | 375@3                        | 1280@2                        | 1920@1                      | lazy KB · fit (1920@1) |
| ---------------- | ---------------------------- | ----------------------------- | --------------------------- | ---------------------- |
| next-image+sizes | 1.05 · 1080 · 62 · 183 (196) | 1.25 · 1920 · 175 · 345 (388) | 1.08 · 828 · 38 · 122 (132) | 0 · –                  |

## grid

| strategy         | 375@3                       | 1280@2                        | 1920@1                      | lazy KB · fit (1920@1) |
| ---------------- | --------------------------- | ----------------------------- | --------------------------- | ---------------------- |
| next-image+sizes | 1.30 · 640 · 25 · 114 (136) | 1.56 · 1920 · 175 · 344 (388) | 1.01 · 640 · 25 · 112 (124) | 0 · –                  |

## thumb

| strategy         | 375@3                       | 1280@2                      | 1920@1                    | lazy KB · fit (1920@1) |
| ---------------- | --------------------------- | --------------------------- | ------------------------- | ---------------------- |
| next-image+sizes | 1.04 · 750 · 33 · 119 (132) | 1.33 · 640 · 25 · 112 (120) | 1.07 · 256 · 6 · 98 (108) | 0 · –                  |
