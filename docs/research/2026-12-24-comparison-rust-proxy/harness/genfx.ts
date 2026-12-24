import { writeFileSync, copyFileSync } from "node:fs";
import { photoJpeg, photoPng } from "/repo/apps/cache/benchmark/fixtures.ts";
const d = process.argv[2];
writeFileSync(`${d}/synth.jpg`, await photoJpeg());
writeFileSync(`${d}/synth.png`, await photoPng());
copyFileSync("/repo/apps/docs/public/neom-bA32w6lebJg-unsplash.jpg", `${d}/photo.jpg`);
