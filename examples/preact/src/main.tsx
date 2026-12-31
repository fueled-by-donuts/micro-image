import { hydrate, render } from "preact";
import { App } from "./app";

if (typeof document !== "undefined") {
  const root = document.getElementById("root")!;
  // `vite dev` serves the page without the prerendered markup.
  if (root.firstElementChild) hydrate(<App />, root);
  else render(<App />, root);
}

/** The build calls this and puts the HTML in the page, so the images start before any JavaScript. */
export async function prerender() {
  const { renderToString } = await import("preact-render-to-string");
  return { html: renderToString(<App />) };
}
