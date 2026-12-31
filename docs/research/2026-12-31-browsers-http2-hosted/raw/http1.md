## chromium, version 161.0.8219.4

| ms · KB               | phone full | phone column | phone grid | phone thumb | laptop full | laptop column | laptop grid | laptop thumb | desktop full | desktop column | desktop grid | desktop thumb |
| --------------------- | ---------- | ------------ | ---------- | ----------- | ----------- | ------------- | ----------- | ------------ | ------------ | -------------- | ------------ | ------------- |
| micro-image           | 233 · 51   | 218 · 43     | 129 · 11   | 169 · 24    | 303 · 117   | 270 · 84      | 243 · 58    | 128 · 11     | 298 · 117    | 163 · 24       | 150 · 19     | 116 · 5       |
| micro-image, no sizes | 232 · 51   | 232 · 51     | 232 · 51   | 236 · 51    | 305 · 117   | 296 · 117     | 296 · 117   | 295 · 117    | 296 · 117    | 297 · 117      | 297 · 117    | 295 · 117     |
| next/image WebP       | 261 · 75   | 250 · 62     | 170 · 25   | 194 · 33    | 730 · 664   | 343 · 175     | 342 · 175   | 170 · 25     | 340 · 175    | 207 · 38       | 168 · 25     | 114 · 6       |
| next/image AVIF       | 254 · 65   | 238 · 54     | 158 · 22   | 188 · 29    | 648 · 558   | 322 · 149     | 321 · 149   | 159 · 22     | 321 · 149    | 197 · 34       | 158 · 22     | 110 · 5       |
| plain img             | 263 · 75   | 249 · 62     | 171 · 25   | 203 · 33    | 734 · 664   | 340 · 175     | 341 · 175   | 166 · 25     | 340 · 175    | 210 · 38       | 169 · 25     | 114 · 6       |
| unpic                 | 264 · 75   | 263 · 75     | 263 · 75   | 203 · 33    | 730 · 664   | 341 · 175     | 341 · 175   | 169 · 25     | 341 · 175    | 214 · 38       | 166 · 25     | 113 · 6       |
| Astro: micro-image    | 126 · 51   | 119 · 43     | 94 · 11    | 105 · 24    | 180 · 117   | 152 · 84      | 130 · 58    | 94 · 11      | 178 · 117    | 105 · 24       | 101 · 19     | 90 · 5        |
| Astro: Image WebP     | 165 · 105  | 148 · 79     | 110 · 30   | 102 · 19    | 401 · 400   | 200 · 146     | 167 · 123   | 101 · 19     | 284 · 256    | 118 · 42       | 110 · 30     | 90 · 6        |
| Astro: Picture AVIF   | 129 · 58   | 120 · 43     | 99 · 17    | 99 · 10     | 253 · 209   | 148 · 80      | 130 · 57    | 93 · 10      | 192 · 138    | 104 · 23       | 99 · 17      | 89 · 4        |

- micro-image against next/image WebP: first in 11 of 12, -2 to 427 ms, median 42
- micro-image against next/image AVIF: first in 11 of 12, -6 to 345 ms, median 29
- micro-image against plain img: first in 11 of 12, -2 to 431 ms, median 42
- micro-image against unpic: first in 11 of 12, -3 to 427 ms, median 45
- Astro: micro-image against Astro: Image WebP: first in 10 of 12, -3 to 221 ms, median 29
- Astro: micro-image against Astro: Picture AVIF: first in 5 of 12, -6 to 73 ms, median 0
- cells that failed: 0

## firefox, version 162.0.1

| ms · KB               | phone full | phone column | phone grid | phone thumb | laptop full | laptop column | laptop grid | laptop thumb | desktop full | desktop column | desktop grid | desktop thumb |
| --------------------- | ---------- | ------------ | ---------- | ----------- | ----------- | ------------- | ----------- | ------------ | ------------ | -------------- | ------------ | ------------- |
| micro-image           | 274 · 51   | 267 · 43     | 239 · 11   | 239 · 24    | 314 · 117   | 295 · 84      | 269 · 58    | 234 · 11     | 313 · 117    | 240 · 24       | 234 · 19     | 221 · 5       |
| micro-image, no sizes | 272 · 51   | 282 · 51     | 266 · 51   | 259 · 51    | 312 · 117   | 314 · 117     | 313 · 117   | 314 · 117    | 313 · 117    | 312 · 117      | 314 · 117    | 307 · 117     |
| next/image WebP       | 290 · 75   | 287 · 62     | 255 · 25   | 244 · 33    | 737 · 664   | 364 · 175     | 357 · 175   | 239 · 25     | 359 · 175    | 254 · 38       | 242 · 25     | 219 · 6       |
| next/image AVIF       | 286 · 65   | 279 · 54     | 243 · 22   | 241 · 29    | 657 · 558   | 335 · 149     | 343 · 149   | 239 · 22     | 337 · 149    | 246 · 34       | 234 · 22     | 219 · 5       |
| plain img             | 292 · 75   | 290 · 62     | 241 · 25   | 239 · 33    | 740 · 664   | 360 · 175     | 357 · 175   | 240 · 25     | 359 · 175    | 246 · 38       | 237 · 25     | 220 · 6       |
| unpic                 | 288 · 75   | 303 · 75     | 285 · 75   | 242 · 33    | 746 · 664   | 356 · 175     | 357 · 175   | 240 · 25     | 365 · 175    | 251 · 38       | 240 · 25     | 217 · 6       |
| Astro: micro-image    | 147 · 51   | 162 · 43     | 116 · 11   | 123 · 24    | 202 · 117   | 172 · 84      | 152 · 58    | 121 · 11     | 198 · 117    | 128 · 24       | 123 · 19     | 107 · 5       |
| Astro: Image WebP     | 191 · 105  | 178 · 79     | 134 · 30   | 120 · 19    | 419 · 400   | 228 · 146     | 190 · 104   | 119 · 19     | 312 · 256    | 142 · 42       | 130 · 30     | 107 · 6       |
| Astro: Picture AVIF   | 154 · 58   | 163 · 43     | 121 · 17   | 115 · 10    | 267 · 209   | 168 · 80      | 147 · 57    | 111 · 10     | 208 · 138    | 125 · 23       | 118 · 17     | 102 · 4       |

