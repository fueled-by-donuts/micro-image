#!/bin/bash
# Builds every page and records it. Run inside a node:24-bookworm container, with this folder at
# /versus and the image servers in containers that share its network (README.md).
set -e
cd "$(dirname "$0")"
export NEXT_TELEMETRY_DISABLED=1 ASTRO_TELEMETRY_DISABLED=1
mkdir -p photos
(cd ipx && npm install --no-audit --no-fund --loglevel error)
cp photos.mjs ipx/ && node ipx/photos.mjs
for app in ipx openimg nuxt; do mkdir -p "$app/public" && cp photos/* "$app/public"; done
for app in vite astro next nuxt; do
  mkdir -p "$app/src" && cp -r photos "$app/src/" && cp -r photos "$app/"
done
for app in vite astro next nuxt openimg; do (cd "$app" && npm install --no-audit --no-fund --loglevel error); done
cp scene.mjs next/ # Turbopack reads nothing outside its own folder
# the packages under test: published ones, or tarballs from `npm pack`
(cd vite && npm install --no-save --no-audit --no-fund ${MICRO_IMAGE:-@micro-image/image})
(cd next && npm install --no-save --no-audit --no-fund ${MICRO_IMAGE:-} ${MICRO_NEXT:-@micro-image/next})
(cd astro && npm install --no-save --no-audit --no-fund ${MICRO_IMAGE:-} ${MICRO_ASTRO:-@micro-image/astro})
(cd nuxt && npm install --no-save --no-audit --no-fund ${MICRO_VUE:-@micro-image/vue})
bash vite/build.sh
bash astro/build.sh
bash next/build.sh
bash nuxt/build.sh
trap 'kill $(jobs -p)' EXIT
(cd openimg && exec node server.mjs) &
(cd ipx && export HOST=127.0.0.1 PORT=7103 && exec node node_modules/ipx/dist/cli.mjs serve --dir public) &
port=7110
for variant in next-image next-image-avif micro-image-next; do
  (cd next && export VARIANT=$variant && exec node node_modules/next/dist/bin/next start -H 127.0.0.1 -p $port) &
  port=$((port + 1))
done
port=7113
for variant in nuxt-img nuxt-picture micro-image-nuxt; do
  (export HOST=127.0.0.1 PORT=$port && exec node "nuxt/.output-$variant/server/index.mjs") &
  port=$((port + 1))
done
sleep 6
node record.mjs
