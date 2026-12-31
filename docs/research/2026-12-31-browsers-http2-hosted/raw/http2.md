## final-chromium-h2, version 161.0.8219.4

| ms · KB             | phone full | phone column | phone grid | phone thumb | laptop full | laptop column | laptop grid | laptop thumb | desktop full | desktop column | desktop grid | desktop thumb |
| ------------------- | ---------- | ------------ | ---------- | ----------- | ----------- | ------------- | ----------- | ------------ | ------------ | -------------- | ------------ | ------------- |
| micro-image 0.0.8   | 233 · 51   | 221 · 43     | 150 · 11   | 188 · 24    | 296 · 117   | 268 · 84      | 245 · 58    | 149 · 11     | 295 · 117    | 189 · 24       | 179 · 19     | 125 · 5       |
| micro-image, fixed  | 137 · 51   | 132 · 43     | 106 · 11   | 118 · 24    | 190 · 117   | 162 · 84      | 142 · 58    | 107 · 11     | 189 · 117    | 117 · 24       | 112 · 19     | 99 · 5        |
| fixed, own domain   | 223 · 51   | 217 · 43     | 197 · 11   | 201 · 24    | 275 · 117   | 245 · 84      | 226 · 58    | 189 · 11     | 271 · 117    | 201 · 24       | 195 · 19     | 184 · 5       |
| next/image WebP     | 262 · 75   | 251 · 62     | 193 · 25   | 205 · 33    | 723 · 664   | 340 · 175     | 341 · 175   | 191 · 25     | 342 · 175    | 212 · 38       | 190 · 25     | 124 · 6       |
| next/image AVIF     | 255 · 65   | 241 · 54     | 186 · 22   | 200 · 29    | 641 · 558   | 319 · 149     | 321 · 149   | 185 · 22     | 321 · 149    | 206 · 34       | 185 · 22     | 125 · 5       |
| plain img           | 157 · 75   | 147 · 62     | 118 · 25   | 122 · 33    | 616 · 664   | 234 · 175     | 235 · 175   | 115 · 25     | 234 · 175    | 127 · 38       | 117 · 25     | 101 · 6       |
| unpic               | 155 · 75   | 157 · 75     | 156 · 75   | 121 · 33    | 616 · 664   | 234 · 175     | 233 · 175   | 117 · 25     | 233 · 175    | 128 · 38       | 116 · 25     | 101 · 6       |
| Astro: micro 0.0.8  | 125 · 51   | 121 · 43     | 95 · 11    | 105 · 24    | 179 · 117   | 150 · 84      | 129 · 58    | 94 · 11      | 178 · 117    | 105 · 24       | 101 · 19     | 90 · 5        |
| Astro: micro, fixed | 125 · 51   | 119 · 43     | 94 · 11    | 105 · 24    | 177 · 117   | 150 · 84      | 131 · 58    | 95 · 11      | 177 · 117    | 104 · 24       | 101 · 19     | 89 · 5        |
| Astro: Image WebP   | 167 · 105  | 148 · 79     | 110 · 30   | 101 · 19    | 397 · 400   | 200 · 146     | 167 · 104   | 100 · 19     | 286 · 256    | 120 · 42       | 109 · 30     | 90 · 6        |
| Astro: Picture AVIF | 131 · 58   | 120 · 43     | 99 · 17    | 94 · 10     | 247 · 209   | 148 · 80      | 129 · 57    | 93 · 10      | 193 · 138    | 104 · 23       | 97 · 17      | 88 · 4        |

