/**
 * @vitest-environment jsdom
 */
import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, act, cleanup, fireEvent } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import Image from "./image.component";
import { ImageCacheProvider } from "./image-cache-provider";
import { imgproxy, ipx } from "./providers";
import { FakeImage, FakeResizeObserver, installDomStubs } from "./test-helpers";

const SRC = "https://example.com/cat.jpg";
const PROXY = "http://localhost:4000/cache";

beforeEach(() => {
  installDomStubs();
  // run the measured frame at once, so a resize reads as one synchronous step
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    callback(0);
    return 0;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function renderImage(props: Partial<React.ComponentProps<typeof Image>> = {}) {
  const merged = { src: SRC, width: 800, height: 600, alt: "a cat", ...props };
  const result = render(<Image {...(merged as React.ComponentProps<typeof Image>)} />);
  return { ...result, img: () => result.container.querySelector("img") };
}

describe("Image — rendering", () => {
  it("renders an img with the alt text", () => {
    const { img } = renderImage();

    expect(img()).not.toBeNull();
    expect(img()!.getAttribute("alt")).toBe("a cat");
  });

  it("renders an empty alt when none is given", () => {
    const { img } = renderImage({ alt: undefined });

    expect(img()!.getAttribute("alt")).toBe("");
  });

  it("sets the aspect ratio custom property from width and height", () => {
    const { container } = renderImage({ width: 800, height: 400 });
    const wrapper = container.firstElementChild as HTMLElement;

    expect(wrapper.style.getPropertyValue("--ratio")).toBe("2");
  });

  it("defaults objectFit to none", () => {
    const { img } = renderImage();

    expect(img()!.style.objectFit).toBe("none");
  });

  it("honours an explicit objectFit", () => {
    const { img } = renderImage({ objectFit: "cover" });

    expect(img()!.style.objectFit).toBe("cover");
  });

  it("does not measure the element: sizes comes from the markup alone", () => {
    renderImage();

    expect(FakeResizeObserver.instances).toHaveLength(0);
  });
});

describe("Image — first paint", () => {
  it("keeps the blurred placeholder as the src for browsers without srcset", () => {
    const { img } = renderImage();

    expect(img()!.getAttribute("src")).toBe(
      `${PROXY}?image=${encodeURIComponent(SRC)}&width=500&blur=5`
    );
  });

  it("puts a class on the outer element, and writes none without one", () => {
    const markup = (className?: string) => {
      const image = <Image src={SRC} width={800} height={600} className={className} />;
      return renderToString(image);
    };

    expect(markup("hero")).toMatch(/^<div class="hero" style="--ratio:/);
    expect(markup()).toMatch(/^<div style="--ratio:/);
    expect(markup()).not.toContain("class");
  });

  const widths = (srcset: string) => srcset.split(", ").map((c) => c.split(" ")[1]);

  /** The build's intrinsic width, which is the only width that caps the ladder. */
  const micro = (width: number) => ({ _micro: { src: SRC, width, height: 600 } });

  it("caps the srcset at _micro's intrinsic width", () => {
    const { img } = renderImage(micro(800));

    // a DPR 2 display asked for 1200, 1600 and 1900w of an 800px source
    expect(widths(img()!.srcset)).toEqual([
      "100w",
      "200w",
      "300w",
      "400w",
      "500w",
      "600w",
      "700w",
      "800w",
    ]);
  });

  it("ends the srcset on an intrinsic width between steps", () => {
    const { img } = renderImage(micro(850));

    expect(widths(img()!.srcset).slice(-2)).toEqual(["800w", "850w"]);
  });

  it("offers only the source width for a source narrower than one step", () => {
    const { img } = renderImage(micro(64));

    expect(widths(img()!.srcset)).toEqual(["64w"]);
  });

  it("offers files up to 3840w for a wider source", () => {
    const { img } = renderImage(micro(4000));

    expect(widths(img()!.srcset).slice(-3)).toEqual(["3400w", "3600w", "3840w"]);
  });

  it("stops a tall photo where the proxy would send a narrower file", () => {
    const { img } = renderImage({ _micro: { src: SRC, width: 4000, height: 6000 } });

    expect(widths(img()!.srcset).at(-1)).toBe("2730w");
  });

  it("does not cap the srcset at a written width, which only sets the ratio", () => {
    // a 5272px photo shown in a small box, as the docs page writes it
    const { img } = renderImage({ width: 183, height: 137 });

    expect(widths(img()!.srcset).at(-1)).toBe("1900w");
  });

  it("caps at _micro's width even when a written width overrides the ratio", () => {
    const { img } = renderImage({ ...micro(800), width: 183, height: 137 });

    expect(widths(img()!.srcset).at(-1)).toBe("800w");
  });

  it("puts the requested width into each srcset candidate url", () => {
    const { img } = renderImage();

    expect(img()!.srcset).toContain("?image=https%3A%2F%2Fexample.com%2Fcat.jpg&width=100 100w");
  });

  it("leaves quality out of the urls so the proxy picks it per format", () => {
    const { img } = renderImage();

    expect(img()!.srcset).not.toContain("quality=");
  });

  it("sends a quality the caller sets", () => {
    const { img } = renderImage({ generatorOptions: { quality: 60 } });

    expect(img()!.srcset).toContain("width=100&quality=60 100w");
  });

  it("leaves quality out of ipx urls so sharp picks it per format", () => {
    const { container } = render(
      <ImageCacheProvider provider={ipx} cacheProxyUrl={PROXY}>
        <Image src={SRC} width={800} height={600} alt="a cat" />
      </ImageCacheProvider>
    );

    expect(container.querySelector("img")!.srcset).not.toContain("quality_");
  });

  it("sends a quality the caller sets to ipx", () => {
    const { container } = render(
      <ImageCacheProvider provider={ipx} cacheProxyUrl={PROXY}>
        <Image src={SRC} width={800} height={600} alt="a cat" generatorOptions={{ quality: 60 }} />
      </ImageCacheProvider>
    );

    expect(container.querySelector("img")!.srcset).toContain("quality_60");
  });

  it("leaves quality out of imgproxy urls so the server picks it per format", () => {
    const { container } = render(
      <ImageCacheProvider provider={imgproxy} cacheProxyUrl={PROXY}>
        <Image src={SRC} width={800} height={600} alt="a cat" />
      </ImageCacheProvider>
    );

    expect(container.querySelector("img")!.srcset).not.toContain("q:");
  });

  it("sends a quality the caller sets to imgproxy", () => {
    const { container } = render(
      <ImageCacheProvider provider={imgproxy} cacheProxyUrl={PROXY}>
        <Image src={SRC} width={800} height={600} alt="a cat" generatorOptions={{ quality: 60 }} />
      </ImageCacheProvider>
    );

    expect(container.querySelector("img")!.srcset).toContain("/q:60/");
  });

  it("loads lazily by default and lets the browser size it with auto", () => {
    const { img } = renderImage();

    expect(img()!.getAttribute("loading")).toBe("lazy");
    expect(img()!.getAttribute("sizes")).toBe("auto, 100vw");
  });

  it("caps the sizes fallback at _micro's intrinsic width", () => {
    const { img } = renderImage(micro(800));

    expect(img()!.getAttribute("sizes")).toBe("auto, (max-width: 800px) 100vw, 800px");
  });

  it("ships no srcset for an eager image the browser renders itself until its box is measured", () => {
    const { img } = renderImage({ loading: "eager" });

    expect(img()!.getAttribute("loading")).toBe("eager");
    expect(img()!.hasAttribute("srcset")).toBe(false);
    expect(img()!.hasAttribute("sizes")).toBe(false);
    // and no blurred placeholder request either
    expect(img()!.hasAttribute("src")).toBe(false);
  });

  it("sets srcset and sizes from the measured box, rounded up to the ladder step", () => {
    const { img } = renderImage({ loading: "eager" });

    act(() => FakeResizeObserver.instances[0].resizeTo(612));

    expect(img()!.getAttribute("sizes")).toBe("700px");
    expect(img()!.getAttribute("srcset")).toContain("800w");
  });

  it("only ever raises the measured sizes", () => {
    const { img } = renderImage({ loading: "eager" });
    const observer = FakeResizeObserver.instances[0];

    act(() => observer.resizeTo(612));
    act(() => observer.resizeTo(300));
    expect(img()!.getAttribute("sizes")).toBe("700px");

    act(() => observer.resizeTo(750));
    expect(img()!.getAttribute("sizes")).toBe("800px");
  });

  /** What the browser has once it parsed the server's HTML, before any of our JavaScript. */
  function serverHtml(image: React.JSX.Element) {
    const container = document.createElement("div");
    container.innerHTML = renderToString(image);
    return { container, img: () => container.querySelector("img")! };
  }

  async function hydrate(container: HTMLElement, image: React.JSX.Element) {
    const errors: unknown[] = [];
    const root = await act(async () =>
      hydrateRoot(container, image, { onRecoverableError: (error) => errors.push(error) })
    );
    return { root, errors };
  }

  it("server-renders an eager image without sizes at the width of the window", () => {
    const { img } = serverHtml(<Image src={SRC} width={800} height={600} loading="eager" />);

    expect(img().getAttribute("sizes")).toBe("100vw");
    expect(widths(img().srcset).at(-1)).toBe("1900w");
  });

  it("caps those sizes at the source's own width", () => {
    const { img } = serverHtml(<Image {...micro(800)} loading="eager" />);

    expect(img().getAttribute("sizes")).toBe("(max-width: 800px) 100vw, 800px");
  });

  it("asks for an eager image, and the preload link React writes for it, before the page's scripts", () => {
    const { container, img } = serverHtml(
      <Image src={SRC} width={800} height={600} loading="eager" />
    );

    expect(img().getAttribute("fetchpriority")).toBe("high");
    const preload = container.querySelector("link[rel=preload]")!;
    expect(preload.getAttribute("fetchpriority")).toBe("high");
    expect(preload.getAttribute("imagesrcset")).toBe(img().getAttribute("srcset"));
  });

  it("leaves a lazy image at the browser's own priority", () => {
    const { container, img } = serverHtml(<Image src={SRC} width={800} height={600} />);

    expect(img().hasAttribute("fetchpriority")).toBe(false);
    expect(container.querySelector("link[rel=preload]")).toBeNull();
  });

  it("leaves the server's sizes alone when React takes over, so nothing is fetched twice", async () => {
    const image = <Image src={SRC} width={800} height={600} loading="eager" alt="a cat" />;
    const { container, img } = serverHtml(image);
    const element = img();
    const before = container.innerHTML;

    const { root, errors } = await hydrate(container, image);

    expect(errors).toEqual([]);
    expect(img()).toBe(element);
    expect(container.innerHTML).toBe(before);
    expect(FakeResizeObserver.instances).toHaveLength(0);
    act(() => root.unmount());
  });

  it("takes the placeholder off an image that loaded before React took over", async () => {
    const placeholder = "data:image/jpeg;base64,AAAA";
    const image = (
      <Image _micro={{ src: SRC, width: 800, height: 600, placeholder }} loading="eager" />
    );
    const { container, img } = serverHtml(image);
    expect(img().parentElement!.style.backgroundImage).toContain(placeholder);
    Object.defineProperties(img(), { complete: { value: true }, naturalWidth: { value: 800 } });

    const { root } = await hydrate(container, image);

    expect(img().parentElement!.style.backgroundImage).toBe("");
    act(() => root.unmount());
  });

  it.each([
    ["removes an image that failed", () => Promise.reject(new Error("broken")), 0],
    ["keeps an svg without a size", () => Promise.resolve(), 1],
  ])("%s before React took over", async (_, decode, left) => {
    const image = <Image src={SRC} width={800} height={600} loading="eager" alt="a cat" />;
    const { container, img } = serverHtml(image);
    Object.defineProperties(img(), {
      complete: { value: true },
      naturalWidth: { value: 0 },
      decode: { value: decode },
    });

    const { root } = await hydrate(container, image);

    expect(container.querySelectorAll("img")).toHaveLength(left);
    act(() => root.unmount());
  });

  it("disconnects the observer on unmount", () => {
    const { unmount } = renderImage({ loading: "eager" });

    unmount();

    expect(FakeResizeObserver.instances[0]!.disconnected).toBe(true);
  });

  it("observes the remounted element after a failure, not the one it replaced", () => {
    const { img, rerender } = renderImage({ loading: "eager" });

    act(() => fireEvent.error(img()!));
    rerender(
      <Image
        src="https://example.com/dog.jpg"
        width={800}
        height={600}
        alt="a dog"
        loading="eager"
      />
    );

    const observer = FakeResizeObserver.instances.at(-1)!;
    expect(observer.observed[0]).toBe(img());
    act(() => observer.resizeTo(640));
    expect(img()!.getAttribute("sizes")).toBe("700px");
  });

  it("measures once when ResizeObserver is missing, rather than staying empty", () => {
    vi.stubGlobal("ResizeObserver", undefined);
    const rect = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockReturnValue({ width: 612 } as DOMRect);

    const { img } = renderImage({ loading: "eager" });

    expect(img()!.getAttribute("sizes")).toBe("700px");
    rect.mockRestore();
  });

  it("keeps the alt off the sourceless img until it is measured", () => {
    const { img } = renderImage({ loading: "eager" });
    expect(img()!.getAttribute("alt")).toBe("");

    act(() => FakeResizeObserver.instances[0]!.resizeTo(612));
    expect(img()!.getAttribute("alt")).toBe("a cat");
  });

  it("ignores a box that is not laid out yet", () => {
    const { img } = renderImage({ loading: "eager" });

    act(() => FakeResizeObserver.instances[0].resizeTo(0));

    expect(img()!.hasAttribute("srcset")).toBe(false);
  });

  it("does not measure an eager image whose sizes is written", () => {
    renderImage({ loading: "eager", sizes: "50vw" });

    expect(FakeResizeObserver.instances).toHaveLength(0);
  });

  it("shows _micro's placeholder inline behind an eager image being measured", () => {
    const placeholder = "data:image/jpeg;base64,AAAA";
    const { container } = render(
      <Image _micro={{ src: SRC, width: 800, height: 600, placeholder }} loading="eager" />
    );

    const box = container.querySelector("img")!.parentElement!;
    expect(box.style.backgroundImage).toBe(`url("${placeholder}")`);
  });

  it("takes the placeholder off once the real image has loaded", () => {
    const placeholder = "data:image/jpeg;base64,AAAA";
    const { container } = render(
      <Image _micro={{ src: SRC, width: 800, height: 600, placeholder }} loading="eager" />
    );
    const img = container.querySelector("img")!;

    act(() => fireEvent.load(img));

    expect(img.parentElement!.style.backgroundImage).toBe("");
  });

  it("honours an explicit sizes prop", () => {
    const { img } = renderImage({ loading: "eager", sizes: "(max-width: 40em) 100vw, 40em" });

    expect(img()!.getAttribute("sizes")).toBe("(max-width: 40em) 100vw, 40em");
  });
});

describe("Image — renders", () => {
  /** Every url an image builds goes through this once per source, so calls count the url work. */
  const encodeSpy = () => vi.spyOn(globalThis, "encodeURIComponent");
  const eagerMicro = {
    src: SRC,
    width: 800,
    height: 600,
    placeholder: "data:image/webp;base64,AA",
  };

  it("builds no url when a parent re-renders with equal inline options", () => {
    const image = () => (
      <Image src={SRC} width={800} height={600} alt="a cat" generatorOptions={{ quality: 60 }} />
    );
    const { rerender, container } = render(image());
    const before = container.innerHTML;
    const encode = encodeSpy();

    rerender(image());

    expect(encode).not.toHaveBeenCalled();
    expect(container.innerHTML).toBe(before);
  });

  it.each([
    [{ quality: 70 }, "quality=70"],
    [{ format: "webp" }, "format=webp"],
    [{ blur: 9 }, "blur=9"],
  ])("rebuilds the srcset when generatorOptions becomes %o", (generatorOptions, expected) => {
    const { img, rerender } = renderImage();
    expect(img()!.srcset).not.toContain(expected);

    rerender(
      <Image src={SRC} width={800} height={600} alt="a cat" generatorOptions={generatorOptions} />
    );

    expect(img()!.srcset).toContain(expected);
  });

  it("does not render again when a lazy image loads", () => {
    const onRender = vi.fn();
    const { container } = render(
      <React.Profiler id="image" onRender={onRender}>
        <Image src={SRC} width={800} height={600} alt="a cat" />
      </React.Profiler>
    );

    act(() => fireEvent.load(container.querySelector("img")!));

    expect(onRender).toHaveBeenCalledTimes(1);
  });

  it("shows no placeholder behind an image that loaded while it was lazy", () => {
    const { container, rerender } = render(<Image _micro={eagerMicro} />);
    act(() => fireEvent.load(container.querySelector("img")!));

    rerender(<Image _micro={eagerMicro} loading="eager" />);

    expect(container.querySelector("img")!.parentElement!.style.backgroundImage).toBe("");
  });

  it("builds no placeholder url for a measured image, which never shows one", () => {
    const encode = encodeSpy();

    renderImage({ loading: "eager" });

    // the srcset's
    expect(encode.mock.calls.filter(([value]) => value === SRC)).toHaveLength(1);
  });
});

describe("Image — failure", () => {
  it("removes the img when the rendered element itself fails", () => {
    const { img } = renderImage();
    expect(img()).not.toBeNull();

    act(() => fireEvent.error(img()!));

    expect(img()).toBeNull();
  });

  it("tries again when the caller points at a different src", () => {
    const { img, rerender } = renderImage();

    act(() => fireEvent.error(img()!));
    expect(img()).toBeNull();

    rerender(<Image src="https://example.com/dog.jpg" width={800} height={600} alt="a dog" />);

    // a boolean would have latched here and rendered nothing forever
    expect(img()).not.toBeNull();
  });
});

describe("Image — _micro", () => {
  const MICRO = { src: "https://example.com/hero.jpg", width: 1600, height: 900 };

  function ratio(container: HTMLElement) {
    return (container.firstElementChild as HTMLElement).style.getPropertyValue("--ratio");
  }

  it("takes src and the aspect ratio from _micro when nothing is written", () => {
    const { container } = render(<Image _micro={MICRO} alt="hero" />);

    expect(container.querySelector("img")!.getAttribute("src")).toBe(
      `${PROXY}?image=${encodeURIComponent(MICRO.src)}&width=500&blur=5`
    );
    expect(ratio(container)).toBe(String(1600 / 900));
  });

  it("uses a written src over _micro's", () => {
    const { container } = render(<Image _micro={MICRO} src={SRC} alt="hero" />);

    expect(container.querySelector("img")!.getAttribute("src")).toContain(encodeURIComponent(SRC));
  });

  it("uses a written width and height over _micro's", () => {
    const { container } = render(<Image _micro={MICRO} width={800} height={400} alt="hero" />);

    expect(ratio(container)).toBe("2");
  });

  it("ignores a lone written width and keeps _micro's ratio", () => {
    // 800 / 900 would squash a 16:9 image into a near-square box
    const { container } = render(<Image _micro={MICRO} width={800} alt="hero" />);

    expect(ratio(container)).toBe(String(1600 / 900));
  });

  it("ignores a lone written height and keeps _micro's ratio", () => {
    const { container } = render(<Image _micro={MICRO} height={400} alt="hero" />);

    expect(ratio(container)).toBe(String(1600 / 900));
  });

  it("tries again when _micro points at a different src", () => {
    const { container, rerender } = render(<Image _micro={MICRO} alt="hero" />);

    act(() => fireEvent.error(container.querySelector("img")!));
    expect(container.querySelector("img")).toBeNull();

    rerender(<Image _micro={{ ...MICRO, src: "https://example.com/dog.jpg" }} alt="hero" />);

    expect(container.querySelector("img")).not.toBeNull();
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
});

describe("bug ledger", () => {
  it("BUG-10: first paint should carry a srcset for the preload scanner", () => {
    const { img } = renderImage();

    expect(img()!.getAttribute("srcset")).not.toBeNull();
  });

  it("BUG-10: first paint should carry a sizes attribute", () => {
    const { img } = renderImage();

    expect(img()!.getAttribute("sizes")).not.toBeNull();
  });

  it("BUG-1: no image should be fetched whose bytes are discarded", () => {
    const { img } = renderImage();

    // nothing constructs `new Image()` any more, so there is no fetch outside
    // the element; the invariant below still holds if one is ever added back
    expect(FakeImage.instances).toHaveLength(0);

    const rendered = new Set(
      [
        img()!.getAttribute("src"),
        ...img()!
          .srcset.split(", ")
          .map((c) => c.split(" ")[0]),
      ].filter(Boolean)
    );

    for (const instance of FakeImage.instances) {
      expect(rendered.has(instance.src)).toBe(true);
    }
  });

  it("BUG-2: the placeholder should request the blur radius the component passes", () => {
    const { img } = renderImage();

    expect(img()!.getAttribute("src")).toContain("blur=5");
  });
});
