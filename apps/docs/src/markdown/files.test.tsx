// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { nav } from "../layouts/nav";
import Install from "../pages/install";
import { price } from "../price";
import { llmsText, pageMarkdown } from "./files";

vi.mock("next/font/local", () => ({ default: () => ({ variable: "" }) }));

const page = (body: string) =>
  new DOMParser().parseFromString(
    `<meta name="description" content="About it."><main>${body}</main>`,
    "text/html"
  );
const pages = new Map(
  nav.flatMap(({ links }) => links).map(({ href }) => [href, page("<h1>Title</h1><p>Text.</p>")])
);
pages.set("/install", page(renderToStaticMarkup(<Install />)));

it("llms.txt has the price, the proxy's command, a package for each framework, and every page", () => {
  const text = llmsText(pages);
  expect(text).toContain(price);
  expect(text).toMatch(/docker run [^`]+micro-image-cache\n```/);
  expect(text).toContain("- Next.js: `npm install @micro-image/next`");
  expect(text).toContain("- Another React App: `npm install @micro-image/image`");
  for (const href of pages.keys()) {
    expect(text).toContain(`(https://docs.example.com${href === "/" ? "/index" : href}.md): `);
  }
});

it("each page says what micro-image is, what it costs and where to start", () => {
  const text = pageMarkdown(pages, "/usage");
  expect(text).toMatch(/^# Title\n\n> micro-image: About it\. /);
  expect(text).toContain(price);
  expect(text).toContain("https://docs.example.com/install.md");
  expect(text).toContain("https://docs.example.com/llms.txt");
  expect(text).toMatch(/\n\nText\.\n$/);
});
