import { hydrate, render } from "@solidjs/web";
import { App } from "./app";

const root = document.getElementById("root")!;
// `vite dev` serves the page without the prerendered markup.
if (root.firstElementChild) hydrate(() => <App />, root);
else render(() => <App />, root);
