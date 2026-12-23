### Matched on SSIMULACRA2: bytes of ours ÷ bytes of theirs at equal score

#### ours AVIF 4:2:0 vs next AVIF q55 (shipped)

| width | n   | median (≥ = a not-reached case sits at or below it) | worst (image)              | best, excluding not-reached (image) | not reached (4:2:0 swept to q100 on the two text images, q80 elsewhere) |
| ----- | --- | --------------------------------------------------- | -------------------------- | ----------------------------------- | ----------------------------------------------------------------------- |
| 1920  | 8   | 1.01×                                               | >2.12× (flat-graphic-text) | 0.80× (neom-landscape)              | flat-graphic-text                                                       |
| 1200  | 9   | 0.96×                                               | 1.79× (flat-graphic-text)  | 0.82× (neom-landscape)              | 0                                                                       |
| 828   | 9   | 0.93×                                               | >2.54× (flat-graphic-text) | 0.87× (neom-landscape)              | flat-graphic-text                                                       |
| 640   | 10  | 0.97×                                               | >2.52× (flat-graphic-text) | 0.88× (saturated-gradient-graphic)  | flat-graphic-text                                                       |
| 256   | 10  | 0.97×                                               | 1.19× (flat-graphic-text)  | 0.91× (ice-sky)                     | 0                                                                       |
| all   | 46  | 0.97×                                               |                            |                                     | 3                                                                       |

#### ours AVIF 4:4:4 vs next AVIF q55 (shipped)

| width | n   | median (≥ = a not-reached case sits at or below it) | worst (image)             | best, excluding not-reached (image) | not reached (4:2:0 swept to q100 on the two text images, q80 elsewhere) |
| ----- | --- | --------------------------------------------------- | ------------------------- | ----------------------------------- | ----------------------------------------------------------------------- |
| 1920  | 8   | 0.94×                                               | 1.06× (ui-text-light)     | 0.74× (flat-graphic-text)           | 0                                                                       |
| 1200  | 9   | 0.95×                                               | 1.06× (ui-text-light)     | 0.81× (neom-landscape)              | 0                                                                       |
| 828   | 9   | 0.92×                                               | 0.99× (skin-portrait)     | 0.85× (neom-landscape)              | 0                                                                       |
| 640   | 10  | 0.93×                                               | 1.02× (lowlight-render)   | 0.88× (neom-landscape)              | 0                                                                       |
| 256   | 10  | 0.93×                                               | 1.01× (flat-graphic-text) | 0.86× (saturated-gradient-graphic)  | 0                                                                       |
| all   | 46  | 0.93×                                               |                           |                                     | 0                                                                       |

#### ours AVIF 4:2:0 vs next WebP q75 (shipped)

| width | n   | median (≥ = a not-reached case sits at or below it) | worst (image)           | best, excluding not-reached (image) | not reached (4:2:0 swept to q100 on the two text images, q80 elsewhere) |
| ----- | --- | --------------------------------------------------- | ----------------------- | ----------------------------------- | ----------------------------------------------------------------------- |
| 1920  | 8   | 0.66×                                               | 0.76× (ui-text-light)   | 0.40× (saturated-gradient-graphic)  | 0                                                                       |
| 1200  | 9   | 0.70×                                               | 0.79× (foliage-mtb)     | 0.44× (saturated-gradient-graphic)  | 0                                                                       |
| 828   | 9   | 0.70×                                               | 0.78× (ui-text-light)   | 0.49× (saturated-gradient-graphic)  | 0                                                                       |
| 640   | 10  | 0.75×                                               | 0.83× (lowlight-render) | 0.52× (saturated-gradient-graphic)  | 0                                                                       |
| 256   | 10  | 0.82×                                               | 0.99× (ui-dark)         | 0.65× (saturated-gradient-graphic)  | 0                                                                       |
| all   | 46  | 0.74×                                               |                         |                                     | 0                                                                       |

#### ours AVIF 4:4:4 vs next WebP q75 (shipped)

