// Installs one example the way a user would, from packed tarballs rather than
// workspace links, builds it, and checks the HTML it serves.
//
//   node examples/run.mjs next            turbopack, the default
//   node examples/run.mjs next --webpack
//   node examples/run.mjs astro
//   node examples/run.mjs react
//   node examples/run.mjs tanstack-start
//   node examples/run.mjs react-router
//   node examples/run.mjs svelte          SvelteKit
//   node examples/run.mjs svelte-vite     Svelte on Vite alone
//   node examples/run.mjs vue
//   node examples/run.mjs nuxt
//   node examples/run.mjs solid           Solid 2
//   node examples/run.mjs solid-start     Solid 1
//   node examples/run.mjs preact
//   node examples/run.mjs next --provider ipx
//
// Build the packages and the proxy first:
//   npm run build -- --filter=@micro-image/next --filter=@micro-image/astro --filter=@micro-image/react --filter=@micro-image/svelte --filter=@micro-image/vue --filter=@micro-image/solid --filter=@micro-image/preact --filter=micro-image-cache
//
// `--with next@16.2.0` replaces a version the example pins. `--dir <path>` keeps the app there.
// `--provider ipx` or `--provider imgproxy` passes that provider, imported from `/providers`.
//
// Whatever the provider, the build must leave the ones nobody imported out of its JavaScript.
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const root = fileURLToPath(new URL("..", import.meta.url));
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    provider: { type: "string", default: "microImage" },
    webpack: { type: "boolean", default: false },
    with: { type: "string", multiple: true, default: [] },
    dir: { type: "string" },
  },
});
const [name] = positionals;

const origin = "https://site.example";
const lastSegment = (url) => url.slice(url.lastIndexOf("/") + 1);
const providers = {
  microImage: {
    // text of its own that minifying keeps, to find it in a bundle
    mark: "?image=",
    source: (url) => new URL(url).searchParams.get("image"),
  },
  ipx: {
    mark: "([a-z0-9]+)$/i",
    source: (url) => decodeURIComponent(lastSegment(url)),
  },
  imgproxy: {
    mark: "/insecure",
    source: (url) => Buffer.from(lastSegment(url), "base64url").toString(),
  },
};
const provider = providers[values.provider];
if (!provider) throw new Error(`Name a provider: ${Object.keys(providers).join(" or ")}`);

