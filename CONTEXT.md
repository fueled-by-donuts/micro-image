# Context

Operational detail for working in this repo. `CLAUDE.md` is the charter; this file is the map.

## Packages

npm workspaces (`apps/*`, `packages/*`) orchestrated by turbo.

| Path                                | Name                        | What it is                                                 | Published   |
| ----------------------------------- | --------------------------- | ---------------------------------------------------------- | ----------- |
| `apps/cache`                        | `micro-image-cache`         | Fastify + sharp image proxy. Downloads, resizes, caches.   | no          |
| `apps/cache-rust`                   | `micro-image-cache-rust`    | `apps/cache` in Rust, as a container. The production one.  | no          |
| `apps/cloud`                        | `micro-image-cloud`         | Cloudflare Worker that delivers a hosted proxy. Not live.  | no          |
| `apps/docs`                         | `@micro-image/docs`         | Next.js docs site (pages router, Tailwind).                | no          |
| `apps/imgproxy`                     | `imgproxy`                  | Dockerfile only. The imgproxy the docs showcase uses.      | no          |
| `packages/micro-image-image`        | `@micro-image/image`        | The React `<Image>` + `ImageCacheProvider`.                | **yes**     |
| `packages/micro-image-next`         | `@micro-image/next`         | Next.js: `<Image>`, and `withMicroImage()` for the config. | **yes**     |
| `packages/micro-image-astro`        | `@micro-image/astro`        | Astro: the integration, and `<Image>` for `.astro`.        | **yes**     |
| `packages/micro-image-react`        | `@micro-image/react`        | React on Vite: `<Image>`, and the Vite plugin.             | **yes**     |
| `packages/micro-image-svelte`       | `@micro-image/svelte`       | Svelte on Vite and SvelteKit: `<Image>`, and the plugin.   | **yes**     |
| `packages/micro-image-vue`          | `@micro-image/vue`          | Vue on Vite, and Nuxt: `<Image>`, and the Vite plugin.     | **yes**     |
| `packages/micro-image-solid`        | `@micro-image/solid`        | Solid 2, and SolidStart: `<Image>`, and the Vite plugin.   | **yes**     |
| `packages/micro-image-preact`       | `@micro-image/preact`       | Preact on Vite: `<Image>`, and the Vite plugin.            | **yes**     |
| `packages/micro-image-markup`       | `@micro-image/markup`       | `srcset`, `sizes`, the box, the providers. No framework.   | no, bundled |
| `packages/micro-image-unplugin`     | `@micro-image/unplugin`     | The build core: reads a file, writes its `?micro` module.  | no, bundled |
| `packages/micro-image-plugin-react` | `@micro-image/plugin-react` | Finds `<Image>` in JSX and points it at `?micro`.          | no, bundled |
| `packages/micro-image-tsconfig`     | `@micro-image/tsconfig`     | Shared tsconfigs.                                          | no          |
| `packages/micro-image-flutter`      | `micro_image` (pub)         | Flutter `MicroImage` widget. Not an npm workspace.         | no          |

The Flutter package has no `package.json`, so npm, turbo and changesets skip it. Its own
workflow (`.github/workflows/flutter.yml`) runs `dart format`, `flutter analyze` and
`flutter test`. It shares no code with the TypeScript packages: `packages/micro-image-markup/src/vectors.json`
pins its URL grammar and width ladder to theirs (ADR `0017`).

`.changeset/config.json` ignores the unpublished ones. Any change to a published package
needs a changeset; `CHANGELOG.md` files are generated, never hand-edited. The published packages
share one version (`fixed` in that config), so a changeset for one releases them all.

A new framework package stays `private` until the maintainer confirms its name (ADR `0013`).
"Bundled" means its code ships inside the published ones, so a change to it needs a changeset for
them.

The folders in `examples/` are apps outside the workspaces, one for each framework a package is claimed
to work in. `examples/README.md` lists them.
`node examples/run.mjs next` installs one from packed tarballs, builds it and checks the HTML, the
way a user would meet it.

## Providers

`packages/micro-image-markup/src/providers/` is the extension point: `base.ts` declares
`IProviderOptions`, and `micro-image.ts`, `ipx.ts`, `imgproxy.ts` each export a `urlBuilder`. The
published packages export those from `/providers`, and a caller picks one by importing it
([ADR 0011](docs/adr/0011-provider-selection.md)).
Adding a provider is the archetypal change in this repo — see
`.claude/skills/image-meta-contract/` before making one.

## Glossary

