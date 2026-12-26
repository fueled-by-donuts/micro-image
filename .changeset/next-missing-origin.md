---
"@micro-image/next": patch
---

Build without `origin` when no image needs it, and say so when one does.

With Turbopack, `withMicroImage(nextConfig)` used to stop every build with "does not have
serializable options". A site whose images all have full URLs now builds. One with a relative `src`
gets the message that asks for `origin`, as it already did with webpack.
