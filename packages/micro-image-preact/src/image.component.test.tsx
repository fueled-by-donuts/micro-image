/**
 * @vitest-environment jsdom
 */
import { hydrate, render, type ComponentProps, type VNode } from "preact";
import { act } from "preact/test-utils";
import { renderToString } from "preact-render-to-string";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Image from "./image.component";
import { ImageCacheProvider } from "./image-cache-provider";
import { ipx } from "./providers";

const SRC = "https://example.com/cat.jpg";
const OTHER = "https://example.com/dog.jpg";
const PROXY = "http://localhost:4000/cache";
const placeholder = "data:image/jpeg;base64,AAAA";
const eagerMicro = { src: SRC, width: 800, height: 600, placeholder };

/** jsdom has none. Records every instance, so a test can see a box measured for nothing. */
class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  observed: Element[] = [];
  disconnected = false;

  constructor(private callback: ResizeObserverCallback) {
    FakeResizeObserver.instances.push(this);
  }
  observe(target: Element) {
    this.observed.push(target);
  }
  disconnect() {
    this.disconnected = true;
  }
  resizeTo(width: number) {
    this.callback(
      [{ contentRect: { width } } as ResizeObserverEntry],
      this as unknown as ResizeObserver
    );
  }
}

let container: HTMLElement;
const img = () => container.querySelector("img")!;
const box = () => img().parentElement!;
const ratio = () => (container.firstElementChild as HTMLElement).style.getPropertyValue("--ratio");
const widths = () =>
  img()
    .srcset.split(", ")
    .map((candidate) => candidate.split(" ")[1]);

const show = (vnode: VNode | null) => act(() => render(vnode, container));
const showImage = (props: Partial<ComponentProps<typeof Image>> = {}) =>
  show(
    <Image
      {...({ src: SRC, width: 800, height: 600, alt: "a cat", ...props } as ComponentProps<
        typeof Image
      >)}
    />
  );

/** Leaves the browser with the server's HTML, before any of our JavaScript. */
function serve(vnode: VNode) {
  // what the component tells a server by
  const { document } = globalThis;
  vi.stubGlobal("document", undefined);
  const html = renderToString(vnode);
  vi.stubGlobal("document", document);
  container.innerHTML = html;
}

beforeEach(() => {
  container = document.createElement("div");
  FakeResizeObserver.instances = [];
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  // run the measured frame at once, so a resize reads as one synchronous step
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    callback(0);
    return 0;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {});
});

