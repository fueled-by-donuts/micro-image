---
"@micro-image/next": patch
"@micro-image/astro": patch
---

An image whose URL is only known at runtime no longer needs `width` and `height` when a server renders it. The server asks the proxy for them, so the HTML has the right box, `srcset` and `sizes`.

In Astro, leave them out:

```astro
<Image src={user.photoUrl} alt="…" />
```

In Next.js, use the new server component, and tell the plugin where the proxy is:

```tsx
import Image from "@micro-image/next/server";

<Image src={user.photoUrl} alt="…" />;
```

```ts
export default withMicroImage({}, { origin, cacheProxyUrl: "https://images.example.com/cache" });
```

This needs a micro-image proxy that answers `?meta`, so update the proxy first. It sizes JPEG, PNG, WebP and GIF, and any other photo gets a 4:3 box. With ipx or imgproxy, and in client components, `width` and `height` stay required.
