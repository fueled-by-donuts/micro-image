import { createApp, createSSRApp } from "vue";
import App from "./app.vue";

const root = document.getElementById("root")!;
// `vite dev` serves the page without the prerendered markup.
(root.firstElementChild ? createSSRApp : createApp)(App).mount(root);