const examples = {
  next: {
    packages: ["image", "next"],
    buildFlags: values.webpack ? ["--", "--webpack"] : [],
    html: ".next/server/app/index.html",
    dynamicPage: "app/dynamic",
    dynamicHtml: ".next/server/app/dynamic.html",
    // where a URL under the site's origin is on disk
    file: (path) => path.replace("/_next/", ".next/"),
    images: 3,
    scripts: [".next/static"],
    providerIn: "app/layout.tsx",
  },
  astro: {
    packages: ["astro"],
    check: true,
    html: "dist/index.html",
    dynamicPage: "src/pages/dynamic.astro",
    dynamicHtml: "dist/dynamic/index.html",
    file: (path) => `dist${path}`,
    images: 3,
    scripts: ["server-js"],
    providerIn: "astro.config.mjs",
  },
  react: {
    packages: ["image", "react"],
    check: true,
    html: "dist/index.html",
    file: (path) => `dist${path}`,
    images: 3,
    scripts: ["dist", "dist-server"],
    providerIn: "src/app.tsx",
  },
  "tanstack-start": {
    packages: ["image", "react"],
    check: true,
    html: "dist/client/index.html",
    file: (path) => `dist/client${path}`,
    images: 3,
    scripts: ["dist/client/assets"],
    providerIn: "src/routes/__root.tsx",
  },
  "react-router": {
    packages: ["image", "react"],
    check: true,
    html: "build/client/index.html",
    file: (path) => `build/client${path}`,
    images: 3,
    scripts: ["build/client/assets"],
    providerIn: "app/root.tsx",
  },
  svelte: {
    packages: ["svelte"],
    // SvelteKit 2 puts the tsconfig that this app extends somewhere else.
    check: !values.with.some((version) => version.startsWith("@sveltejs/kit@2")),
    html: "build/index.html",
    file: (path) => `build${path}`,
    images: 3,
    scripts: ["build/_app"],
    providerIn: "src/routes/+layout.svelte",
  },
  "svelte-vite": {
    packages: ["svelte"],
    check: true,
    html: "dist/index.html",
    file: (path) => `dist${path}`,
    images: 3,
    scripts: ["dist/assets"],
    providerIn: "src/app.svelte",
  },
  vue: {
    packages: ["vue"],
    check: true,
    html: "dist/index.html",
    file: (path) => `dist${path}`,
    images: 3,
    scripts: ["dist/assets"],
    providerIn: "src/app.vue",
  },
  nuxt: {
    packages: ["vue"],
    check: true,
    html: ".output/public/index.html",
    file: (path) => `.output/public${path}`,
    images: 3,
    scripts: [".output/public/_nuxt"],
    providerIn: "app/app.vue",
  },
  solid: {
    packages: ["solid"],
    check: true,
    html: "dist/index.html",
    file: (path) => `dist${path}`,
    images: 3,
    scripts: ["dist/assets"],
    providerIn: "src/app.tsx",
  },
  "solid-start": {
    packages: ["solid"],
    check: true,
    html: ".output/public/index.html",
    file: (path) => `.output/public${path}`,
    images: 3,
    scripts: [".output/public"],
    providerIn: "src/app.tsx",
  },
  preact: {
    packages: ["preact"],
    check: true,
    html: "dist/index.html",
    file: (path) => `dist${path}`,
    images: 3,
    scripts: ["dist/assets"],
    providerIn: "src/app.tsx",
  },
};
const example = examples[name];
if (!example) throw new Error(`Name an example: ${Object.keys(examples).join(" or ")}`);

const app = values.dir ? resolve(values.dir) : mkdtempSync(join(tmpdir(), `micro-image-${name}-`));

// The dynamic page's photo is on a server of its own, and the build asks a real proxy for its
// size. 1200 by 1600 once upright.
const photo = readFileSync(join(root, "examples", "next", "app", "portrait.jpg"));
const photoServer = createServer((_, response) =>
  response.writeHead(200, { "content-type": "image/jpeg" }).end(photo)
).listen(0, "127.0.0.1");
await once(photoServer, "listening");
const photoOrigin = `http://127.0.0.1:${photoServer.address().port}`;

const portProbe = createServer().listen(0, "127.0.0.1");
await once(portProbe, "listening");
const proxyPort = portProbe.address().port;
await once(portProbe.close(), "close");
const proxyUrl = `http://127.0.0.1:${proxyPort}/cache`;
const proxy = spawn(process.execPath, [join(root, "apps", "cache", "dist", "index.js")], {
  env: { ...process.env, RENDER: "1", PORT: String(proxyPort), TRUSTED_ORIGINS: photoOrigin },
  stdio: ["ignore", "ignore", "inherit"],
});
process.on("exit", () => proxy.kill());

/** Not execFileSync, which would stop the photo's server while a build asks for it. */
async function run(command, args) {
  const child = spawn(command, args, {
    cwd: app,
    stdio: ["ignore", "inherit", "inherit"],
    env: {
      ...process.env,
      SITE_ORIGIN: origin,
      NEXT_TELEMETRY_DISABLED: "1",
      IMAGE_PROXY_URL: proxyUrl,
      NEXT_PUBLIC_IMAGE_PROXY_URL: proxyUrl,
      VITE_IMAGE_PROXY_URL: proxyUrl,
      PHOTO_URL: `${photoOrigin}/photo.jpg`,
    },
  });
  const [code] = await once(child, "exit");
  if (code !== 0) throw new Error(`${command} ${args.join(" ")} exited with ${code}`);
}

