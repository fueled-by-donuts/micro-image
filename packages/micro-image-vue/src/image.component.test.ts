/**
 * @vitest-environment jsdom
 */
import { computed, defineComponent, h, nextTick, ref } from "vue";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ImageCacheProvider } from "./image-cache-provider";
import Image, { type ImageProps } from "./image.component";
import { ipx } from "./providers";
import { FakeResizeObserver, mount, serverHtml } from "./test-helpers";

const SRC = "https://example.com/cat.jpg";
const PROXY = "http://localhost:4000/cache";
const placeholder = "data:image/webp;base64,AAAA";
const written = { src: SRC, width: 800, height: 600, alt: "a cat" };
const _micro = { src: SRC, width: 800, height: 600, placeholder };

let warnings: unknown[][];

beforeEach(() => {
  FakeResizeObserver.instances = [];
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  // run the measured frame at once, so a resize reads as one step
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    callback(0);
    return 0;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {});
  warnings = [];
  for (const method of ["warn", "error"] as const) {
    vi.spyOn(console, method).mockImplementation((...args) => void warnings.push(args));
  }
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  // Vue only warns about a hydration mismatch or a bad prop.
  if (warnings.length > 0) throw new Error(`Vue warned: ${warnings.join("\n")}`);
});

const widths = (srcset: string) => srcset.split(", ").map((c) => c.split(" ")[1]);
const boxStyle = (container: Element) =>
  (container.firstElementChild!.firstElementChild as HTMLElement).style;

describe("a lazy image", () => {
  it("carries its sources, sizes and reserved box, and measures nothing", async () => {
    const { container, img } = await mount(Image, { _micro, alt: "a cat" });

    expect(img()!.getAttribute("loading")).toBe("lazy");
    expect(img()!.getAttribute("alt")).toBe("a cat");
    expect(img()!.getAttribute("sizes")).toBe("auto, (max-width: 800px) 100vw, 800px");
    expect(widths(img()!.getAttribute("srcset")!).at(-1)).toBe("800w");
    expect(img()!.getAttribute("src")).toBe(
      `${PROXY}?image=${encodeURIComponent(SRC)}&width=500&blur=5`
    );
    expect((container.firstElementChild as HTMLElement).style.getPropertyValue("--ratio")).toBe(
      String(800 / 600)
    );
    expect(boxStyle(container).backgroundImage).toBe("");
    expect(FakeResizeObserver.instances).toHaveLength(0);
  });

  it("offers files above 1900px, up to where the proxy would narrow a tall photo", async () => {
    const tall = { src: SRC, width: 4000, height: 6000 };
    const { img } = await mount(Image, { _micro: tall });

    expect(widths(img()!.getAttribute("srcset")!).slice(-2)).toEqual(["2600w", "2730w"]);
  });

  it("does not cap the srcset at a written width, which only sets the ratio", async () => {
    const { img } = await mount(Image, { ...written, width: 183, height: 137 });

    expect(widths(img()!.getAttribute("srcset")!).at(-1)).toBe("1900w");
  });

  it("passes objectFit and a written sizes on", async () => {
    const { img } = await mount(Image, { ...written, objectFit: "cover", sizes: "50vw" });

    expect(img()!.style.objectFit).toBe("cover");
    expect(img()!.getAttribute("sizes")).toBe("50vw");
  });

  it("does not render again when it loads", async () => {
    const onVnodeUpdated = vi.fn();
    const { img } = await mount(Image, { _micro, onVnodeUpdated });

    img()!.dispatchEvent(new Event("load"));
    await nextTick();

    expect(onVnodeUpdated).not.toHaveBeenCalled();
  });

  it("builds no url when a parent renders again with equal inline options", async () => {
    const { container, setProps } = await mount(Image, {
      ...written,
      generatorOptions: { quality: 60 },
    });
    const before = container.innerHTML;
    const encode = vi.spyOn(globalThis, "encodeURIComponent");

    await setProps({ generatorOptions: { quality: 60 } });
    expect(encode).not.toHaveBeenCalled();
    expect(container.innerHTML).toBe(before);

    await setProps({ generatorOptions: { quality: 70 } });
    expect(container.innerHTML).toContain("quality=70");
  });
});

