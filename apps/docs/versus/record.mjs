/**
 * Records every page and every file a browser that reads AVIF can ask it for, from the real
 * servers, into recordings/. The site replays them (src/pages/api/versus/[...path].ts).
 * record.sh starts the servers and runs this. ONLY=ipx,imagor records those and keeps the rest.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import {
  css,
  heroSizes,
  heroWidth,
  photo,
  smallPhoto,
  text,
  thumbSizes,
  thumbWidth,
  title,
} from "./scene.mjs";

const here = import.meta.dirname;
const out = join(here, "recordings");
const live = (id) => `/versus-live/${id}`;
const local = (port) => `http://127.0.0.1:${port}`;
const accept = "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8";
const types = {
  avif: "image/avif",
  webp: "image/webp",
  jpg: "image/jpeg",
  js: "text/javascript",
  css: "text/css",
  html: "text/html; charset=utf-8",
};

/** The originals, as the site under test would serve them. The proxies fetch from here. */
const folders = {
  [`${live("micro-image-next")}/_next/`]: join(here, "next/.next-micro-image-next/"),
  [`${live("micro-image-nuxt")}/`]: join(here, "nuxt/.output-micro-image-nuxt/public/"),
  [`${live("micro-image-astro")}/`]: join(here, "astro/dist/micro-image-astro/"),
  "/": join(here, "photos/"),
};
createServer((request, response) => {
  const path = decodeURIComponent(request.url.split("?")[0]);
  const base = Object.keys(folders).find((folder) => path.startsWith(folder));
  try {
    response.setHeader("content-type", "image/jpeg");
    response.end(readFileSync(join(folders[base], path.slice(base.length))));
  } catch {
    response.writeHead(404).end();
  }
}).listen(7100, "127.0.0.1");

