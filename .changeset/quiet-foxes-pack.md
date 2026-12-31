---
"@micro-image/vue": patch
"@micro-image/react": patch
"@micro-image/svelte": patch
"@micro-image/solid": patch
"@micro-image/preact": patch
"@micro-image/astro": patch
---

A Nuxt page no longer downloads the original of every photo on it. Nuxt prefetched the file that only the proxy needs, after the page had loaded. Vite's client manifest no longer lists an original under a script that only reads it through micro-image.
