import { Img, OpenImgContextProvider } from "openimg/react";
import { tall } from "../../../scene.mjs";

export const Wrap = ({ children }) => (
  <OpenImgContextProvider optimizerEndpoint={`${import.meta.env.BASE_URL}img`}>
    {children}
  </OpenImgContextProvider>
);
/** openimg's widest file is the width it is given, so this asks for two or three times the box. */
const sized = (width) => ({ width, height: tall(width) });
export const Hero = () => (
  <Img src="/photo-0.jpg" {...sized(1536)} alt="Sandstone towers" isAboveFold />
);
export const Thumb = ({ index }) => (
  <Img src={`/photo-${index}.jpg`} {...sized(738)} alt="Sandstone towers" />
);
