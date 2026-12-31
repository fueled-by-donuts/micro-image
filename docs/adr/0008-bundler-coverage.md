---
status: accepted
---

# Bundler coverage is claimed per bundler, once a real project builds under it

Open question 7 from `VISION.md`, settled by building the Next.js package.

## Context

`unplugin` advertises Vite, Rollup, Webpack, esbuild, Rspack, and Rolldown. The `?micro`
module loader is a plain module transform and should work anywhere `unplugin` does.

The AST transform side is less certain. Turbopack and Rspack have their own plugin execution
models, and "unplugin supports it" is a claim about the adapter layer, not about whether a
JSX transform hooked into that layer behaves identically.

Claiming support that hasn't been exercised is worse than claiming less. An image plugin that
silently no-ops under Turbopack produces pages that look fine and are slow — the failure is
invisible until someone measures.

## Decision

Claim a bundler only once an integration test builds a real project under it and checks the HTML
that comes out. Untested bundlers are documented as untested, not as broken and not as working.

| Bundler          | Through               | Checked by                                                                               |
| ---------------- | --------------------- | ---------------------------------------------------------------------------------------- |
| Vite             | `unplugin`            | `run.mjs react`, `astro`, `svelte`, `svelte-vite`, `vue`, `nuxt`, `solid`, `solid-start` |
| Turbopack        | two loaders           | `node examples/run.mjs next`                                                             |
| webpack, in Next | the same two loaders  | `node examples/run.mjs next --webpack`                                                   |
| The others       | `unplugin`, in theory | nothing yet                                                                              |

A framework that runs on Vite with its own route compiler is claimed the same way:

| Framework                 | Package              | Checked by                             |
| ------------------------- | -------------------- | -------------------------------------- |
| TanStack Start            | `@micro-image/react` | `node examples/run.mjs tanstack-start` |
| React Router as framework | `@micro-image/react` | `node examples/run.mjs react-router`   |

## Consequences

- The support matrix in the README is evidence-backed, and each row is a test someone can run.
- Adding a bundler costs a fixture project and a CI job, which is real but bounded work.
- Early releases will claim fewer bundlers than `unplugin` technically covers. That is the
  intended trade — the alternative is a matrix nobody has verified.

## What building it showed

- **`unplugin` has no Turbopack target, and Turbopack has no plugin API.** Next.js 16.2 does run
  webpack-style loaders, picked by a rule on the file's query or its content. So
  `@micro-image/next` ships two loaders that call the shared core, and webpack runs the same two.
- **The `?micro` loader answers from its pitch phase.** Next has its own loader for image files,
  and the first pitch to answer wins.
- **`unplugin` does not make the loader portable by itself.** The core relied on Vite's
  `?no-inline` import. `metaModule()` now takes the import each bundler needs as an argument.
- **webpack's cache does not see a loader's options.** A build with a changed `origin` reused the
  URLs of the last one. The rule now carries its own `ident`, a hash of the options, which webpack
  counts as part of the module.
- **Next and the loader share one sharp under webpack.** Next blocks all of sharp's readers for an
  instant the first time it blurs an image, and 1 photo in 100 failed. The loader retries once.
- **A router that splits its routes compiles a page's file twice.** TanStack Start loads the component
  from `index.tsx?tsr-split=component`, and React Router from `page.tsx?route-chunk=main` when the
  route has a client loader. React Router 7 splits only with `future.v8_splitRouteModules` on. The JSX rewrite matched only names ending in `.tsx`, so it skipped the
  second copy. In React Router the server's HTML was right and only the browser's script was wrong, so
  `run.mjs` also reads the browser's scripts.
