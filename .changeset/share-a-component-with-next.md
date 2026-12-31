---
"@micro-image/next": patch
---

Read the images of a component that a Next.js app shares with a Vite app.

With Turbopack, `withMicroImage()` skipped a file that imports `<Image>` from `@micro-image/react`, so a relative `src` failed the build. It worked with webpack.
