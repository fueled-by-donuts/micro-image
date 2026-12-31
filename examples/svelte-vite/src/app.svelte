<script lang="ts">
  import Image, { ImageCacheProvider } from "@micro-image/svelte";
  import portrait from "./images/portrait.jpg?micro";

  const proxyUrl = import.meta.env.VITE_IMAGE_PROXY_URL ?? "http://localhost:4000/cache";
</script>

<ImageCacheProvider cacheProxyUrl={proxyUrl}>
  <main style="max-width: 960px; margin: 0 auto; padding: 16px">
    <h1>micro-image with Vite and Svelte</h1>

    <h2>A relative src</h2>
    <Image
      src="./images/hero.jpg"
      alt="Sandstone towers in a desert at sunset"
      objectFit="cover"
    />

    <h2>In a narrower column</h2>
    <div style="max-width: 480px">
      <Image src="./images/hero.jpg" alt="The same towers, half as wide" objectFit="cover" />
    </div>

    <h2>An explicit ?micro import</h2>
    <div style="max-width: 320px">
      <Image _micro={portrait} alt="A tall crop of the same desert" objectFit="cover" />
    </div>
  </main>
</ImageCacheProvider>