Domain terms live in `GLOSSARY.md`, in the format the `domain-modeling` skill reads and writes.

## Commands

| Command             | Effect                                                     |
| ------------------- | ---------------------------------------------------------- |
| `npm run deps`      | Install. The default — see Toolchain below.                |
| `npm run test`      | `turbo run test` → vitest in every package that has tests. |
| `npm run typecheck` | `turbo run typecheck` → `tsc --noEmit` in every package.   |
| `npm run lint`      | `oxlint` over the whole repo. Not a turbo task.            |
| `npm run format`    | `oxfmt` over the whole repo. `format:check` verifies only. |
| `npm run build`     | `turbo run build`.                                         |
| `npm run changeset` | Author a changeset.                                        |
| `npm run dev`       | **Do not run.** Persistent watchers that never exit.       |

Lint and format are single repo-wide binaries, not per-package turbo tasks. There is no
`lint` script in any workspace and no `lint` task in `turbo.json`.

## Toolchain

Every dependency is pinned to an explicit range. Nothing resolves `latest`.

- **node** 24.18.0 (`.nvmrc`, `engines`), npm 11.16.0 (`packageManager`).
- **turbo** 2.11.18. `turbo.json` uses the v2 `tasks` key; v1 called it `pipeline`. v2 also
  dropped `globalDotEnv`, so `.env` is listed under `globalDependencies`.
- **TypeScript** 7.1.2, the native port. It removed `baseUrl` and `moduleResolution: node10`
  and requires an explicit `rootDir` when emitting. Next.js cannot use its compiler API, so
  `apps/docs` sets `experimental.useTypeScriptCli`.
- **oxlint** 1.100 (`.oxlintrc.json`) and **oxfmt** 0.85 (`.oxfmtrc.json`), replacing eslint
  and prettier. oxfmt skips `.astro` and `.svelte` files, because it adds whitespace to
  the HTML they render. oxlint's `react/immutability` is off for the Preact package: it doesn't
  recognize `useRef` from `preact/hooks`. `turbo/no-undeclared-env-vars` has no oxlint equivalent
  and is simply gone;
  `turbo.json` `globalEnv` remains the only declaration of those vars.
- **Tailwind** v4 in `apps/docs`, configured CSS-first in `src/globals.css`. There is no
  `tailwind.config.js`. PostCSS loads `@tailwindcss/postcss`; autoprefixer is built in.
  `tailwindcss-radix-colors` 2.x is a pure-CSS package with no JS plugin — the old
  `disableSemantics: true` is now an import of `dist/all-colors-only.css`.
- **React** 19, Next.js 16 pages router, **tsdown** for the published package. It ships
  dual ESM/CJS behind an `exports` map and declares `"type": "module"`.
- **vitest** 5 on Vite 8. `apps/cache` and `apps/docs` name their configs `vitest.config.mts`
  because neither package is `"type": "module"` and Vite will not load an ESM `.ts` config.
- **rolldown** 1.6, a devDependency of `packages/micro-image-image` and
  `packages/micro-image-plugin-react`. It is the bundler tsdown already runs; it is declared
  explicitly there because their tests and `scripts/provider-size.mjs` import it directly rather
  than relying on hoisting.
- **Svelte** 5. `packages/micro-image-svelte` has its own TypeScript 7.1, the first that
  `svelte-check` reads `.svelte` files with, through `@sveltejs/ts-content-mapper`. It ships its two
  components as `.svelte` source, because the app compiles them once for the server and once for the
  browser.

### Installing

`npm run deps` is the default. The first time this machine sees a lockfile it runs `npm ci` and
keeps a copy in `~/.cache/micro-image/deps`. Every later worktree clones that copy, which takes
about a second instead of the 20 to 130 `npm ci` takes, and shares its disk blocks on APFS.
Anywhere but macOS it is `npm ci`. Neither one rewrites the lockfile.
Use `npm install` only when deliberately changing a dependency, then commit the lockfile it
produces. `.claude/hooks/guard-write.sh` enforces that the lockfile is not hand-edited.

## Environment variables

`turbo.json` `globalEnv` and the `ARG`s in `apps/docs/Dockerfile` must stay in sync. A
`NEXT_PUBLIC_*` added to one and not the other is silently `undefined` in the deployed docs
site. Currently three: `NEXT_PUBLIC_DOCS_URL`, `NEXT_PUBLIC_IMAGE_PROXY_URL`,
`NEXT_PUBLIC_IMGPROXY_URL`.

