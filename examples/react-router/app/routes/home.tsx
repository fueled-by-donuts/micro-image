import Image from "@micro-image/react";
import { Link } from "react-router";
import portrait from "../images/portrait.jpg?micro";

export const meta = () => [{ title: "micro-image with React Router" }];

export default function Home() {
  return (
    <>
      <h1>micro-image with React Router</h1>
      <p>
        <Link to="/portrait">Another page with an image</Link>
      </p>

      <h2>A relative src, above the fold</h2>
      <Image
        src="../images/hero.jpg"
        alt="Sandstone towers in a desert at sunset"
        loading="eager"
        objectFit="cover"
      />

      <h2>In a narrower column</h2>
      <div style={{ maxWidth: 480 }}>
        <Image src="../images/hero.jpg" alt="The same towers, half as wide" objectFit="cover" />
      </div>

      <h2>An explicit ?micro import</h2>
      <div style={{ maxWidth: 320 }}>
        <Image _micro={portrait} alt="A tall crop of the same desert" objectFit="cover" />
      </div>
    </>
  );
}
