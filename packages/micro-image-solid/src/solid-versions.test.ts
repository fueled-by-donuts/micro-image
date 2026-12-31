/**
 * @vitest-environment jsdom
 */
import type { Context } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { isInServerHtml, providerOf } from "./solid-versions";

const solid = vi.hoisted(() => ({ sharedConfig: {} as object }));
vi.mock("solid-js", () => solid);

afterEach(() => vi.unstubAllGlobals());

// Read from solid-js 1.9.21 and 2.0.6. `examples/run.mjs` builds an app on each.
describe("whether an image is in the server's HTML", () => {
  it.each([
    ["Solid 1, no hydration on the page", {}, false],
    ["Solid 1, hydrating", { context: { id: "", count: 0 } }, true],
    ["Solid 1, hydrating but past the server's nodes", { context: { id: "" }, done: true }, false],
    ["Solid 1, after hydration", { context: null }, false],
    ["Solid 2, hydrating", { hydrating: true }, true],
    ["Solid 2, a streamed boundary's own nodes", { hydrating: true, isClaiming: () => true }, true],
    ["Solid 2, new nodes meanwhile", { hydrating: true, isClaiming: () => false }, false],
    ["Solid 2, after hydration", { hydrating: false }, false],
  ])("%s", (_, sharedConfig, expected) => {
    solid.sharedConfig = sharedConfig;

    expect(isInServerHtml()).toBe(expected);
  });

  it("is always so on the server", () => {
    vi.stubGlobal("window", undefined);

    expect(isInServerHtml()).toBe(true);
  });
});

it("finds the provider of a context in both versions", () => {
  const Provider = () => null;
  const solid1 = { id: Symbol("context"), Provider, defaultValue: 0 };
  const solid2 = Object.assign(() => null, { id: Symbol("context"), defaultValue: 0 });

  expect(providerOf(solid1 as unknown as Context<number>)).toBe(Provider);
  expect(providerOf(solid2 as unknown as Context<number>)).toBe(solid2);
});
