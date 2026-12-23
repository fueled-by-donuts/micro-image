## 1. flat-graphic-text and ui-text-light: 4:2:0 bytes to reach next/image AVIF, ÷ next bytes

| image             | width | Dec 3 arm64 | Dec 23 x86 | today x86, 1 thread | today x86, 32 threads | next score Dec 3 / Dec 23 / today | 4:2:0 at q100 | score per doubling of bytes at the target |
| ----------------- | ----: | ----------: | ---------: | ------------------: | --------------------: | --------------------------------- | ------------: | ----------------------------------------: |
| flat-graphic-text |  1920 |      >2.10× |     >2.12× |              >2.12× |                >2.15× | 86.5 / 86.9 / 86.9                |          86.3 |                                         – |
| flat-graphic-text |  1200 |       1.53× |      1.79× |               1.79× |                 1.90× | 85.7 / 86.0 / 86.0                |          86.4 |                                      1.23 |
| flat-graphic-text |   828 |      >2.50× |     >2.54× |              >2.54× |                >2.57× | 86.4 / 86.0 / 86.0                |          85.0 |                                         – |
| flat-graphic-text |   640 |      >2.48× |     >2.52× |              >2.52× |                >2.56× | 86.4 / 86.3 / 86.3                |          85.7 |                                         – |
| flat-graphic-text |   256 |       1.16× |      1.19× |               1.19× |                 1.20× | 86.2 / 86.3 / 86.3                |          89.6 |                                      6.54 |
| ui-text-light     |  1920 |       1.24× |      1.26× |               1.26× |                 1.26× | 83.5 / 83.5 / 83.5                |          85.8 |                                      2.35 |
| ui-text-light     |  1200 |       1.22× |      1.23× |               1.23× |                 1.29× | 83.0 / 83.4 / 83.4                |          86.1 |                                      8.60 |
| ui-text-light     |   828 |       1.07× |      1.08× |               1.08× |                 1.11× | 82.7 / 82.8 / 82.8                |          87.5 |                                     10.26 |
| ui-text-light     |   640 |       0.99× |      0.99× |               0.99× |                 1.03× | 79.8 / 79.8 / 79.8                |          88.4 |                                     19.31 |
| ui-text-light     |   256 |       0.91× |      0.98× |               0.98× |                 0.97× | 79.6 / 80.4 / 80.4                |          89.5 |                                      7.35 |

sharp default threads − 1 thread (x86): n 360, median |Δ SSIMULACRA2| 0.00, p90 0.00, median bytes 0.0%

32 threads − 1 thread (x86): n 360, median |Δ SSIMULACRA2| 0.17, p90 0.71, median bytes 3.4%

x86 1 thread − arm64 Dec 3: n 360, median |Δ SSIMULACRA2| 0.19, p90 0.84, median bytes -2.3%

Dec 23 − today (same machine and settings): n 360, median |Δ SSIMULACRA2| 0.00, p90 0.00, median bytes 0.0%

## 2. Bytes at equal score, ÷ 4:2:0 at the same score (sharp-YUV ÷ the same libheif with average downsampling)

### Target: the score micro-image ships today (4:2:0 q50), main set

| option                            | metric      | photos median |                  photos worst | graphics median |                         graphics worst | all median | not reached (option / 4:2:0) |
| --------------------------------- | ----------- | ------------: | ----------------------------: | --------------: | -------------------------------------: | ---------: | ---------------------------- |
| 4:4:4                             | SSIMULACRA2 |         0.99× |   1.02× (lowlight-render 256) |           0.95× |              1.01× (ui-text-light 256) |      0.98× | 0 / 0                        |
| 4:2:0 tune ssim                   | SSIMULACRA2 |         1.10× |   1.20× (neom-landscape 1920) |           1.04× |                    1.12× (ui-dark 256) |      1.06× | 0 / 0                        |
| 4:4:4 tune ssim                   | SSIMULACRA2 |         1.05× |   1.24× (neom-landscape 1920) |           0.94× | 1.14× (saturated-gradient-graphic 256) |      1.04× | 0 / 0                        |
| 4:2:0 sharp-YUV (vs henc average) | SSIMULACRA2 |         1.01× |    1.06× (neom-landscape 256) |           1.02× | 1.10× (saturated-gradient-graphic 256) |      1.01× | 0 / 0                        |
| 4:4:4                             | butteraugli |         1.02× |           1.03× (ice-sky 256) |           0.97× |              1.03× (ui-text-light 256) |      1.01× | 0 / 0                        |
| 4:2:0 tune ssim                   | butteraugli |         1.00× | 1.10× (dirt-texture-mtb 1200) |           1.02× | 1.14× (saturated-gradient-graphic 828) |      1.01× | 0 / 0                        |
| 4:4:4 tune ssim                   | butteraugli |         1.07× |       1.20× (foliage-mtb 256) |           0.97× | 1.19× (saturated-gradient-graphic 828) |      1.05× | 0 / 0                        |
| 4:2:0 sharp-YUV (vs henc average) | butteraugli |         1.01× |  1.15× (dirt-texture-mtb 256) |           1.01× |                   1.19× (ui-dark 1200) |      1.01× | 0 / 0                        |

