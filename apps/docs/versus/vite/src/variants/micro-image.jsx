import Image, { ImageCacheProvider } from "@micro-image/image";
import { heroSizes, photo, smallPhoto, thumbSizes } from "../../../scene.mjs";

export const Wrap = ({ children }) => (
  <ImageCacheProvider cacheProxyUrl={`${import.meta.env.BASE_URL}cache`}>
    {children}
  </ImageCacheProvider>
);
const src = (index) => `http://127.0.0.1:7100/photo-${index}.jpg`;
export const Hero = () => (
  <Image src={src(0)} {...photo} alt="Sandstone towers" loading="eager" sizes={heroSizes} />
);
export const Thumb = ({ index }) => (
  <Image src={src(index)} {...smallPhoto} alt="Sandstone towers" sizes={thumbSizes} />
);
