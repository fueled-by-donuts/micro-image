// Writes the three files behind "Pick the smallest" on the comparison page: the docs
// photo at 1200px as micro-image's proxy sends it, and as next/image's own optimizer
// encodes it at the default quality.
//
//   node docs/research/2026-12-26-docs-figures/harness/quality-files.mjs
//
// PROXY and SITE point it at another deployment.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const PROXY = process.env.PROXY ?? "https://images.sirois.xyz/cache";
const SITE = process.env.SITE ?? "https://micro-image.sirois.xyz";
const photo = "/neom-bA32w6lebJg-unsplash.jpg";
const width = 1200;

const docs = new URL("../../../../apps/docs/", import.meta.url);
const { optimizeImage } = createRequire(docs)("next/dist/server/image-optimizer.js");
const buffer = readFileSync(new URL(`public${photo}`, docs));
const next = (contentType) => optimizeImage({ buffer, contentType, quality: 75, width });

const url = `${PROXY}?image=${encodeURIComponent(SITE + photo)}&width=${width}`;
const response = await fetch(url, { headers: { Accept: "image/avif,image/webp,image/*;q=0.8" } });
const type = response.headers.get("content-type");
if (type !== "image/avif") throw new Error(`${response.status} ${type} from ${url}`);

const out = new URL("public/comparison/", docs);
mkdirSync(out, { recursive: true });
const files = {
  [`micro-image-${width}.avif`]: Buffer.from(await response.arrayBuffer()),
  [`next-image-${width}.avif`]: await next("image/avif"),
  [`next-image-${width}.webp`]: await next("image/webp"),
};
for (const [name, file] of Object.entries(files)) {
  writeFileSync(new URL(name, out), file);
  console.log(`${name} ${file.length} B`);
}
