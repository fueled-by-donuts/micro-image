/** The recorded numbers of the vs pages. apps/docs/versus/README.md says how to make them again. */
import chromium from "../../versus/results/chromium.json";
import firefox from "../../versus/results/firefox.json";
import proxies from "../../versus/results/proxies.json";
import quality from "../../versus/results/quality.json";
import webkit from "../../versus/results/webkit.json";

export { proxies };
export const browsers = { Chromium: chromium, Firefox: firefox, WebKit: webkit } as const;
export type BrowserName = keyof typeof browsers;
export type ScreenName = keyof typeof chromium.screens;
/** A recorded page, named after the tool that made it. */
export type Recording = keyof typeof chromium.screens.Laptop;

export const screenNames = Object.keys(chromium.screens) as ScreenName[];
export const browserNames = Object.keys(browsers) as BrowserName[];

export const resultOf = (
  recording: Recording,
  screen: ScreenName = "Laptop",
  browser: BrowserName = "Chromium"
) => browsers[browser].screens[screen][recording];

/** The large photo's width and its SSIMULACRA2 score, as Chromium downloads it. */
export const qualityOf = (recording: Recording, screen: ScreenName = "Laptop") =>
  quality[resultOf(recording, screen).file as keyof typeof quality];

/** The same numbers as the prose of a page words them. */
export function wordsOf(recording: Recording) {
  const ms = (screen?: ScreenName, browser?: BrowserName) =>
    `${resultOf(recording, screen, browser).ms} ms`;
  const kb = (screen?: ScreenName) => `${Math.round(resultOf(recording, screen).heroKb)} KB`;
  const all = (screen?: ScreenName) => `${Math.round(resultOf(recording, screen).photosKb)} KB`;
  const score = (screen?: ScreenName) => qualityOf(recording, screen).score.toFixed(1);
  const width = (screen?: ScreenName) => `${qualityOf(recording, screen).width}px`;
  const js = `${Math.round(resultOf(recording).jsKb)} KB`;
  return { ms, kb, all, score, width, js };
}

/** A tool as a page names it, and the page that was recorded with it. */
export interface Tool {
  name: string;
  recording: Recording;
}