| width | n   | median (≥ = a not-reached case sits at or below it) | worst (image)           | best, excluding not-reached (image) | not reached (4:2:0 swept to q100 on the two text images, q80 elsewhere) |
| ----- | --- | --------------------------------------------------- | ----------------------- | ----------------------------------- | ----------------------------------------------------------------------- |
| 1920  | 8   | 0.65×                                               | 0.74× (foliage-mtb)     | 0.42× (saturated-gradient-graphic)  | 0                                                                       |
| 1200  | 9   | 0.66×                                               | 0.77× (foliage-mtb)     | 0.46× (saturated-gradient-graphic)  | 0                                                                       |
| 828   | 9   | 0.70×                                               | 0.76× (foliage-mtb)     | 0.50× (saturated-gradient-graphic)  | 0                                                                       |
| 640   | 10  | 0.74×                                               | 0.83× (lowlight-render) | 0.53× (saturated-gradient-graphic)  | 0                                                                       |
| 256   | 10  | 0.80×                                               | 0.94× (lowlight-render) | 0.65× (saturated-gradient-graphic)  | 0                                                                       |
| all   | 46  | 0.71×                                               |                         |                                     | 0                                                                       |

### Matched on butteraugli 3-norm: bytes of ours ÷ bytes of theirs at equal score

#### ours AVIF 4:2:0 vs next AVIF q55 (shipped)

| width | n   | median (≥ = a not-reached case sits at or below it) | worst (image)              | best, excluding not-reached (image) | not reached (4:2:0 swept to q100 on the two text images, q80 elsewhere) |
| ----- | --- | --------------------------------------------------- | -------------------------- | ----------------------------------- | ----------------------------------------------------------------------- |
| 1920  | 8   | 0.95×                                               | >2.06× (ui-text-light)     | 0.88× (saturated-gradient-graphic)  | flat-graphic-text, ui-text-light                                        |
| 1200  | 9   | 0.95×                                               | >1.69× (ui-text-light)     | 0.87× (ui-dark)                     | flat-graphic-text, ui-text-light                                        |
| 828   | 9   | 0.93×                                               | >3.65× (ui-text-light)     | 0.85× (saturated-gradient-graphic)  | flat-graphic-text, ui-text-light                                        |
| 640   | 10  | 0.96×                                               | >1.44× (flat-graphic-text) | 0.85× (foliage-mtb)                 | flat-graphic-text                                                       |
| 256   | 10  | 0.95×                                               | 1.62× (flat-graphic-text)  | 0.86× (foliage-mtb)                 | 0                                                                       |
| all   | 46  | 0.95×                                               |                            |                                     | 7                                                                       |

#### ours AVIF 4:4:4 vs next AVIF q55 (shipped)

| width | n   | median (≥ = a not-reached case sits at or below it) | worst (image)           | best, excluding not-reached (image) | not reached (4:2:0 swept to q100 on the two text images, q80 elsewhere) |
| ----- | --- | --------------------------------------------------- | ----------------------- | ----------------------------------- | ----------------------------------------------------------------------- |
| 1920  | 8   | 0.92×                                               | 1.04× (ui-text-light)   | 0.72× (flat-graphic-text)           | 0                                                                       |
| 1200  | 9   | 0.92×                                               | 1.08× (ui-text-light)   | 0.84× (ui-dark)                     | 0                                                                       |
| 828   | 9   | 0.91×                                               | 0.98× (ui-text-light)   | 0.84× (flat-graphic-text)           | 0                                                                       |
| 640   | 10  | 0.93×                                               | 1.23× (lowlight-render) | 0.86× (foliage-mtb)                 | 0                                                                       |
| 256   | 10  | 0.94×                                               | 1.12× (lowlight-render) | 0.84× (saturated-gradient-graphic)  | 0                                                                       |
| all   | 46  | 0.92×                                               |                         |                                     | 0                                                                       |

#### ours AVIF 4:2:0 vs next WebP q75 (shipped)

