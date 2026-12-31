import type { UnpluginFactory } from "unplugin";
import { mayRewrite, reactImages } from "./rewrite";
import { transformUnshadowed } from "./transform-unshadowed";

/**
 * Finds `<Image>` from one of `reactImages` in JSX and points its `src` at the
 * core's `?micro` loader. It does nothing else: reading files, sharp and the
 * placeholder all live in `@micro-image/unplugin`, which has to run too.
 */
export const unpluginFactory: UnpluginFactory<undefined> = () => ({
  name: "@micro-image/plugin-react",
  // Before the JSX is compiled away, or there is no `<Image>` left to find.
  enforce: "pre",
  transform: {
    // The bundler tests both natively, so other files cost no call into this plugin.
    filter: {
      // A router that splits its routes loads `page.tsx` again as `page.tsx?tsr-split=component`.
      id: { include: /\.[jt]sx(?:\?|$)/, exclude: /[\\/]node_modules[\\/]/ },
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
