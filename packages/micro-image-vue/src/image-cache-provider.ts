import { computed, defineComponent, inject, provide, type InjectionKey, type Ref } from "vue";
import { defaultConfig, resolveProvider, type ImageCacheConfig } from "@micro-image/markup";

const configKey: InjectionKey<Readonly<Ref<ImageCacheConfig>>> = Symbol("micro-image");

/** Names the proxy for every `<Image>` inside it. Renders its slot and no element of its own. */
export const ImageCacheProvider = defineComponent(
  (props: Partial<ImageCacheConfig>, { slots }) => {
    provide(
      configKey,
      computed(() => ({
        // An unset environment variable passes undefined, which must not hide the default.
        provider: resolveProvider(props.provider, "@micro-image/vue"),
        cacheProxyUrl: props.cacheProxyUrl || defaultConfig.cacheProxyUrl,
        defaultGeneratorOptions: props.defaultGeneratorOptions,
      }))
    );
    return () => slots.default?.();
  },
  {
    name: "ImageCacheProvider",
    props: ["provider", "cacheProxyUrl", "defaultGeneratorOptions"],
  }
);

const defaults = computed(() => defaultConfig);

export const useImageCacheConfig = () => inject(configKey, defaults);
