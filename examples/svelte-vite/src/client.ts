import { hydrate, mount } from "svelte";
import App from "./app.svelte";

const target = document.getElementById("app")!;
// `vite dev` serves the page without the prerendered markup.
if (target.firstElementChild) hydrate(App, { target });
else mount(App, { target });
