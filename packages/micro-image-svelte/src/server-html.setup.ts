import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import type { TestProject } from "vitest/node";
import { eagerImage } from "./test-image";

declare module "vitest" {
  export interface ProvidedContext {
    /** What the server sends for `eagerImage`, for a browser test to hydrate. */
    serverHtml: string;
  }
}

/** The browser tests compile components for the browser, so the server's half runs here. */
export default async function setup(project: TestProject) {
  const server = await createServer({
    configFile: fileURLToPath(new URL("../vitest.config.ts", import.meta.url)),
    logLevel: "error",
    // Hot reloading adds markers to the HTML that the browser tests, built without it, reject.
    server: { middlewareMode: true, ws: false, hmr: false },
  });
  try {
    // Through Vite as well, or the page and `render` would each have a Svelte of their own.
    const { render } = await server.ssrLoadModule("svelte/server");
    const { default: Page } = await server.ssrLoadModule("/src/test-page.svelte");
    project.provide("serverHtml", render(Page, { props: eagerImage }).body);
  } finally {
    await server.close();
  }
}
