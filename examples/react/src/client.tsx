import { createRoot, hydrateRoot } from "react-dom/client";
import { App } from "./app";

const root = document.getElementById("root")!;
// `vite dev` serves the page without the prerendered markup.
if (root.firstElementChild) hydrateRoot(root, <App />);
else createRoot(root).render(<App />);
