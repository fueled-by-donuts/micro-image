/**
 * @vitest-environment jsdom
 */
import { createSignal, flush, type Element } from "solid-js";
import { hydrate, render } from "@solidjs/web";
import { afterEach, beforeEach, describe, expect, inject, it, vi } from "vitest";
import Image, { ImageCacheProvider, type ImageProps } from "./index";
import { ipx } from "./providers";
import { HERO, pages, PLACEHOLDER, PROXY, type PageName } from "./test-pages";

const SRC = "https://example.com/cat.jpg";

/** jsdom has none. Every instance is recorded, so a test sees what is and is not measured. */
class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  observed: unknown[] = [];
  disconnected = false;
  constructor(private callback: (entries: { contentRect: { width: number } }[]) => void) {
    FakeResizeObserver.instances.push(this);
  }
  observe(element: unknown) {
    this.observed.push(element);
  }
  disconnect() {
    this.disconnected = true;
  }
  resizeTo(width: number) {
    this.callback([{ contentRect: { width } }]);
    flush();
  }
}

let container: HTMLElement;
let dispose = () => {};

beforeEach(() => {
  FakeResizeObserver.instances = [];
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  // run the measured frame at once, so a resize reads as one synchronous step
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    callback(0);
    return 0;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {});
  container = document.body.appendChild(document.createElement("div"));
});

