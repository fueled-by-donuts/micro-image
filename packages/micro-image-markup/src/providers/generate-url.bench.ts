import { test } from "vitest";
import { generateUrl as microImage, urlBuilder as microImageBuilder } from "./micro-image";
import { generateUrl as ipx, urlBuilder as ipxBuilder } from "./ipx";
import { generateUrl as imgproxy, urlBuilder as imgproxyBuilder } from "./imgproxy";
import type { IProviderOptions, UrlForWidth } from "./base";

/**
 * These run once per image, on the server and again on the client.
 *
 * The single-call numbers are not the interesting ones. `generateSrcSet` builds
 * 19 candidate URLs per image from one `urlBuilder`, so the srcset case below is
 * the one that matters.
 */
const SRC = "https://images.example.com/photos/2024/summer/cat-on-a-roof.jpg?v=3";
const BASE = "http://localhost:4000/cache";

const options: IProviderOptions = { url: BASE, src: SRC, width: 800, quality: 75 };

const budget = { time: 300, warmupTime: 50 };

test("generateUrl — single call", async ({ bench }) => {
  await bench.compare(
    bench("micro-image", () => void microImage(options)),
    bench("ipx", () => void ipx(options)),
    bench("imgproxy", () => void imgproxy(options)),
    budget
  );
});

/** Mirrors generateSrcSet in image.component.tsx: 19 widths, 100w to 1900w. */
function srcSet(urlBuilder: (o: IProviderOptions) => UrlForWidth) {
  const urlForWidth = urlBuilder({ url: BASE, src: SRC, quality: 75 });
  return Array.from({ length: 19 }, (_, index) => (index + 1) * 100)
    .map((width) => `${urlForWidth(width)} ${width}w`)
    .join(", ");
}

test("generateSrcSet — 19 candidates, once per image", async ({ bench }) => {
  await bench.compare(
    bench("micro-image", () => void srcSet(microImageBuilder)),
    bench("ipx", () => void srcSet(ipxBuilder)),
    bench("imgproxy", () => void srcSet(imgproxyBuilder)),
    budget
  );
});