- micro-image 0.0.8 against next/image WebP: first in 11 of 12, -1 to 427 ms, median 42
- micro-image 0.0.8 against next/image AVIF: first in 11 of 12, 0 to 345 ms, median 26
- micro-image 0.0.8 against plain img: first in 1 of 12, -76 to 320 ms, median -34
- micro-image 0.0.8 against unpic: first in 2 of 12, -78 to 320 ms, median -34
- micro-image, fixed against micro-image 0.0.8: first in 12 of 12, 26 to 106 ms, median 89
- micro-image, fixed against next/image WebP: first in 12 of 12, 25 to 533 ms, median 119
- micro-image, fixed against next/image AVIF: first in 12 of 12, 26 to 451 ms, median 109
- micro-image, fixed against plain img: first in 12 of 12, 2 to 426 ms, median 15
- micro-image, fixed against unpic: first in 12 of 12, 2 to 426 ms, median 25
- fixed, own domain against micro-image 0.0.8: first in 6 of 12, -59 to 24 ms, median 4
- fixed, own domain against next/image WebP: first in 9 of 12, -60 to 448 ms, median 34
- fixed, own domain against next/image AVIF: first in 7 of 12, -59 to 366 ms, median 24
- fixed, own domain against plain img: first in 2 of 12, -83 to 341 ms, median -70
- fixed, own domain against unpic: first in 2 of 12, -83 to 341 ms, median -60
- Astro: micro 0.0.8 against Astro: Image WebP: first in 10 of 12, -4 to 218 ms, median 27
- Astro: micro 0.0.8 against Astro: Picture AVIF: first in 4 of 12, -11 to 68 ms, median -1
- Astro: micro, fixed against Astro: Image WebP: first in 11 of 12, -4 to 220 ms, median 29
- Astro: micro, fixed against Astro: Picture AVIF: first in 5 of 12, -11 to 70 ms, median 0
- cells that failed: 0

## final-firefox-h2, version 162.0.1

| ms · KB             | phone full | phone column | phone grid | phone thumb | laptop full | laptop column | laptop grid | laptop thumb | desktop full | desktop column | desktop grid | desktop thumb |
| ------------------- | ---------- | ------------ | ---------- | ----------- | ----------- | ------------- | ----------- | ------------ | ------------ | -------------- | ------------ | ------------- |
| micro-image 0.0.8   | 271 · 51   | 249 · 43     | 227 · 11   | 240 · 24    | 308 · 117   | 281 · 84      | 260 · 58    | 226 · 11     | 312 · 117    | 237 · 24       | 229 · 19     | 216 · 5       |
| micro-image, fixed  | 264 · 51   | 256 · 43     | 231 · 11   | 239 · 24    | 310 · 117   | 285 · 84      | 263 · 58    | 223 · 11     | 312 · 117    | 237 · 24       | 229 · 19     | 218 · 5       |
| fixed, own domain   | 263 · 51   | 252 · 43     | 225 · 11   | 235 · 24    | 308 · 117   | 283 · 84      | 265 · 58    | 225 · 11     | 311 · 117    | 237 · 24       | 229 · 19     | 217 · 5       |
| next/image WebP     | 283 · 75   | 270 · 62     | 244 · 25   | 242 · 33    | 737 · 664   | 364 · 175     | 355 · 175   | 237 · 25     | 354 · 175    | 245 · 38       | 238 · 25     | 213 · 6       |
| next/image AVIF     | 275 · 65   | 267 · 54     | 242 · 22   | 241 · 29    | 655 · 558   | 340 · 149     | 335 · 149   | 228 · 22     | 334 · 149    | 244 · 34       | 236 · 22     | 214 · 5       |
| plain img           | 285 · 75   | 271 · 62     | 236 · 25   | 244 · 33    | 734 · 664   | 357 · 175     | 355 · 175   | 237 · 25     | 354 · 175    | 245 · 38       | 235 · 25     | 216 · 6       |
| unpic               | 286 · 75   | 283 · 75     | 284 · 75   | 247 · 33    | 735 · 664   | 358 · 175     | 355 · 175   | 234 · 25     | 355 · 175    | 243 · 38       | 235 · 25     | 214 · 6       |
| Astro: micro 0.0.8  | 143 · 51   | 140 · 43     | 117 · 11   | 125 · 24    | 196 · 117   | 170 · 84      | 152 · 58    | 117 · 11     | 197 · 117    | 125 · 24       | 114 · 19     | 108 · 5       |
| Astro: micro, fixed | 141 · 51   | 141 · 43     | 114 · 11   | 123 · 24    | 198 · 117   | 170 · 84      | 150 · 58    | 110 · 11     | 192 · 117    | 121 · 24       | 113 · 19     | 102 · 5       |
| Astro: Image WebP   | 183 · 105  | 174 · 79     | 128 · 30   | 122 · 19    | 412 · 400   | 219 · 146     | 188 · 104   | 114 · 19     | 305 · 256    | 133 · 42       | 127 · 30     | 104 · 6       |
| Astro: Picture AVIF | 155 · 58   | 138 · 43     | 120 · 17   | 115 · 10    | 265 · 209   | 173 · 80      | 146 · 57    | 112 · 10     | 211 · 138    | 117 · 23       | 114 · 17     | 103 · 4       |

