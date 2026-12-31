export { Fragment as Wrap } from "react";
import { Image } from "@unpic/react";
import { heroSizes, heroWidth, tall, thumbSizes, thumbWidth } from "../../../scene.mjs";

const ipx = { fallback: "ipx", options: { ipx: { baseURL: `${import.meta.env.BASE_URL}_ipx` } } };
export const Hero = () => (
  <Image
    {...ipx}
    src="/photo-0.jpg"
    alt="Sandstone towers"
    layout="constrained"
    width={heroWidth}
    height={tall(heroWidth)}
    sizes={heroSizes}
    priority
  />
);
export const Thumb = ({ index }) => (
  <Image
    {...ipx}
    src={`/photo-${index}.jpg`}
    alt="Sandstone towers"
    layout="constrained"
    width={thumbWidth}
    height={tall(thumbWidth)}
    sizes={thumbSizes}
  />
);
