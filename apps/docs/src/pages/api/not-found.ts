import type { NextApiRequest, NextApiResponse } from "next";
import { nav, siteUrl } from "../../layouts/nav";
import { markdownPath } from "../../markdown/convert";

const pairs = (text: string) => {
  const letters = text.toLowerCase().replace(/[^a-z]/g, "");
  return new Set(Array.from(letters.slice(1), (letter, index) => letters[index] + letter));
};

/** How much of two texts is the same, from 0 to 1, by the pairs of letters they share. */
function likeness(a: string, b: string) {
  const [left, right] = [pairs(a), pairs(b)];
  const shared = left.intersection(right).size;
  return shared && (2 * shared) / (left.size + right.size);
}

/** The 404 of an agent that asked for Markdown: next.config.js sends it here. */
export default function handler(request: NextApiRequest, response: NextApiResponse) {
  const { pathname } = new URL(request.url ?? "/", "http://n");
  const asked = pathname.replace(/\.md$/, "");
  const closest = nav
    .flatMap(({ links }) => links)
    .map((link) => ({ ...link, score: likeness(asked, link.href + link.label) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
  const lines = closest.map(({ href, label }) => `- [${label}](${siteUrl(markdownPath(href))})`);
  response
    .status(404)
    .setHeader("Content-Type", "text/markdown; charset=utf-8")
    .setHeader("Vary", "Accept")
    .send(
      `# Page Not Found\n\nThere is no page at ${pathname}. To set up micro-image, read ${siteUrl("/install.md")}. Every page is in ${siteUrl("/llms.txt")}.\n\nThe pages with the closest names:\n\n${lines.join("\n")}\n`
    );
}
