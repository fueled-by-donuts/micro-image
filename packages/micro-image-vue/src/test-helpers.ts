import { createApp, createSSRApp, h, nextTick, shallowReactive, type Component } from "vue";
import { renderToString } from "vue/server-renderer";

/** jsdom has no ResizeObserver. Every instance is recorded, to see the ones that should not exist. */
export class FakeResizeObserver {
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

  /** Drive the callback as if the element had been resized to `width`. */
  async resizeTo(width: number) {
    this.callback(
      [{ contentRect: { width } } as unknown as ResizeObserverEntry],
      this as unknown as ResizeObserver
    );
    await nextTick();
  }
}

type Props = Record<string, unknown>;

/** Mounts `component` the way a client-side navigation would: with no HTML from a server. */
export async function mount(component: Component, initial: Props, wrap?: Component) {
  const props = shallowReactive({ ...initial });
  const container = document.createElement("div");
  const image = () => h(component, { ...props });
  const app = createApp({ render: () => (wrap ? h(wrap, null, { default: image }) : image()) });
  app.mount(container);
  // the template ref is set as the app mounts, and what watches it runs after
  await nextTick();
  return {
    container,
    img: () => container.querySelector("img"),
    unmount: () => app.unmount(),
    async setProps(changes: Props) {
      Object.assign(props, changes);
      await nextTick();
    },
  };
}

/** What the browser has once it parsed the server's HTML, before any of our JavaScript. */
export async function serverHtml(component: Component, props: Props) {
  const container = document.createElement("div");
  container.innerHTML = await renderToString(createSSRApp(component, props));
  return {
    container,
    img: () => container.querySelector("img")!,
    async hydrate() {
      const app = createSSRApp(component, props);
      app.mount(container);
      await nextTick();
      return () => app.unmount();
    },
  };
}
