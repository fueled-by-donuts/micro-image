// Cumulative layout shift, with every image held back 800 ms so that it arrives after the text.
//   node shift.mjs <name>=<page url> ...
// CHROMIUM_PATH names a Chromium that is already installed.
import { chromium, firefox, webkit } from "playwright-core";

const pages = process.argv
  .slice(2)
  .map((arg) => [arg.slice(0, arg.indexOf("=")), arg.slice(arg.indexOf("=") + 1)]);

for (const [browserName, type] of Object.entries({ chromium, firefox, webkit })) {
  let browser;
  try {
    browser = await type.launch(
      browserName === "chromium" ? { executablePath: process.env.CHROMIUM_PATH } : {}
    );
  } catch (error) {
    console.log(`${browserName}: not run, ${error.message.split("\n")[0]}`);
    continue;
  }
  console.log(`${browserName} ${browser.version()}`);
  for (const [name, url] of pages) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.route(/image=|photo|dead/, async (route) => {
      // the page's own URL holds the photo's
      if (route.request().resourceType() !== "image") return route.continue();
      await new Promise((done) => setTimeout(done, 800));
      await route.continue();
    });
    await page.addInitScript(() => {
      window.shift = 0;
      // Chromium alone reports shifts. The position of #after is checked everywhere.
      if (PerformanceObserver.supportedEntryTypes.includes("layout-shift")) {
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) window.shift += entry.value;
        }).observe({ type: "layout-shift", buffered: true });
      } else window.shift = null;
      window.tops = new Set();
      const watch = () => {
        const after = document.querySelector("#after");
        if (after) window.tops.add(Math.round(after.getBoundingClientRect().top));
        requestAnimationFrame(watch);
      };
      watch();
    });
    await page.goto(url.replaceAll("RUN", browserName), { waitUntil: "load" });
    await page.waitForTimeout(1500);
    const result = await page.evaluate(() => {
      const img = document.querySelector("img");
      return {
        shift: window.shift,
        tops: [...window.tops],
        drawn: img?.naturalWidth ?? 0,
        file: img && new URL(img.currentSrc || "http://x").searchParams.get("width"),
      };
    });
    console.log(
      `${browserName} ${name}: shift ${result.shift?.toFixed(4) ?? "n/a"}, #after at ${result.tops.join(" then ")} px, image ${result.drawn > 0 ? `drawn, ${result.file}w file` : "not drawn"}`
    );
    await page.close();
  }
  await browser.close();
}
