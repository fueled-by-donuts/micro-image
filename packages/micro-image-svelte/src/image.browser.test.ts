import { flushSync, hydrate, mount, unmount } from "svelte";
import { afterEach, beforeEach, describe, expect, inject, it, vi } from "vitest";
import type { ImageProps } from "./markup";
import { reactiveProps } from "./test-props.svelte";
import { _micro, eagerImage } from "./test-image";
import Page from "./test-page.svelte";

/** jsdom has no ResizeObserver and lays nothing out. */
let observers: { resizeTo(width: number): void; disconnected: boolean }[];
let mounted: Record<string, unknown> | undefined;

beforeEach(() => {
  observers = [];
  vi.stubGlobal(
    "ResizeObserver",
    class {
      disconnected = false;
      constructor(private callback: (entries: unknown[]) => void) {
        observers.push(this);
      }
      observe() {}
      disconnect() {
        this.disconnected = true;
      }
      resizeTo(width: number) {
        this.callback([{ contentRect: { width } }]);
        flushSync();
      }
    }
  );
  // run the measured frame at once, so a resize reads as one synchronous step
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    callback(0);
    return 0;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {});
});

afterEach(async () => {
  if (mounted) await unmount(mounted);
  mounted = undefined;
  document.body.innerHTML = "";
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function setup(image: Partial<ImageProps> = {}, inServerHtml = false) {
  const props = reactiveProps({
    ...eagerImage,
    image: { ...eagerImage.image, ...image } as ImageProps,
  });
  mounted = (inServerHtml ? hydrate : mount)(Page, { target: document.body, props });
  flushSync();
  const img = () => document.querySelector("img");
  const change = (next: Partial<ImageProps>) => {
    props.image = { ...props.image, ...next } as ImageProps;
    flushSync();
  };
  return { img, change };
}

const fire = (img: HTMLImageElement | null, type: "load" | "error") => {
  img!.dispatchEvent(new Event(type));
  flushSync();
};

describe("an eager image the browser renders", () => {
  it("asks for nothing until its box is measured, then for the exact width", () => {
    const { img } = setup();

    expect(img()!.hasAttribute("srcset")).toBe(false);
    expect(img()!.hasAttribute("src")).toBe(false);
    expect(img()!.alt).toBe("");

    observers[0].resizeTo(432);
    expect(img()!.sizes).toBe("500px");
    expect(img()!.srcset).toContain("1200w");
    expect(img()!.alt).toBe("Hero");
  });

  it("only ever widens", () => {
    const { img } = setup();

    observers[0].resizeTo(0);
    expect(img()!.hasAttribute("srcset")).toBe(false);
    observers[0].resizeTo(600);
    observers[0].resizeTo(300);
    expect(img()!.sizes).toBe("600px");
    observers[0].resizeTo(900);
    expect(img()!.sizes).toBe("900px");
  });

  it("is not measured with a written sizes", () => {
    const { img } = setup({ sizes: "50vw" });

    expect(observers).toHaveLength(0);
    expect(img()!.sizes).toBe("50vw");
  });

  it("shows the placeholder until it has loaded", () => {
    const { img } = setup();
    const box = img()!.parentElement!;

    expect(box.style.backgroundImage).toContain("AAAA");
    fire(img(), "load");
    expect(box.style.backgroundImage).toBe("");
  });
});

describe("a lazy image", () => {
  it("takes its width from the browser", () => {
    const { img } = setup({ loading: "lazy" });

    expect(observers).toHaveLength(0);
    expect(img()!.sizes).toBe("auto, (max-width: 1200px) 100vw, 1200px");
  });

  it("goes when it fails, and comes back for another src", () => {
    const { img, change } = setup({ loading: "lazy" });

    fire(img(), "error");
    expect(img()).toBeNull();

    change({ _micro: { ..._micro, src: "https://site.example/other.jpg" } });
    expect(img()!.srcset).toContain("other.jpg");
  });
});

describe("an eager image in the server's HTML", () => {
  /** Hydrates, and records what was written to the image on the way. */
  function hydrateServerHtml(prepare: (img: HTMLImageElement) => void = () => {}) {
    const warn = vi.spyOn(console, "warn");
    document.body.innerHTML = inject("serverHtml");
    const before = document.querySelector("img")!;
    prepare(before);
    const setAttribute = vi.spyOn(before, "setAttribute");
    const result = setup({}, true);
    return { ...result, before, setAttribute, warn };
  }

  it("is left as the server wrote it", () => {
    const { img, before, setAttribute, warn } = hydrateServerHtml();

    expect(img()).toBe(before);
    expect(img()!.sizes).toBe("(max-width: 1200px) 100vw, 1200px");
    expect(setAttribute).not.toHaveBeenCalled();
    expect(observers).toHaveLength(0);
    expect(warn).not.toHaveBeenCalled();
  });

  it("drops the placeholder of one that loaded before hydration", () => {
    const { img } = hydrateServerHtml((image) => {
      Object.defineProperty(image, "complete", { value: true });
      Object.defineProperty(image, "naturalWidth", { value: 1200 });
    });

    expect(img()!.parentElement!.style.backgroundImage).toBe("");
  });

  it("removes one that failed before hydration", async () => {
    const { img } = hydrateServerHtml((image) => {
      Object.defineProperty(image, "complete", { value: true });
      image.decode = () => Promise.reject(new Error("broken"));
    });

    await vi.waitFor(() => expect(img()).toBeNull());
  });

  it("follows a changed src", () => {
    const { img, change } = hydrateServerHtml();

    change({ _micro: { ..._micro, src: "https://site.example/other.jpg" } });
    expect(img()!.srcset).toContain("other.jpg");
    expect(img()!.sizes).toBe("(max-width: 1200px) 100vw, 1200px");
  });
});