The proxy reads `TRUSTED_ORIGINS` at runtime, so it belongs in neither list. It is a
comma-separated list of origins (`http://localhost:3000`) that skip the SSRF address check
in `apps/cache/src/upstream-guard.ts`. Everything else that resolves to loopback, private,
or link-local space is refused, so local docs development needs its own origin listed there.

`ALLOWED_IMAGE_ORIGINS`, in the same format, is the list of sites the proxy may be asked for
images from. `*` transforms any public image for anyone. Redirects are not held to it.
Unset, a proxy on `localhost` takes every site. One that listens on every interface (`RENDER`, set
in the container) takes only `TRUSTED_ORIGINS`, and does not start when that is unset too.

Two tokens are off until set. With `ACCESS_TOKEN`, `GET /cache` answers only requests that carry
it as `Authorization: Bearer`, for a proxy behind another server. `CLEAR_TOKEN` turns on
`DELETE /cache?image=<url>`, which forgets every variant of that image in memory and on disk. Both
are for servers: never put either in a page.

The proxy also reads two optional settings for keeping responses on disk, so that a restart does
not encode everything again. `CACHE_DIR` is the directory, and without it nothing is written.
`CACHE_DISK_MAX_BYTES` is how much it may hold, 1 GB by default, counted by each process: two that share a directory can fill it twice over. An
entry expires after 30 days.

When a conversion fails, the proxy sends the original instead. It keeps that answer for 60
seconds, in memory only, and sends `max-age=60` with it (`failedMaxAge` in
`apps/cache/src/server.ts`).

Two more trade nothing visible for CPU. Both are measured in
`docs/research/2026-12-23-encoder-cpu/`:

- `JPEG_DROP_SCANS=0` turns off the removal of progressive JPEG scans that a 1/8 decode ignores.
  It is on by default, because the output is identical.
- `LIBVIPS_PATH` is the absolute path of a libvips built by `apps/cache/libvips`. `npm start`
  preloads it in place of sharp's own, and the proxy refuses to boot if that did not happen.

Two bound what strangers' images can cost. `MAX_HELD_PIXELS` (50 million) relays an image that
decoding would hold in memory whole when it has more pixels than that. `MISS_CONCURRENCY` (32) is
how many uncached requests are worked on at once.

Only the JPEG, PNG, WebP and GIF decoders are enabled (`apps/cache/src/decoders.ts` and
`shim_init` in `shim.c`), because libvips picks one from the bytes, whatever the content type
says. A security release of sharp also needs `SHARP_LIBVIPS_REF` raised in
`apps/cache/libvips/build.sh`: the production container runs that library, not sharp's.

`AVIF_CHROMA` picks the AVIF chroma layout: `4:2:0`, `4:4:4` at quality 55, or `auto` (the
default), which keeps 4:2:0 for a JPEG source that is already 4:2:0 and uses 4:4:4 otherwise. A
4:4:4 encode costs 1.12× the CPU, and buys text and UI images that 4:2:0 cannot match at any
quality. Measured in `docs/research/2026-12-23-avif-text-chroma/`.

## Deployment

Production is three applications in the `micro-image` project on Dokploy:

| App        | Address                          | What it runs                                        |
| ---------- | -------------------------------- | --------------------------------------------------- |
| `docs`     | `https://micro-image.sirois.xyz` | `apps/docs/Dockerfile`, built from `main`           |
| `proxy`    | `https://images.sirois.xyz`      | `ghcr.io/fueled-by-donuts/micro-image-cache:latest` |
| `imgproxy` | `https://imgproxy.sirois.xyz`    | `apps/imgproxy/Dockerfile`, built from `main`       |

Webhooks on the GitHub repo redeploy them. A push to `main` rebuilds `docs` or `imgproxy` when
it changes a path that app watches, and a newly published proxy image restarts `proxy`. The
watched paths, the proxy's variables and the CPU and memory limits are set in Dokploy.

The proxy only takes images from the docs site and picsum.photos, because the server is shared
and anyone could use it otherwise. To show an image from another site in the docs, add that
site to `ALLOWED_IMAGE_ORIGINS` first.

`apps/cache-rust/Dockerfile` builds the Rust proxy with its faster libvips as one container, for
any host. Its README lists what a deployment needs. It is the production proxy (ADR 0012).
`cache-rust-publish.yml` publishes it as `ghcr.io/fueled-by-donuts/micro-image-cache` when it
changes on `main`. `apps/cache` stays as the reference that the parity test compares it with,
and as the rollback.

