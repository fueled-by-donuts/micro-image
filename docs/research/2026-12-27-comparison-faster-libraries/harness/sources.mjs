// Writes the source images. Run from /repo in the bench container: node sources.mjs /sources
// fixed/ holds the three sources of the "new source for every request" table, kinds/ one image
// of every kind, made from the 5272px photo and a drawn screenshot, 1600px wide.
import { copyFileSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { photoJpeg, photoPng } from "../../../../apps/cache/benchmark/fixtures.ts";

const out = process.argv[2];
const camera = new URL(
  "../../../../apps/docs/public/neom-bA32w6lebJg-unsplash.jpg",
  import.meta.url
).pathname;
mkdirSync(`${out}/fixed`, { recursive: true });
mkdirSync(`${out}/kinds`, { recursive: true });
writeFileSync(`${out}/fixed/synth.jpg`, await photoJpeg());
writeFileSync(`${out}/fixed/synth.png`, await photoPng());
copyFileSync(camera, `${out}/fixed/photo.jpg`);
copyFileSync(camera, `${out}/kinds/camera.jpg`);

const W = 1600;
const H = 1000;
let seed = 7;
const random = (n) => (seed = (seed * 48271) % 2147483647) % n;
const words =
  "Overview Settings Members Billing Usage Deploy Invoice Region Status Active Pending Failed Latency Requests Storage Export Filter Search".split(
    " "
  );
const rows = Array.from({ length: 22 }, (_, i) => {
  const y = 190 + i * 36;
  const cells = [300, 560, 800, 1040, 1300].map((x, c) => {
    const fill = c === 4 ? ["#3fb950", "#d29922", "#f85149"][random(3)] : "#c9d1d9";
    return `<text x="${x}" y="${y}" font-size="15" fill="${fill}">${words[random(words.length)]} ${random(9999)}</text>`;
  });
  return `<rect x="280" y="${y - 22}" width="1290" height="35" fill="${i % 2 ? "#161b22" : "#0d1117"}"/>${cells.join("")}`;
});
const menu = words
  .slice(0, 14)
  .map((w, i) => `<text x="40" y="${120 + i * 44}" font-size="17" fill="#8b949e">${w}</text>`);
const line = Array.from({ length: 60 }, (_, i) => `${900 + i * 11},${60 + random(70)}`);
const screen = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="DejaVu Sans"><rect width="100%" height="100%" fill="#0d1117"/><rect width="250" height="100%" fill="#010409"/>${menu.join("")}<text x="300" y="90" font-size="34" fill="#f0f6fc">Requests by region</text><polyline fill="none" stroke="#58a6ff" stroke-width="3" points="${line.join(" ")}"/>${rows.join("")}</svg>`
);
const fade = Buffer.from(
  `<svg width="${W}" height="1200"><defs><radialGradient id="g"><stop offset=".6" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`
);
const photo = () => sharp(camera).toColourspace("srgb").resize({ width: W });
const ui = () => sharp(screen).flatten({ background: "#0d1117" });
const cutout = () =>
  photo()
    .resize(W, 1200)
    .composite([{ input: fade, blend: "dest-in" }]);
const kinds = {
  "photo.jpg": photo().jpeg({ quality: 85 }),
  "p3.jpg": photo().withIccProfile("p3").jpeg({ quality: 85 }),
  "cmyk.jpg": photo().toColourspace("cmyk").withIccProfile("cmyk").jpeg({ quality: 85 }),
  "photo.png": photo().png(),
  "ui.png": ui().png(),
  "alpha.png": cutout().png(),
  "deep.png": photo().toColourspace("rgb16").png(),
  "photo.webp": photo().webp({ quality: 80 }),
  "alpha.webp": cutout().webp({ quality: 80 }),
  "photo.gif": photo().gif(),
  "ui.gif": ui().gif(),
};
for (const [name, image] of Object.entries(kinds)) await image.toFile(`${out}/kinds/${name}`);
for (const f of readdirSync(`${out}/kinds`)) {
  const m = await sharp(`${out}/kinds/${f}`).metadata();
  console.log(
    f,
    `${m.width}x${m.height}`,
    m.space,
    m.depth,
    `alpha ${m.hasAlpha}`,
    `${statSync(`${out}/kinds/${f}`).size} B`
  );
}
