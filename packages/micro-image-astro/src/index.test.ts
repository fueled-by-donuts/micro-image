import { describe, expect, it } from "vitest";
import microImage, { type MicroImageOptions } from "./index";

interface ConfigPlugin {
  name: string;
  load(id: string): string | undefined;
}

/** What `Image.astro` reads from the integration's options. */
function loadConfig(options: MicroImageOptions, command: "build" | "dev") {
  let plugins: ConfigPlugin[] = [];
  const setup = microImage(options).hooks["astro:config:setup"] as (context: unknown) => void;
  setup({
    command,
    updateConfig: (config: { vite: { plugins: ConfigPlugin[] } }) => {
      plugins = config.vite.plugins;
    },
  });
  const plugin = plugins.find(({ name }) => name === "@micro-image/astro:config")!;
  return JSON.parse(
    plugin.load("\0virtual:micro-image/config")!.replace(/^export default |;$/g, "")
  );
}

describe("the options Image.astro reads", () => {
  it("uses the proxy it is given", () => {
    const options = { cacheProxyUrl: "https://i.example/cache", provider: "ipx" } as const;

    expect(loadConfig(options, "build")).toEqual(options);
  });

  it("falls back to the local proxy in dev, even for an unset environment variable", () => {
    expect(loadConfig({ cacheProxyUrl: undefined }, "dev")).toEqual({
      provider: "micro-image",
      cacheProxyUrl: "http://localhost:4000/cache",
    });
  });

  it("stops a build that names no proxy", () => {
    expect(() => loadConfig({}, "build")).toThrow("pass `cacheProxyUrl` to microImage()");
  });
});