const generated = new Set([
  "node_modules",
  ".next",
  ".astro",
  ".react-router",
  ".svelte-kit",
  "build",
  "dist",
  "dist-server",
  ".nuxt",
  ".nitro",
  ".output",
]);
cpSync(join(root, "examples", name), app, {
  recursive: true,
  filter: (source) => !generated.has(basename(source)),
});

if (values.provider !== "microImage") {
  const file = join(app, example.providerIn);
  const code = readFileSync(file, "utf8");
  // Vue binds an attribute with a colon. The others are JSX, or read it the same way.
  const attribute = file.endsWith(".vue")
    ? `:provider="${values.provider}"`
    : `provider={${values.provider}}`;
  const selected = code
    .replace("<ImageCacheProvider ", `<ImageCacheProvider ${attribute} `)
    .replace("microImage({ ", `microImage({ provider: ${values.provider}, `);
  if (selected === code) throw new Error(`Found nowhere to pass a provider in ${file}`);
  const line = `import { ${values.provider} } from "@micro-image/${example.packages.at(-1)}/providers";\n`;
  // A component file holds its imports in its script.
  const script = /\.(?:vue|svelte)$/.test(file) ? selected.match(/<script[^>]*>\n/) : null;
  const at = script ? script.index + script[0].length : 0;
  writeFileSync(file, selected.slice(0, at) + line + selected.slice(at));

  // only micro-image's own proxy can look a size up
  if (example.dynamicPage) rmSync(join(app, example.dynamicPage), { recursive: true });
}

if (name === "astro") {
  // The page ships no JavaScript, and a static build deletes the code that rendered it.
  const file = join(app, "astro.config.mjs");
  const keep = `import { mkdirSync, writeFileSync } from "node:fs";
const keepServerJs = {
  name: "keep-server-js",
  generateBundle(_, bundle) {
    mkdirSync("server-js", { recursive: true });
    for (const { type, fileName, code } of Object.values(bundle))
      if (type === "chunk") writeFileSync("server-js/" + fileName.replaceAll("/", "_"), code);
  },
};
`;
  const config = readFileSync(file, "utf8");
  const kept = config.replace(
    "defineConfig({",
    "defineConfig({ vite: { plugins: [keepServerJs] },"
  );
  if (kept === config) throw new Error(`Found nowhere to add a plugin in ${file}`);
  writeFileSync(file, keep + kept);
}

const tarballs = example.packages.map((pkg) => {
  const [{ filename }] = JSON.parse(
    execFileSync("npm", ["pack", "--json", "--ignore-scripts", "--pack-destination", app], {
      cwd: join(root, "packages", `micro-image-${pkg}`),
      encoding: "utf8",
    })
  );
  return `./${filename}`;
});
await run("npm", [
  "install",
  "--no-audit",
  "--no-fund",
  "--no-package-lock",
  ...tarballs,
  ...values.with,
]);

if (example.check) await run("npm", ["run", "check"]);
await run("npm", ["run", "build", ...(example.buildFlags ?? [])]);

const html = readFileSync(join(app, example.html), "utf8");
const attribute = (tag, key) =>
  tag.match(new RegExp(`\\s${key}="([^"]*)"`, "i"))?.[1].replaceAll("&amp;", "&");
const images = [...html.matchAll(/<img[^>]*>/g)]
  .map(([tag]) => ({
    alt: attribute(tag, "alt"),
    srcset: attribute(tag, "srcset"),
    sizes: attribute(tag, "sizes"),
  }))
  .filter(({ srcset }) => srcset?.includes("/cache"));
const ratios = [...html.matchAll(/--ratio:\s*([\d.]+)/g)].map((match) => Number(match[1]));

const problems = [];
const expect = (condition, message) => condition || problems.push(message);

