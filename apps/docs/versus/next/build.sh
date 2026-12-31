#!/bin/bash
set -e
cd "$(dirname "$0")"
for variant in next-image next-image-avif micro-image-next; do
  case $variant in micro-image-next) page=micro-image ;; *) page=next-image ;; esac
  cp "page-$page.jsx" app/page.jsx
  VARIANT=$variant npx next build
done
