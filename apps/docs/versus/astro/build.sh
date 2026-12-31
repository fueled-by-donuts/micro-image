#!/bin/bash
set -e
cd "$(dirname "$0")"
for variant in astro-image astro-picture micro-image-astro; do
  cp "page-$variant.astro" src/pages/index.astro
  VARIANT=$variant npx astro build
done
