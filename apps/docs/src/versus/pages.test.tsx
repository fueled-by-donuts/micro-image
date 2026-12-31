// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nav } from "../layouts/nav";
import { resetBrowser, stubBrowser } from "../test-helpers";

vi.mock("next/router", () => ({ useRouter: () => ({ asPath: "/" }) }));
// Next.js replaces the call while it builds
vi.mock("next/font/local", () => ({ default: () => ({ variable: "" }) }));

const pages = import.meta.glob<{ default: React.ComponentType }>("../pages/vs/*.tsx");
const { links } = nav.find(({ title }) => title === "Compare")!;

beforeEach(() => stubBrowser());
afterEach(resetBrowser);

describe("a page that compares micro-image with another tool", () => {
  it.each(links)(
    "has a recorded number everywhere it names one: $label",
    async ({ href, label }) => {
      const { default: Page } = await pages[`../pages${href}.tsx`]();
      render(<Page />);

      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(`micro-image ${label}`);
      expect(document.body.textContent).not.toMatch(/NaN|undefined|Infinity|\[object/);
      expect(document.querySelectorAll("table").length).toBeGreaterThanOrEqual(3);
    }
  );
});