| width | n   | median (≥ = a not-reached case sits at or below it) | worst (image)           | best, excluding not-reached (image) | not reached (4:2:0 swept to q100 on the two text images, q80 elsewhere) |
| ----- | --- | --------------------------------------------------- | ----------------------- | ----------------------------------- | ----------------------------------------------------------------------- |
| 1920  | 8   | 0.73×                                               | 0.81× (neom-landscape)  | 0.38× (saturated-gradient-graphic)  | 0                                                                       |
| 1200  | 9   | 0.73×                                               | 0.85× (foliage-mtb)     | 0.44× (saturated-gradient-graphic)  | 0                                                                       |
| 828   | 9   | 0.77×                                               | 0.85× (foliage-mtb)     | 0.49× (saturated-gradient-graphic)  | 0                                                                       |
| 640   | 10  | 0.78×                                               | 0.93× (lowlight-render) | 0.51× (saturated-gradient-graphic)  | 0                                                                       |
| 256   | 10  | 0.85×                                               | 0.97× (ui-dark)         | 0.65× (saturated-gradient-graphic)  | 0                                                                       |
| all   | 46  | 0.78×                                               |                         |                                     | 0                                                                       |

#### ours AVIF 4:4:4 vs next WebP q75 (shipped)

| width | n   | median (≥ = a not-reached case sits at or below it) | worst (image)           | best, excluding not-reached (image) | not reached (4:2:0 swept to q100 on the two text images, q80 elsewhere) |
| ----- | --- | --------------------------------------------------- | ----------------------- | ----------------------------------- | ----------------------------------------------------------------------- |
| 1920  | 8   | 0.72×                                               | 0.82× (foliage-mtb)     | 0.40× (saturated-gradient-graphic)  | 0                                                                       |
| 1200  | 9   | 0.72×                                               | 0.87× (foliage-mtb)     | 0.45× (saturated-gradient-graphic)  | 0                                                                       |
| 828   | 9   | 0.75×                                               | 0.86× (foliage-mtb)     | 0.50× (saturated-gradient-graphic)  | 0                                                                       |
| 640   | 10  | 0.78×                                               | 0.96× (lowlight-render) | 0.52× (saturated-gradient-graphic)  | 0                                                                       |
| 256   | 10  | 0.83×                                               | 1.00× (lowlight-render) | 0.65× (saturated-gradient-graphic)  | 0                                                                       |
| all   | 46  | 0.78×                                               |                         |                                     | 0                                                                       |

### Per image and width (SSIMULACRA2 primary; butteraugli 3-norm in brackets)

