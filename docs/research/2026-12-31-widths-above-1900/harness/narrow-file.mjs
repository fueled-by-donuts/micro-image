// What a browser draws when the file is narrower than its srcset label says: the box is 1500px
// wide on a 2x screen, the page offers 3000w and the file is 2000px. Needs playwright-core.
//   PLAYWRIGHT=<path to playwright-core> node harness/narrow-file.mjs
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const playwright = require(process.env.PLAYWRIGHT ?? "playwright-core");
const sharp = require("sharp");

const file = await sharp({ create: { width: 2000, height: 1000, channels: 3, background: "red" } })
  .png()
  .toBuffer();
const image = (label, fit) =>
  `<div style="position:relative;width:1500px;height:750px"><img sizes="1500px" srcset="data:image/png;base64,${file.toString("base64")} ${label}w" style="width:100%;height:100%;object-fit:${fit}"></div>`;

for (const name of ["chromium", "firefox", "webkit"]) {
  const browser = await playwright[name].launch();
  const page = await browser.newPage({
    viewport: { width: 1600, height: 900 },
    deviceScaleFactor: 2,
  });
  for (const [label, fit] of [
    [2000, "none"],
    [3000, "none"],
    [3000, "cover"],
  ]) {
    await page.setContent(image(label, fit));
    await page.waitForFunction(() => document.images[0].complete);
    const shot = await sharp(await page.screenshot())
      .raw()
      .toBuffer({ resolveWithObject: true });
    const row = shot.info.width * 760;
    let red = 0;
    for (let x = 0; x < shot.info.width; x++) {
      const at = (row + x) * shot.info.channels;
      if (shot.data[at] > 200 && shot.data[at + 1] < 60) red++;
    }
    console.log(
      name,
      `${label}w, object-fit ${fit}: the photo is ${red / 2}px wide in a 1500px box`
    );
  }
  await browser.close();
}
