import Image, { ImageCacheProvider } from "@micro-image/next";
import { heroSizes, text, thumbSizes, title } from "../scene.mjs";

export default function Page() {
  return (
    <ImageCacheProvider cacheProxyUrl="/versus-live/micro-image-next/cache">
      <main>
        <h1>{title}</h1>
        <p>{text}</p>
        <div className="hero">
          <Image
            src="../photos/photo-0.jpg"
            alt="Sandstone towers"
            loading="eager"
            sizes={heroSizes}
          />
        </div>
        <div className="row">
          <div className="thumb">
            <Image src="../photos/photo-1.jpg" alt="Sandstone towers" sizes={thumbSizes} />
          </div>
          <div className="thumb">
            <Image src="../photos/photo-2.jpg" alt="Sandstone towers" sizes={thumbSizes} />
          </div>
          <div className="thumb">
            <Image src="../photos/photo-3.jpg" alt="Sandstone towers" sizes={thumbSizes} />
          </div>
        </div>
      </main>
    </ImageCacheProvider>
  );
}