| image                      | width | next AVIF q55: B / s2 [ba] | next WebP q75: B / s2 [ba] | ours q50 4:2:0 shipped: B / s2 [ba] | 420÷nextAVIF | 444÷nextAVIF | 420÷WebP | 444÷WebP | ba: 420÷nextAVIF | ba: 420÷WebP |
| -------------------------- | ----- | -------------------------- | -------------------------- | ----------------------------------- | ------------ | ------------ | -------- | -------- | ---------------- | ------------ |
| dirt-texture-mtb           | 1920  | 181874 / 66.5 [1.44]       | 231618 / 65.6 [1.36]       | 152140 / 63.2 [1.52]                | 0.95×        | 0.93×        | 0.72×    | 0.70×    | 0.90×            | 0.78×        |
| dirt-texture-mtb           | 1200  | 93722 / 67.9 [1.38]        | 112340 / 67.0 [1.31]       | 68220 / 61.2 [1.57]                 | 0.92×        | 0.91×        | 0.75×    | 0.74×    | 0.89×            | 0.79×        |
| dirt-texture-mtb           | 828   | 52947 / 69.1 [1.32]        | 60768 / 67.9 [1.30]        | 36787 / 60.7 [1.57]                 | 0.91×        | 0.90×        | 0.76×    | 0.75×    | 0.89×            | 0.79×        |
| dirt-texture-mtb           | 640   | 34027 / 69.6 [1.31]        | 37706 / 67.1 [1.34]        | 23725 / 60.9 [1.59]                 | 0.92×        | 0.91×        | 0.77×    | 0.76×    | 0.89×            | 0.79×        |
| dirt-texture-mtb           | 256   | 7729 / 72.2 [1.32]         | 8004 / 68.9 [1.37]         | 4928 / 61.8 [1.73]                  | 0.92×        | 0.91×        | 0.78×    | 0.77×    | 0.92×            | 0.86×        |
| flat-graphic-text          | 1920  | 72988 / 86.9 [0.88]        | 84058 / 81.0 [1.08]        | 50311 / 82.0 [1.03]                 | >2.12×       | 0.74×        | 0.57×    | 0.54×    | >1.12×           | 0.56×        |
| flat-graphic-text          | 1200  | 40790 / 86.0 [0.84]        | 46146 / 79.1 [1.17]        | 32441 / 78.5 [1.15]                 | 1.79×        | 1.02×        | 0.73×    | 0.66×    | >1.34×           | 0.69×        |
| flat-graphic-text          | 828   | 25797 / 86.0 [0.78]        | 28046 / 77.7 [1.62]        | 19444 / 79.4 [1.17]                 | >2.54×       | 0.88×        | 0.64×    | 0.61×    | >1.60×           | 0.59×        |
| flat-graphic-text          | 640   | 17938 / 86.3 [0.73]        | 19508 / 79.0 [1.54]        | 13520 / 77.2 [1.46]                 | >2.52×       | 0.88×        | 0.72×    | 0.67×    | >1.44×           | 0.64×        |
| flat-graphic-text          | 256   | 4164 / 86.3 [0.78]         | 4346 / 83.4 [1.10]         | 3104 / 76.5 [1.34]                  | 1.19×        | 1.01×        | 0.94×    | 0.87×    | 1.62×            | 0.84×        |
| foliage-mtb                | 1920  | 294082 / 79.3 [1.25]       | 336454 / 76.6 [1.24]       | 193370 / 70.4 [1.64]                | 1.00×        | 0.98×        | 0.76×    | 0.74×    | 0.91×            | 0.81×        |
| foliage-mtb                | 1200  | 172595 / 80.5 [1.18]       | 180162 / 77.4 [1.17]       | 95132 / 68.7 [1.74]                 | 0.99×        | 0.95×        | 0.79×    | 0.77×    | 0.87×            | 0.85×        |
| foliage-mtb                | 828   | 107076 / 81.1 [1.09]       | 106762 / 77.4 [1.11]       | 53593 / 67.1 [1.75]                 | 0.97×        | 0.94×        | 0.77×    | 0.76×    | 0.87×            | 0.85×        |
| foliage-mtb                | 640   | 73653 / 81.7 [1.04]        | 71592 / 77.5 [1.08]        | 35272 / 66.9 [1.74]                 | 0.98×        | 0.95×        | 0.78×    | 0.76×    | 0.85×            | 0.84×        |
| foliage-mtb                | 256   | 19398 / 83.4 [0.83]        | 16860 / 77.5 [1.03]        | 8735 / 67.3 [1.64]                  | 0.95×        | 0.93×        | 0.80×    | 0.77×    | 0.86×            | 0.85×        |
| ice-sky                    | 1200  | 27578 / 71.9 [1.30]        | 33882 / 68.2 [1.42]        | 25815 / 71.2 [1.31]                 | 0.96×        | 0.97×        | 0.66×    | 0.67×    | 0.95×            | 0.69×        |
| ice-sky                    | 828   | 17458 / 71.9 [1.32]        | 21132 / 69.5 [1.38]        | 15461 / 70.9 [1.39]                 | 0.93×        | 0.93×        | 0.70×    | 0.70×    | 0.93×            | 0.74×        |
| ice-sky                    | 640   | 12810 / 72.8 [1.31]        | 14592 / 70.2 [1.40]        | 10838 / 70.1 [1.43]                 | 0.93×        | 0.93×        | 0.74×    | 0.73×    | 0.95×            | 0.76×        |
| ice-sky                    | 256   | 4073 / 76.0 [1.28]         | 4160 / 75.2 [1.30]         | 3027 / 71.0 [1.46]                  | 0.91×        | 0.91×        | 0.86×    | 0.86×    | 0.94×            | 0.90×        |
| lowlight-render            | 640   | 6109 / 58.5 [0.98]         | 7700 / 59.0 [0.99]         | 8572 / 65.2 [0.90]                  | 1.02×        | 1.02×        | 0.83×    | 0.83×    | 1.20×            | 0.93×        |
| lowlight-render            | 256   | 1483 / 59.4 [0.97]         | 1480 / 58.8 [1.04]         | 1872 / 66.1 [0.89]                  | 0.96×        | 0.96×        | 0.94×    | 0.94×    | 1.07×            | 0.95×        |
| neom-landscape             | 1920  | 152809 / 64.5 [1.38]       | 178896 / 63.3 [1.37]       | 122391 / 64.4 [1.49]                | 0.80×        | 0.80×        | 0.65×    | 0.65×    | 0.93×            | 0.81×        |
| neom-landscape             | 1200  | 66656 / 66.7 [1.34]        | 76760 / 64.9 [1.36]        | 51752 / 65.6 [1.54]                 | 0.82×        | 0.81×        | 0.66×    | 0.65×    | 0.95×            | 0.81×        |
| neom-landscape             | 828   | 34458 / 69.2 [1.31]        | 39058 / 66.5 [1.35]        | 25977 / 66.3 [1.54]                 | 0.87×        | 0.85×        | 0.67×    | 0.65×    | 0.95×            | 0.80×        |
| neom-landscape             | 640   | 22509 / 70.8 [1.30]        | 25436 / 67.9 [1.33]        | 16509 / 66.3 [1.57]                 | 0.90×        | 0.88×        | 0.70×    | 0.68×    | 0.95×            | 0.81×        |
| neom-landscape             | 256   | 5623 / 76.0 [1.24]         | 5798 / 73.3 [1.33]         | 3856 / 70.7 [1.59]                  | 0.96×        | 0.91×        | 0.78×    | 0.74×    | 0.93×            | 0.83×        |
| saturated-gradient-graphic | 1920  | 36604 / 80.5 [1.14]        | 63510 / 76.0 [1.47]        | 39150 / 82.2 [0.97]                 | 0.93×        | 0.94×        | 0.40×    | 0.42×    | 0.88×            | 0.38×        |
| saturated-gradient-graphic | 1200  | 22791 / 81.3 [1.14]        | 35110 / 75.9 [1.49]        | 22927 / 82.3 [1.03]                 | 0.94×        | 0.94×        | 0.44×    | 0.46×    | 0.88×            | 0.44×        |
| saturated-gradient-graphic | 828   | 16708 / 81.7 [1.17]        | 22916 / 75.4 [1.50]        | 15793 / 82.1 [1.07]                 | 0.92×        | 0.92×        | 0.49×    | 0.50×    | 0.85×            | 0.49×        |
| saturated-gradient-graphic | 640   | 13581 / 81.3 [1.14]        | 17206 / 75.5 [1.56]        | 12032 / 81.5 [1.15]                 | 0.88×        | 0.89×        | 0.52×    | 0.53×    | 0.90×            | 0.51×        |
| saturated-gradient-graphic | 256   | 6434 / 83.3 [1.19]         | 6516 / 77.5 [1.59]         | 4370 / 78.1 [1.56]                  | 1.02×        | 0.86×        | 0.65×    | 0.65×    | 0.96×            | 0.65×        |
| skin-portrait              | 1920  | 78998 / 70.5 [1.35]        | 108174 / 68.1 [1.38]       | 82305 / 70.8 [1.33]                 | 1.03×        | 1.02×        | 0.66×    | 0.65×    | 1.01×            | 0.72×        |
| skin-portrait              | 1200  | 42178 / 72.4 [1.31]        | 51760 / 69.0 [1.37]        | 38790 / 70.9 [1.35]                 | 1.00×        | 1.01×        | 0.70×    | 0.69×    | 0.96×            | 0.74×        |
| skin-portrait              | 828   | 24337 / 73.2 [1.29]        | 28050 / 69.8 [1.36]        | 21382 / 71.1 [1.37]                 | 0.99×        | 0.99×        | 0.72×    | 0.72×    | 0.96×            | 0.77×        |
| skin-portrait              | 640   | 15962 / 73.9 [1.29]        | 17574 / 71.0 [1.38]        | 13733 / 71.6 [1.39]                 | 0.97×        | 0.98×        | 0.76×    | 0.76×    | 0.97×            | 0.78×        |
| skin-portrait              | 256   | 4159 / 77.3 [1.25]         | 4310 / 74.7 [1.34]         | 3251 / 72.3 [1.44]                  | 0.98×        | 0.98×        | 0.84×    | 0.83×    | 0.97×            | 0.85×        |
| ui-dark                    | 1920  | 41135 / 83.1 [0.81]        | 51126 / 78.1 [0.99]        | 38048 / 81.3 [0.87]                 | 1.01×        | 0.94×        | 0.63×    | 0.58×    | 0.97×            | 0.64×        |
| ui-dark                    | 1200  | 25623 / 80.6 [0.91]        | 29354 / 78.1 [0.96]        | 21451 / 78.6 [0.94]                 | 0.91×        | 0.82×        | 0.72×    | 0.66×    | 0.87×            | 0.73×        |
| ui-dark                    | 828   | 15648 / 80.2 [0.89]        | 17664 / 70.9 [1.33]        | 13712 / 78.5 [0.96]                 | 0.93×        | 0.88×        | 0.60×    | 0.55×    | 0.91×            | 0.62×        |
| ui-dark                    | 640   | 10375 / 80.3 [0.90]        | 11662 / 77.0 [1.03]        | 9258 / 78.4 [0.99]                  | 0.98×        | 0.92×        | 0.76×    | 0.76×    | 0.97×            | 0.77×        |
| ui-dark                    | 256   | 2618 / 78.3 [1.08]         | 2630 / 77.4 [1.04]         | 2275 / 74.7 [1.14]                  | 1.04×        | 0.93×        | 0.99×    | 0.90×    | 0.94×            | 0.97×        |
| ui-text-light              | 1920  | 77709 / 83.5 [0.80]        | 98598 / 79.6 [1.07]        | 72658 / 79.3 [1.08]                 | 1.26×        | 1.06×        | 0.76×    | 0.73×    | >2.06×           | 0.75×        |
| ui-text-light              | 1200  | 44904 / 83.4 [0.79]        | 54424 / 72.0 [1.38]        | 41257 / 77.1 [1.25]                 | 1.23×        | 1.06×        | 0.67×    | 0.64×    | >1.69×           | 0.69×        |
| ui-text-light              | 828   | 27266 / 82.8 [0.86]        | 31576 / 77.5 [1.15]        | 23405 / 76.1 [1.17]                 | 1.08×        | 0.99×        | 0.78×    | 0.73×    | >3.65×           | 0.77×        |
| ui-text-light              | 640   | 18928 / 79.8 [1.00]        | 21090 / 75.0 [1.18]        | 16319 / 75.7 [1.23]                 | 0.99×        | 0.93×        | 0.75×    | 0.70×    | 0.98×            | 0.79×        |
| ui-text-light              | 256   | 4535 / 80.4 [0.94]         | 4830 / 77.3 [1.11]         | 3509 / 75.3 [1.15]                  | 0.98×        | 0.96×        | 0.78×    | 0.78×    | 0.97×            | 0.75×        |

