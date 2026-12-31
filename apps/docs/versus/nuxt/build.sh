#!/bin/bash
set -e
cd "$(dirname "$0")"
for variant in nuxt-img nuxt-picture micro-image-nuxt; do
  mkdir -p app && cp "page-$variant.vue" app/app.vue
  VARIANT=$variant npx nuxt build
done
