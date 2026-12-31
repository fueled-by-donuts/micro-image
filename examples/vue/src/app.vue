<script setup lang="ts">
import Image, { ImageCacheProvider } from "@micro-image/vue";
import portrait from "./images/portrait.jpg?micro";

const proxyUrl = import.meta.env.VITE_IMAGE_PROXY_URL ?? "http://localhost:4000/cache";
</script>

<template>
  <ImageCacheProvider :cache-proxy-url="proxyUrl">
    <main>
      <h1>micro-image with Vite and Vue</h1>

      <h2>A relative src, above the fold</h2>
      <Image
        src="./images/hero.jpg"
        alt="Sandstone towers in a desert at sunset"
        object-fit="cover"
        loading="eager"
      />

      <h2>In a narrower column</h2>
      <div style="max-width: 480px">
        <Image src="./images/hero.jpg" alt="The same towers, half as wide" object-fit="cover" />
      </div>

      <h2>An explicit ?micro import</h2>
      <div style="max-width: 320px">
        <Image :_micro="portrait" alt="A tall crop of the same desert" object-fit="cover" />
      </div>
    </main>
  </ImageCacheProvider>
</template>

<style scoped>
main {
  max-width: 960px;
  margin: 0 auto;
  padding: 16px;
}
</style>