afterEach(async () => {
  await show(null);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it.each(["class", "className"])(
  "puts %s on the outer element, and writes none without one",
  (name) => {
    const markup = (props: { class?: string; className?: string }) =>
      renderToString(<Image src={SRC} width={800} height={600} {...props} />);

    expect(markup({ [name]: "hero" })).toMatch(/^<div class="hero" style="--ratio:/);
    expect(markup({})).toMatch(/^<div style="--ratio:/);
    expect(markup({})).not.toContain("class");
  }
);

describe("a lazy image", () => {
  it("ships srcset, auto sizes and a blurred src in the first render", async () => {
    await showImage({ objectFit: "cover" });

    expect(img().getAttribute("alt")).toBe("a cat");
    expect(img().getAttribute("loading")).toBe("lazy");
    expect(img().getAttribute("sizes")).toBe("auto, 100vw");
    expect(widths().at(-1)).toBe("1900w");
    expect(img().getAttribute("src")).toBe(
      `${PROXY}?image=${encodeURIComponent(SRC)}&width=500&blur=5`
    );
    expect(img().style.objectFit).toBe("cover");
    expect(ratio()).toBe(String(800 / 600));
    expect(FakeResizeObserver.instances).toHaveLength(0);
  });

  it("caps srcset and sizes at the width the build read", async () => {
    await show(<Image _micro={{ src: SRC, width: 850, height: 600 }} />);

    expect(widths().slice(-2)).toEqual(["800w", "850w"]);
    expect(img().getAttribute("sizes")).toBe("auto, (max-width: 850px) 100vw, 850px");
  });

  it("offers files above 1900px, up to where the proxy would narrow a tall photo", async () => {
    await show(<Image _micro={{ src: SRC, width: 4000, height: 6000 }} />);

    expect(widths().slice(-2)).toEqual(["2600w", "2730w"]);
  });

  it("takes what is written over _micro", async () => {
    await show(<Image _micro={eagerMicro} src={OTHER} width={800} height={400} />);

    expect(img().srcset).toContain(encodeURIComponent(OTHER));
    expect(ratio()).toBe("2");
  });

  it("takes the proxy and its options from ImageCacheProvider", async () => {
    await show(
      <ImageCacheProvider
        provider={ipx}
        cacheProxyUrl="https://ipx.example"
        defaultGeneratorOptions={{ quality: 60 }}
      >
        <Image src={SRC} width={800} height={600} />
      </ImageCacheProvider>
    );

    expect(img().srcset).toContain("https://ipx.example/");
    expect(img().srcset).toContain("quality_60");
  });

  it("builds no url when a parent re-renders with equal inline options", async () => {
    await showImage({ generatorOptions: { quality: 60 } });
    const encode = vi.spyOn(globalThis, "encodeURIComponent");

    await showImage({ generatorOptions: { quality: 60 } });
    expect(encode).not.toHaveBeenCalled();

    await showImage({ generatorOptions: { quality: 70 } });
    expect(img().srcset).toContain("quality=70");
  });

  it("removes an image that failed, and tries again with another src", async () => {
    await showImage();
    await act(() => void img().dispatchEvent(new Event("error")));
    expect(img()).toBeNull();

    await showImage({ src: OTHER });
    expect(img()).not.toBeNull();
  });
});

describe("an eager image the browser renders itself", () => {
  it("asks for nothing until its box is measured", async () => {
    await showImage({ loading: "eager" });

    expect(img().getAttribute("loading")).toBe("eager");
    for (const name of ["src", "srcset", "sizes"]) expect(img().hasAttribute(name)).toBe(false);
    expect(img().getAttribute("alt")).toBe("");

    await act(() => FakeResizeObserver.instances[0].resizeTo(0));
    expect(img().hasAttribute("srcset")).toBe(false);

    await act(() => FakeResizeObserver.instances[0].resizeTo(612));
    expect(img().getAttribute("sizes")).toBe("700px");
    expect(img().srcset).toContain("800w");
    expect(img().getAttribute("alt")).toBe("a cat");
  });

  it("only ever raises the measured width", async () => {
    await showImage({ loading: "eager" });
    const [observer] = FakeResizeObserver.instances;

    await act(() => observer.resizeTo(612));
    await act(() => observer.resizeTo(300));
    expect(img().getAttribute("sizes")).toBe("700px");

    await act(() => observer.resizeTo(750));
    expect(img().getAttribute("sizes")).toBe("800px");
  });

  it("measures once without a ResizeObserver", async () => {
    vi.stubGlobal("ResizeObserver", undefined);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      width: 612,
    } as DOMRect);

    await showImage({ loading: "eager" });

    expect(img().getAttribute("sizes")).toBe("700px");
  });

  it("measures the element that replaces a failed one, after it was measured before", async () => {
    await showImage({ loading: "eager" });
    await act(() => FakeResizeObserver.instances[0].resizeTo(612));
    await act(() => void img().dispatchEvent(new Event("error")));

    await showImage({ loading: "eager", src: OTHER });

    const observer = FakeResizeObserver.instances.at(-1)!;
    expect(observer.observed).toEqual([img()]);
    await act(() => observer.resizeTo(940));
    expect(img().getAttribute("sizes")).toBe("1000px");
  });

  it("stops observing when it is removed", async () => {
    await showImage({ loading: "eager" });
    await show(null);

    expect(FakeResizeObserver.instances[0].disconnected).toBe(true);
  });

  it("does not measure when sizes is written", async () => {
    await showImage({ loading: "eager", sizes: "50vw" });

    expect(img().getAttribute("sizes")).toBe("50vw");
    expect(FakeResizeObserver.instances).toHaveLength(0);
  });

  it("shows the placeholder until the image has loaded", async () => {
    await show(<Image _micro={eagerMicro} loading="eager" />);
    expect(box().style.backgroundImage).toBe(`url("${placeholder}")`);

    await act(() => void img().dispatchEvent(new Event("load")));
    expect(box().style.backgroundImage).toBe("");
  });

  it("shows no placeholder when it loaded while it was lazy", async () => {
    await show(<Image _micro={eagerMicro} />);
    await act(() => void img().dispatchEvent(new Event("load")));

    await show(<Image _micro={eagerMicro} loading="eager" />);

    expect(box().style.backgroundImage).toBe("");
  });
});

describe("an image that becomes eager", () => {
  it.each([
    ["it was lazy", { loading: "lazy" }],
    ["its sizes is taken away", { loading: "eager", sizes: "50vw" }],
  ] as const)("keeps its sources when %s", async (_, before) => {
    await showImage(before);
    const { src, srcset } = img();

    await showImage({ loading: "eager" });

    expect(img().src).toBe(src);
    expect(img().srcset).toBe(srcset);
    expect(img().getAttribute("sizes")).toBe("100vw");
    expect(FakeResizeObserver.instances).toHaveLength(0);
  });

  it("keeps the sources it got while lazy, when it had not been measured before", async () => {
    await showImage({ loading: "eager" });
    await showImage({ loading: "lazy" });
    const { srcset } = img();

    await showImage({ loading: "eager" });

    expect(img().srcset).toBe(srcset);
  });
});

describe("an eager image in the server's HTML", () => {
  // a new one each time, because `hydrate` marks the vnode it is given
  const eager = () => <Image src={SRC} width={800} height={600} loading="eager" alt="a cat" />;

  it("gets the width of the window, capped at the image's own", () => {
    serve(eager());
    expect(img().getAttribute("sizes")).toBe("100vw");
    expect(widths().at(-1)).toBe("1900w");

    serve(<Image _micro={eagerMicro} loading="eager" />);
    expect(img().getAttribute("sizes")).toBe("(max-width: 800px) 100vw, 800px");
  });

  it("is asked for before the page's scripts, and a lazy one is not", () => {
    serve(eager());
    expect(img().getAttribute("fetchpriority")).toBe("high");

    serve(<Image _micro={eagerMicro} />);
    expect(img().hasAttribute("fetchpriority")).toBe(false);
  });

  it("is left alone by hydration, so nothing is fetched twice", async () => {
    serve(eager());
    const element = img();
    const before = container.innerHTML;
    const mutations = new MutationObserver(() => {});
    mutations.observe(element, { attributes: true });

    await act(() => hydrate(eager(), container));

    expect(img()).toBe(element);
    expect(container.innerHTML).toBe(before);
    expect(FakeResizeObserver.instances).toHaveLength(0);
    // Firefox can fetch again when one is written, even with the value it had
    const written = mutations.takeRecords().map((record) => record.attributeName);
    for (const name of ["src", "srcset", "sizes"]) expect(written).not.toContain(name);
    mutations.disconnect();
  });

  it("is measured when render() replaces the server's HTML instead of hydrating it", async () => {
    serve(eager());

    await show(eager());

    for (const name of ["src", "srcset", "sizes"]) expect(img().hasAttribute(name)).toBe(false);
    // WebKit still reports the source that was taken away
    await act(() => void img().dispatchEvent(new Event("error")));
    expect(img()).not.toBeNull();
    await act(() => FakeResizeObserver.instances[0].resizeTo(612));
    expect(img().getAttribute("sizes")).toBe("700px");
  });

  it("follows src to another image and back after hydration, still at the width of the window", async () => {
    serve(eager());
    await act(() => hydrate(eager(), container));

    await showImage({ loading: "eager", src: OTHER });
    expect(img().srcset).toContain(encodeURIComponent(OTHER));
    expect(img().getAttribute("sizes")).toBe("100vw");

    await showImage({ loading: "eager" });
    expect(img().srcset).toContain(encodeURIComponent(SRC));
    expect(img().getAttribute("sizes")).toBe("100vw");
  });

  it("loses its placeholder when it loaded before hydration", async () => {
    const image = <Image _micro={eagerMicro} loading="eager" />;
    serve(image);
    expect(box().style.backgroundImage).toContain(placeholder);
    Object.defineProperties(img(), { complete: { value: true }, naturalWidth: { value: 800 } });

    await act(() => hydrate(image, container));

    expect(box().style.backgroundImage).toBe("");
  });

  it.each([
    ["is removed when it failed", () => Promise.reject(new Error("broken")), 0],
    ["stays when it is an svg without a size", () => Promise.resolve(), 1],
  ])("%s before hydration", async (_, decode, left) => {
    serve(eager());
    Object.defineProperties(img(), {
      complete: { value: true },
      naturalWidth: { value: 0 },
      decode: { value: decode },
    });

    await act(async () => hydrate(eager(), container));

    expect(container.querySelectorAll("img")).toHaveLength(left);
  });
});

it("requires src, width and height when there is no _micro", () => {
  // Type-level only: `npm run typecheck` fails if any of these compile.
  const assertions = () => {
    // @ts-expect-error width and height are missing
    void (<Image src={SRC} alt="" />);
    // @ts-expect-error height is missing
    void (<Image src={SRC} width={800} alt="" />);
    // @ts-expect-error src is missing
    void (<Image width={800} height={600} alt="" />);
  };

  expect(assertions).toBeTypeOf("function");
});
