/** Hosted services' own demo photos, as each service sends them and as micro-image's proxy does, scored against a lossless resize. */
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const run = promisify(execFile);
const sharp = createRequire("/w/repo/apps/cache/")("sharp");
const UA = {
  accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
  "user-agent":
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36",
};
const cloudinary = (id) => ({
  service: "Cloudinary",
  id,
  original: `https://res.cloudinary.com/demo/image/upload/${id}`,
  at: (w) => `https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_${w}/${id}`,
});
const imgix = (id) => ({
  service: "imgix",
  id,
  original: `https://assets.imgix.net/${id}`,
  at: (w) => `https://assets.imgix.net/${id}?w=${w}&auto=format,compress`,
});
const imagekit = (id) => ({
  service: "ImageKit",
  id,
  original: `https://ik.imagekit.io/${id}?tr=orig-true`,
  at: (w) => `https://ik.imagekit.io/${id}?tr=w-${w}`,
});
const photos = [
  ...[
    "sample.jpg",
    "couple.jpg",
    "dog.jpg",
    "basketball_shot.jpg",
    "woman.jpg",
    "docs/shoes.jpg",
  ].map(cloudinary),
  ...[
    "examples/kingfisher.jpg",
    "examples/butterfly.jpg",
    "examples/treefrog.jpg",
    "examples/leaves.jpg",
    "unsplash/hotairballoon.jpg",
    "unsplash/bear.jpg",
    "unsplash/coyote.jpg",
  ].map(imgix),
  ...[
    "ikmedia/woman.jpg",
    "demo/img/image1.jpeg",
    "demo/img/image2.jpeg",
    "demo/img/image4.jpeg",
    "demo/img/image10.jpeg",
    "demo/default-image.jpg",
  ].map(imagekit),
];
const widths = [400, 800, 1200];
const qualities = [30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90];
const pub = "/w/repo/apps/docs/public/hosted";
const tmp = "/w/hosted";
mkdirSync(pub, { recursive: true });
mkdirSync(tmp, { recursive: true });

async function get(url, tries = 4) {
  for (let i = 0; i < tries; i++) {
    const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(90_000) }).catch((e) => ({
      ok: false,
      status: String(e),
    }));
    if (r.ok)
      return { type: r.headers.get("content-type"), body: Buffer.from(await r.arrayBuffer()) };
    if (i === tries - 1) throw new Error(`${r.status} ${url}`);
    await new Promise((d) => setTimeout(d, 2000));
  }
}
let n = 0;
async function score(original, encoded) {
  const { width, height } = await sharp(encoded).metadata();
  const key = `${tmp}/${n++}`;
  await sharp(original)
    .rotate()
    .toColorspace("srgb")
    .resize(width, height, { fit: "fill", kernel: "lanczos3", fastShrinkOnLoad: false })
    .removeAlpha()
    .png({ compressionLevel: 1 })
    .toFile(`${key}-ref.png`);
  await sharp(encoded)
    .toColorspace("srgb")
    .removeAlpha()
    .png({ compressionLevel: 1 })
    .toFile(`${key}-dec.png`);
  const { stdout } = await run("/root/.cargo/bin/ssimulacra2_rs", [
    "image",
    `${key}-ref.png`,
    `${key}-dec.png`,
  ]);
  return { width, height, score: Number(/-?[\d.]+/.exec(stdout.replace(/^.*Score:/s, ""))[0]) };
}
function bytesAt(points, target) {
  const p = points
    .toSorted((a, b) => a.bytes - b.bytes)
    .filter((x, i, all) => all.slice(0, i).every((y) => y.score < x.score));
  if (target < p[0].score) return { bytes: p[0].bytes, bound: "at most" };
  if (target > p.at(-1).score) return { bytes: p.at(-1).bytes, bound: "more than" };
  const i = Math.max(
    1,
    p.findIndex((x) => x.score >= target)
  );
  const f = (target - p[i - 1].score) / (p[i].score - p[i - 1].score);
  return {
    bytes: Math.exp(
      Math.log(p[i - 1].bytes) + f * (Math.log(p[i].bytes) - Math.log(p[i - 1].bytes))
    ),
  };
}
const out = [];
for (const photo of photos) {
  const name = photo.id.replace(/\W+/g, "-").replace(/-jpe?g$/, "") + `-${photo.service}.jpg`;
  if (!existsSync(`${pub}/${name}`))
    writeFileSync(`${pub}/${name}`, (await get(photo.original)).body);
  const original = readFileSync(`${pub}/${name}`);
  const meta = await sharp(original).metadata();
  for (const w of widths.filter((x) => x <= meta.width)) {
    try {
      const theirs = await get(photo.at(w));
      const ours = (q) =>
        get(
          `http://127.0.0.1:4100/cache?image=${encodeURIComponent(`http://127.0.0.1:3101/hosted/${name}`)}&width=${w}${q ? `&format=avif&quality=${q}` : ""}`
        );
      const shipped = await ours();
      const [t, s] = await Promise.all([
        score(original, theirs.body),
        score(original, shipped.body),
      ]);
      const points = await Promise.all(
        qualities.map(async (q) => {
          const e = (await ours(q)).body;
          return { q, bytes: e.length, ...(await score(original, e)) };
        })
      );
      const match = bytesAt(points, t.score);
      const row = {
        service: photo.service,
        id: photo.id,
        source: [meta.width, meta.height, meta.format],
        w,
        theirs: { type: theirs.type, bytes: theirs.body.length, ...t },
        shipped: { type: shipped.type, bytes: shipped.body.length, ...s },
        match,
        ratio: match.bytes / theirs.body.length,
        points,
      };
      out.push(row);
      console.log(
        photo.service,
        photo.id,
        w,
        `theirs ${theirs.type} ${t.width}x${t.height} ${theirs.body.length} @${t.score.toFixed(1)}`,
        `ours ${shipped.type} ${shipped.body.length} @${s.score.toFixed(1)}`,
        `same score: ${row.ratio.toFixed(2)}x ${match.bound ?? ""}`
      );
    } catch (e) {
      console.log("ERR", photo.id, w, String(e).slice(0, 200));
    }
  }
  writeFileSync("/w/out/hosted.json", JSON.stringify(out, null, 1));
}
const med = (xs) => xs.toSorted((a, b) => a - b)[xs.length >> 1];
for (const s of new Set(out.map((r) => r.service))) {
  const r = out.filter((x) => x.service === s);
  console.log(
    s,
    r.length,
    "cases; bytes at same score, median",
    med(r.map((x) => x.ratio)).toFixed(2),
    "min",
    Math.min(...r.map((x) => x.ratio)).toFixed(2),
    "max",
    Math.max(...r.map((x) => x.ratio)).toFixed(2),
    "| wins",
    r.filter((x) => x.ratio < 1).length,
    "| shipped bytes ratio",
    med(r.map((x) => x.shipped.bytes / x.theirs.bytes)).toFixed(2),
    "| their score",
    med(r.map((x) => x.theirs.score)).toFixed(1),
    "our shipped score",
    med(r.map((x) => x.shipped.score)).toFixed(1)
  );
}
console.log("DONE");
