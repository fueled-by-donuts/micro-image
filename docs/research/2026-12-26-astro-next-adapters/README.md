# Do the Astro and Next.js packages work, and what do they cost?

Both work from their packed tarballs, on the oldest and newest framework versions they accept. The
first build spends 16 to 57 ms of CPU per photo. Later builds reuse a cache, and the difference
drops to under 1 s for 100 photos.

**Measured on.** 2026-12-26, branch `feat/astro-next-packages`, macOS 26.5.1 on an Apple M2 Max (12
cores), Node 26.13.1, sharp 0.35.6. Next.js 16.5.3 and Astro 7.0.0. Other jobs kept the machine
busy (load average 70 to 400), so the table gives CPU time. The wall times in `raw/` are not usable.

## Results

### Build cost

One page with 100 photos, each a distinct 360 KB JPEG of 2400 × 1797 px. "Static import" is the same
page with `<img>` and the framework's own import. Median of 5 runs, user plus system CPU.

| Build                  | Static import | micro-image | Added per photo |
| ---------------------- | ------------- | ----------- | --------------- |
| Next, Turbopack        | 18.4 s        | 20.0 s      | 16 ms           |
| Next, webpack          | 28.5 s        | 34.2 s      | 57 ms           |
| Astro                  | 3.1 s         | 6.7 s       | 36 ms           |
| Next, Turbopack, again | 6.0 s         | 5.8 s       | within noise    |
| Next, webpack, again   | 13.3 s        | 12.6 s      | within noise    |
| Astro, again           | 2.9 s         | 3.6 s       | 7 ms            |

The runs vary by up to 7 s for Next and 2.7 s for Astro, so read the Next figures as rough. "Again" is
a second build with the caches kept.

### JavaScript a Next.js page loads

One page with one image, gzipped, counting the scripts its HTML asks for.

| Page                | Turbopack | webpack  |
| ------------------- | --------- | -------- |
| No image            | 176.4 kB  | 173.9 kB |
| `@micro-image/next` | 178.3 kB  | 176.5 kB |
| `next/image`        | 182.2 kB  | 180.1 kB |

An Astro page with our `<Image>` loads none.

### In the browser

Production builds in Chrome, with a proxy running. Layout shift was 0 on every page.

| Page         | Window        | Image box | File asked for |
| ------------ | ------------- | --------- | -------------- |
| Next, lazy   | 1280 px at 1x | 960 px    | 1000 px        |
| Next, lazy   | 1280 px at 1x | 320 px    | 400 px         |
| Astro, eager | 1280 px at 1x | 960 px    | 1300 px        |
| Astro, lazy  | 1280 px at 1x | 320 px    | 400 px         |
| Both         | 390 px at 2x  | 358 px    | 800 px         |

The eager Astro image has no script to measure its box, so it takes the window's width (ADR 0014).
A page that shows one photo twice reuses the larger file it already has.

## What broke on the way

- **`"use client"`.** Without it, a server component that imports the package fails with
  `createContext is not a function`.
- **Babel 8.1.7** marks every import binding as not constant. The rewrite checked for that, so it
  silently rewrote nothing in a fresh install while the lockfile's 8.1.3 passed.
- **webpack's cache** does not include a loader's options. A changed `origin` had no effect until
  the rule got its own `ident`.
- **sharp's readers** are blocked for an instant when Next blurs its first image, in the process
  webpack's loaders share. One photo in 100 failed.
- **`next dev --webpack`** rejects a source map passed as a string.

## Checked and not checked

- Checked by `examples/run.mjs`: Astro 7.0.0 and 7.5.3, Next.js 16.2.0 and 16.5.3 with Turbopack and
  with webpack.
- Checked by hand on Next.js 16.5.3, both bundlers: `basePath`, `assetPrefix`, the pages router,
  React Compiler, a custom Babel config, and dev mode with an image swapped while it ran.
- `astro add` was run against npm, where it stops because the package does not exist yet. The
  import line it writes was read from its source.
- Not checked: Windows, an Astro site with a server adapter, Safari, and Firefox.

## Reproduce

```sh
npm run build -- --filter=@micro-image/next --filter=@micro-image/astro
node examples/run.mjs next --dir /tmp/next-app
node examples/run.mjs astro --dir /tmp/astro-app --with astro@7.0.0

cd docs/research/2026-12-26-astro-next-adapters/harness
node build-cost.mjs /tmp/next-app /tmp/astro-app 100 5
node client-bytes.mjs /tmp/next-app
```

## Feeds

Issue #42, and ADRs `0005`, `0008`, `0013` and `0014`.
