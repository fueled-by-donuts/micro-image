import type { UnpluginFactory } from "unplugin";
import { mayRewrite, reactImages } from "./rewrite";
import { transformUnshadowed } from "./transform-unshadowed";

/**
 * Finds `<Image>` from `@micro-image/image` or `@micro-image/next` in JSX and points its `src` at the
 * core's `?micro` loader. It does nothing else: reading files, sharp and the
 * placeholder all live in `@micro-image/unplugin`, which has to be installed too.
 */
export const unpluginFactory: UnpluginFactory<undefined> = () => ({
  name: "@micro-image/plugin-react",
  // Before the JSX is compiled away, or there is no `<Image>` left to find.
  enforce: "pre",
  transform: {
    // The bundler tests both natively, so other files cost no call into this plugin.
    filter: {
      id: { include: /\.[jt]sx$/, exclude: /[\\/]node_modules[\\/]/ },
      code: reactImages.map((image) => image.module),
    },
    async handler(code, id) {
      if (!mayRewrite(code, reactImages)) return null;
      const result = transformUnshadowed(code, id, (source, options) =>
        this.parse(source, options)
      );
      if (result !== undefined) return result;
      // Loading Babel costs more than most files, so only a file that needs its
      // scope analysis does.
      const { transformReact } = await import("./transform");
      return transformReact(code, id);
    },
  },
});
