import { generateHydrationScript, renderToString } from "@solidjs/web";
import { App } from "./app";

export const render = () => renderToString(() => <App />);
export const hydrationScript = () => generateHydrationScript();