### Target: the score micro-image ships today (4:2:0 q50), held-out set

| option                            | metric      | photos median |         photos worst | graphics median |                graphics worst | all median | not reached (option / 4:2:0) |
| --------------------------------- | ----------- | ------------: | -------------------: | --------------: | ----------------------------: | ---------: | ---------------------------- |
| 4:4:4                             | SSIMULACRA2 |         0.98× |  1.02× (kodim15 256) |           0.95× |   1.00× (shot-wiki-light 256) |      0.97× | 0 / 0                        |
| 4:2:0 tune ssim                   | SSIMULACRA2 |         1.12× | 1.20× (portrait 828) |           1.04× |    1.14× (shot-mdn-dark 1920) |      1.10× | 0 / 0                        |
| 4:4:4 tune ssim                   | SSIMULACRA2 |         1.10× | 1.25× (portrait 828) |           0.96× | 1.03× (shot-github-light 640) |      1.03× | 0 / 0                        |
| 4:2:0 sharp-YUV (vs henc average) | SSIMULACRA2 |         1.01× |     1.05× (hero 256) |           0.98× | 1.02× (shot-github-light 256) |      1.00× | 0 / 0                        |
| 4:4:4                             | butteraugli |         1.00× |  1.03× (kodim15 256) |           0.97× | 1.02× (shot-github-light 256) |      0.99× | 0 / 0                        |
| 4:2:0 tune ssim                   | butteraugli |         1.03× |  1.14× (kodim05 640) |           1.03× |   1.12× (shot-wiki-light 256) |      1.03× | 0 / 0                        |
| 4:4:4 tune ssim                   | butteraugli |         1.10× |  1.18× (kodim05 640) |           0.94× |    1.03× (shot-mdn-dark 1920) |      1.05× | 0 / 0                        |
| 4:2:0 sharp-YUV (vs henc average) | butteraugli |         1.01× |  1.12× (kodim23 256) |           0.98× |    1.47× (shot-mdn-dark 1920) |      1.00× | 2 / 0                        |

### Target: next/image AVIF score, main set

| option                            | metric      | photos median |                  photos worst | graphics median |                          graphics worst | all median | not reached (option / 4:2:0) |
| --------------------------------- | ----------- | ------------: | ----------------------------: | --------------: | --------------------------------------: | ---------: | ---------------------------- |
| 4:4:4                             | SSIMULACRA2 |         0.99× |     1.01× (skin-portrait 640) |           0.92× |  1.01× (saturated-gradient-graphic 640) |      0.98× | 0 / 3                        |
| 4:2:0 tune ssim                   | SSIMULACRA2 |         1.08× |   1.20× (neom-landscape 1920) |           1.02× |  1.07× (saturated-gradient-graphic 256) |      1.06× | 3 / 3                        |
| 4:4:4 tune ssim                   | SSIMULACRA2 |         1.06× |   1.24× (neom-landscape 1920) |           0.94× |  1.11× (saturated-gradient-graphic 640) |      1.03× | 0 / 3                        |
| 4:2:0 sharp-YUV (vs henc average) | SSIMULACRA2 |         1.02× |       1.10× (foliage-mtb 256) |           1.04× |  1.17× (saturated-gradient-graphic 256) |      1.03× | 0 / 3                        |
| 4:4:4                             | butteraugli |         1.01× |   1.06× (lowlight-render 256) |           0.98× | 1.04× (saturated-gradient-graphic 1200) |      1.01× | 0 / 7                        |
| 4:2:0 tune ssim                   | butteraugli |         0.99× | 1.09× (dirt-texture-mtb 1200) |           0.99× |           1.14× (flat-graphic-text 256) |      0.99× | 7 / 7                        |
| 4:4:4 tune ssim                   | butteraugli |         1.07× |       1.18× (foliage-mtb 640) |           1.02× |  1.17× (saturated-gradient-graphic 828) |      1.07× | 0 / 7                        |
| 4:2:0 sharp-YUV (vs henc average) | butteraugli |         1.01× |  1.65× (dirt-texture-mtb 256) |           1.06× |                    1.41× (ui-dark 1200) |      1.02× | 1 / 8                        |