The imgproxy provider generates **unsigned** URLs — it emits the literal `insecure` in the
signature position, because computing the HMAC would mean shipping the key to the browser. So
the imgproxy app has to run with no key and no salt set; setting either one makes it
reject everything `@micro-image/image` generates. The docs showcase renders its imgproxy
section only when `NEXT_PUBLIC_IMGPROXY_URL` is set, and says so when it is not.

The docs site answers coding agents in Markdown. After `next build`, `apps/docs/src/markdown/build.ts`
turns every page in `nav` into `public/<page>.md` and writes `public/llms.txt`, both ignored by git.
`next.config.js` sends a request with `Accept: text/markdown` to the `.md` file.

### Moving the docs to another address

`micro-image.sirois.xyz` is not the final address, so don't submit it to search engines or
directories. `NEXT_PUBLIC_DOCS_URL` in `apps/docs/Dockerfile` sets the canonical links, the
sitemap, the share image, `llms.txt`, the Markdown pages and the host the analytics count. To move:

1. Add the new address to the `docs` app in Dokploy, and to `ALLOWED_IMAGE_ORIGINS` on `proxy`. Keep
   the old one there until every page is rebuilt.
2. Change `NEXT_PUBLIC_DOCS_URL`, then the links that `git grep micro-image.sirois.xyz` finds.
3. Redirect each old page to the same path on the new address with a 301. Keep this for good:
   npm versions already published link to the old address and can't be edited.
4. Only then submit the new sitemap to search engines. If the old address was indexed, also use
   Search Console's Change of Address, which needs both addresses verified.

## Known bugs

`BUGS.md` is the ledger. Read it before fixing anything in the proxy or the component — every
known defect is already pinned by two tests, and the file explains the workflow for retiring
one. **Never delete an `it.fails` ledger test to make CI pass.**

One deserves calling out here because vision milestone 2 walks straight into it:

**Animation detection, and why it is not a byte parser any more.** The proxy used to decide
whether an image animated by reading fixed offsets out of the GIF container, and it got the
answer wrong in both directions. BUG-18 was the false positive: byte 10 of a JPEG is a
quantization-table entry whose value is set by encoder quality, the guard compared with
bitwise AND rather than equality, and on one fixed image qualities 60, 90 and 100 all came
back as animated GIFs — so the route returned the original bytes uncompressed and unresized,
and cached them under a key claiming the requested width. #52 was the false negative left
behind by that fix: every looping GIF puts a NETSCAPE 2.0 Application Extension at exactly the
offset the guard expected a Graphics Control Extension, so 30 frames went in and 1 came out,
and animated WebP was never checked at all.

`apps/cache/src/is-animated.ts` now asks libvips — `metadata().pages`, a header read on a
default load — and the route passes any multi-frame image through untouched. Read it before
adding a format: mime cannot express animation, and only the container can.

APNG is the one format that cannot be answered that way, and #53 is why the module has a
second path. libvips has no APNG code in either direction, so it reports no page count at all
for a 12-frame file rather than reporting the wrong one. An APNG is a PNG, arrives as
`image/png`, and passed straight into the transform: 12 frames in, 1 out, 97.9% of the bytes
gone with no error. So for PNG alone the container is read directly, walking chunks by their
length prefix for an `acTL` before the first `IDAT` (PNG 3rd ed §11.3.6.1). Passing an APNG
through unchanged is the end state, not a stopgap — there is no encoder to resize it with.
ADR `0010-unimprovable-formats` records that.

## Roadmap

From `VISION.md`. Each step is independently useful and does not strictly require the next.

1. **Fix the component runtime** — `srcset` and `sizes` in the first paint (`auto` for lazy
   images, a layout-matched value for eager ones), drop dead fetches, capped
   srcset, aspect-ratio via CSS. No server changes.
2. **Proxy quick wins** — `Cache-Control` on hits, request coalescing, `Accept`-based
   AVIF/WebP, and format in the cache key.
3. **Proxy `?meta` endpoint** — done: an image's dimensions and placeholder as JSON.
4. **Component `?meta` lookup** — done, on the server only (ADR `0016`): `lookup.ts` in
   `packages/micro-image-markup`, used by Astro's `<Image>` and `@micro-image/next/server`.
5. **`unplugin` scaffold + `?micro` loader** — framework-agnostic core, no JSX transform yet.
6. **React JSX transform** — the transparent DX layer, lowered onto step 5.
7. **The framework packages** — built. Next.js, Astro, React, Vue, Svelte, Solid and Preact
   are published.

By the end of step 4 the runtime story is complete. Steps 5–7 unlock the zero-config DX.
