---
"@micro-image/image": patch
"@micro-image/next": patch
"@micro-image/astro": patch
"@micro-image/react": patch
"@micro-image/vue": patch
"@micro-image/svelte": patch
"@micro-image/solid": patch
"@micro-image/preact": patch
---

Wide photos are sharp on 2x screens. When micro-image knows that a photo is wider than 1900px, from the build plugin or from asking the proxy, its `srcset` now also offers 2000 to 3600px every 200px, and 3840px, never wider than the photo. Before, it stopped at 1900px and the browser enlarged that file. Images whose real size is unknown still stop at 1900px.