### Target: next/image AVIF score, held-out set

| option                            | metric      | photos median |          photos worst | graphics median |                 graphics worst | all median | not reached (option / 4:2:0) |
| --------------------------------- | ----------- | ------------: | --------------------: | --------------: | -----------------------------: | ---------: | ---------------------------- |
| 4:4:4                             | SSIMULACRA2 |         0.98× |   1.01× (kodim01 256) |           0.91× |  0.98× (shot-github-light 256) |      0.97× | 0 / 0                        |
| 4:2:0 tune ssim                   | SSIMULACRA2 |         1.11× |  1.19× (portrait 828) |           1.03× |     1.12× (shot-mdn-dark 1920) |      1.06× | 0 / 0                        |
| 4:4:4 tune ssim                   | SSIMULACRA2 |         1.08× |  1.23× (portrait 828) |           0.87× |  1.00× (shot-github-light 640) |      1.01× | 0 / 0                        |
| 4:2:0 sharp-YUV (vs henc average) | SSIMULACRA2 |         1.03× |   1.11× (kodim15 256) |           0.99× |     1.12× (shot-mdn-dark 1920) |      1.02× | 0 / 0                        |
| 4:4:4                             | butteraugli |         1.01× | 1.03× (portrait 1200) |           0.93× |  1.00× (shot-github-light 256) |      1.00× | 0 / 5                        |
| 4:2:0 tune ssim                   | butteraugli |         1.03× |   1.14× (kodim05 640) |           0.96× |  1.03× (shot-github-light 640) |      1.01× | 5 / 5                        |
| 4:4:4 tune ssim                   | butteraugli |         1.10× |  1.17× (portrait 640) |           0.88× |  1.06× (shot-github-light 640) |      1.07× | 0 / 5                        |
| 4:2:0 sharp-YUV (vs henc average) | butteraugli |         1.02× |   1.46× (kodim07 256) |           0.99× | 1.15× (shot-github-light 1200) |      1.02× | 10 / 5                       |

### Bytes to reach next/image's AVIF score, ÷ next/image's bytes (SSIMULACRA2)

| set      | option | median |                          worst | not reached |
| -------- | ------ | -----: | -----------------------------: | ----------: |
| main     | 4:2:0  |  0.97× | >2.54× (flat-graphic-text 828) |      3 / 46 |
| main     | 4:4:4  |  0.93× |     1.06× (ui-text-light 1200) |      0 / 46 |
| held-out | 4:2:0  |  0.97× | 1.31× (shot-github-light 1920) |      0 / 35 |
| held-out | 4:4:4  |  0.94× |      1.07× (shot-mdn-dark 640) |      0 / 35 |

## 3. Fixed settings against today's 4:2:0 q50 (bytes ÷, score −)