- micro-image 0.0.8 against next/image WebP: first in 11 of 12, -3 to 429 ms, median 17
- micro-image 0.0.8 against next/image AVIF: first in 11 of 12, -2 to 347 ms, median 15
- micro-image 0.0.8 against plain img: first in 11 of 12, 0 to 426 ms, median 14
- micro-image 0.0.8 against unpic: first in 11 of 12, -2 to 427 ms, median 34
- micro-image, fixed against micro-image 0.0.8: first in 3 of 12, -7 to 7 ms, median 0
- micro-image, fixed against next/image WebP: first in 11 of 12, -5 to 427 ms, median 14
- micro-image, fixed against next/image AVIF: first in 11 of 12, -4 to 345 ms, median 11
- micro-image, fixed against plain img: first in 11 of 12, -2 to 424 ms, median 15
- micro-image, fixed against unpic: first in 11 of 12, -4 to 425 ms, median 27
- fixed, own domain against micro-image 0.0.8: first in 5 of 12, -5 to 8 ms, median 0
- fixed, own domain against next/image WebP: first in 11 of 12, -4 to 429 ms, median 19
- fixed, own domain against next/image AVIF: first in 11 of 12, -3 to 347 ms, median 15
- fixed, own domain against plain img: first in 11 of 12, -1 to 426 ms, median 19
- fixed, own domain against unpic: first in 11 of 12, -3 to 427 ms, median 31
- Astro: micro 0.0.8 against Astro: Image WebP: first in 9 of 12, -4 to 216 ms, median 34
- Astro: micro 0.0.8 against Astro: Picture AVIF: first in 5 of 12, -10 to 69 ms, median 0
- Astro: micro, fixed against Astro: Image WebP: first in 11 of 12, -1 to 214 ms, median 33
- Astro: micro, fixed against Astro: Picture AVIF: first in 8 of 12, -8 to 67 ms, median 2
- cells that failed: 0

## final-webkit-h2, version 27.2

