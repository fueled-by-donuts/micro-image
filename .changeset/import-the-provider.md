---
"@micro-image/image": patch
"@micro-image/next": patch
"@micro-image/astro": patch
---

**Breaking:** `provider` takes a function you import, not a name. Providers you don't import stay out
of your bundle. The exception is Turbopack in Next.js 16.2 and 16.3, where importing one ships all three.

In React and Next.js, with `@micro-image/next/providers` if you use `@micro-image/next`:

```tsx
// before
import { ImageCacheProvider } from "@micro-image/image";

<ImageCacheProvider provider="ipx" cacheProxyUrl="https://ipx.example.com">

// after
import { ImageCacheProvider } from "@micro-image/image";
import { ipx } from "@micro-image/image/providers";

<ImageCacheProvider provider={ipx} cacheProxyUrl="https://ipx.example.com">
```

In Astro:

```js
// before
microImage({ provider: "ipx", cacheProxyUrl: "https://ipx.example.com" });

// after
import { ipx } from "@micro-image/astro/providers";

microImage({ provider: ipx, cacheProxyUrl: "https://ipx.example.com" });
```

`"ipx"` becomes `ipx`, `"imgproxy"` becomes `imgproxy`, and `"micro-image"` becomes `microImage`. If you
pass no `provider`, nothing changes: you still get micro-image. A name now throws an error that says
what to import.
