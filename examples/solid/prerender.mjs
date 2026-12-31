// Puts the rendered page into dist/index.html, so the images are in the HTML the
// browser gets and start before any JavaScript runs.
import { readFileSync, writeFileSync } from "node:fs";
import { hydrationScript, render } from "./dist-server/server.js";

const html = readFileSync("dist/index.html", "utf8");
writeFileSync(
  "dist/index.html",
  html.replace("<!--hydration-->", () => hydrationScript()).replace("<!--app-->", () => render())
);
