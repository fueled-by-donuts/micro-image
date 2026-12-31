import { ImageCacheProvider } from "@micro-image/solid";
import { Router } from "@solidjs/router";
import { FileRoutes } from "@solidjs/start/router";
import { Suspense } from "solid-js";

const proxyUrl = import.meta.env.VITE_IMAGE_PROXY_URL ?? "http://localhost:4000/cache";

export default function App() {
  return (
    <Router
      root={(props) => (
        <ImageCacheProvider cacheProxyUrl={proxyUrl}>
          <Suspense>{props.children}</Suspense>
        </ImageCacheProvider>
      )}
    >
      <FileRoutes />
    </Router>
  );
}
