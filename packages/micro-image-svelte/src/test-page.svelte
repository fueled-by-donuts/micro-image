<script lang="ts">
  import Image from "../components/Image.svelte";
  import ImageCacheProvider from "../components/ImageCacheProvider.svelte";
  import type { ImageCacheProviderProps, ImageProps } from "./markup";

  const { provider, image }: { provider: ImageCacheProviderProps; image: ImageProps } = $props();
</script>

<ImageCacheProvider {...provider}>
  <Image {...image} />
</ImageCacheProvider>
