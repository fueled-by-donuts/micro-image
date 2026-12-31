<script lang="ts">
  import { ImageCacheProvider } from "@micro-image/svelte";

  const { children } = $props();
  const proxyUrl = import.meta.env.VITE_IMAGE_PROXY_URL ?? "http://localhost:4000/cache";
</script>

<ImageCacheProvider cacheProxyUrl={proxyUrl}>
  {@render children()}
</ImageCacheProvider>
