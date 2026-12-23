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