describe("an eager image in the server's HTML", () => {
  it("gets the viewport, capped at the image's own width", async () => {
    const { container, img } = await serverHtml(Image, { _micro, loading: "eager" });

    expect(img().getAttribute("sizes")).toBe("(max-width: 800px) 100vw, 800px");
    expect(widths(img().getAttribute("srcset")!).at(-1)).toBe("800w");
    expect(boxStyle(container).backgroundImage).toContain(placeholder);
  });

  it("is asked for before the page's scripts, unless another priority is written", async () => {
    const priority = async (props: object) => {
      const { img } = await serverHtml(Image, { _micro, ...props });
      return img().getAttribute("fetchpriority");
    };

    expect(await priority({ loading: "eager" })).toBe("high");
    expect(await priority({ loading: "eager", fetchpriority: "low" })).toBe("low");
    expect(await priority({})).toBeNull();
  });

  it("is left alone when Vue takes over, so nothing is fetched twice", async () => {
    const { container, img, hydrate } = await serverHtml(Image, {
      ...written,
      loading: "eager",
    });
    const element = img();
    const before = container.innerHTML;

    const unmount = await hydrate();

    expect(img()).toBe(element);
    expect(container.innerHTML).toBe(before);
    expect(FakeResizeObserver.instances).toHaveLength(0);
    unmount();
  });

  it("loses its placeholder if it loaded before Vue took over", async () => {
    const { container, img, hydrate } = await serverHtml(Image, { _micro, loading: "eager" });
    Object.defineProperties(img(), {
      srcset: { value: "set" },
      complete: { value: true },
      naturalWidth: { value: 800 },
    });

    const unmount = await hydrate();

    expect(boxStyle(container).backgroundImage).toBe("");
    unmount();
  });

  it.each([
    ["is removed if it failed", () => Promise.reject(new Error("broken")), 0],
    ["stays if it is an svg without a size", () => Promise.resolve(), 1],
  ])("%s before Vue took over", async (_, decode, left) => {
    const { container, img, hydrate } = await serverHtml(Image, { ...written, loading: "eager" });
    Object.defineProperties(img(), {
      srcset: { value: "set" },
      complete: { value: true },
      naturalWidth: { value: 0 },
      decode: { value: decode },
    });

    const unmount = await hydrate();
    await nextTick();

    expect(container.querySelectorAll("img")).toHaveLength(left);
    unmount();
  });
});

describe("an eager image only the browser renders", () => {
  const eager = { _micro, alt: "a cat", loading: "eager" };

  it("asks for nothing until its box is measured", async () => {
    const { container, img } = await mount(Image, eager);

    for (const name of ["src", "srcset", "sizes"]) expect(img()!.hasAttribute(name)).toBe(false);
    expect(img()!.getAttribute("alt")).toBe("");
    expect(boxStyle(container).backgroundImage).toContain(placeholder);
  });

  it("takes the box's width, rounded up to the ladder step, and only ever raises it", async () => {
    const { img } = await mount(Image, eager);
    const [observer] = FakeResizeObserver.instances;

    await observer.resizeTo(0);
    expect(img()!.hasAttribute("srcset")).toBe(false);

    await observer.resizeTo(612);
    expect(img()!.getAttribute("sizes")).toBe("700px");
    expect(img()!.getAttribute("srcset")).toContain("800w");
    expect(img()!.getAttribute("alt")).toBe("a cat");
    expect(img()!.hasAttribute("src")).toBe(false);

    await observer.resizeTo(300);
    expect(img()!.getAttribute("sizes")).toBe("700px");

    await observer.resizeTo(750);
    expect(img()!.getAttribute("sizes")).toBe("800px");
  });

  it("is not measured when its sizes is written", async () => {
    const { img } = await mount(Image, { ...eager, sizes: "50vw" });

    expect(img()!.getAttribute("sizes")).toBe("50vw");
    expect(FakeResizeObserver.instances).toHaveLength(0);
  });

  it("measures once when ResizeObserver is missing", async () => {
    vi.stubGlobal("ResizeObserver", undefined);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      width: 612,
    } as DOMRect);

    const { img } = await mount(Image, eager);
    await nextTick();

    expect(img()!.getAttribute("sizes")).toBe("700px");
  });

  it("loses its placeholder once it has loaded", async () => {
    const { container, img } = await mount(Image, eager);

    img()!.dispatchEvent(new Event("load"));
    await nextTick();

    expect(boxStyle(container).backgroundImage).toBe("");
  });

  it("stops observing when it goes away", async () => {
    const { unmount } = await mount(Image, eager);

    unmount();

    expect(FakeResizeObserver.instances[0].disconnected).toBe(true);
  });
});

