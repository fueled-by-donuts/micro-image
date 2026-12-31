import { fileURLToPath } from "node:url";
import solid from "@solidjs/vite-plugin";
import { createServer } from "vite";
import type { TestProject } from "vitest/node";
import type { PageName } from "./test-pages";

declare module "vitest" {
  export interface ProvidedContext {
    serverHtml: Record<PageName, string>;
  }
}

/** Renders `test-pages.tsx` with Solid's server build, which cannot share a process with jsdom. */
export default async function setup(project: TestProject) {
  const server = await createServer({
    root: fileURLToPath(new URL("..", import.meta.url)),
    configFile: false,
    logLevel: "error",
    plugins: [solid({ ssr: true })],
    server: { middlewareMode: true, ws: false },
  });
  try {
    const { pages } = await server.ssrLoadModule("/src/test-pages.tsx");
    const { renderToString } = await server.ssrLoadModule("@solidjs/web");
    const html = Object.entries(pages).map(([name, page]) => [name, renderToString(page)]);
    project.provide("serverHtml", Object.fromEntries(html));
  } finally {
    await server.close();
  }
}
