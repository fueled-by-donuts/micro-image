import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import NextImage from "next/image";
import MicroImage, { ImageCacheProvider } from "@micro-image/image";
import { Image as UnpicImage } from "@unpic/react/nextjs";
import { photo } from "../figures/ladder";
import { addRun, type Component } from "./model";

interface Slot {
  box: string;
  sizes: string;
  /** The widest the box gets, for @unpic/react. Unset when it is as wide as the window. */
  maxWidth?: number;
}

const header: Slot = { box: "header", sizes: "100vw" };
const article: Slot = {
  box: "article",
  sizes: "(min-width: 800px) 768px, calc(100vw - 32px)",
  maxWidth: 768,
};
const cell: Slot = {
  box: "cell",
  sizes: "(min-width: 800px) 616px, calc(50vw - 24px)",
  maxWidth: 616,
};
const thumbnail: Slot = {
  box: "thumbnail",
  sizes: "(min-width: 800px) 200px, calc(33.4vw - 10px)",
  maxWidth: 200,
};

const slots = [header, article, ...Array(4).fill(cell), ...Array(6).fill(thumbnail)] as Slot[];

/** On this site's own server, as next/image wants it. */
const path = new URL(photo.src, "http://localhost").pathname;
const { width, height } = photo;

/** The photo, the way each component's own documentation has you write it. */
function Photo({ component, slot }: { component: Component; slot: Slot }) {
  const { sizes, maxWidth } = slot;
  if (component === "micro-image") {
    return (
      <ImageCacheProvider
        provider="micro-image"
        cacheProxyUrl={process.env.NEXT_PUBLIC_IMAGE_PROXY_URL ?? ""}
      >
        <MicroImage
          src={photo.src}
          width={width}
          height={height}
          alt=""
          loading="eager"
          sizes={sizes}
        />
      </ImageCacheProvider>
    );
  }
  if (component === "next/image") {
    return (
      <NextImage src={path} width={width} height={height} alt="" loading="eager" sizes={sizes} />
    );
  }
  return maxWidth === undefined ? (
    <UnpicImage src={path} alt="" priority layout="fullWidth" aspectRatio={width / height} />
  ) : (
    <UnpicImage
      src={path}
      alt=""
      priority
      layout="constrained"
      width={maxWidth}
      height={Math.round((maxWidth * height) / width)}
    />
  );
}

const css = `
*{box-sizing:border-box}
body{margin:0}
img{display:block;width:100%!important;height:auto!important;max-width:none!important}
main{display:grid;grid-template-columns:repeat(12,1fr);gap:16px;padding-bottom:16px}
main>div{overflow:hidden}
.header{grid-column:1/-1;height:420px}
.article{grid-column:1/-1;width:768px;height:420px;margin:0 auto}
.cell{grid-column:span 6;height:300px}
.thumbnail{grid-column:span 2;height:140px}
.cell:nth-child(odd),.thumbnail:nth-child(6n+1){margin-left:16px}
.cell:nth-child(even),.thumbnail:nth-child(6n){margin-right:16px}
@media(max-width:799px){
main{grid-template-columns:repeat(6,1fr)}
.header,.article{height:230px}
.article{width:calc(100vw - 32px)}
.cell{grid-column:span 3;height:128px}
.thumbnail{height:78px}
.thumbnail:nth-child(3n+1){margin-left:16px}
.thumbnail:nth-child(3n){margin-right:16px}
}`;

/** The whole page as HTML. It has no JavaScript, so the browser's own loader does the work. */
export function renderLivePage(component: Component, run: string): string {
  const photos = slots.map((slot, index) =>
    addRun(
      renderToStaticMarkup(
        <div className={slot.box}>
          <Photo component={component} slot={slot} />
        </div>
        // React puts a preload for every photo here, which is not the component's work
      ).replace(/<link rel="preload"[^>]*>/g, ""),
      // without a number of its own, a photo shown twice would be downloaded once
      `${run}-${index}`
    )
  );
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${component}</title><style>${css}</style></head><body><main>${photos.join("")}</main></body></html>`;
}
