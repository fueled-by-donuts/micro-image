import {
  computed,
  defineComponent,
  getCurrentInstance,
  h,
  mergeProps,
  onBeforeMount,
  onMounted,
  shallowRef,
  watch,
} from "vue";
import {
  boxStyle,
  defaultSizes,
  frameStyle,
  generateSrcSet,
  imageStyle,
  ladderStep,
  resolveImage,
  viewportSizes,
  type SharedImageProps,
  type SourceProps,
} from "@micro-image/markup";
import { useImageCacheConfig } from "./image-cache-provider";

/**
 * Either the caller writes `src`, `width` and `height`, or the build supplies
 * them: a relative `src` becomes `_micro`, and a `?micro` import is `_micro`.
 */
export type ImageProps = SharedImageProps & SourceProps;

/** The Vue half of the React component in `micro-image-image`, which it has to behave like. */
const Image = defineComponent(
  (props: ImageProps, { attrs }) => {
    const config = useImageCacheConfig();
    // Strings, so that a config whose object is new but whose values are not costs no work.
    const provider = computed(() => config.value.provider);
    const cacheProxyUrl = computed(() => config.value.cacheProxyUrl);
    const resolved = computed(() => resolveImage(props));
    const src = computed(() => resolved.value.src);

    /**
     * Only the build knows the source's real width. A written `width` sets the
     * aspect ratio and is often the display size, so capping at it would serve a
     * blurry image.
     */
    const intrinsicWidth = computed(() => props._micro?.width);

    // One computed per option: callers write `generatorOptions` inline, so the
    // object is new on every render while its values rarely are.
    const generatorOption = <Name extends "format" | "quality" | "blur">(name: Name) =>
      computed(
        () => ({ ...config.value.defaultGeneratorOptions, ...props.generatorOptions })[name]
      );
    const format = generatorOption("format");
    const quality = generatorOption("quality");
    const blur = generatorOption("blur");

    const urlBuilder = (radius: number | undefined) =>
      provider.value({
        url: cacheProxyUrl.value,
        src: src.value,
        format: format.value,
        quality: quality.value,
        blur: radius,
      });
    const srcset = computed(() =>
      generateSrcSet(intrinsicWidth.value, props._micro?.height, urlBuilder(blur.value))
    );
    const fallbackSrc = computed(() => urlBuilder(5)(500));

    const loading = computed(() => props.loading ?? "lazy");

    /**
     * An eager image with no written `sizes` is the one case where nobody knows
     * the slot before layout. In the server's HTML it gets the viewport, so that
     * the browser starts it before any JavaScript runs. An image the browser
     * renders itself has a box to measure by then, and takes the exact width.
     */
    const unsized = computed(() => loading.value === "eager" && props.sizes === undefined);
    const inServerHtml = shallowRef(true);
    const instance = getCurrentInstance()!;
    // Never runs on the server. Before a vnode is mounted, it has an element only when
    // Vue is hydrating it.
    onBeforeMount(() => {
      inServerHtml.value = instance.vnode.el !== null;
    });
    const measured = computed(() => unsized.value && !inServerHtml.value);

    const image = shallowRef<HTMLImageElement | null>(null);

    /**
     * The widest box seen so far, in CSS px rounded up to the ladder step. It
     * only ever rises: a narrower `sizes` never recovers bytes the browser has
     * already fetched, and would only add a fetch.
     */
    const measuredWidth = shallowRef<number | null>(null);
    const raiseTo = (width: number) => {
      // an element that is not laid out yet reports 0
      const boxWidth = Math.ceil(width / ladderStep) * ladderStep;
      if (boxWidth > (measuredWidth.value ?? 0)) measuredWidth.value = boxWidth;
    };

    // `image` changes when a failed element is replaced, and the observer has to follow it.
    watch(
      [measured, image],
      ([isMeasured, element], _, onCleanup) => {
        if (!isMeasured || !element) return;
        if (typeof ResizeObserver === "undefined") {
          // measure once rather than leave the box empty
          raiseTo(element.getBoundingClientRect().width);
          return;
        }
        let frame = 0;
        const observer = new ResizeObserver(([entry]: ResizeObserverEntry[]) => {
          cancelAnimationFrame(frame);
          frame = requestAnimationFrame(() => raiseTo(entry.contentRect.width));
        });
        observer.observe(element);
        onCleanup(() => {
          cancelAnimationFrame(frame);
          observer.disconnect();
        });
      },
      { flush: "post" }
    );

    /**
     * The src that failed, and the one that loaded, rather than booleans. A caller
     * pointing the component at a different image gets a fresh attempt.
     */
    const failedSrc = shallowRef<string | null>(null);
    const loadedSrc = shallowRef<string | null>(null);

    // An image in the server's HTML can load or fail before Vue listens for either.
    onMounted(() => {
      const element = image.value;
      if (!element?.srcset || !element.complete) return;
      const current = src.value;
      if (element.naturalWidth > 0) loadedSrc.value = current;
      // An SVG without a size can report 0 too. Only a broken image refuses to decode.
      else element.decode().catch(() => (failedSrc.value = current));
    });

    /** Comes off once the image has loaded, or it would show through transparent pixels. */
    const placeholderStyle = computed(() => {
      const placeholder = props._micro?.placeholder;
      if (!unsized.value || !placeholder || loadedSrc.value === src.value) return undefined;
      return {
        backgroundImage: `url("${placeholder}")`,
        // With `w` descriptors the browser gives the image the `sizes` width as its
        // natural width, so even `none` paints it at about the box width: only
        // `contain` letterboxes.
        backgroundSize: props.objectFit === "contain" ? "contain" : "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      };
    });

    const sources = computed(() => {
      if (!measured.value) {
        // the first paint carries a real `sizes`, so no JavaScript gates the fetch
        const sizesFor = unsized.value ? viewportSizes : defaultSizes;
        return {
          sizes: props.sizes ?? sizesFor(intrinsicWidth.value),
          srcset: srcset.value,
          src: fallbackSrc.value,
        };
      }
      // nothing to fetch yet; the inline placeholder, if any, fills the box
      if (measuredWidth.value === null) return undefined;
      return { sizes: `${measuredWidth.value}px`, srcset: srcset.value };
    });

    return () => {
      const { width, height } = resolved.value;
      const current = src.value;
      // `class` and `style` place the box. The rest, such as `fetchpriority`, is for the image.
      const { class: className, style, ...imageAttrs } = attrs;
      const frame = mergeProps({ style: frameStyle(width / height) }, { class: className, style });
      return h("div", frame, [
        h("div", { style: [boxStyle, placeholderStyle.value] }, [
          failedSrc.value === current
            ? null
            : h("img", {
                // First, so that one written on the component wins.
                fetchpriority: loading.value === "eager" ? "high" : undefined,
                ...mergeProps(imageAttrs, {
                  onLoad: () => (loadedSrc.value = current),
                  onError: () => (failedSrc.value = current),
                }),
                ref: image,
                // Set before the sources, which start the request.
                loading: loading.value,
                ...sources.value,
                // until it has sources there is no picture to describe
                alt: (sources.value && props.alt) || "",
                style: imageStyle(props.objectFit),
              }),
        ]),
      ]);
    };
  },
  {
    name: "Image",
    inheritAttrs: false,
    props: [
      "src",
      "width",
      "height",
      "_micro",
      "alt",
      "objectFit",
      "generatorOptions",
      "sizes",
      "loading",
    ],
  }
);

export default Image;
