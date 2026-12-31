export { Fragment as Wrap } from "react";
import hero from "../photos/photo-0.jpg?w=400;800;1200;1600;1900&format=avif;webp;jpg&as=picture";
import one from "../photos/photo-1.jpg?w=250;500;750&format=avif;webp;jpg&as=picture";
import two from "../photos/photo-2.jpg?w=250;500;750&format=avif;webp;jpg&as=picture";
import three from "../photos/photo-3.jpg?w=250;500;750&format=avif;webp;jpg&as=picture";
import { heroSizes, thumbSizes } from "../../../scene.mjs";

// the plugin returns the files, and the <picture> is yours to write
const Picture = ({ picture, sizes, alt, ...rest }) => (
  <picture>
    {Object.entries(picture.sources).map(([type, srcSet]) => (
      <source key={type} type={`image/${type}`} srcSet={srcSet} sizes={sizes} />
    ))}
    <img src={picture.img.src} width={picture.img.w} height={picture.img.h} alt={alt} {...rest} />
  </picture>
);
export const Hero = () => (
  <Picture picture={hero} sizes={heroSizes} alt="Sandstone towers" fetchPriority="high" />
);
export const Thumb = ({ index }) => (
  <Picture
    picture={[one, two, three][index - 1]}
    sizes={thumbSizes}
    alt="Sandstone towers"
    loading="lazy"
  />
);