| setting   | set      | group    |   n | bytes median | bytes range | Δ SSIMULACRA2 median | Δ SSIMULACRA2 range | Δ butteraugli median |
| --------- | -------- | -------- | --: | -----------: | ----------- | -------------------: | ------------------- | -------------------: |
| 4:4:4 q47 | main     | photos   |  26 |       0.907× | 0.87–0.93   |                -2.16 | -3.51 to -1.13      |                0.123 |
| 4:4:4 q47 | main     | graphics |  20 |       0.965× | 0.91–1.04   |                 0.24 | -1.93 to 1.94       |                0.014 |
| 4:4:4 q47 | held-out | photos   |  20 |       0.917× | 0.89–0.96   |                -2.08 | -3.11 to -1.08      |                0.124 |
| 4:4:4 q47 | held-out | graphics |  15 |       0.936× | 0.90–0.95   |                -0.45 | -1.93 to 1.56       |                0.043 |
| 4:4:4 q49 | main     | photos   |  26 |       0.967× | 0.95–1.00   |                -0.61 | -1.23 to 0.93       |                0.056 |
| 4:4:4 q49 | main     | graphics |  20 |       0.993× | 0.97–1.09   |                 1.09 | -0.61 to 2.48       |               -0.042 |
| 4:4:4 q49 | held-out | photos   |  20 |       0.979× | 0.95–1.00   |                -0.14 | -0.92 to 0.96       |                0.045 |
| 4:4:4 q49 | held-out | graphics |  15 |       0.977× | 0.97–0.99   |                 1.04 | -0.70 to 2.99       |               -0.024 |
| 4:4:4 q50 | main     | photos   |  26 |       1.032× | 1.02–1.05   |                 1.07 | 0.34 to 1.77        |               -0.015 |
| 4:4:4 q50 | main     | graphics |  20 |       1.024× | 1.00–1.14   |                 2.24 | 0.78 to 4.51        |               -0.105 |
| 4:4:4 q50 | held-out | photos   |  20 |       1.043× | 1.01–1.07   |                 1.34 | 0.73 to 2.28        |               -0.036 |
| 4:4:4 q50 | held-out | graphics |  15 |       1.020× | 1.01–1.06   |                 2.19 | 0.96 to 4.30        |               -0.085 |

## 4. Detector: which cases should be 4:4:4?

Label: 4:4:4 needs fewer bytes than 4:2:0 to reach the shipped q50 score (SSIMULACRA2).

