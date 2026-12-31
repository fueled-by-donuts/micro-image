// Draws public/share.png from card.html: node apps/docs/share/make.mjs
// BENCH_CHROMIUM names a Chromium when playwright-core's own is not installed.
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const browser = await chromium.launch({ executablePath: process.env.BENCH_CHROMIUM });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(new URL("card.html", import.meta.url).href);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: fileURLToPath(new URL("../public/share.png", import.meta.url)) });
await browser.close();