/** A page with nothing but <img>, so the servers are the only difference. */
function plainPage(url) {
  const img = (index, widths, sizes, rest) => {
    const { width, height } = index === 0 ? photo : smallPhoto;
    return `<img src="${url(index, widths[1])}" srcset="${widths.map((w) => `${url(index, w)} ${w}w`).join(", ")}" sizes="${sizes}" width="${width}" height="${height}" alt="Sandstone towers" ${rest}>`;
  };
  const thumbs = [1, 2, 3].map(
    (index) =>
      `<div class="thumb">${img(index, [250, 500, 750], thumbSizes, 'loading="lazy"')}</div>`
  );
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>A page with four photos</title><style>${css}</style></head><body><main><h1>${title}</h1><p>${text}</p><div class="hero">${img(0, [400, 800, 1200, 1600, 1900], heroSizes, 'fetchpriority="high"')}</div><div class="row">${thumbs.join("")}</div></main></body></html>`;
}
const original = (index) => encodeURIComponent(`${local(7100)}/photo-${index}.jpg`);
const server = (id, port, path) => ({
  html: plainPage((index, width) => `${live(id)}${path(index, width)}`),
  images: { "/": `${local(port)}/` },
});
const built = (folder, id, images = {}) => {
  const root = join(here, folder, "dist", id);
  return { html: readFileSync(join(root, "index.html"), "utf8"), root, images };
};
const next = async (id, port, images = {}) => ({
  html: await (await fetch(`${local(port)}${live(id)}`)).text(),
  root: join(here, `next/.next-${id}/static`),
  under: "/_next/static",
  images: { ...images, "/_next/image": `${local(port)}${live(id)}/_next/image` },
});
const nuxt = async (id, port, images) => ({
  html: await (await fetch(`${local(port)}${live(id)}/`)).text(),
  root: join(here, `nuxt/.output-${id}/public/_nuxt`),
  under: "/_nuxt",
  images,
});

const cache = { "/cache": `${local(4100)}/cache` };
const pages = {
  "micro-image": () => built("vite", "micro-image", cache),
  "unpic-ipx": () => built("vite", "unpic-ipx", { "/_ipx/": `${local(7103)}/` }),
  openimg: () => built("vite", "openimg", { "/img": `${local(7105)}/img` }),
  "openimg-sized": () => built("vite", "openimg-sized", { "/img": `${local(7105)}/img` }),
  "vite-imagetools": () => built("vite", "vite-imagetools"),
  "next-image": () => next("next-image", 7110),
  "next-image-avif": () => next("next-image-avif", 7111),
  "micro-image-next": () => next("micro-image-next", 7112, cache),
  "astro-image": () => built("astro", "astro-image"),
  "astro-picture": () => built("astro", "astro-picture"),
  "micro-image-astro": () => built("astro", "micro-image-astro", cache),
  "nuxt-img": () => nuxt("nuxt-img", 7113, { "/_ipx/": `${local(7113)}${live("nuxt-img")}/_ipx/` }),
  "nuxt-picture": () =>
    nuxt("nuxt-picture", 7114, { "/_ipx/": `${local(7114)}${live("nuxt-picture")}/_ipx/` }),
  "micro-image-nuxt": () => nuxt("micro-image-nuxt", 7115, cache),
  "micro-image-proxy": () =>
    server("micro-image-proxy", 4100, (i, w) => `/cache?image=${original(i)}&amp;width=${w}`),
  imgproxy: () =>
    server("imgproxy", 7120, (i, w) => `/insecure/rs:fit:${w}:0/plain/${original(i)}`),
  ipx: () => server("ipx", 7103, (i, w) => `/w_${w},f_auto/photo-${i}.jpg`),
  imagor: () => server("imagor", 7121, (i, w) => `/unsafe/${w}x0/${original(i)}`),
  thumbor: () => server("thumbor", 7122, (i, w) => `/unsafe/${w}x0/${original(i)}`),
};

/** The images a browser that reads AVIF can pick: a <picture>'s first <source>, or the <img>. */
function candidates(html) {
  const bare = html.replace(/<picture[\s\S]*?<\/picture>/g, (picture) => {
    const source = /<source[^>]*type="image\/avif"[^>]*>/i.exec(picture);
    if (!source) throw new Error(`a <picture> without AVIF: ${picture.slice(0, 300)}`);
    return source[0];
  });
  const urls = [];
  for (const [tag] of bare.matchAll(/<(?:img|source|link)\b[^>]*>/gi)) {
    const set = /srcset="([^"]+)"/i.exec(tag)?.[1];
    if (!set) continue;
    const widths = set
      .split(/(?<=\s\d+w),\s*/)
      .map((one) => /^(\S+)\s+(\d+)w$/.exec(one.trim()).slice(1))
      .toSorted(([, a], [, b]) => a - b);
    // no screen has more than four pixels to a CSS pixel, so none asks for a wider file than this
    const most = tag.includes(thumbSizes) ? 4 * thumbWidth : 4 * heroWidth;
    const enough = tag.includes(thumbSizes) || tag.includes(heroSizes);
    const last = enough ? widths.findIndex(([, width]) => width >= most) : -1;
    urls.push(...widths.slice(0, last === -1 ? undefined : last + 1).map(([url]) => url));
  }
  return new Set(urls);
}
const walk = (folder) =>
  readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(js|css)$/.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name));

const only = process.env.ONLY?.split(",");
if (!only) rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "files"), { recursive: true });
function keep(body, extension) {
  const name = `${createHash("sha256").update(body).digest("hex").slice(0, 16)}.${extension}`;
  writeFileSync(join(out, "files", name), body);
  return name;
}
for (const [id, open] of Object.entries(pages)) {
  if (only && !only.includes(id)) continue;
  const { html: written, root, under = "", images } = await open();
  // an address that Astro wants whole, and the site has on its own origin
  const html = written.replaceAll("http://versus.invalid", "");
  const manifest = { "/": keep(html, "html") };
  for (const file of root ? walk(root) : []) {
    manifest[`${under}${file.slice(root.length)}`] = keep(
      readFileSync(file),
      file.split(".").pop()
    );
  }
  let bytes = 0;
  for (const candidate of candidates(html)) {
    const url = candidate.replaceAll("&amp;", "&");
    if (!url.startsWith(live(id))) throw new Error(`${id} asks for ${url}`);
    const path = url.slice(live(id).length);
    const from = Object.keys(images).find((prefix) => path.startsWith(prefix));
    let body;
    let extension;
    if (from) {
      const asked = images[from] + path.slice(from.length);
      const response = await fetch(asked, { headers: { accept } });
      body = Buffer.from(await response.arrayBuffer());
      const type = response.headers.get("content-type");
      if (!response.ok) throw new Error(`${asked} answered ${response.status}: ${body}`);
      extension = Object.keys(types).find((name) => types[name] === type);
      if (!extension) throw new Error(`${asked} is ${type}`);
    } else {
      body = readFileSync(join(root, decodeURIComponent(path)));
      extension = path.split(".").pop();
    }
    bytes += body.length;
    manifest[path] = keep(body, extension);
  }
  writeFileSync(join(out, `${id}.json`), `${JSON.stringify(manifest, null, 1)}\n`);
  console.log(id, Object.keys(manifest).length, "files,", Math.round(bytes / 1024), "KB of photos");
}
process.exit();