- micro-image against next/image WebP: first in 11 of 12, -2 to 423 ms, median 16
- micro-image against next/image AVIF: first in 10 of 12, -2 to 343 ms, median 12
- micro-image against plain img: first in 10 of 12, -1 to 426 ms, median 18
- micro-image against unpic: first in 11 of 12, -4 to 432 ms, median 36
- Astro: micro-image against Astro: Image WebP: first in 9 of 12, -3 to 217 ms, median 18
- Astro: micro-image against Astro: Picture AVIF: first in 5 of 12, -10 to 65 ms, median -3
- cells that failed: 0

## webkit, version 27.2

| ms · KB               | phone full | phone column | phone grid | phone thumb | laptop full | laptop column | laptop grid | laptop thumb | desktop full | desktop column | desktop grid | desktop thumb |
| --------------------- | ---------- | ------------ | ---------- | ----------- | ----------- | ------------- | ----------- | ------------ | ------------ | -------------- | ------------ | ------------- |
| micro-image           | 242 · 51   | 241 · 43     | 209 · 11   | 221 · 24    | 293 · 117   | 266 · 84      | 247 · 58    | 210 · 11     | 291 · 117    | 219 · 24       | 214 · 19     | 205 · 5       |
| micro-image, no sizes | 240 · 51   | 244 · 51     | 241 · 51   | 242 · 51    | 294 · 117   | 293 · 117     | 293 · 117   | 295 · 117    | 292 · 117    | 292 · 117      | 291 · 117    | 294 · 117     |
| next/image WebP       | 259 · 75   | 247 · 62     | 166 · 25   | 191 · 33    | 719 · 664   | 336 · 175     | 337 · 175   | 166 · 25     | 338 · 175    | 205 · 38       | 166 · 25     | 109 · 6       |
| next/image AVIF       | 250 · 65   | 242 · 54     | 214 · 22   | 181 · 29    | 636 · 558   | 317 · 149     | 316 · 149   | 153 · 22     | 316 · 149    | 195 · 34       | 157 · 22     | 111 · 5       |
| plain img             | 260 · 75   | 257 · 62     | 220 · 25   | 225 · 33    | 721 · 664   | 337 · 175     | 339 · 175   | 220 · 25     | 336 · 175    | 230 · 38       | 218 · 25     | 204 · 6       |
| unpic                 | 262 · 75   | 267 · 75     | 258 · 75   | 225 · 33    | 719 · 664   | 338 · 175     | 338 · 175   | 220 · 25     | 339 · 175    | 229 · 38       | 218 · 25     | 205 · 6       |
| Astro: micro-image    | 125 · 51   | 127 · 43     | 95 · 11    | 104 · 24    | 178 · 117   | 151 · 84      | 132 · 58    | 94 · 11      | 177 · 117    | 103 · 24       | 101 · 19     | 90 · 5        |
| Astro: Image WebP     | 168 · 105  | 152 · 79     | 109 · 30   | 99 · 19     | 398 · 400   | 199 · 146     | 166 · 104   | 101 · 19     | 285 · 256    | 117 · 42       | 109 · 30     | 90 · 6        |
| Astro: Picture AVIF   | 130 · 58   | 122 · 43     | 99 · 17    | 93 · 10     | 249 · 209   | 149 · 80      | 129 · 57    | 94 · 10      | 192 · 138    | 102 · 23       | 97 · 17      | 87 · 4        |

- micro-image against next/image WebP: first in 6 of 12, -96 to 426 ms, median 6
- micro-image against next/image AVIF: first in 7 of 12, -94 to 343 ms, median 5
- micro-image against plain img: first in 11 of 12, -1 to 428 ms, median 16
- micro-image against unpic: first in 11 of 12, 0 to 426 ms, median 26
- Astro: micro-image against Astro: Image WebP: first in 10 of 12, -5 to 220 ms, median 25
- Astro: micro-image against Astro: Picture AVIF: first in 4 of 12, -11 to 71 ms, median -1
- cells that failed: 0
