# Can Angular have a micro-image `<Image>`?

Yes, with named limits. An Angular CLI app gets the `srcset`, `sizes` and reserved box in the
server's HTML from about 120 lines over the shared core. But the photo has to be imported in the
component class, because Angular gives a build no way to rewrite a template.

**Measured on.** 2026-12-31, commit `37cc4f8`, macOS 26.5.1 on an Apple M2 Max (12 cores), Node
26.13.1. `@angular/cli` and `@angular/build` 22.3.2, `@angular/core` 22.3.4, TypeScript 6.0.3,
esbuild 0.28.2, sharp 0.35.6, `@angular-builders/custom-esbuild` 22.0.1. The app is
`ng new --ssr --defaults`.

## Recommendation

Support Angular after the Vite frameworks, with the explicit import, as an esbuild plugin that
`@angular-builders/custom-esbuild` loads. Don't rewrite templates.

```ts
import { Image } from "@micro-image/angular";
import hero from "./hero.jpg?micro";

@Component({ imports: [Image], template: `<micro-image [_micro]="hero" alt="…" />` })
export class Page {
  hero = hero;
}
```

`adapters.md` keeps this form for what a transform can't reach. In Angular it would be the only
form, so the promise of `src="./hero.jpg"` is not met.

## Results

### Ways to reach the build

| Route                                       | Result                                     | Angular's support for it                |
| ------------------------------------------- | ------------------------------------------ | --------------------------------------- |
| `src="./hero.jpg"` in the template          | No hook                                    | None                                    |
| Same, with TypeScript's file reader patched | Works in `ng build`                        | None, it is a monkeypatch               |
| `?micro` import, stock builder              | `No loader is configured for ".jpg" files` | No plugin option exists                 |
| `?micro` import, our own builder            | Works in `ng build` and `ng serve`         | Builders yes, the plugin parameter no   |
| `?micro` import, the community builder      | Works in `ng build`, `ng serve`, `ng test` | The same parameter, kept up by others   |
| Generated `hero.jpg.micro.ts`               | Works in `ng build` and `ng test`          | Documented                              |
| Schematic                                   | Not built                                  | Documented, but edits source on request |

**Templates.** The compiler reads `.ts` and `.html` files through TypeScript's own file system. An
esbuild plugin that logged every load saw no template and no component file. Angular's
`angular-compiler` plugin runs before any added one and answers for every `.ts` file.

**The plugin parameter.** `buildApplication(options, context, { codePlugins })` is exported, and both
builders use it. Its doc comment says the `extensions` parameter "is NOT supported and may cause
unexpected build output or build failures", and marks the function `@experimental`. Angular's release
policy lets experimental APIs change in a patch.

### The HTML

From the prerendered page, with long values cut:

```html
<micro-image style="--ratio: 1.335559265442404; display: block; height: 0; padding-bottom: …">
  <div style="…">
    <img
      alt="Hero"
      loading="eager"
      sizes="(max-width: 2400px) 100vw, 2400px"
      srcset="https://images.example/cache?image=…%2Fmedia%2Fhero-K6LRJEWA.jpg&width=100 100w, …"
    />
  </div>
</micro-image>
```

Rendering per request gave the same `srcset` count and boxes. In Chrome, with our proxy running and a
1280 px window at 1x:

| Page           | Eager photo, 1264 px box | Lazy photo, 1264 px box | Layout shift | Console |
| -------------- | ------------------------ | ----------------------- | ------------ | ------- |
| JavaScript off | AVIF, 1300 px            | AVIF, 1200 px           | not measured | empty   |
| JavaScript on  | AVIF, 1300 px            | AVIF, 1200 px           | 0            | empty   |

The lazy photo is 1200 px wide, so that is its largest file. Hydration caused no second download.

### The adapter

The whole plugin is 34 lines. This is the part that matters:

```js
build.onLoad({ filter: /./, namespace: "micro-image" }, async ({ path: file }) => ({
  contents: await metaModule({ file, origin, assetQuery: "?micro-file", assetUrl: "asset" }),
  resolveDir: dirname(file),
}));
// The photo stays a plain file input: Angular watches those and ignores `watchFiles`.
build.onResolve({ filter: /\?micro-file$/ }, ({ path, resolveDir }) => ({
  path: join(resolveDir, path.slice(0, -"?micro-file".length)),
  pluginData: "micro-file",
}));
build.onLoad({ filter: /./ }, async ({ path, pluginData }) =>
  pluginData === "micro-file" ? { contents: await readFile(path), loader: "file" } : undefined
);
```

