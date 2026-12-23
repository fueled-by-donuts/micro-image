---
"@micro-image/image": patch
---

Skip re-renders that change nothing. A parent or an `ImageCacheProvider` that re-renders with the
same values no longer rebuilds the URLs of the images below it, even when the options are written
inline, and a lazy image no longer renders again when it loads. The rendered HTML does not change.
