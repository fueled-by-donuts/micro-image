// @vitest-environment jsdom

import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { documentScript } from "./document-script";

/** Where each heading is, from the top of a window 768px tall. */
const tops: Record<string, number> = { proxy: 100, component: 500, local: 700 };

const query = (selector: string) => document.querySelector<HTMLElement>(selector)!;

beforeAll(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  // the script runs in <head>, before there is a body
  new Function(documentScript)();
  document.body.innerHTML = `
    <div data-code><button data-copy>Copy</button><code>npm install</code></div>
    <nav data-on-this-page>${Object.keys(tops).map((id) => `<a href="#${id}">${id}</a>`)}</nav>
    ${Object.keys(tops).map((id) => `<h2 id="${id}"></h2>`)}`;
  for (const id of Object.keys(tops)) {
    query(`#${id}`).getBoundingClientRect = () => ({ top: tops[id] }) as DOMRect;
  }
  window.dispatchEvent(new Event("load"));
});

describe("a copy button", () => {
  afterEach(() => {
    Reflect.deleteProperty(navigator, "clipboard");
  });

  it("puts the code on the clipboard and says so", async () => {
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });

    query("[data-copy]").click();

    expect(writeText).toHaveBeenCalledWith("npm install");
    await vi.waitFor(() => expect(query("[data-copy]").dataset.copied).toBe(""));
  });

  it("selects the code on a page with no clipboard, such as one on plain HTTP", async () => {
    query("[data-copy]").click();

    await vi.waitFor(() => expect(getSelection()?.toString()).toBe("npm install"));
  });
});

describe("On This Page", () => {
  const marked = () =>
    [...document.querySelectorAll("[aria-current=location]")].map((link) => link.textContent);
  const scrollTo = (next: Record<string, number>) => {
    Object.assign(tops, next);
    window.dispatchEvent(new Event("scroll"));
  };

  it("marks the last section to reach the top third of the window, both ways", () => {
    expect(marked()).toEqual(["proxy"]);

    scrollTo({ proxy: -300, component: 90, local: 300 });
    expect(marked()).toEqual(["component"]);

    scrollTo({ proxy: 100, component: 500, local: 700 });
    expect(marked()).toEqual(["proxy"]);
  });

  it("marks the section a link led to, where the page ends before it can scroll up", async () => {
    location.hash = "#local";

    await vi.waitFor(() => expect(marked()).toEqual(["local"]));
  });
});
