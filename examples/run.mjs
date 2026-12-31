// Installs one example the way a user would, from packed tarballs rather than
// workspace links, builds it, and checks the HTML it serves.
//
//   node examples/run.mjs next            turbopack, the default
//   node examples/run.mjs next --webpack
//   node examples/run.mjs astro
//   node examples/run.mjs react
//   node examples/run.mjs tanstack-start
//   node examples/run.mjs react-router
//
// Build the packages first: npm run build -- --filter=@micro-image/next --filter=@micro-image/astro --filter=@micro-image/react
//
// `--with next@16.2.0` replaces a version the example pins. `--dir <path>` keeps the app there.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const root = fileURLToPath(new URL("..", import.meta.url));
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    webpack: { type: "boolean", default: false },
    with: { type: "string", multiple: true, default: [] },
    dir: { type: "string" },
  },
});
const [name] = positionals;

const origin = "https://site.example";
const examples = {
  next: {
    packages: ["image", "next"],
    buildFlags: values.webpack ? ["--", "--webpack"] : [],
    html: ".next/server/app/index.html",
    // where a URL under the site's origin is on disk
    file: (path) => path.replace("/_next/", ".next/"),
    images: 3,
  },
  astro: {
    packages: ["astro"],
    check: true,
    html: "dist/index.html",
    file: (path) => `dist${path}`,
    images: 3,
  },
  react: {
    packages: ["image", "react"],
    check: true,
    html: "dist/index.html",
    file: (path) => `dist${path}`,
    images: 3,
  },
  "tanstack-start": {
    packages: ["image", "react"],
    check: true,
    html: "dist/client/index.html",
    scripts: "dist/client/assets",
    file: (path) => `dist/client${path}`,
    images: 3,
  },
  "react-router": {
    packages: ["image", "react"],
    check: true,
    html: "build/client/index.html",
    scripts: "build/client/assets",
    file: (path) => `build/client${path}`,
    images: 3,
  },
};
const example = examples[name];
if (!example) throw new Error(`Name an example: ${Object.keys(examples).join(" or ")}`);

const app = values.dir ? resolve(values.dir) : mkdtempSync(join(tmpdir(), `micro-image-${name}-`));
const run = (command, args, cwd = app) =>
  execFileSync(command, args, {
    cwd,
    stdio: ["ignore", "inherit", "inherit"],
    env: { ...process.env, SITE_ORIGIN: origin, NEXT_TELEMETRY_DISABLED: "1" },
  });

const generated = new Set([
  "node_modules",
  ".next",
  ".astro",
  ".react-router",
  "build",
  "dist",
  "dist-server",
]);
cpSync(join(root, "examples", name), app, {
  recursive: true,
  filter: (source) => !generated.has(basename(source)),
});

const tarballs = example.packages.map((pkg) => {
  const [{ filename }] = JSON.parse(
    execFileSync("npm", ["pack", "--json", "--ignore-scripts", "--pack-destination", app], {
      cwd: join(root, "packages", `micro-image-${pkg}`),
      encoding: "utf8",
    })
  );
  return `./${filename}`;
});
run("npm", [
  "install",
  "--no-audit",
  "--no-fund",
  "--no-package-lock",
  ...tarballs,
  ...values.with,
]);

if (example.check) run("npm", ["run", "check"]);
run("npm", ["run", "build", ...(example.buildFlags ?? [])]);

const html = readFileSync(join(app, example.html), "utf8");
const attribute = (tag, key) =>
  tag.match(new RegExp(`\\s${key}="([^"]*)"`, "i"))?.[1].replaceAll("&amp;", "&");
const images = [...html.matchAll(/<img[^>]*>/g)]
  .map(([tag]) => ({
    alt: attribute(tag, "alt"),
    srcset: attribute(tag, "srcset"),
    sizes: attribute(tag, "sizes"),
  }))
  .filter(({ srcset }) => srcset?.includes("/cache?image="));
const ratios = [...html.matchAll(/--ratio:\s*([\d.]+)/g)].map((match) => Number(match[1]));

const problems = [];
const expect = (condition, message) => condition || problems.push(message);
expect(images.length === example.images, `${images.length} images, not ${example.images}`);
expect(
  ratios.length === images.length,
  `${ratios.length} reserved boxes for ${images.length} images`
);
for (const [index, image] of images.entries()) {
  const candidates = image.srcset.split(", ");
  const source = new URL(new URL(candidates[0].split(" ")[0]).searchParams.get("image"));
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
// The browser gets a separate compile of each page, which the HTML does not show.
if (example.scripts) {
  const scripts = readdirSync(join(app, example.scripts)).filter((file) => file.endsWith(".js"));
  expect(scripts.length > 0, `no scripts in ${example.scripts}`);
  for (const file of scripts) {
    const code = readFileSync(join(app, example.scripts, file), "utf8");
    const unread = code.match(/\.\.\/images\/[\w-]+\.jpg/);
    expect(!unread, `${file}: the build did not read ${unread}`);
  }
}

for (const { alt, sizes, srcset } of images) {
  console.log(`${alt}\n  sizes  ${sizes}\n  srcset ${srcset.split(", ").at(-1)}`);
}
if (problems.length > 0) {
  console.error(`\n${problems.join("\n")}\n\n${app}`);
  process.exit(1);
}
console.log(`\n${images.length} images checked in ${example.html}`);
if (!values.dir) rmSync(app, { recursive: true, force: true });
