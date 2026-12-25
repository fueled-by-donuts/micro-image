import Image, { ImageCacheProvider } from "@micro-image/image";
import React from "react";
import Compare from "../components/compare.component";

/** All on picsum.photos: the proxy refuses any site missing from its `ALLOWED_IMAGE_ORIGINS`. */
const samplePhotos = [
  { name: "Pug", src: "https://picsum.photos/id/1025/2400/1600" },
  { name: "Jellyfish", src: "https://picsum.photos/id/1069/2400/1600" },
  { name: "Strawberries", src: "https://picsum.photos/id/1080/2400/1600" },
  { name: "Walrus", src: "https://picsum.photos/id/1084/2400/1600" },
];

export default function DocsIndex() {
  const [sample, setSample] = React.useState<(typeof samplePhotos)[number]>();
  const [sampleFailed, setSampleFailed] = React.useState(false);

  return (
    <>
      <h1 className="text-2xl font-bold">Showcase</h1>

      <ImageCacheProvider
        provider="micro-image"
        cacheProxyUrl={process.env.NEXT_PUBLIC_IMAGE_PROXY_URL}
      >
        <section className="max-w-[100%]">
          <h2 className="text-lg font-bold">Local image using micro-image proxy (large jpg)</h2>
          <p>
            Using `{process.env.NEXT_PUBLIC_DOCS_URL}/neom-bA32w6lebJg-unsplash.gif`, meaning hosted
            inside Next.js `/public` folder:
          </p>
          <Compare
            originalSrc={`${process.env.NEXT_PUBLIC_DOCS_URL}/neom-bA32w6lebJg-unsplash.jpg`}
          >
            <Image
              src={`${process.env.NEXT_PUBLIC_DOCS_URL}/neom-bA32w6lebJg-unsplash.jpg`}
              width={183}
              height={137}
              alt=""
              objectFit="cover"
              // Above the fold, so it can't wait for layout. The two columns stop
              // growing at 920px. On a phone the captions overflow and widen them.
              loading="eager"
              sizes="(min-width: 920px) 384px, (min-width: 620px) calc(50vw - 71px), 400px"
            />
          </Compare>
        </section>

        <section className="max-w-[100%]">
          <h2 className="text-lg font-bold">
            Local image using micro-image proxy (gif, uncompressed for now)
          </h2>
          <p>
            Using `{process.env.NEXT_PUBLIC_DOCS_URL}/sniffa.gif`, meaning hosted inside Next.js
            `/public` folder:
          </p>
          <Compare originalSrc={`${process.env.NEXT_PUBLIC_DOCS_URL}/sniffa.gif`}>
            <Image
              src={`${process.env.NEXT_PUBLIC_DOCS_URL}/sniffa.gif`}
              width={400}
              height={400}
              alt=""
              objectFit="cover"
            />
          </Compare>
        </section>

        <section className="max-w-[100%]">
          <h2 className="text-lg font-bold">Remote image using micro-image proxy</h2>
          <p>Using `https://picsum.photos/id/66/1500/900`:</p>
          <Compare originalSrc="https://picsum.photos/id/66/1500/900">
            <Image
              src="https://picsum.photos/id/66/2000/1200"
              width={2000}
              height={1200}
              alt=""
              objectFit="cover"
            />
          </Compare>
        </section>

        <section className="max-w-[100%]">
          <h2 className="text-lg font-bold">Try another photo</h2>
          <p>Pick one to compare. Each original is 2400px wide:</p>
          <div className="my-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {samplePhotos.map((photo) => (
              <div key={photo.src} className="relative">
                <Image
                  src={photo.src}
                  width={2400}
                  height={1600}
                  alt=""
                  objectFit="cover"
                  // a browser without `auto` would otherwise fetch the viewport's width
                  sizes="auto, (min-width: 1000px) 186px, 25vw"
                />
                <button
                  type="button"
                  aria-label={photo.name}
                  aria-pressed={photo === sample}
                  onClick={() => {
                    setSample(photo);
                    setSampleFailed(false);
                  }}
                  className="absolute inset-0 cursor-pointer hover:bg-mauve-12/20 dark:hover:bg-mauvedark-12/20 aria-pressed:ring-3 ring-mauve-12 dark:ring-mauvedark-12"
                />
              </div>
            ))}
          </div>

          {sample && !sampleFailed && (
            <div onErrorCapture={() => setSampleFailed(true)}>
              <Compare key={sample.src} originalSrc={sample.src}>
                <Image
                  src={sample.src}
                  width={2400}
                  height={1600}
                  alt={sample.name}
                  objectFit="cover"
                />
              </Compare>
            </div>
          )}

          {sampleFailed && (
            <div role="alert" className="mt-4 bg-reddark-5 text-reddark-11 p-4 rounded-lg">
              That photo did not load. Click it again to retry.
            </div>
          )}
        </section>
      </ImageCacheProvider>

      <section>
        <h2 className="text-lg font-bold">Remote image using imgproxy</h2>
        {process.env.NEXT_PUBLIC_IMGPROXY_URL ? (
          <ImageCacheProvider
            provider="imgproxy"
            cacheProxyUrl={process.env.NEXT_PUBLIC_IMGPROXY_URL}
          >
            <p>Using `https://picsum.photos/id/66/1500/900`:</p>

            <Compare originalSrc="https://picsum.photos/id/66/1500/900">
              <Image
                src="https://picsum.photos/id/66/1500/900"
                width={300}
                height={200}
                alt=""
                objectFit="cover"
              />
            </Compare>
          </ImageCacheProvider>
        ) : (
          <p className="mt-2 bg-mauve-3 dark:bg-mauvedark-3 text-mauve-12 dark:text-mauvedark-12 p-4 rounded-lg">
            Point <code>NEXT_PUBLIC_IMGPROXY_URL</code> at an imgproxy instance to render this
            example. micro-image generates unsigned URLs, so that instance has to run with no{" "}
            <code>IMGPROXY_KEY</code> and no <code>IMGPROXY_SALT</code>. To serve AVIF and WebP, run
            it with <code>IMGPROXY_AUTO_AVIF=true</code>, <code>IMGPROXY_AUTO_WEBP=true</code> and{" "}
            <code>IMGPROXY_FORMAT_QUALITY=avif=50</code>.
          </p>
        )}
      </section>
    </>
  );
}