### Shipped vs shipped: ours AVIF q50 4:2:0 minus next AVIF q55 (4:4:4)

| width | median Δ SSIMULACRA2 | min Δ (image)        | median Δ butteraugli (+ = ours worse) | median bytes ours÷next |
| ----- | -------------------- | -------------------- | ------------------------------------- | ---------------------- |
| 1920  | -2.60                | -8.89 (foliage-mtb)  | 0.096                                 | 0.88×                  |
| 1200  | -1.95                | -11.82 (foliage-mtb) | 0.189                                 | 0.84×                  |
| 828   | -2.95                | -14.01 (foliage-mtb) | 0.233                                 | 0.86×                  |
| 640   | -3.38                | -14.84 (foliage-mtb) | 0.176                                 | 0.85×                  |
| 256   | -5.07                | -16.12 (foliage-mtb) | 0.279                                 | 0.74×                  |

### Metric disagreements (ratio on opposite sides of 1.00×)

- flat-graphic-text 1200 ours444_vs_avif: s2 1.02×, ba 0.91×
- foliage-mtb 1920 ours420_vs_avif: s2 1.00×, ba 0.91×
- lowlight-render 256 ours420_vs_avif: s2 0.96×, ba 1.07×
- lowlight-render 256 ours444_vs_avif: s2 0.96×, ba 1.12×
- saturated-gradient-graphic 256 ours420_vs_avif: s2 1.02×, ba 0.96×
- skin-portrait 1200 ours420_vs_avif: s2 1.00×, ba 0.96×
- skin-portrait 1200 ours444_vs_avif: s2 1.01×, ba 0.98×
- ui-dark 256 ours420_vs_avif: s2 1.04×, ba 0.94×
- ui-dark 1920 ours420_vs_avif: s2 1.01×, ba 0.97×
