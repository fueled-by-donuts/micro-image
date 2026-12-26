import { ImageCacheProvider } from "@micro-image/next";
import type { ReactNode } from "react";

export const metadata = { title: "micro-image with Next.js" };

const proxyUrl = process.env.NEXT_PUBLIC_IMAGE_PROXY_URL ?? "http://localhost:4000/cache";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui" }}>
        <ImageCacheProvider cacheProxyUrl={proxyUrl}>
          <main style={{ maxWidth: 960, margin: "0 auto", padding: 16 }}>{children}</main>
        </ImageCacheProvider>
      </body>
    </html>
  );
}
