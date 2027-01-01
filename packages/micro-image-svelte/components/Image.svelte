<script lang="ts">
  import {
    boxStyle,
    cssText,
    frameStyle,
    getConfig,
    imageSources,
    imageStyle,
    isInServerHtml,
    observeWidth,
    placeholderStyle,
    resolveImage,
    type ImageProps,
  } from "#markup";
  import { untrack } from "svelte";
  import { on } from "svelte/events";

  const props: ImageProps = $props();
  const id = $props.id();
  const inServerHtml = isInServerHtml(id);
  const config = getConfig();

  const resolved = $derived(resolveImage(props));
  const src = $derived(resolved.src);
  const loading = $derived(props.loading ?? "lazy");

  /**
   * An eager image with no written `sizes` is the one case where nobody knows
   * the slot before layout. In the server's HTML it gets the viewport, so that
   * the browser starts it before any JavaScript runs. An image the browser
   * renders itself has a box to measure by then, and takes the exact width.
   */
  const unsized = $derived(loading === "eager" && props.sizes === undefined);
  const measured = $derived(unsized && !inServerHtml);
  let measuredWidth = $state(0);
  const sources = $derived(imageSources(props, config(), measured ? measuredWidth : undefined));

  let img = $state<HTMLImageElement>();

  // The src that failed or loaded, not a boolean, so that another src starts afresh.
  let failedSrc = $state<string | null>(null);
  let loadedSrc = $state<string | null>(null);
  const placeholder = $derived(
    unsized && loadedSrc !== src ? props._micro?.placeholder : undefined
  );

  // An image in the server's HTML can load or fail before anything listens.
  function readSettled(image: HTMLImageElement) {
    if (!image.srcset || !image.complete) return;
    const settled = src;
    if (image.naturalWidth > 0) loadedSrc = settled;
    // An SVG without a size can report 0 too. Only a broken image refuses to decode.
    else image.decode().catch(() => (failedSrc = settled));
  }

  $effect(() => {
    if (!img) return;
    // Not `onload` and `onerror`: Svelte writes those into the server's HTML as
    // inline scripts, which a content security policy blocks.
    const stopLoad = on(img, "load", () => (loadedSrc = src));
    const stopError = on(img, "error", () => (failedSrc = src));
    const image = img;
    untrack(() => readSettled(image));
    return () => {
      stopLoad();
      stopError();
    };
  });

  $effect(() => {
    if (!measured || !img) return;
    // It only ever rises: the browser has already fetched the wider file.
    return observeWidth(img, (width) => {
      measuredWidth = Math.max(
        untrack(() => measuredWidth),
        width
      );
    });
  });
</script>

<div class={props.class} style={cssText(frameStyle(resolved.width / resolved.height))}>
  <div style={cssText(boxStyle, placeholder && placeholderStyle(placeholder, props.objectFit))}>
    {#if failedSrc !== src}
      <img
        bind:this={img}
        {loading}
        fetchpriority={loading === "eager" ? "high" : undefined}
        sizes={sources.sizes}
        srcset={sources.srcset}
        src={sources.src}
        alt={measured && measuredWidth === 0 ? "" : props.alt || ""}
        style={cssText(imageStyle(props.objectFit))}
      />
    {/if}
  </div>
</div>
