// Puts the rendered page into dist/index.html, so the images are in the HTML the
// browser gets and start before any JavaScript runs.
import { readFileSync, writeFileSync } from "node:fs";
import { render } from "./dist-server/server.js";

const html = readFileSync("dist/index.html", "utf8");
const app = await render();
writeFileSync(
  "dist/index.html",
  html.replace("<!--app-->", () => app)
);