if (example.dynamicHtml && values.provider === "microImage") {
  const page = readFileSync(join(app, example.dynamicHtml), "utf8");
  const tag = page.match(/<img[^>]*alt="A photo without a written size"[^>]*>/)?.[0] ?? "";
  expect(attribute(tag, "srcset")?.endsWith(" 1200w"), "dynamic: the srcset is not the photo's");
  expect(
    attribute(tag, "sizes") === "auto, (max-width: 1200px) 100vw, 1200px",
    `dynamic: sizes ${attribute(tag, "sizes")}`
  );
  expect(/--ratio:\s*0\.75\b/.test(page), "dynamic: no box with the photo's shape");
}

expect(images.length === example.images, `${images.length} images, not ${example.images}`);
expect(
  ratios.length === images.length,
  `${ratios.length} reserved boxes for ${images.length} images`
);
for (const [index, image] of images.entries()) {
  const candidates = image.srcset.split(", ");
  const source = new URL(provider.source(candidates[0].split(" ")[0]));
  const portrait = source.pathname.includes("portrait");
  const [width, height] = portrait ? [1200, 1600] : [2400, 1797];
  expect(source.origin === origin, `${image.alt}: the proxy would fetch ${source}`);
  expect(
    existsSync(join(app, example.file(source.pathname))),
    `${image.alt}: no file at ${source}`
  );
  expect(
    candidates.at(-1).endsWith(` ${Math.min(width, 1900)}w`),
    `${image.alt}: the srcset ends at ${candidates.at(-1)}`
  );
  expect(image.sizes?.includes(`(max-width: ${width}px) 100vw, ${width}px`), `${image.alt}: sizes`);
  expect(Math.abs(ratios[index] - width / height) < 0.001, `${image.alt}: ratio ${ratios[index]}`);
}

// Only the proxy reads an original. A framework that lists it as a file of the page has every
// visitor download it. Nuxt keeps such links in a <template> until the page has loaded.
const original = [...html.matchAll(/<link[^>]*>/g)]
  .map(([tag]) => attribute(tag, "href") ?? "")
  .find((href) => /^[^?]*\.jpg$/.test(href));
expect(!original, `the page has the browser download the original ${original}`);

const scriptsIn = (directory) =>
  readdirSync(directory, { recursive: true })
    .filter((file) => /\.[cm]?js$/.test(file))
    .map((file) => readFileSync(join(directory, file), "utf8"))
    .join("\n");
const installed = example.packages
  .map((pkg) => scriptsIn(join(app, "node_modules/@micro-image", pkg, "dist")))
  .join("\n");
const built = example.scripts.map((directory) => scriptsIn(join(app, directory))).join("\n");
// The browser gets a separate compile of each page, which the HTML does not show.
const unread = built.match(/\.\/images\/[\w-]+\.jpg/);
expect(!unread, `the built JavaScript still names ${unread}, so the build did not read it`);
const shipped = Object.keys(providers).filter((key) => built.includes(providers[key].mark));
for (const [key, { mark }] of Object.entries(providers)) {
  expect(installed.includes(mark), `${key}: ${mark} no longer finds it, so update its mark`);
  // React keeps micro-image as the fallback for an app that passes no provider.
  const wanted = key === values.provider || (key === "microImage" && name !== "astro");
  expect(wanted || !shipped.includes(key), `${key} is in the bundle, and nothing imports it`);
}
expect(shipped.includes(values.provider), `${values.provider} is missing from the bundle`);

for (const { alt, sizes, srcset } of images) {
  console.log(`${alt}\n  sizes  ${sizes}\n  srcset ${srcset.split(", ").at(-1)}`);
}
if (problems.length > 0) {
  console.error(`\n${problems.join("\n")}\n\n${app}`);
  process.exit(1);
}
console.log(`\n${images.length} images checked in ${example.html}`);
console.log(`Providers in the built JavaScript: ${shipped.join(", ") || "none"}`);
photoServer.close();
proxy.kill();
if (!values.dir) rmSync(app, { recursive: true, force: true });
