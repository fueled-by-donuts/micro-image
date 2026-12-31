---
"@micro-image/next": patch
"@micro-image/astro": patch
---

Fix two build problems. With a relative `base` or `experimental.renderBuiltUrl` in Vite, an image rendered in the browser now names your `origin`, not the address the page was opened at. A `//` comment on the line before `src` no longer swallows the props after it.
