// Measures what the proxy sends for the docs photo: 19 widths in each format a
// browser can negotiate, plus the original. The docs figures draw these bytes.
//
//   node docs/research/2026-12-26-docs-figures/harness/photo-bytes.mjs
//
// PROXY and SITE point it at another deployment.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const PROXY = process.env.PROXY ?? "https://images.sirois.xyz/cache";
const SITE = process.env.SITE ?? "https://micro-image.sirois.xyz";
const photo = { path: "/neom-bA32w6lebJg-unsplash.jpg", width: 5272, height: 3948 };

/** The Accept header that makes the proxy choose each format. */
const formats = {
  avif: "image/avif,image/webp,image/*;q=0.8",
  webp: "image/webp,image/*;q=0.8",
  jpeg: "image/jpeg",
};
const widths = Array.from({ length: 19 }, (_, step) => (step + 1) * 100);

const variant = (width) => `${PROXY}?image=${encodeURIComponent(SITE + photo.path)}&width=${width}`;

async function get(url, accept) {
  const response = await fetch(url, { headers: { Accept: accept } });
  if (!response.ok) throw new Error(`${response.status} from ${url}`);
  const body = Buffer.from(await response.arrayBuffer());
  return { body, type: response.headers.get("content-type") };
}

const original = await get(`${SITE}${photo.path}`, "*/*");
// what the build plugin inlines: 16px wide, WebP at quality 50
const placeholder = await get(`${variant(16)}&format=webp&quality=50`, "*/*");
const bytes = {};
for (const [format, accept] of Object.entries(formats)) {
  bytes[format] = [];
  for (const width of widths) {
    const answer = await get(variant(width), accept);
    // a wrong format would be drawn as if it were this one
    if (answer.type !== `image/${format}`) throw new Error(`${width}w ${format}: ${answer.type}`);
    bytes[format].push(answer.body.length);
  }
}

const out = new URL("../../../../apps/docs/src/figures/data/photo-bytes.json", import.meta.url);
const measured = {
  photo: {
    ...photo,
    bytes: original.body.length,
    placeholder: `data:${placeholder.type};base64,${placeholder.body.toString("base64")}`,
  },
  widths,
  bytes,
};
writeFileSync(out, JSON.stringify(measured, null, 2) + "\n");
console.log(`wrote ${fileURLToPath(out)}`);
for (const [format, list] of Object.entries(bytes)) console.log(format, list.join(" "));
