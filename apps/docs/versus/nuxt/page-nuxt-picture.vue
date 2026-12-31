<script setup>
import { css, text, title } from "../../scene.mjs";

useHead({ title: "A page with four photos", htmlAttrs: { lang: "en" }, style: [css] });
</script>

<template>
  <main>
    <h1>{{ title }}</h1>
    <p>{{ text }}</p>
    <div class="hero">
      <NuxtPicture
        src="/photo-0.jpg"
        alt="Sandstone towers"
        sizes="sm:100vw md:768px"
        loading="eager"
        format="avif,webp"
        :img-attrs="{ fetchpriority: 'high' }"
      />
    </div>
    <div class="row">
      <div v-for="index in 3" :key="index" class="thumb">
        <NuxtPicture
          :src="`/photo-${index}.jpg`"
          alt="Sandstone towers"
          sizes="sm:33vw md:246px"
          format="avif,webp"
          loading="lazy"
        />
      </div>
    </div>
  </main>
</template>