afterEach(() => {
  dispose();
  dispose = () => {};
  container.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function mount(page: () => Element) {
  dispose = render(page, container);
  flush();
}

const img = () => container.querySelector("img");
const attribute = (name: string) => img()!.getAttribute(name);
const widths = () =>
  img()!
    .srcset.split(", ")
    .map((candidate) => candidate.split(" ")[1]);
const box = () => img()!.parentElement!;
const frame = () => container.firstElementChild as HTMLElement;
const micro = (width = 850) => ({ src: HERO, width, height: 425, placeholder: PLACEHOLDER });

describe("in the browser", () => {
  it("puts a class on the outer element, and writes none without one", () => {
    mount(() => (
      <>
        <Image _micro={micro()} class="hero" />
        <Image _micro={micro()} />
      </>
    ));

    expect(frame().className).toBe("hero");
    expect(container.lastElementChild!.hasAttribute("class")).toBe(false);
    expect(container.querySelectorAll("[class]")).toHaveLength(1);
  });

  it("offers files above 1900px, up to where the proxy would narrow a tall photo", () => {
    mount(() => <Image _micro={{ src: HERO, width: 4000, height: 6000 }} />);

    expect(widths().slice(-2)).toEqual(["2600w", "2730w"]);
  });

  it("gives a lazy image its srcset, sizes and box at once, and measures nothing", () => {
    mount(() => <Image _micro={micro()} alt="a hero" objectFit="cover" />);

    expect(attribute("loading")).toBe("lazy");
    expect(attribute("sizes")).toBe("auto, (max-width: 850px) 100vw, 850px");
    expect(widths().slice(-2)).toEqual(["800w", "850w"]);
    expect(attribute("src")).toContain("&width=500&blur=5");
    expect(attribute("alt")).toBe("a hero");
    expect(frame().style.getPropertyValue("--ratio")).toBe("2");
    expect(frame().style.paddingBottom).not.toBe("");
    expect(img()!.style.objectFit).toBe("cover");
    expect(FakeResizeObserver.instances).toHaveLength(0);
  });

  it("asks for nothing until an eager image's box is measured", () => {
    mount(() => <Image src={SRC} width={800} height={600} alt="a cat" loading="eager" />);

    for (const name of ["src", "srcset", "sizes"]) expect(img()!.hasAttribute(name)).toBe(false);
    expect(attribute("alt")).toBe("");
    const [observer] = FakeResizeObserver.instances;
    expect(observer.observed).toEqual([img()]);

    // not laid out yet
    observer.resizeTo(0);
    expect(img()!.hasAttribute("srcset")).toBe(false);

    observer.resizeTo(612);
    expect(attribute("sizes")).toBe("700px");
    expect(attribute("alt")).toBe("a cat");
    observer.resizeTo(300);
    expect(attribute("sizes")).toBe("700px");
    observer.resizeTo(750);
    expect(attribute("sizes")).toBe("800px");

    dispose();
    expect(observer.disconnected).toBe(true);
  });

  it("uses a written sizes as it is", () => {
    mount(() => <Image src={SRC} width={8} height={6} loading="eager" sizes="50vw" />);

    expect(attribute("sizes")).toBe("50vw");
    expect(FakeResizeObserver.instances).toHaveLength(0);
  });

  it("falls back to the viewport where there is no ResizeObserver", () => {
    vi.stubGlobal("ResizeObserver", undefined);
    mount(() => <Image _micro={micro()} loading="eager" />);

    expect(attribute("sizes")).toBe("(max-width: 850px) 100vw, 850px");
  });

  it("shows the placeholder until the image has loaded", () => {
    mount(() => <Image _micro={micro()} loading="eager" />);
    expect(box().style.backgroundImage).toBe(`url("${PLACEHOLDER}")`);

    img()!.dispatchEvent(new Event("load"));
    flush();

    expect(box().style.backgroundImage).toBe("");
  });

  it("says what to change when the build did not read a relative src", () => {
    const image = () => <Image src="./hero.jpg" />;
    // Solid reports it there too
    const reportError = vi.fn();
    vi.stubGlobal("reportError", reportError);

    expect(() => mount(image)).toThrow("the build did not read");
    expect(reportError).toHaveBeenCalledOnce();
  });
});

describe("when a prop changes", () => {
  function mountChanging(first: ImageProps) {
    const [props, setProps] = createSignal<ImageProps>(first);
    mount(() => <Image {...props()} />);
    return (next: ImageProps) => {
      setProps(() => next);
      flush();
    };
  }

  it("points the same element at a new src, with the new shape", () => {
    const change = mountChanging({ _micro: micro() });
    const element = img();

    change({ _micro: { src: SRC, width: 300, height: 300 } });

    expect(img()).toBe(element);
    expect(attribute("srcset")).toContain(encodeURIComponent(SRC));
    expect(attribute("srcset")).not.toContain(encodeURIComponent(HERO));
    expect(attribute("src")).toContain(encodeURIComponent(SRC));
    expect(widths()).toEqual(["100w", "200w", "300w"]);
    expect(frame().style.getPropertyValue("--ratio")).toBe("1");
  });

  it("drops an image that failed, and tries again at a new src", () => {
    const change = mountChanging({ src: SRC, width: 8, height: 6 });

    img()!.dispatchEvent(new Event("error"));
    flush();
    expect(img()).toBeNull();

    change({ src: HERO, width: 8, height: 6 });
    expect(attribute("src")).toContain(encodeURIComponent(HERO));
  });

  it("keeps its alt text while an untyped caller has no src yet", () => {
    const props = { src: undefined, width: 8, height: 6, alt: "a cat" };
    mountChanging(props as unknown as ImageProps);

    expect(attribute("alt")).toBe("a cat");
  });

  it("measures an image that turns eager", () => {
    const change = mountChanging({ _micro: micro() });
    const element = img();

    change({ _micro: micro(), loading: "eager" });

    expect(img()).toBe(element);
    const observer = FakeResizeObserver.instances.at(-1)!;
    expect(observer.observed).toEqual([img()]);
    observer.resizeTo(222);
    expect(attribute("sizes")).toBe("300px");

    change({ _micro: micro(), loading: "eager", sizes: "50vw" });

    expect(img()).toBe(element);
    expect(attribute("sizes")).toBe("50vw");
    expect(observer.disconnected).toBe(true);
  });

  it("follows the provider", () => {
    const [quality, setQuality] = createSignal(60);
    mount(() => (
      <ImageCacheProvider cacheProxyUrl={PROXY} defaultGeneratorOptions={{ quality: quality() }}>
        <Image _micro={micro()} />
      </ImageCacheProvider>
    ));
    expect(attribute("srcset")).toContain(`${PROXY}?image=`);
    expect(attribute("srcset")).toContain("quality=60");

    setQuality(70);
    flush();

    expect(attribute("srcset")).toContain("quality=70");
  });

  it("builds the urls with the provider it was given", () => {
    mount(() => (
      <ImageCacheProvider provider={ipx} cacheProxyUrl="https://ipx.example">
        <Image _micro={micro()} />
      </ImageCacheProvider>
    ));

    expect(attribute("srcset")).toMatch(/^https:\/\/ipx\.example\/width_100\S* 100w/);
  });
});

describe("in the server's HTML", () => {
  /** What the browser has once it parsed the HTML, before any of our JavaScript. */
  const parse = (name: PageName) => {
    container.innerHTML = inject("serverHtml")[name];
  };
  async function takeOver(name: PageName) {
    (globalThis as { _$HY?: object })._$HY = { events: [], completed: new WeakSet(), r: {} };
    const warnings = vi.spyOn(console, "warn");
    const errors = vi.spyOn(console, "error");
    dispose = hydrate(pages[name], container);
    // past the microtasks and the dev build's own check for what was left unclaimed
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(warnings).not.toHaveBeenCalled();
    expect(errors).not.toHaveBeenCalled();
  }

  it("starts an eager image at the viewport, capped at its own width", () => {
    parse("eager");

    expect(attribute("sizes")).toBe("(max-width: 850px) 100vw, 850px");
    expect(widths().at(-1)).toBe("850w");
    expect(attribute("srcset")).toContain(`${PROXY}?image=`);
    expect(attribute("srcset")).toContain("quality=60");
    expect(attribute("alt")).toBe("a hero");
    expect(frame().style.getPropertyValue("--ratio")).toBe("2");
    expect(box().style.backgroundImage).toBe(`url("${PLACEHOLDER}")`);
  });

  it("asks for an eager image before the page's scripts, and not for a lazy one", () => {
    parse("eager");
    expect(attribute("fetchpriority")).toBe("high");

    parse("lazy");
    expect(attribute("fetchpriority")).toBeNull();
  });

  it.each(["eager", "lazy"] as const)("leaves the %s image alone on hydration", async (name) => {
    parse(name);
    const element = img();
    const before = container.innerHTML;

    await takeOver(name);

    expect(img()).toBe(element);
    expect(container.innerHTML).toBe(before);
    expect(FakeResizeObserver.instances).toHaveLength(0);
  });

  it("takes the placeholder off an image that loaded before hydration", async () => {
    parse("eager");
    Object.defineProperties(img(), { complete: { value: true }, naturalWidth: { value: 850 } });

    await takeOver("eager");

    expect(box().style.backgroundImage).toBe("");
  });

  it.each([
    ["removes an image that failed", () => Promise.reject(new Error("broken")), 0],
    ["keeps an svg without a size", () => Promise.resolve(), 1],
  ])("%s before hydration", async (_, decode, left) => {
    parse("eager");
    Object.defineProperties(img(), {
      complete: { value: true },
      naturalWidth: { value: 0 },
      decode: { value: decode },
    });

    await takeOver("eager");

    expect(container.querySelectorAll("img")).toHaveLength(left);
  });
});
