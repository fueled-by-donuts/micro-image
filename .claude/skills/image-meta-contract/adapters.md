# Shared core, thin adapters

Two private packages hold what the frameworks share, and each published package bundles them.
`micro-image-unplugin` is the build core. `micro-image-markup` turns its output into attributes.

Vite runs the core through **`unplugin`**. Turbopack and webpack run it through the loaders in
`micro-image-next`, because `unplugin` has no Turbopack target (ADR `0008`).

## The boundary

**The shared core owns everything that isn't template syntax:**

- the `?micro` module loader — reads a local image path, runs sharp, emits hashed assets,
  returns `ImageMeta`
- the cache layer, keyed on file hash + config, so rebuilds stay fast
- the `ImageMeta` codec (serialize/deserialize into module output)
- config resolution — srcset ladder, format preferences, LQIP strategy, quality

The core has **zero framework knowledge**.

**Each adapter does exactly one thing:** find `<Image>` elements whose import binding resolves
to that framework's component, and rewrite them to hoist a `?micro` import and pass its result as the
`_micro` prop (ADR `0006`).

```jsx
// authored
<Image src="./hero.jpg" alt="…" />;

// after transform (conceptual)
import _micro0 from "./hero.jpg?micro";
<Image _micro={_micro0} alt="…" />;
```

| Package               | Transforms                    | Parser                 |
| --------------------- | ----------------------------- | ---------------------- |
| `@micro-image/next`   | JSX, through `plugin-react`   | babel                  |
| `@micro-image/astro`  | `<Image>` in `.astro`         | `@astrojs/compiler-rs` |
| `@micro-image/react`  | JSX, through `plugin-react`   | babel                  |
| `@micro-image/preact` | JSX, through `plugin-react`   | babel                  |
| `@micro-image/solid`  | JSX, through `plugin-react`   | babel                  |
| `@micro-image/vue`    | `<Image>` in SFC `<template>` | `vue/compiler-sfc`     |
| `@micro-image/svelte` | `<Image>` in `.svelte`        | `svelte/compiler`      |

ADR `0013` holds the naming rule. `micro-image-plugin-react` is the private JSX rewrite that the
React-based packages bundle, and it is not published under that name.

**An adapter that grows a second job is a bug.** The moment file reading or resizing leaks
into one, the next framework costs thousands of lines instead of hundreds — and the success
criterion in `VISION.md` is explicitly that adding a framework stays in the hundreds.

## Binding detection

Do **not** hand-roll data-flow analysis. Use the parser's own scope/binding API to check that
a given `<Image>` identifier resolves to a module import of the component. That handles
renames, shadowing, and reassignment for free, and safely skips anything indirect.

A parser with no scope API gets the narrow rule instead: rewrite only when the component's name
is used for nothing else in the file, which leaves nothing to shadow it. The parsers of Astro
and Svelte are two, and `rewriteUnshadowed()` in `micro-image-plugin-react` is that rule. It reads
JSX node names, so the Svelte package renames its nodes first. Svelte declares two kinds of names as
plain strings (an `{#each}` index and `let:name`), and those become identifiers there.

Vue's compiler looks a tag up among the names of `<script setup>`, never among the variables of a
`v-for` or `v-slot`. But a production build inlines the template, and there such a variable does
shadow the import. So `rewrite-vue.ts` leaves an element alone when one around it mentions the name.

## Precision, not recall

Never transform something you cannot prove is yours.

This is safe because the runtime path already works: a missed static resolution degrades to a
`?meta` fetch — one small JSON request. So the transform is a **pure optimization**, and its
failure mode is a slightly slower page.

A wrong transform is not symmetric. It rewrites code the plugin doesn't own, and the failure
surfaces at build time in someone else's project.

When the analysis genuinely can't reach a case — barrel re-exports, HOC wrappers — the
query-import stays available as an explicit override:

```ts
import hero from "./hero.jpg?micro";
<Image _micro={hero} />;
```

Not the DX the north star promises, but the pressure valve for the 1% the sugar can't reach.

## Scope guard

React, Preact, Solid, Vue, Svelte, Astro and Next.js are built. A framework is done when an app
installed from its packed tarball builds and `examples/run.mjs` checks the HTML.

We ship our own `<Image>` beside the host's (ADR `0005`), and claim a bundler once a real project
builds under it (ADR `0008`).