| ms · KB             | phone full | phone column | phone grid | phone thumb | laptop full | laptop column | laptop grid | laptop thumb | desktop full | desktop column | desktop grid | desktop thumb |
| ------------------- | ---------- | ------------ | ---------- | ----------- | ----------- | ------------- | ----------- | ------------ | ------------ | -------------- | ------------ | ------------- |
| micro-image 0.0.8   | 248 · 51   | 244 · 43     | 195 · 11   | 220 · 24    | 302 · 117   | 275 · 84      | 252 · 58    | 199 · 11     | 297 · 117    | 216 · 24       | 211 · 19     | 191 · 5       |
| micro-image, fixed  | 240 · 51   | 229 · 43     | 159 · 11   | 193 · 24    | 303 · 117   | 272 · 84      | 247 · 58    | 156 · 11     | 298 · 117    | 191 · 24       | 183 · 19     | 133 · 5       |
| fixed, own domain   | 247 · 51   | 241 · 43     | 209 · 11   | 227 · 24    | 302 · 117   | 271 · 84      | 252 · 58    | 206 · 11     | 297 · 117    | 224 · 24       | 217 · 19     | 199 · 5       |
| next/image WebP     | 265 · 75   | 255 · 62     | 194 · 25   | 206 · 33    | 729 · 664   | 344 · 175     | 345 · 175   | 192 · 25     | 342 · 175    | 213 · 38       | 192 · 25     | 118 · 6       |
| next/image AVIF     | 260 · 65   | 246 · 54     | 187 · 22   | 203 · 29    | 642 · 558   | 327 · 149     | 325 · 149   | 185 · 22     | 320 · 149    | 207 · 34       | 185 · 22     | 121 · 5       |
| plain img           | 269 · 75   | 257 · 62     | 196 · 25   | 208 · 33    | 728 · 664   | 344 · 175     | 348 · 175   | 196 · 25     | 343 · 175    | 216 · 38       | 196 · 25     | 133 · 6       |
| unpic               | 266 · 75   | 270 · 75     | 266 · 75   | 208 · 33    | 726 · 664   | 345 · 175     | 344 · 175   | 196 · 25     | 341 · 175    | 217 · 38       | 196 · 25     | 132 · 6       |
| Astro: micro 0.0.8  | 136 · 51   | 127 · 43     | 105 · 11   | 109 · 24    | 185 · 117   | 160 · 84      | 144 · 58    | 101 · 11     | 183 · 117    | 111 · 24       | 107 · 19     | 95 · 5        |
| Astro: micro, fixed | 134 · 51   | 127 · 43     | 103 · 11   | 114 · 24    | 186 · 117   | 158 · 84      | 141 · 58    | 102 · 11     | 183 · 117    | 111 · 24       | 109 · 19     | 96 · 5        |
| Astro: Image WebP   | 176 · 105  | 155 · 79     | 116 · 30   | 107 · 19    | 407 · 400   | 205 · 146     | 173 · 104   | 107 · 19     | 289 · 256    | 123 · 42       | 116 · 30     | 100 · 6       |
| Astro: Picture AVIF | 137 · 58   | 131 · 43     | 106 · 17   | 102 · 10    | 261 · 209   | 158 · 80      | 138 · 57    | 103 · 10     | 201 · 138    | 113 · 23       | 105 · 17     | 94 · 4        |

- micro-image 0.0.8 against next/image WebP: first in 6 of 12, -73 to 427 ms, median 11
- micro-image 0.0.8 against next/image AVIF: first in 6 of 12, -70 to 340 ms, median 2
- micro-image 0.0.8 against plain img: first in 7 of 12, -58 to 426 ms, median 13
- micro-image 0.0.8 against unpic: first in 8 of 12, -59 to 424 ms, median 26
- micro-image, fixed against micro-image 0.0.8: first in 10 of 12, -1 to 58 ms, median 25
- micro-image, fixed against next/image WebP: first in 11 of 12, -15 to 426 ms, median 35
- micro-image, fixed against next/image AVIF: first in 11 of 12, -12 to 339 ms, median 22
- micro-image, fixed against plain img: first in 11 of 12, 0 to 425 ms, median 37
- micro-image, fixed against unpic: first in 11 of 12, -1 to 423 ms, median 41
- fixed, own domain against micro-image 0.0.8: first in 3 of 12, -14 to 4 ms, median 0
- fixed, own domain against next/image WebP: first in 6 of 12, -81 to 427 ms, median 14
- fixed, own domain against next/image AVIF: first in 6 of 12, -78 to 340 ms, median 5
- fixed, own domain against plain img: first in 6 of 12, -66 to 426 ms, median 16
- fixed, own domain against unpic: first in 7 of 12, -67 to 424 ms, median 29
- Astro: micro 0.0.8 against Astro: Image WebP: first in 11 of 12, -2 to 222 ms, median 28
- Astro: micro 0.0.8 against Astro: Picture AVIF: first in 7 of 12, -7 to 76 ms, median 1
- Astro: micro, fixed against Astro: Image WebP: first in 11 of 12, -7 to 221 ms, median 28
- Astro: micro, fixed against Astro: Picture AVIF: first in 7 of 12, -12 to 75 ms, median 2
- cells that failed: 0
