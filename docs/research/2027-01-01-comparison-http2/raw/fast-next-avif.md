# Browser benchmark

Chromium over HTTP/2, 5 runs per cell after one warm-up, throttled to 50 Mbps / 20 ms.
Fit = delivered width ÷ needed width (box CSS px × DPR); 1.00 is exact, above wastes bytes, below is blurry.
Eager cell: fit · widths fetched (ph = blurred placeholder) · KB · ms until the last real fetch finished (LCP ms). Times are medians. ⚠ = fetches differed between runs.

## full

| strategy         | 375@3                      | 1280@2                      | 1920@1                     | lazy KB · fit (1920@1) |
| ---------------- | -------------------------- | --------------------------- | -------------------------- | ---------------------- |
| next-image+sizes | 1.07 · 1200 · 46 · 56 (68) | 1.50 · 3840 · 412 · 113 (–) | 1.00 · 1920 · 106 · 64 (–) | 0 · –                  |

## column

| strategy         | 375@3                      | 1280@2                       | 1920@1                    | lazy KB · fit (1920@1) |
| ---------------- | -------------------------- | ---------------------------- | ------------------------- | ---------------------- |
| next-image+sizes | 1.05 · 1080 · 38 · 56 (68) | 1.25 · 1920 · 106 · 64 (104) | 1.08 · 828 · 23 · 51 (68) | 0 · –                  |

## grid

| strategy         | 375@3                     | 1280@2                      | 1920@1                    | lazy KB · fit (1920@1) |
| ---------------- | ------------------------- | --------------------------- | ------------------------- | ---------------------- |
| next-image+sizes | 1.30 · 640 · 15 · 52 (60) | 1.56 · 1920 · 106 · 65 (72) | 1.01 · 640 · 15 · 50 (64) | 0 · –                  |

## thumb

| strategy         | 375@3                     | 1280@2                    | 1920@1                   | lazy KB · fit (1920@1) |
| ---------------- | ------------------------- | ------------------------- | ------------------------ | ---------------------- |
| next-image+sizes | 1.04 · 750 · 20 · 52 (60) | 1.33 · 640 · 15 · 50 (60) | 1.07 · 256 · 3 · 48 (56) | 0 · –                  |