| image                      | width | set      | format | JPEG chroma | chromaLoss | edgeBlocks | 4:4:4 ÷ 4:2:0 at shipped score (s2) | (butteraugli) | 4:4:4 ÷ 4:2:0 at next score (s2) |
| -------------------------- | ----: | -------- | ------ | ----------- | ---------: | ---------: | ----------------------------------: | ------------: | -------------------------------: |
| dirt-texture-mtb           |   256 | main     | jpeg   | 4:2:0       |       0.93 |      0.73% |                               0.977 |         0.976 |                            0.988 |
| dirt-texture-mtb           |   640 | main     | jpeg   | 4:2:0       |       0.55 |      0.19% |                               0.985 |         1.002 |                            0.987 |
| dirt-texture-mtb           |   828 | main     | jpeg   | 4:2:0       |       0.42 |      0.09% |                               0.982 |         1.017 |                            0.990 |
| dirt-texture-mtb           |  1200 | main     | jpeg   | 4:2:0       |       0.31 |      0.05% |                               0.984 |         1.008 |                            0.988 |
| dirt-texture-mtb           |  1920 | main     | jpeg   | 4:2:0       |       0.22 |      0.01% |                               0.977 |         1.009 |                            0.977 |
| flat-graphic-text          |   256 | main     | png    | –           |       0.55 |      1.78% |                               0.987 |         0.992 |                            0.856 |
| flat-graphic-text          |   640 | main     | png    | –           |       0.34 |      1.49% |                               0.912 |         0.906 |                           <0.347 |
| flat-graphic-text          |   828 | main     | png    | –           |       0.30 |      1.16% |                               0.913 |         0.929 |                           <0.347 |
| flat-graphic-text          |  1200 | main     | png    | –           |       0.21 |      0.72% |                               0.928 |         0.967 |                            0.569 |
| flat-graphic-text          |  1920 | main     | png    | –           |       0.12 |      0.61% |                               0.936 |         0.945 |                           <0.351 |
| foliage-mtb                |   256 | main     | jpeg   | 4:2:0       |       3.08 |      7.56% |                               0.959 |         1.032 |                            0.972 |
| foliage-mtb                |   640 | main     | jpeg   | 4:2:0       |       1.83 |      1.59% |                               0.959 |         1.016 |                            0.970 |
| foliage-mtb                |   828 | main     | jpeg   | 4:2:0       |       1.40 |      0.59% |                               0.963 |         1.020 |                            0.965 |
| foliage-mtb                |  1200 | main     | jpeg   | 4:2:0       |       1.03 |      0.18% |                               0.970 |         1.017 |                            0.957 |
| foliage-mtb                |  1920 | main     | jpeg   | 4:2:0       |       0.70 |      0.04% |                               0.971 |         1.021 |                            0.975 |
| ice-sky                    |   256 | main     | jpeg   | 4:2:0       |       0.94 |      0.03% |                               0.994 |         1.034 |                            0.996 |
| ice-sky                    |   640 | main     | jpeg   | 4:2:0       |       0.50 |      0.00% |                               0.992 |         1.025 |                            0.998 |
| ice-sky                    |   828 | main     | jpeg   | 4:2:0       |       0.41 |      0.00% |                               1.005 |         1.020 |                            0.999 |
| ice-sky                    |  1200 | main     | jpeg   | 4:2:0       |       0.31 |      0.00% |                               0.994 |         1.033 |                            1.005 |
| lowlight-render            |   256 | main     | png    | –           |       0.36 |      0.00% |                               1.024 |         1.034 |                            1.002 |
| lowlight-render            |   640 | main     | png    | –           |       0.31 |      0.00% |                               1.008 |         1.033 |                            1.000 |
| neom-landscape             |   256 | main     | jpeg   | 4:2:0       |       1.40 |      1.80% |                               1.000 |         0.989 |                            0.948 |
| neom-landscape             |   640 | main     | jpeg   | 4:2:0       |       1.01 |      1.28% |                               0.968 |         0.997 |                            0.970 |
| neom-landscape             |   828 | main     | jpeg   | 4:2:0       |       0.92 |      1.13% |                               0.972 |         0.982 |                            0.980 |
| neom-landscape             |  1200 | main     | jpeg   | 4:2:0       |       0.83 |      1.03% |                               0.986 |         0.977 |                            0.983 |
| neom-landscape             |  1920 | main     | jpeg   | 4:2:0       |       0.63 |      0.55% |                               0.990 |         1.000 |                            0.990 |
| saturated-gradient-graphic |   256 | main     | png    | –           |       1.89 |      3.84% |                               0.989 |         0.977 |                            0.842 |
| saturated-gradient-graphic |   640 | main     | png    | –           |       0.93 |      0.97% |                               1.010 |         1.024 |                            1.014 |
| saturated-gradient-graphic |   828 | main     | png    | –           |       0.79 |      0.63% |                               0.996 |         0.990 |                            0.995 |
| saturated-gradient-graphic |  1200 | main     | png    | –           |       0.67 |      0.19% |                               1.000 |         1.015 |                            1.005 |
| saturated-gradient-graphic |  1920 | main     | png    | –           |       0.62 |      0.09% |                               1.007 |         1.024 |                            1.009 |
| skin-portrait              |   256 | main     | jpeg   | 4:4:4       |       0.54 |      0.00% |                               0.986 |         1.016 |                            1.001 |
| skin-portrait              |   640 | main     | jpeg   | 4:4:4       |       0.46 |      0.00% |                               1.002 |         1.006 |                            1.005 |
| skin-portrait              |   828 | main     | jpeg   | 4:4:4       |       0.43 |      0.00% |                               1.006 |         1.019 |                            1.004 |
| skin-portrait              |  1200 | main     | jpeg   | 4:4:4       |       0.38 |      0.00% |                               1.007 |         1.019 |                            1.002 |
| skin-portrait              |  1920 | main     | jpeg   | 4:4:4       |       0.32 |      0.00% |                               0.998 |         1.012 |                            0.994 |
| ui-dark                    |   256 | main     | png    | –           |       0.19 |      0.25% |                               0.943 |         0.985 |                            0.897 |
| ui-dark                    |   640 | main     | png    | –           |       0.16 |      0.50% |                               0.995 |         0.976 |                            0.944 |
| ui-dark                    |   828 | main     | png    | –           |       0.13 |      0.24% |                               0.933 |         1.025 |                            0.920 |
| ui-dark                    |  1200 | main     | png    | –           |       0.10 |      0.23% |                               0.921 |         0.971 |                            0.901 |
| ui-dark                    |  1920 | main     | png    | –           |       0.09 |      0.27% |                               0.897 |         0.938 |                            0.931 |
| ui-text-light              |   256 | main     | png    | –           |       0.88 |      1.58% |                               1.013 |         1.025 |                            0.984 |
| ui-text-light              |   640 | main     | png    | –           |       0.60 |      1.89% |                               0.931 |         0.969 |                            0.942 |
| ui-text-light              |   828 | main     | png    | –           |       0.57 |      1.60% |                               0.948 |         0.970 |                            0.924 |
| ui-text-light              |  1200 | main     | png    | –           |       0.57 |      1.85% |                               0.955 |         0.922 |                            0.862 |
| ui-text-light              |  1920 | main     | png    | –           |       0.44 |      1.67% |                               0.979 |         0.963 |                            0.845 |
| hero                       |   256 | held-out | jpeg   | 4:2:0       |       1.33 |      1.45% |                               0.967 |         0.986 |                            0.941 |
| hero                       |   640 | held-out | jpeg   | 4:2:0       |       0.89 |      1.04% |                               0.983 |         0.983 |                            0.977 |
| hero                       |   828 | held-out | jpeg   | 4:2:0       |       0.71 |      0.59% |                               0.978 |         1.004 |                            0.977 |
| hero                       |  1200 | held-out | jpeg   | 4:2:0       |       0.51 |      0.26% |                               1.003 |         1.025 |                            1.001 |
| hero                       |  1920 | held-out | jpeg   | 4:2:0       |       0.38 |      0.06% |                               1.008 |         1.030 |                            1.007 |
| kodim01                    |   256 | held-out | png    | –           |       1.04 |      0.00% |                               0.974 |         0.998 |                            1.012 |
| kodim01                    |   640 | held-out | png    | –           |       0.62 |      0.00% |                               0.974 |         1.002 |                            0.976 |
| kodim05                    |   256 | held-out | png    | –           |       1.82 |      2.40% |                               0.970 |         1.007 |                            0.974 |
| kodim05                    |   640 | held-out | png    | –           |       0.97 |      0.22% |                               0.964 |         1.006 |                            0.966 |
| kodim07                    |   256 | held-out | png    | –           |       1.16 |      0.76% |                               0.975 |         1.001 |                            0.959 |
| kodim07                    |   640 | held-out | png    | –           |       0.64 |      0.03% |                               0.985 |         1.017 |                            0.979 |
| kodim15                    |   256 | held-out | png    | –           |       1.13 |      0.85% |                               1.023 |         1.035 |                            0.943 |
| kodim15                    |   640 | held-out | png    | –           |       0.72 |      0.10% |                               0.971 |         1.009 |                            0.952 |
| kodim19                    |   256 | held-out | png    | –           |       0.77 |      0.11% |                               0.981 |         0.991 |                            1.002 |
| kodim23                    |   256 | held-out | png    | –           |       1.22 |      1.35% |                               1.003 |         0.998 |                            1.007 |
| kodim23                    |   640 | held-out | png    | –           |       0.66 |      0.12% |                               0.995 |         0.993 |                            0.996 |
| portrait                   |   256 | held-out | jpeg   | 4:2:0       |       1.53 |      3.09% |                               0.961 |         0.966 |                            0.950 |
| portrait                   |   640 | held-out | jpeg   | 4:2:0       |       0.80 |      0.51% |                               0.993 |         1.012 |                            1.005 |
| portrait                   |   828 | held-out | jpeg   | 4:2:0       |       0.65 |      0.25% |                               1.010 |         1.033 |                            1.009 |
| portrait                   |  1200 | held-out | jpeg   | 4:2:0       |       0.40 |      0.07% |                               0.993 |         1.024 |                            0.998 |
| shot-github-light          |   256 | held-out | png    | –           |       0.42 |      0.25% |                               0.999 |         1.021 |                            0.985 |
| shot-github-light          |   640 | held-out | png    | –           |       0.29 |      0.55% |                               0.961 |         0.976 |                            0.970 |
| shot-github-light          |   828 | held-out | png    | –           |       0.27 |      0.60% |                               0.982 |         0.988 |                            0.977 |
| shot-github-light          |  1200 | held-out | png    | –           |       0.28 |      0.76% |                               0.948 |         0.982 |                            0.907 |
| shot-github-light          |  1920 | held-out | png    | –           |       0.25 |      0.64% |                               0.925 |         0.961 |                            0.792 |
| shot-mdn-dark              |   256 | held-out | png    | –           |       0.46 |      0.07% |                               0.934 |         0.925 |                            0.948 |
| shot-mdn-dark              |   640 | held-out | png    | –           |       0.23 |      0.13% |                               0.921 |         0.951 |                            0.901 |
| shot-mdn-dark              |   828 | held-out | png    | –           |       0.23 |      0.18% |                               0.928 |         0.972 |                            0.906 |
| shot-mdn-dark              |  1200 | held-out | png    | –           |       0.21 |      0.21% |                               0.887 |         0.987 |                            0.881 |
| shot-mdn-dark              |  1920 | held-out | png    | –           |       0.15 |      0.19% |                               0.938 |         0.993 |                            0.889 |
| shot-wiki-light            |   256 | held-out | png    | –           |       0.73 |      0.65% |                               1.002 |         0.893 |                            0.952 |
| shot-wiki-light            |   640 | held-out | png    | –           |       0.53 |      1.05% |                               0.985 |         0.889 |                            0.910 |
| shot-wiki-light            |   828 | held-out | png    | –           |       0.51 |      1.26% |                               0.951 |         0.798 |                            0.904 |
| shot-wiki-light            |  1200 | held-out | png    | –           |       0.45 |      1.35% |                               0.970 |         0.958 |                            0.850 |
| shot-wiki-light            |  1920 | held-out | png    | –           |       0.40 |      1.19% |                               0.952 |         0.973 |                            0.877 |

