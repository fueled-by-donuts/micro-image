---
"@micro-image/image": patch
---

Work in React server components, and accept a relative `src` without a size.

The package now starts with `"use client"`. In the Next.js app router, importing it from a server
component used to stop the build with `createContext is not a function`.

`<Image src="./hero.jpg" />` now type-checks without `width` and `height`, because a build plugin
fills them in. If no plugin did, the component throws an error that says what to check. It used to
render an empty box. A URL or an absolute path still needs both.
