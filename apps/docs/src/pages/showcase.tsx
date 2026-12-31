import Image, { ImageCacheProvider } from "@micro-image/image";
import { imgproxy } from "@micro-image/image/providers";
import type { PageWithLayout } from "./_app";
import Compare from "../components/compare.component";
import { A, Code, H2, P, PageHeader } from "../components/prose.component";
import { photo } from "../figures/ladder";
import docsLayout from "../layouts/docs";

/** All on picsum.photos: the proxy refuses any site missing from its `ALLOWED_IMAGE_ORIGINS`. */
const photos = [
  { alt: "A pug wrapped in a blanket", src: "https://picsum.photos/id/1025/2400/1600" },
  { alt: "A jellyfish in dark water", src: "https://picsum.photos/id/1069/2400/1600" },
  { alt: "Strawberries", src: "https://picsum.photos/id/1080/2400/1600" },
  { alt: "A walrus on the shore", src: "https://picsum.photos/id/1084/2400/1600" },
];

/** Two columns from 640px up, in a page that stops growing at 960px. */
const columnSizes = "auto, (min-width: 640px) 50vw, 100vw";

const gif = `${process.env.NEXT_PUBLIC_DOCS_URL}/sniffa.gif`;
const imgproxyUrl = process.env.NEXT_PUBLIC_IMGPROXY_URL;

const Showcase: PageWithLayout = () => (
  <>
    <PageHeader title="Showcase">
      <p>
        These images come from the live micro-image proxy, resized for your screen. The bar under
        each one compares your download, in orange, with the original file.
      </p>
    </PageHeader>

    <Compare originalSrc={photo.src}>
      <Image
        src={photo.src}
        width={2}
        height={1}
        alt="Sandstone towers in a desert at sunset"
        objectFit="cover"
        loading="eager"
        sizes="(min-width: 1312px) 960px, (min-width: 1024px) calc(100vw - 336px), 100vw"
      />
    </Compare>

    <div className="mt-6 grid gap-6 sm:grid-cols-2">
      {photos.map(({ src, alt }) => (
        <Compare key={src} originalSrc={src}>
          <Image src={src} width={3} height={2} alt={alt} objectFit="cover" sizes={columnSizes} />
        </Compare>
      ))}
    </div>

    <H2 id="animation">Animated GIF</H2>
    <P>The proxy doesn't resize animated GIFs yet, so this one downloads at its original size.</P>
    <div className="max-w-sm">
      <Compare originalSrc={gif}>
        <Image src={gif} width={1} height={1} alt="A dog sniffing the camera" objectFit="contain" />
      </Compare>
    </div>

    <H2 id="imgproxy">Through imgproxy</H2>
    {imgproxyUrl ? (
      <>
        <P>
          This image uses the same component with an imgproxy server. The setup is in{" "}
          <A href="/providers">ipx and imgproxy</A>.
        </P>
        <div className="max-w-xl">
          <ImageCacheProvider provider={imgproxy} cacheProxyUrl={imgproxyUrl}>
            <Compare originalSrc="https://picsum.photos/id/66/1500/900">
              <Image
                src="https://picsum.photos/id/66/1500/900"
                width={5}
                height={3}
                alt=""
                objectFit="cover"
              />
            </Compare>
          </ImageCacheProvider>
        </div>
      </>
    ) : (
      <P>
        Set <Code>NEXT_PUBLIC_IMGPROXY_URL</Code> to an imgproxy server to see this example.
      </P>
    )}
  </>
);

Showcase.getLayout = docsLayout({
  title: "AVIF and WebP Examples From the Live Proxy",
  description:
    "Photos served by the live micro-image proxy, each with its size and its original's.",
  wide: true,
});

export default Showcase;
