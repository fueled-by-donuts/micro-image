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

`<Image>` takes a class: `className` in React and Next.js, `class` in Astro, Svelte and Solid, and either in Preact. It goes on the outer element, as it already did in Vue, and works with Astro's scoped styles. It can't change `position`, `width`, `height` or `padding-bottom` there, because inline styles set them to keep the photo's space. Without a class, the HTML is the same as before.
