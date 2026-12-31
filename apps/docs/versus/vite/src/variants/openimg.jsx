import { Img, OpenImgContextProvider } from "openimg/react";
import { photo, smallPhoto } from "../../../scene.mjs";

export const Wrap = ({ children }) => (
  <OpenImgContextProvider optimizerEndpoint={`${import.meta.env.BASE_URL}img`}>
    {children}
  </OpenImgContextProvider>
);
// openimg writes `sizes` itself, from its breakpoints. A `sizes` prop reaches the <img> only,
// and the browser reads the one on <source>.
export const Hero = () => <Img src="/photo-0.jpg" {...photo} alt="Sandstone towers" isAboveFold />;
export const Thumb = ({ index }) => (
  <Img src={`/photo-${index}.jpg`} {...smallPhoto} alt="Sandstone towers" />
);
