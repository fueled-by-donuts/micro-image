# Examples

One small app per framework, outside the npm workspaces. Each installs the packages the way a user
does, from tarballs, so a missing file or a wrong `exports` entry fails here and not after a release.

```sh
npm run build -- --filter=@micro-image/next --filter=@micro-image/astro --filter=@micro-image/react --filter=@micro-image/svelte --filter=@micro-image/vue --filter=@micro-image/solid --filter=@micro-image/preact

node examples/run.mjs astro
node examples/run.mjs next              # Turbopack
node examples/run.mjs next --webpack
node examples/run.mjs next --with next@16.2.0
node examples/run.mjs react             # Vite
node examples/run.mjs tanstack-start
node examples/run.mjs react-router
node examples/run.mjs svelte            # SvelteKit
node examples/run.mjs svelte-vite       # Svelte on Vite alone
node examples/run.mjs vue               # Vite
node examples/run.mjs nuxt
node examples/run.mjs solid             # Vite, Solid 2
node examples/run.mjs solid-start       # Solid 1
node examples/run.mjs preact            # Vite
node examples/run.mjs next --provider ipx
```

Each run copies the app to a temporary directory, installs it, builds it, and checks the HTML: the
`srcset`, the `sizes`, the shape of the box, and that every original the proxy would fetch exists.
It also checks that the built JavaScript holds no provider the app didn't import.

To look at one in a browser, keep the directory and point it at a proxy:

```sh
node examples/run.mjs astro --dir /tmp/astro-example
TRUSTED_ORIGINS=http://localhost:4321 npm run start -w micro-image-cache

cd /tmp/astro-example && npx astro build && npx astro preview
```

`SITE_ORIGIN` is the site's own address. The proxy's is `IMAGE_PROXY_URL` in the Astro app,
`NEXT_PUBLIC_IMAGE_PROXY_URL` in the Next.js one, `NUXT_PUBLIC_IMAGE_PROXY_URL` in the Nuxt one and
`VITE_IMAGE_PROXY_URL` in the others.
