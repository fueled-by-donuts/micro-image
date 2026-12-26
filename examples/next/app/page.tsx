import Image from "@micro-image/next";
import NextImage from "next/image";
import { Counter } from "./counter";
import hero from "./hero.jpg";
import portrait from "./portrait.jpg?micro";

export default function Page() {
  return (
    <>
      <h1>micro-image with Next.js</h1>

      <h2>In a server component</h2>
      <Image src="./hero.jpg" alt="Sandstone towers in a desert at sunset" objectFit="cover" />

      <h2>In a client component</h2>
      <Counter />

      <h2>An explicit ?micro import</h2>
      <div style={{ maxWidth: 320 }}>
        <Image _micro={portrait} alt="A tall crop of the same desert" objectFit="cover" />
      </div>

      <h2>next/image on the same page</h2>
      <NextImage src={hero} alt="The same towers through next/image" width={320} height={240} />
    </>
  );
}