| Part                                         | Lines |
| -------------------------------------------- | ----- |
| esbuild plugin, over `metaModule()`          | 34    |
| Entry for the community builder              | 5     |
| Component, over the shared markup            | 82    |
| Our own `build` and `serve` builders instead | 27    |

Our own builders also need a copy of Angular's option schemas, or `--port` and `--base-href` stop
working, and a third builder for `ng test`. `@micro-image/next` has 168 lines of source and
`@micro-image/astro` 201.

The 82-line component has no placeholder, no error handling, and does not measure an eager image
after a client-side navigation. The React component does all three.

### What the user configures

Install two packages, then edit `angular.json`:

- Set the `build`, `serve` and `test` builders to `@angular-builders/custom-esbuild`.
- Add the plugin's path and `origin` to the build options.
- Give `test` an explicit `buildTarget` and `tsConfig`. Without them that builder crashes.

The proxy URL goes in the app's providers. A site under `/docs/` needs `/docs/` at the end of
`origin`, because `--base-href` does not reach the plugin.

### With no build plugin

- **Our component with written sizes** works on the stock builder. `src`, `width` and `height` give
  the full markup. The `srcset` goes up to 1900 px whatever the photo's width, which is unknown.
- **Angular's `file` import** (`with { loader: "file" }`) gives the hashed URL and no size.
- **A generated module** adds the size: a script runs `metaModule()` and writes that same import into
  `hero.jpg.micro.ts`. It uses only documented features, but it has to be rerun when a photo is added
  or changed.
- **`NgOptimizedImage` with a loader for our proxy** also works, in 3 lines. It is the comparison, not
  the plan (ADR 0005). It needs written sizes, and the test used a file in `public/`. For a 2400 px
  photo it offered files up to 3840 px wide. It adds a preload link for a `priority` image, which we
  don't.

## Limits to know before building it

- **The tag can't be `<Image>`.** Angular leaves the tag in the HTML as `<image>`, and HTML parsers
  read that as `<img>`. In Chrome the content was no longer inside it. `<micro-image>` works.
- **A relative `src` fails silently.** Left in a template, it logs an error, renders an empty `<img>`,
  and `ng build` still exits 0. Typing the input to refuse `./` and `../` made it a build error
  (`TS2322`) and still accepted `/hero.jpg` and a `string` from a CMS. A package should ship that.
- **The package needs a second compiler.** The component has to go through Angular's `ngc`, which
  accepts TypeScript 6.0 only. This repo is on 7.
- **It follows Angular's majors.** The community builder must match the app's major version, so
  support for a new major waits on it.
- **One builder per target.** An app that already replaced its builder has to combine the two.

## Checked and not checked

Checked by running it: every row marked "works" above, a photo replaced while `ng serve` runs, a
template edit, `--base-href`, and one component test. The component was compiled as a library and
installed from a tarball. The watch test and the template edit used our own builder.

Not checked: Nx, localized builds, `ng serve` with generated modules, Angular 21 or older, webpack
builders, Safari and Firefox, and build time.

## Reproduce

The prototype is not committed. To rebuild it:

1. `npx @angular/cli@22.3.2 new app --ssr --defaults`, then
   `npm i -D @angular-builders/custom-esbuild@22 sharp`.
2. Bundle `packages/micro-image-unplugin/src/meta-module.ts` and
   `packages/micro-image-markup/src/index.ts` with esbuild.
3. Put the plugin above in a file whose default export takes `{ origin }`, and list it under
   `plugins` in `angular.json`. Resolve `./x?micro` into the `micro-image` namespace.
4. Write a `micro-image` component that calls `resolveImage`, `frameStyle`, `generateSrcSet` and
   `defaultSizes`, as `packages/micro-image-astro/src/markup.ts` does.
5. `npx ng build`, then read `dist/app/browser/index.html`.

For the template finding, log from an `onLoad` with the filter `/\.(ts|html)$/`. It is never called.

The sources read are in `node_modules/@angular/build/src`: `builders/application/index.d.ts`,
`tools/esbuild/application-code-bundle.js`, `tools/esbuild/bundler-context.js` and
`tools/angular/angular-host.js`. The import attribute is documented at
<https://angular.dev/tools/cli/build-system-migration>, and the release policy at
<https://angular.dev/reference/releases>.

## Feeds

The choice of the next framework, judged against ADRs 0005, 0006, 0008 and 0013.
