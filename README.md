> [!WARNING]
> micro-image is before 1.0, and any release can break something. Each package's `CHANGELOG.md` lists
> the breaking changes.

# micro-image

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/logo-dark.svg" />
  <img src=".github/logo-light.svg" alt="" width="360" />
</picture>

micro-image shows each image at the width it has on the page. It has two parts:

- A proxy you run in a container. It resizes images by URL, converts them to AVIF or WebP, and caches
  the results.
- An image component for your app. It writes the `srcset` and `sizes`, and reserves the image's box.

The package for each framework includes a build plugin that reads each photo, so you write no width or
height:

```tsx
import Image from "@micro-image/next";

<Image src="./towers.jpg" alt="Sandstone towers in a desert" />;
```

The component also works with [ipx and imgproxy](https://micro-image.sirois.xyz/providers).

micro-image is free, under the MIT license.

## Usage

- [Install it](https://micro-image.sirois.xyz/install)
- [How it works](https://micro-image.sirois.xyz/how-it-works)
- [The proxy's parameters and settings](https://micro-image.sirois.xyz/proxy)
- [Roadmap](https://micro-image.sirois.xyz/roadmap)
- [All the docs, for a coding agent](https://micro-image.sirois.xyz/llms.txt)

## Development

### Apps and Packages

- `apps/cache-rust`: the image proxy, in Rust. This is the one the container runs
- `apps/cache`: the same proxy on [Fastify](https://fastify.dev/), which the tests compare with it
- `apps/cloud`: a Cloudflare Worker that stores and delivers the proxy's images for a hosted version. Not live yet
- `apps/docs`: the documentation site, on [Next.js](https://nextjs.org/)
- `@micro-image/image`: React image component
- `@micro-image/astro`: the component and build plugin for Astro
- `@micro-image/next`: the component and build plugin for Next.js
- `@micro-image/react`: the component and build plugin for React on Vite
- `@micro-image/svelte`: the component and build plugin for Svelte and SvelteKit
- `@micro-image/vue`: the component and build plugin for Vue on Vite and Nuxt
- `@micro-image/solid`: the component and build plugin for Solid and SolidStart
- `@micro-image/preact`: the component and build plugin for Preact on Vite
- `micro_image`: a Flutter widget for the proxy, not published yet
- `@micro-image/tsconfig`: shared `tsconfig.json`s used throughout the monorepo

The npm packages are written in [TypeScript](https://www.typescriptlang.org/).

Linting and formatting are repo-wide rather than per-package, configured in
`.oxlintrc.json` ([oxlint](https://oxc.rs/docs/guide/usage/linter)) and
`.oxfmtrc.json` ([oxfmt](https://oxc.rs/docs/guide/usage/formatter)).

### Useful commands

- `npm run build` - Build all packages, the image proxy and docs site
- `npm run dev` - Develop all packages, the image proxy and the docs site
- `npm run typecheck` - Type-check every package
- `npm run lint` - Lint the repo with oxlint
- `npm run format` - Format the repo with oxfmt (`format:check` to verify only)
- `npm run changeset` - Generate a changeset
- `npm run clean` - Clean up all `node_modules` and `dist` folders (runs each package's clean script)
