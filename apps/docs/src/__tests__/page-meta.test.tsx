// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { nav } from "../layouts/nav";
import type { PageWithLayout } from "../pages/_app";
import { resetBrowser, stubBrowser } from "../test-helpers";

const router = vi.hoisted(() => ({ asPath: "/" }));
vi.mock("next/router", () => ({ useRouter: () => router }));
// Next.js moves its children to the page's own <head>
vi.mock("next/head", () => ({ default: ({ children }: React.PropsWithChildren) => children }));
// Next.js replaces the call while it builds
vi.mock("next/font/local", () => ({ default: () => ({ variable: "" }) }));

const pages = import.meta.glob<{ default: PageWithLayout }>([
  "../pages/*.tsx",
  "../pages/vs/*.tsx",
]);
const links = nav.flatMap((group) => group.links);

const content = (selector: string) => document.querySelector(selector)?.getAttribute("content");

async function metaOf(href: string) {
  const { default: Page } = await pages[`../pages${href === "/" ? "/index" : href}.tsx`]();
  router.asPath = href;
  render(Page.getLayout!(<p />));
  return {
    title: document.querySelector("title")!.textContent!,
    description: content("meta[name=description]")!,
  };
}

beforeEach(() => stubBrowser());
afterEach(resetBrowser);

it.each(links)("fits $href in a search result", async ({ href }) => {
  const { title, description } = await metaOf(href);
  expect(title).toContain("micro-image");
  // longer ones get cut
  expect(title.length).toBeLessThanOrEqual(60);
  expect(description.length).toBeLessThanOrEqual(155);
});

it("gives every page its own title and description", async () => {
  const all = [];
  for (const { href } of links) {
    all.push(await metaOf(href));
    cleanup();
  }
  expect(new Set(all.map(({ title }) => title)).size).toBe(links.length);
  expect(new Set(all.map(({ description }) => description)).size).toBe(links.length);
});

it("gives a shared link a picture at the site's own address", async () => {
  await metaOf("/vs/unpic");
  expect(content("meta[property='og:image']")).toBe("https://docs.example.com/share.png");
  expect(content("meta[name='twitter:card']")).toBe("summary_large_image");
});
