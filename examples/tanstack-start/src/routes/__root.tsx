import { ImageCacheProvider } from "@micro-image/react";
import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";

const proxyUrl = import.meta.env.VITE_IMAGE_PROXY_URL ?? "http://localhost:4000/cache";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "micro-image with TanStack Start" },
    ],
  }),
  component: Root,
});

function Root() {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body style={{ margin: 0, fontFamily: "system-ui" }}>
        <ImageCacheProvider cacheProxyUrl={proxyUrl}>
          <main style={{ maxWidth: 960, margin: "0 auto", padding: 16 }}>
            <Outlet />
          </main>
        </ImageCacheProvider>
        <Scripts />
      </body>
    </html>
  );
}
