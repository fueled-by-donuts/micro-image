---
status: accepted
---

# A provider is a function you import from `/providers`

Answers [#40](https://github.com/veksen/micro-image/issues/40).

## Context

`provider` used to be a name, and a `switch` over that name picked one of three URL builders. The
name is only known when the page renders, so no bundler could drop the builders it didn't pick:
every app shipped all three, and each new provider would have added to every app. A provider that
signs its URLs would also bring its signing code to apps that never use it.

A name cannot stay as a shortcut. Anything that maps `"ipx"` to a module has to reference every
module it can return.

## Decision

`provider` takes the URL builder itself, and each package exports them from `/providers`.

```tsx
import Image, { ImageCacheProvider } from "@micro-image/next";
import { ipx } from "@micro-image/next/providers";

<ImageCacheProvider provider={ipx} cacheProxyUrl={URL}>
  <Image src="./hero.jpg" />
</ImageCacheProvider>;
```

- **The exports are `microImage`, `ipx` and `imgproxy`.** `@micro-image/image`, `/next`, `/react`
  and `/astro` each have the path, so nobody installs a second package.
- **It is one entry, not one per provider.** Next.js 16.5.3 drops the unused exports of one entry
  under Turbopack and webpack, and so does Vite 8. Separate entries would be more public API for no
  gain on a current Next.js.
- **Turbopack before Next.js 16.4 is the exception.** It puts every export of a client file in the
  bundle, so an app that imports `ipx` ships `imgproxy` too. 16.2.0, 16.3.0 and 16.3.8 do, and 16.4.6
  and 16.5.0 don't. An app that passes no provider is unaffected. The cost is about 0.2 kB after gzip.
- **Without `provider`, the images come from micro-image.** An app on ipx or imgproxy therefore still
  ships micro-image's builder, because the component falls back to it. That builder measured 239 B
  minified and 48 B gzip when this ADR was first drafted, which is not worth making `provider` required.
- **A name throws.** The types refuse it, and an untyped caller gets a message that says what to
  import.

### `/providers` starts with "use client"

`ImageCacheProvider` goes in the root layout, which is a server component, and React refuses a plain
function passed from a server component to a client one. The build stops with "Functions cannot be
passed directly to Client Components". With "use client" at the top of `/providers`, the import is a
client reference, which React accepts.

Three layouts were built on Next.js 16.5.3, with a root layout that imports `ipx`:

| layout of `/providers`                                        | Turbopack      | webpack             |
| ------------------------------------------------------------- | -------------- | ------------------- |
| no directive                                                  | build fails    | build fails         |
| directive in `@micro-image/image`, plain re-export in `/next` | drops imgproxy | **ships all three** |
| directive in both                                             | drops imgproxy | drops imgproxy      |

So every package that re-exports the providers for React needs its own directive. Splitting the
providers into one client file each, behind a plain entry, also shipped all three under webpack.

The cost is that **server code can pass a provider but cannot call one**: Next.js throws "Attempted
to call ipx() from the server". A server component of ours that builds URLs imports the builder from
the private `@micro-image/markup`, which has no directive.

### Astro imports the provider by name

`microImage({ provider: ipx })` runs in `astro.config.mjs`, and a function there cannot be written
into the built site. The integration compares the function with its own exports to find its name,
then generates an import of that export for the component. It imports by file path, because the site
itself may not depend on the package when a theme does. The built
server therefore holds only that provider. A function the package doesn't export stops the build with
a message, so Astro takes no custom provider for now. Astro's `/providers` has no directive, because
only the config and the server read it.

## What it saves

`npm run size -w @micro-image/image`: the component and one image, minified by rolldown, without React.

| consumer imports | min (B) | gzip (B) |
| ---------------- | ------: | -------: |
| no provider      |    3995 |     1987 |
| `microImage`     |    4006 |     1987 |
| `ipx`            |    4489 |     2182 |
| `imgproxy`       |    4514 |     2201 |
| all three        |    5033 |     2402 |

An app on micro-image ships about 1 kB less, 415 B after gzip. The larger gain is that a new
provider costs nothing to the apps that don't import it.

## Consequences

- **Breaking.** `provider="ipx"` stops compiling. The changeset has the old and new code. There is no
  deprecation period, because a name that still worked would keep every provider in the bundle.
- The builder's signature, `(options: IProviderOptions) => (width) => string`, is now public. In React
  an app can pass its own function. From a server component, that function needs its own "use client"
  file.
- A `require()` of `/providers` loads all three. A CommonJS app would need one entry per provider,
  which can be added later without a break.
- `src/tree-shaking.test.ts` checks rolldown's module graph for every provider on disk. The Examples
  workflow checks built Next.js, Vite and Astro apps, with the default and with ipx.

Rejected: a runtime registry. Registering is a side effect, which contradicts `sideEffects: false`,
and a bundler cannot see through the lookup.
