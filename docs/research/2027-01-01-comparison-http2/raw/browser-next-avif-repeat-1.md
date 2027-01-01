# Browser benchmark

Chromium over HTTP/2, 5 runs per cell after one warm-up, throttled to 10 Mbps / 40 ms.
Fit = delivered width ÷ needed width (box CSS px × DPR); 1.00 is exact, above wastes bytes, below is blurry.
Eager cell: fit · widths fetched (ph = blurred placeholder) · KB · ms until the last real fetch finished (LCP ms). Times are medians. ⚠ = fetches differed between runs.

## full

| strategy         | 375@3                        | 1280@2                      | 1920@1                      | lazy KB · fit (1920@1) |
| ---------------- | ---------------------------- | --------------------------- | --------------------------- | ---------------------- |
| next-image+sizes | 1.07 · 1200 · 46 · 130 (144) | 1.50 · 3840 · 412 · 415 (–) | 1.00 · 1920 · 106 · 175 (–) | 0 · –                  |

## column

| strategy         | 375@3                        | 1280@2                        | 1920@1                      | lazy KB · fit (1920@1) |
| ---------------- | ---------------------------- | ----------------------------- | --------------------------- | ---------------------- |
| next-image+sizes | 1.05 · 1080 · 38 · 124 (140) | 1.25 · 1920 · 106 · 176 (208) | 1.08 · 828 · 23 · 111 (132) | 0 · –                  |

## grid

| strategy         | 375@3                       | 1280@2                        | 1920@1                      | lazy KB · fit (1920@1) |
| ---------------- | --------------------------- | ----------------------------- | --------------------------- | ---------------------- |
| next-image+sizes | 1.30 · 640 · 15 · 106 (128) | 1.56 · 1920 · 106 · 175 (208) | 1.01 · 640 · 15 · 105 (116) | 0 · –                  |

## thumb

| strategy         | 375@3                       | 1280@2                      | 1920@1                    | lazy KB · fit (1920@1) |
| ---------------- | --------------------------- | --------------------------- | ------------------------- | ---------------------- |
| next-image+sizes | 1.04 · 750 · 20 · 109 (116) | 1.33 · 640 · 15 · 103 (124) | 1.07 · 256 · 3 · 96 (108) | 0 · –                  |
