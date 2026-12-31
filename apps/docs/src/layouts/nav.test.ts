import { readdirSync } from "node:fs";
import { expect, it } from "vitest";
import { nav } from "./nav";

it("has a link for every page, and a page for every link", () => {
  const linked = nav.flatMap(({ links }) => links).map(({ href }) => href.slice(1) || "index");
  const pages = readdirSync(new URL("../pages", import.meta.url), {
    recursive: true,
    encoding: "utf8",
  })
    .filter((file) => file.endsWith(".tsx"))
    .map((file) => file.replace(".tsx", ""));

  expect(pages.sort()).toEqual(
    [...linked, "404", "_app", "_document", "bench", "sitemap.xml"].sort()
  );
});
