import { describe, expect, it } from "vitest";
import { resolveProvider } from "./config";
import { urlBuilder as ipx } from "./providers/ipx";
import { urlBuilder as microImage } from "./providers/micro-image";

describe("resolveProvider", () => {
  it("returns the provider, or micro-image without one", () => {
    expect(resolveProvider(ipx, "@micro-image/vue")).toBe(ipx);
    expect(resolveProvider(undefined, "@micro-image/vue")).toBe(microImage);
  });

  it("says what to import when an untyped caller passes a name", () => {
    expect(() => resolveProvider("ipx" as never, "@micro-image/vue")).toThrow(
      'micro-image: provider is "ipx", but it takes a function. Import microImage, ipx or ' +
        'imgproxy from "@micro-image/vue/providers" and pass that.'
    );
  });
});
