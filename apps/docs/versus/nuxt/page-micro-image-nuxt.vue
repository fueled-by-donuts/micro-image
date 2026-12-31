<script setup>
import Image, { ImageCacheProvider } from "@micro-image/vue";
import { css, heroSizes, text, thumbSizes, title } from "../../scene.mjs";

useHead({ title: "A page with four photos", htmlAttrs: { lang: "en" }, style: [css] });
</script>

<template>
  <ImageCacheProvider cache-proxy-url="/versus-live/micro-image-nuxt/cache">
    <main>
      <h1>{{ title }}</h1>
      <p>{{ text }}</p>
      <div class="hero">
        <Image
          src="../photos/photo-0.jpg"
          alt="Sandstone towers"
          loading="eager"
          :sizes="heroSizes"
        />
      </div>
      <div class="row">
        <div class="thumb">
          <Image src="../photos/photo-1.jpg" alt="Sandstone towers" :sizes="thumbSizes" />
        </div>
        <div class="thumb">
          <Image src="../photos/photo-2.jpg" alt="Sandstone towers" :sizes="thumbSizes" />
        </div>
        <div class="thumb">
          <Image src="../photos/photo-3.jpg" alt="Sandstone towers" :sizes="thumbSizes" />
        </div>
      </div>
    </main>
  </ImageCacheProvider>
</template>
