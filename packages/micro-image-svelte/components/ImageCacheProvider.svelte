<script lang="ts">
  import { resolveConfig, setConfig, type ImageCacheProviderProps } from "#markup";

  const props: ImageCacheProviderProps = $props();
  const config = $derived(resolveConfig(props));
  setConfig(() => config);
</script>

{@render props.children?.()}
