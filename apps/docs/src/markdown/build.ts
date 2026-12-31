import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
// @ts-expect-error jsdom ships no types
import { JSDOM } from "jsdom";
import { nav } from "../layouts/nav";
import { markdownPath } from "./convert";
import { llmsText, pageMarkdown } from "./files";

// Runs after `next build`. It reads the pages Next.js made, so the Markdown can't say
// anything the site doesn't.
const file = (path: string) => fileURLToPath(new URL(`../../${path}`, import.meta.url));

const pages = new Map(
  nav
    .flatMap(({ links }) => links)
    .map(({ href }) => {
      const html = readFileSync(file(`.next/server/pages${href === "/" ? "/index" : href}.html`));
      return [href, new JSDOM(html).window.document as Document];
    })
);

function write(path: string, text: string) {
  mkdirSync(dirname(file(`public${path}`)), { recursive: true });
  writeFileSync(file(`public${path}`), text);
}

for (const href of pages.keys()) write(markdownPath(href), pageMarkdown(pages, href));
write("/llms.txt", llmsText(pages));
console.log(`Wrote llms.txt and the Markdown of ${pages.size} pages to public/`);
