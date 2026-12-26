// The ambient types for `?micro` have no import to come through.
// oxlint-disable-next-line typescript/triple-slash-reference
/// <reference path="../client.d.ts" />
export { default as Image } from "./Image.astro";
export type { ImageProps, MicroImage } from "../dist/markup.mjs";
