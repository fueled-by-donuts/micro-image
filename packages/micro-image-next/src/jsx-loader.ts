import { transformReact } from "@micro-image/plugin-react";
import type { LoaderContext } from "./loader-context";

/** Points `<Image src="./hero.jpg">` at the `?micro` loader, in one JSX file. */
export default function jsxLoader(this: LoaderContext, code: string, map?: object | string): void {
  const result = transformReact(code, this.resourcePath);
  // A plain object: webpack hands a string on to a compiler that rejects it.
  if (result) this.callback(null, result.code, { ...result.map });
  else this.callback(null, code, map);
}
