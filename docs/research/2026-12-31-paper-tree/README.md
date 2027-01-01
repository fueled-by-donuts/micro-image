# What does the research on image optimization change in micro-image?

Three things: a lower AVIF quality on 2x screens is worth a test with people, a quality picked per image isn't worth building yet, and the score in our study of widths above 1900px was mostly a measuring error.

**Measured on.** 2026-12-31, commit `8d9e665`, MacBook with an M2 Max, sharp 0.35.6 (libvips 8.18.8, aom 3.15.3), Chrome 159, libjxl's `ssimulacra2`. The machine was busy, so nothing here is a timing.

The papers are in [tree.md](tree.md) and [tree.json](tree.json): 49 papers, 137 citation links, 5 layers below the first one (10, 12, 13, 9 and 4 papers). Three were read in full. The rest were read as abstracts, and two have no abstract on record.

## Results

### 1. Lower quality on 2x screens: promising, needs eyes

A 2x screen packs four pixels where a 1x screen has one, so each pixel's errors are smaller to the eye. micro-image uses quality 56 on both.

In [a test with 19 people and 20 images](https://doi.org/10.2352/issn.2470-1173.2021.11.hvei-152) (read in full), most images needed a lower JPEG or WebP quality to look untouched at 60 pixels per degree of view than at 30. [A later study](https://doi.org/10.1109/mmsp59012.2023.10337748) by the same lab (read in full) warns that the gain differs a lot between images, that three images went the other way, and that no metric predicts it, including shrinking the image before scoring, which is what the last column below does.

Sixteen photos, 800 or 1600px wide (30 files), filling a 2x box, medians:

| AVIF quality | Bytes | Score at the file's own size | Score after shrinking to 1x |
| -----------: | ----: | ---------------------------: | --------------------------: |
|           56 | 1.00× |                         72.5 |                        87.6 |
|           50 | 0.79× |                         67.1 |                        85.1 |
|       **46** | 0.68× |                         63.1 |                        83.3 |
|           42 | 0.56× |                         57.8 |                        80.9 |
|           38 | 0.48× |                         52.3 |                        78.3 |

For comparison, a 1x file at quality 56 scores 72.3 on a 1x screen.

Lower quality is also a better way to save than a narrower file. At the same bytes, the full-width file scored higher than a 1.5× file in 29 of 30 cases, and than a 1.25× file in 25 of 30. That supports keeping the `srcset` steps close together.

**What to do.** Show people quality 56 and 46 on a real 2x screen, without labels. If they can't tell them apart, 2x screens could get files about a third smaller. The server can't see the screen's density from a `srcset` width, so the markup would need `<source media="(min-resolution: 1.5dppx)">` and a matching preload. That changes the HTML of every image.

### 2. Quality per image: real spread, no cheap way to use it

At quality 56, photos score from 66.3 to 76.7 and graphics from 77.5 to 85.4. Streaming services [pick settings per title](https://doi.org/10.1109/icip.2016.7532605) for this reason.

[Two](https://doi.org/10.1109/zinc58345.2023.10174090) papers say the average strength of an image's edges predicts the JPEG quality at which damage becomes visible ([correlation 0.92 on 50 images](https://doi.org/10.12700/aph.18.8.2021.8.11), read in full). It didn't carry over to our AVIF files. Predicting the quality each of 53 photo files needs, with the predicted photo always left out of the fit:

| Method, total bytes within 2% of quality 56       | Lowest score | Spread (standard deviation) |
| ------------------------------------------------- | -----------: | --------------------------: |
| Quality 56 for all                                |         66.3 |                        2.85 |
| Predicted from edges                              |         66.3 |                        2.85 |
| Predicted from edges and the size of a 1st encode |         64.9 |                        2.48 |
| Perfect choice                                    |         71.8 |                        0.00 |

Even the perfect choice saves about 15% of the bytes if every photo may drop to the score the worst tenth gets today. Reaching it takes several encodes and a scoring pass per image.

**What to do.** Nothing in the proxy. A build-time plugin could afford the extra encodes.

### 3. The score of an enlarged 1900px file was wrong

sharp shifts an image by about half a pixel when it enlarges it. SSIMULACRA2 compares pixel by pixel, so the shift alone costs about 35 points. A lossless file at 87.5% of the width scores 40, 46 and 51 on three photos when sharp enlarges it, and 84, 82 and 86 when Pillow does.

[Our study of widths above 1900px](../2026-12-31-widths-above-1900/README.md) enlarged with sharp. Here are its five photos and its files again, painted by Chrome at 2x (medians):

| Pixels the box shows | 1900px file, as published | 1900px file in Chrome | Wider file in Chrome |
| -------------------: | ------------------------: | --------------------: | -------------------: |
|                 2000 |                      38.6 |                  63.8 |                 70.6 |
|                 2560 |                      38.4 |                  53.1 |                 66.2 |
|                 2880 |                      35.5 |                  48.2 |                 65.6 |
|                 3456 |                      31.5 |                  43.0 |                 68.3 |
|                 3840 |                      27.5 |                  37.6 |                 72.4 |

The wider widths still win at every size, so the change they led to stands. The gain is 7 points at 2000px and not 32, and 17 at 2880px and not 33. The comparison pages are not affected: they never enlarge a file.

**What to do.** Don't score a file that sharp enlarged. Use a browser screenshot.

### 4. Which widths `srcset` should offer needs visitors' widths

[ADR 0003](../../adr/0003-srcset-ladder.md) is blocked on which widths visitors ask for. The papers agree. [One service](https://doi.org/10.1109/icip.2018.8451307) measured the sizes its players really had, chose its versions from that, and saved 9.7% of its bandwidth. [Another paper](https://doi.org/10.2352/issn.2470-1173.2021.3.mobmu-075) does the same for video inside web pages, where the box changes with the layout. Both were read as abstracts.

**What to do.** Count the requested widths on the proxy before changing the steps.

### 5. Caching, outside the tree

No photo cache paper is linked to the others by citation, so these are a side list, read as abstracts.

- [At Facebook](https://doi.org/10.1145/2517349.2522722), browsers answered 65.5% of photo requests and the servers' own caches 24.6%.
- [At Tencent](https://doi.org/10.1145/3397766), about 61% of photos were requested once and still pushed others out of the cache.
- [S3-FIFO](https://doi.org/10.1145/3600006.3613147) puts new items in a small queue first, so one-time items leave early. It missed least on 10 of 14 sets of traces.
- [Another Tencent study](https://doi.org/10.1145/3205289.3205299) found that advanced policies did about as well as simple ones on photos.

The proxy drops the least recently used file first, in memory and on disk. **What to do.** Nothing until a real site fills the cache. Then replay its requests against both policies.

## Checked and not checked

- The first paper is about video. No review covers web images, and the 2014 paper closest to the subject is cited mostly by unrelated work.
- No person rated an image here. Every score is SSIMULACRA2.
- The test with 19 people used JPEG and WebP on one 27-inch screen, not AVIF on phones. Brightness mattered more than distance in it.
- The quality sweep encodes an already resized PNG, which may differ slightly from the proxy's own files. Nine of the 23 photos are by one photographer.
- Not answered by any paper found: how `srcset` steps affect load time, blurred placeholders, and AVIF on high-density phones.
- OpenAlex's daily search allowance was used up. References came from its single-paper records and citing papers from OpenCitations, limited to 60 per paper. No request failed after that.

## Reproduce

In an empty folder, with `ssimulacra2` on the PATH and Pillow installed:

```sh
SOURCES=<folder>,<folder> node <here>/harness/sweep.mjs
SHARP=<path to sharp> SOURCES=<folder>,<folder> python3 <here>/harness/scale.py
python3 <here>/harness/analyse.py rows.tsv
CHROME=<Chrome binary> node <here>/harness/enlarge-chrome.mjs <widths study>/scratch
```

The sources are the 21 images of [the text chroma study](../2026-12-23-avif-text-chroma/README.md) and nine 3000px photos that aren't in the repo.

## Feeds

- [ADR 0003](../../adr/0003-srcset-ladder.md), the steps in `srcset`.
- [The widths above 1900px](../2026-12-31-widths-above-1900/README.md), whose score table this replaces.
