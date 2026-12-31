---
"@micro-image/next": patch
---

Keep a `/** @jsxImportSource … */` comment first in a file whose `<Image src="./file.jpg">` the build rewrites. The import that the build added above the comment made compilers ignore it.
