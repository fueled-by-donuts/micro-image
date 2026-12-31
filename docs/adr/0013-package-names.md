---
status: accepted
---

# A package is named after the framework you write `<Image>` in

The maintainer confirmed `@micro-image/astro` and `@micro-image/next` on 2026-12-26, and
`@micro-image/react` by merging the pull request that made it publishable. The names
`@micro-image/vue`, `@micro-image/svelte`, `@micro-image/solid` and `@micro-image/preact` were
confirmed on 2026-12-31. Names are permanent once they are on npm, so each later
package is `private` until its own name is confirmed.

## Context

The packages were planned as `@micro-image/plugin-<framework>`. That name fits the first one,
which only rewrites JSX. It does not fit Astro or Next.js, where one package holds the component,
the build half and the types, and where the user installs nothing else.

Astro also decides one name for us. `npx astro add @micro-image/astro` turns the package name
into both lines it writes to the config:

```js
import microImage from "@micro-image/astro";
integrations: [microImage()];
```

So the package root has to be the integration, as its default export.

## Decision

**`@micro-image/<framework>`**, where the framework is the one the `<Image>` is written in. One
install per framework. The bundler, when there is a choice of one, is a subpath.

| You use                  | Install               | In the config                                               | In a page                                               |
| ------------------------ | --------------------- | ----------------------------------------------------------- | ------------------------------------------------------- |
| Astro                    | `@micro-image/astro`  | `import microImage from "@micro-image/astro"`               | `import { Image } from "@micro-image/astro/components"` |
| Next.js                  | `@micro-image/next`   | `import { withMicroImage } from "@micro-image/next/plugin"` | `import Image from "@micro-image/next"`                 |
| Vite + React             | `@micro-image/react`  | `import microImage from "@micro-image/react/vite"`          | `import Image from "@micro-image/react"`                |
| Svelte                   | `@micro-image/svelte` | `import microImage from "@micro-image/svelte/vite"`         | `import Image from "@micro-image/svelte"`               |
| Vite + Vue, Nuxt         | `@micro-image/vue`    | `import microImage from "@micro-image/vue/vite"`            | `import Image from "@micro-image/vue"`                  |
| Vite + Solid, SolidStart | `@micro-image/solid`  | `import microImage from "@micro-image/solid/vite"`          | `import Image from "@micro-image/solid"`                |
| Vite + Preact            | `@micro-image/preact` | `import microImage from "@micro-image/preact/vite"`         | `import Image from "@micro-image/preact"`               |

- **The root is the component**, except in Astro, where `astro add` needs the integration there.
  `/components` is where Astro's own packages put theirs.
- **The shared code has no public name.** `markup`, `unplugin` and `plugin-react` are bundled into
  the packages above and stay `private`. A user cannot install a mismatched pair, and the core can
  change without a release of its own.
- **Published packages share one version.** `@micro-image/next` 0.0.6 goes with
  `@micro-image/image` 0.0.6, and a new package starts at the current number.
- **`@micro-image/image` stays**, as the React component on its own, for an app with no build
  plugin. `@micro-image/next` and `@micro-image/react` depend on it and re-export the same
  component, each with the plugin for its bundler.

## Rejected

- **`plugin-<framework>`**: a user would install a plugin and a component, and match versions.
- **`@micro-image/nextjs`**: both spellings are in use on npm. `next` is the package's own name,
  the one in the user's `package.json`, and it is what the rule gives.
- **One package with subpaths** (`micro-image/astro`): `astro add` takes a package, not a subpath,
  and every user would install every framework's peer dependencies as optional ones.
- **Naming the bundler** (`@micro-image/vite`): it says nothing about which `<Image>` you get.

## Consequences

- Each package carries its own copy of the core, under 20 KB of build-time code. Nothing of it
  reaches the browser.
- The subpaths `/components`, `/plugin` and `/vite` are public API from the first release.
- A package name on npm cannot be renamed, only deprecated. A wrong name costs every user an edit.