describe("attributes that are not props", () => {
  it("puts class and style on the box, and the rest on the image", async () => {
    const onLoad = vi.fn();
    const { container, img } = await mount(Image, {
      ...written,
      class: "hero",
      style: { borderRadius: "8px" },
      fetchpriority: "high",
      onLoad,
    });
    const frame = container.firstElementChild as HTMLElement;

    expect(frame.className).toBe("hero");
    expect(frame.style.borderRadius).toBe("8px");
    expect(frame.style.position).toBe("relative");
    expect(img()!.getAttribute("fetchpriority")).toBe("high");
    img()!.dispatchEvent(new Event("load"));
    expect(onLoad).toHaveBeenCalledOnce();
  });
});

describe("a failed image", () => {
  it("is removed, tried again with another src, and measured as the new element", async () => {
    const { img, setProps } = await mount(Image, { ...written, loading: "eager" });

    img()!.dispatchEvent(new Event("error"));
    await nextTick();
    expect(img()).toBeNull();

    await setProps({ src: "https://example.com/dog.jpg" });
    await nextTick();
    const observer = FakeResizeObserver.instances.at(-1)!;
    expect(observer.observed).toEqual([img()]);
    await observer.resizeTo(640);
    expect(img()!.getAttribute("srcset")).toContain("dog.jpg");
  });
});

describe("ImageCacheProvider", () => {
  it("names the proxy for the images inside it, and follows a change", async () => {
    const url = ref<string | undefined>("https://images.example/cache");
    const renders = ref(0);
    const App = defineComponent((_, { slots }) => {
      const cacheProxyUrl = computed(() => url.value);
      return () => {
        void renders.value;
        return h(
          ImageCacheProvider,
          {
            cacheProxyUrl: cacheProxyUrl.value,
            defaultGeneratorOptions: { quality: 60 },
          },
          slots
        );
      };
    });
    const { img } = await mount(Image, written, App);
    expect(img()!.getAttribute("srcset")).toMatch(/^https:\/\/images\.example\/cache.*quality=60/);

    const encode = vi.spyOn(globalThis, "encodeURIComponent");
    renders.value++;
    await nextTick();
    expect(encode).not.toHaveBeenCalled();

    url.value = undefined;
    await nextTick();
    expect(img()!.getAttribute("srcset")).toContain(PROXY);
  });

  it("builds the urls with the provider it was given", async () => {
    const App = defineComponent(
      (_, { slots }) =>
        () =>
          h(ImageCacheProvider, { provider: ipx, cacheProxyUrl: "https://ipx.example" }, slots)
    );
    const { img } = await mount(Image, written, App);

    expect(img()!.getAttribute("srcset")).toMatch(/^https:\/\/ipx\.example\/width_100\S* 100w/);
  });
});

it("requires src, width and height when there is no _micro", () => {
  // Type-level only: `npm run typecheck` fails if any of these compile.
  const accepts = (props: ImageProps) => props;
  const assertions = () => {
    accepts({ src: "./hero.jpg" });
    accepts({ _micro });
    // @ts-expect-error width and height are missing
    accepts({ src: SRC as string });
    // @ts-expect-error src is missing
    accepts({ width: 800, height: 600 });
  };

  expect(assertions).toBeTypeOf("function");
});
