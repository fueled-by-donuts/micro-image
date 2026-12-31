# What does looking up an image's size cost, and does it stop the page from moving?

A lookup the proxy already knows adds 1 to 2 ms to the page. A cold one, for a 3.5 MB photo on the
same machine, adds about 20 ms. Layout shift is 0 in Next.js and Astro, also when the lookup is slow
or fails.

**Measured on.** 2026-12-31, commit `460a00a` plus the one-day cache lifetime, macOS (Apple M2 Max),
Node 26.13.1, the release build of `apps/cache-rust`, Next.js 16.5.3, Astro 7.5.3 with
`@astrojs/node`, Chromium 161, Firefox 162 and WebKit 27.2 from Playwright 1.66.1.

## Results

Time for the whole HTML response of a page with one image. Median and p95 of 40 rounds, with the four
cases alternated in each round.

| Page                                                  |          Next.js |            Astro |
| ----------------------------------------------------- | ---------------: | ---------------: |
| `width` and `height` written, no lookup               |  9.2 ms, 46.9 ms |   2.7 ms, 6.0 ms |
| Lookup, proxy already knows the photo                 | 11.2 ms, 92.7 ms |  3.4 ms, 16.1 ms |
| Lookup, proxy downloads the photo first               | 29.8 ms, 74.3 ms | 21.5 ms, 39.4 ms |
| The same page again (Next.js has it in its own cache) |  8.3 ms, 23.4 ms |  3.4 ms, 13.0 ms |

Layout shift, with every image held back for 800 ms so that it arrives after the text. "Text" is where
the paragraph below the image sits.

| Page                                       | Shift, Next.js | Shift, Astro | Text          |
| ------------------------------------------ | -------------: | -----------: | ------------- |
| A plain `<img>` without a size, as control |         0.0064 |              | 131 to 565 px |
| Lookup                                     |              0 |            0 | does not move |
| Lookup that takes 1.2 s                    |              0 |            0 | does not move |
| Lookup that times out, photo loads later   |              0 |            0 | does not move |
| Dead URL                                   |              0 |            0 | does not move |

What the page does when a lookup goes wrong, in the built Next.js app. All of them answer 200.

| Case                                        |  Page takes |
| ------------------------------------------- | ----------: |
| Dead URL, blocked address, relative URL     | under 40 ms |
| One image whose origin never answers        |       2.0 s |
| 20 such images                              |       2.0 s |
| The same page after the proxy has the photo |       12 ms |

## Checked and not checked

- The machine was running other jobs, with a load average near 490. The medians come from alternated
  rounds. The p95 values mostly show that load.
- The photo's origin was on the same machine, so a cold lookup leaves out the time the proxy needs to
  download the photo over the internet. That is the larger part in production.
- Only Chromium reports a layout shift score. In Firefox and WebKit the position of the text was read on
  every frame instead. It did not move in any row, and moved by over 430 px in the control.
- The failure timings are single requests with `curl`.
- The timings and layout shift predate the rebase on `57e923a`, which limited the proxy's decoders and
  added its miss queue. Only the built HTML and the parity of the two proxies were checked again after it.

## Reproduce

```sh
npm run build -- --filter=@micro-image/next --filter=@micro-image/astro --filter=micro-image-cache
npm run native:build --workspace=micro-image-cache-rust
node examples/run.mjs next --dir /tmp/lookup-next
node examples/run.mjs astro --dir /tmp/lookup-astro
```

Copy `harness/pages/next-ssr.tsx` to `app/ssr/page.tsx` and `harness/pages/next-control.tsx` to
`app/control/page.tsx` in the first app. Copy `harness/pages/astro-ssr.astro` to `src/pages/ssr.astro`
in the second, and add the `@astrojs/node` adapter to it. Build both with the proxy at
`http://127.0.0.1:4810/cache`, then:

```sh
cd docs/research/2026-12-31-dynamic-image-lookup/harness
node origin.mjs ../../../../apps/docs/public/neom-bA32w6lebJg-unsplash.jpg
PORT=4810 RENDER=1 TRUSTED_ORIGINS=http://127.0.0.1:4801 ../../../../apps/cache-rust/target/release/micro-image-cache
# next start -p 4811, and the Astro server on 4813

node cost.mjs http://127.0.0.1:4811/ssr http://127.0.0.1:4813/ssr http://127.0.0.1:4810/cache http://127.0.0.1:4801
node shift.mjs "next=http://127.0.0.1:4811/ssr?src=http://127.0.0.1:4801/photo.jpg"
```

The repository's own `playwright-core` is older. For the browsers above, run `shift.mjs` from a folder
with 1.66.1 installed. `RUN` in a URL becomes the browser's name, so each one meets an unknown photo.

`raw/` holds the output. In the origin, `?ms=1200` delays a photo, `/dead` answers 404 and `/hang`
never answers.

## Feeds

ADR `0016`.
