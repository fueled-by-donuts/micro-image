import Image, { ImageCacheProvider } from "@micro-image/react";
import portrait from "./images/portrait.jpg?micro";

const proxyUrl = import.meta.env.VITE_IMAGE_PROXY_URL ?? "http://localhost:4000/cache";

export function App() {
  return (
    <ImageCacheProvider cacheProxyUrl={proxyUrl}>
      <main style={{ maxWidth: 960, margin: "0 auto", padding: 16 }}>
        <h1>micro-image with Vite and React</h1>

        <h2>A relative src</h2>
        <Image
          src="./images/hero.jpg"
          alt="Sandstone towers in a desert at sunset"
          objectFit="cover"
        />

        <h2>In a narrower column</h2>
        <div style={{ maxWidth: 480 }}>
          <Image src="./images/hero.jpg" alt="The same towers, half as wide" objectFit="cover" />
        </div>

        <h2>An explicit ?micro import</h2>
        <div style={{ maxWidth: 320 }}>
          <Image _micro={portrait} alt="A tall crop of the same desert" objectFit="cover" />
        </div>
      </main>
    </ImageCacheProvider>
  );
}
