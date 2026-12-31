// Types `import hero from "./hero.jpg?micro"` for any app that imports this package.
/// <reference path="../client.d.ts" />
import type { ImageCacheProviderProps, ImageProps } from "#markup";
import type { Component } from "svelte";

declare const Image: Component<ImageProps>;
export default Image;
export declare const ImageCacheProvider: Component<ImageCacheProviderProps>;
export type { ImageCacheProviderProps, ImageProps, MicroImage } from "#markup";
