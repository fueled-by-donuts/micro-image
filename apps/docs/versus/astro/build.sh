#!/bin/bash
set -e
cd "$(dirname "$0")"
mkdir -p src/pages
for variant in astro-image astro-picture micro-image-astro; do
  cp "page-$variant.astro" src/pages/index.astro
  VARIANT=$variant npx astro build
done