| rule                                   | set      | flipped to 4:4:4 | of which 4:4:4 was smaller (precision) | photos flipped | cases where 4:4:4 was smaller and the rule missed | bytes vs today at shipped score, median / worst | at next/image score: median / worst ÷ next |
| -------------------------------------- | -------- | ---------------: | -------------------------------------: | -------------: | ------------------------------------------------: | ----------------------------------------------- | ------------------------------------------ |
| always 4:2:0 (today)                   | main     |           0 / 46 |                                      – |              0 |                                                36 | 1.000 / 1.000                                   | 0.97× / >2.54×                             |
| always 4:2:0 (today)                   | held-out |           0 / 35 |                                      – |              0 |                                                29 | 1.000 / 1.000                                   | 0.97× / 1.31×                              |
| always 4:4:4                           | main     |          46 / 46 |                               36 (78%) |             26 |                                                 0 | 0.985 / 1.024                                   | 0.93× / 1.06×                              |
| always 4:4:4                           | held-out |          35 / 35 |                               29 (83%) |             20 |                                                 0 | 0.974 / 1.023                                   | 0.94× / 1.07×                              |
| PNG source                             | main     |          22 / 46 |                               16 (73%) |              2 |                                                20 | 1.000 / 1.024                                   | 0.94× / 1.06×                              |
| PNG source                             | held-out |          26 / 35 |                               23 (88%) |             11 |                                                 6 | 0.981 / 1.023                                   | 0.94× / 1.07×                              |
| not a 4:2:0 JPEG                       | main     |          27 / 46 |                               18 (67%) |              7 |                                                18 | 1.000 / 1.024                                   | 0.94× / 1.06×                              |
| not a 4:2:0 JPEG                       | held-out |          26 / 35 |                               23 (88%) |             11 |                                                 6 | 0.981 / 1.023                                   | 0.94× / 1.07×                              |
| chromaLoss > 1                         | main     |           7 / 46 |                               7 (100%) |              6 |                                                29 | 1.000 / 1.000                                   | 0.95× / >2.54×                             |
| chromaLoss > 1                         | held-out |           7 / 35 |                                5 (71%) |              7 |                                                24 | 1.000 / 1.023                                   | 0.96× / 1.31×                              |
| chromaLoss > 1.5                       | main     |           3 / 46 |                               3 (100%) |              2 |                                                33 | 1.000 / 1.000                                   | 0.96× / >2.54×                             |
| chromaLoss > 1.5                       | held-out |           2 / 35 |                               2 (100%) |              2 |                                                27 | 1.000 / 1.000                                   | 0.97× / 1.31×                              |
| chromaLoss > 2                         | main     |           1 / 46 |                               1 (100%) |              1 |                                                35 | 1.000 / 1.000                                   | 0.97× / >2.54×                             |
| chromaLoss > 2                         | held-out |           0 / 35 |                                      – |              0 |                                                29 | 1.000 / 1.000                                   | 0.97× / 1.31×                              |
| chromaLoss > 3                         | main     |           1 / 46 |                               1 (100%) |              1 |                                                35 | 1.000 / 1.000                                   | 0.97× / >2.54×                             |
| chromaLoss > 3                         | held-out |           0 / 35 |                                      – |              0 |                                                29 | 1.000 / 1.000                                   | 0.97× / 1.31×                              |
| edgeBlocks > 0.2%                      | main     |          27 / 46 |                               25 (93%) |              9 |                                                11 | 0.996 / 1.013                                   | 0.93× / 1.06×                              |
| edgeBlocks > 0.2%                      | held-out |          23 / 35 |                               18 (78%) |             12 |                                                11 | 0.999 / 1.023                                   | 0.94× / 1.19×                              |
| edgeBlocks > 0.5%                      | main     |          22 / 46 |                               20 (91%) |              9 |                                                16 | 1.000 / 1.013                                   | 0.93× / 1.06×                              |
| edgeBlocks > 0.5%                      | held-out |          18 / 35 |                               15 (83%) |              9 |                                                14 | 1.000 / 1.023                                   | 0.95× / 1.19×                              |
| edgeBlocks > 1%                        | main     |          15 / 46 |                               14 (93%) |              6 |                                                22 | 1.000 / 1.013                                   | 0.94× / >2.12×                             |
| edgeBlocks > 1%                        | held-out |           9 / 35 |                                8 (89%) |              5 |                                                21 | 1.000 / 1.003                                   | 0.96× / 1.31×                              |
| edgeBlocks > 2%                        | main     |           2 / 46 |                               2 (100%) |              1 |                                                34 | 1.000 / 1.000                                   | 0.97× / >2.54×                             |
| edgeBlocks > 2%                        | held-out |           2 / 35 |                               2 (100%) |              2 |                                                27 | 1.000 / 1.000                                   | 0.97× / 1.31×                              |
| not a 4:2:0 JPEG and edgeBlocks > 0.5% | main     |          13 / 46 |                               11 (85%) |              0 |                                                25 | 1.000 / 1.013                                   | 0.95× / 1.06×                              |
| not a 4:2:0 JPEG and edgeBlocks > 0.5% | held-out |          13 / 35 |                               10 (77%) |              4 |                                                19 | 1.000 / 1.023                                   | 0.96× / 1.19×                              |
| not a 4:2:0 JPEG and edgeBlocks > 1%   | main     |           9 / 46 |                                8 (89%) |              0 |                                                28 | 1.000 / 1.013                                   | 0.95× / >2.12×                             |
| not a 4:2:0 JPEG and edgeBlocks > 1%   | held-out |           6 / 35 |                                5 (83%) |              2 |                                                24 | 1.000 / 1.003                                   | 0.97× / 1.31×                              |

chromaLoss + edgeBlocks cost in JS: median 3.2 ms, max 46.8 ms per image

## 5. Encode CPU, one libvips thread, ÷ 4:2:0 q50 (median per case of the per-round ratio)

| option       | photos median | photos range | graphics median | graphics range | total CPU ÷ |
| ------------ | ------------: | ------------ | --------------: | -------------- | ----------: |
| s444-q49     |         1.12× | 0.95–1.17    |           1.13× | 1.01–1.23      |       1.12× |
| s444-q50     |         1.15× | 0.94–1.19    |           1.13× | 1.01–1.22      |       1.12× |
| s420ssim-q50 |         0.83× | 0.66–0.93    |           0.85× | 0.74–0.91      |       0.83× |
| hsy420-q50   |         1.14× | 0.93–1.27    |           1.14× | 1.08–1.27      |       1.15× |

4:2:0 q50 encode CPU per case: median 232 ms, max 727 ms

Identity: tune iq = tune auto in 81/81; henc 4:4:4 = sharp 4:4:4 in 81/81
