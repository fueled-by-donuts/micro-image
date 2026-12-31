import { describe, expect, it } from "vitest";
import microImage, { type MicroImageOptions } from "./index";
import * as providers from "./providers";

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
  // The module imports the provider from the built package, so the test hands it the source.
  const [, name, value] = plugin
    .load("\0virtual:micro-image/config")!
    .match(/^import \{ (\w+) as provider \} from "\/.*\/providers\.mjs";\nexport default (.*);$/)!;
  const [, provider] = Object.entries(providers).find(([key]) => key === name)!;
  return new Function("provider", `return ${value}`)(provider);
}

describe("the options Image.astro reads", () => {
  it("uses the proxy it is given", () => {
    const options = { cacheProxyUrl: "https://i.example/cache", provider: providers.ipx };

    expect(loadConfig(options, "build")).toEqual({
      ...options,
      providerName: "ipx",
    });
  });

  it("falls back to the local proxy in dev, even for an unset environment variable", () => {
    expect(loadConfig({ cacheProxyUrl: undefined }, "dev")).toEqual({
      provider: providers.microImage,
      providerName: "microImage",
      cacheProxyUrl: "http://localhost:4000/cache",
    });
  });

  it("imports the provider by name, because a function cannot be written into the site", () => {
    for (const provider of Object.values(providers)) {
      expect(loadConfig({ provider }, "dev").provider).toBe(provider);
    }
  });

  it.each([
    ["a name", "ipx", 'provider is "ipx"'],
    ["a function it cannot import", () => () => "", "provider is another function"],
  ])("refuses %s, and says what to import", (_, provider, message) => {
    const options = { provider } as unknown as MicroImageOptions;

    expect(() => microImage(options)).toThrow(message);
    expect(() => microImage(options)).toThrow('from "@micro-image/astro/providers"');
  });

  it("stops a build that names no proxy", () => {
    expect(() => loadConfig({}, "build")).toThrow("pass `cacheProxyUrl` to microImage()");
  });
});
