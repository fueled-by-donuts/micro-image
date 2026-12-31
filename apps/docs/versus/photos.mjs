/** Writes the page's four photos: the site's own, and three pieces of it at half its width. */
import { copyFileSync } from "node:fs";
import sharp from "sharp";

const photos = `${import.meta.dirname}/../photos`;
const source = `${photos}/../photo.jpg`;
copyFileSync(source, `${photos}/photo-0.jpg`);
const corners = [
  [0, 1974],
  [2636, 1974],
  [1318, 900],
];
for (const [index, [left, top]] of corners.entries()) {
  await sharp(source)
    .extract({ left, top, width: 2636, height: 1974 })
    .jpeg({ quality: 90 })
    .toFile(`${photos}/photo-${index + 1}.jpg`);
}
// the ordinary photo of the image server benchmark
await sharp(source).resize({ width: 1600 }).jpeg({ quality: 85 }).toFile(`${photos}/small.jpg`);
