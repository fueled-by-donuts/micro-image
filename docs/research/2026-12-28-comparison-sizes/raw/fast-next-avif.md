# Browser benchmark

Chromium, 5 runs per cell after one warm-up, throttled to 50 Mbps / 20 ms.
Fit = delivered width ÷ needed width (box CSS px × DPR); 1.00 is exact, above wastes bytes, below is blurry.
Eager cell: fit · widths fetched (ph = blurred placeholder) · KB · ms until the last real fetch finished (LCP ms). Times are medians. ⚠ = fetches differed between runs.

## full

| strategy         | 375@3                       | 1280@2                      | 1920@1                     | lazy KB · fit (1920@1) |
| ---------------- | --------------------------- | --------------------------- | -------------------------- | ---------------------- |
| next-image+sizes | 1.07 · 1200 · 66 · 82 (116) | 1.50 · 3840 · 559 · 165 (–) | 1.00 · 1920 · 150 · 98 (–) | 0 · –                  |

## column

| strategy         | 375@3                       | 1280@2                       | 1920@1                    | lazy KB · fit (1920@1) |
| ---------------- | --------------------------- | ---------------------------- | ------------------------- | ---------------------- |
| next-image+sizes | 1.05 · 1080 · 55 · 74 (112) | 1.25 · 1920 · 150 · 98 (136) | 1.08 · 828 · 34 · 65 (92) | 0 · –                  |

## grid

| strategy         | 375@3                     | 1280@2                       | 1920@1                    | lazy KB · fit (1920@1) |
| ---------------- | ------------------------- | ---------------------------- | ------------------------- | ---------------------- |
| next-image+sizes | 1.30 · 640 · 22 · 62 (76) | 1.56 · 1920 · 150 · 97 (136) | 1.01 · 640 · 22 · 60 (80) | 0 · –                  |

## thumb

| strategy         | 375@3                     | 1280@2                    | 1920@1                   | lazy KB · fit (1920@1) |
| ---------------- | ------------------------- | ------------------------- | ------------------------ | ---------------------- |
| next-image+sizes | 1.04 · 750 · 29 · 64 (76) | 1.33 · 640 · 22 · 61 (76) | 1.07 · 256 · 6 · 52 (60) | 0 · –                  |
