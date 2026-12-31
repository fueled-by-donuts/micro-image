// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { resetBrowser } from "../test-helpers";
import docsLayout from "./docs";

const router = vi.hoisted(() => ({ asPath: "/" }));
vi.mock("next/router", () => ({ useRouter: () => router }));
// Next.js moves its children to the page's own <head>
vi.mock("next/head", () => ({ default: ({ children }: React.PropsWithChildren) => children }));
// Next.js replaces the call while it builds
vi.mock("next/font/local", () => ({ default: () => ({ variable: "" }) }));

afterEach(resetBrowser);

type Options = Parameters<typeof docsLayout>[0];

function renderAt(path: string, options: Partial<Options> = {}) {
  router.asPath = path;
  const layout = docsLayout({ title: "Usage", description: "How to use it", ...options });
  render(layout(<h1>Usage</h1>));
}

const linksIn = (name: string) =>
  within(screen.getByRole("navigation", { name }))
    .getAllByRole("link")
    .map((link) => link.getAttribute("href"));

describe("the layout of a docs page", () => {
  it("marks the page in every menu that has it", () => {
    renderAt("/how-it-works?from=home#sizes");

    const marked = screen
      .getAllByRole("link", { hidden: true })
      .filter((link) => link.getAttribute("aria-current") === "page")
      .map((link) => link.getAttribute("href"));

    expect(marked.length).toBeGreaterThan(1);
    expect(new Set(marked)).toEqual(new Set(["/how-it-works"]));
  });

  it("links to the page before it and the page after it", () => {
    renderAt("/usage");
    expect(linksIn("Previous and next page")).toEqual(["/install", "/how-it-works"]);

    cleanup();
    renderAt("/motivation");
    expect(linksIn("Previous and next page")).toEqual(["/roadmap"]);
  });

  it("tells search engines its one address, and none for a page that is not there", () => {
    const canonical = () => document.querySelector("link[rel=canonical]")?.getAttribute("href");
    renderAt("/vs/unpic?from=search#live");
    expect(canonical()).toBe("https://docs.example.com/vs/unpic");

    cleanup();
    renderAt("/404");
    expect(canonical()).toBeUndefined();
  });

  it("closes the phone menu on a jump inside the page", () => {
    renderAt("/comparison", { sections: { cpu: "Proxy CPU" }, wide: true });
    const menu = document.getElementById("site-menu")!;
    menu.hidePopover = vi.fn<() => void>();

    fireEvent.click(within(menu).getByText("Proxy CPU"));

    expect(menu.hidePopover).toHaveBeenCalledOnce();
  });

  it("lists the page's sections, in the sidebar when its figures need the room", () => {
    const sections = { sizes: "Sizes", formats: "Formats" };
    renderAt("/usage", { sections });
    expect(linksIn("On this page")).toEqual(["#sizes", "#formats"]);

    cleanup();
    renderAt("/usage", { sections, wide: true });
    expect(screen.queryByRole("navigation", { name: "On this page" })).toBeNull();
    const [, sidebar] = screen.getAllByRole("navigation", { name: "All pages", hidden: true });
    const rows = Array.from(sidebar.querySelectorAll("[data-on-this-page] a"));
    expect(rows.map((link) => link.getAttribute("href"))).toEqual(["#sizes", "#formats"]);
  });
});
