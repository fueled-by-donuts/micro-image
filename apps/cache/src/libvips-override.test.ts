import { describe, it, expect } from "vitest";
import { assertLibvipsOverride, mappedLibvips } from "./libvips-override";

const stock = "/app/node_modules/@img/sharp-libvips-linux-x64/lib/libvips-cpp.so.8.18.3";
const custom = "/opt/libvips-cpp.so.8.18.3";

/** Two mappings per library, the way the loader maps text and data separately. */
const maps = (...paths: string[]) =>
  [
    "00400000-00452000 r-xp 00000000 08:02 173521 /usr/local/bin/node",
    ...paths.flatMap((path) => [
      `7f10a0000000-7f10a0100000 r--p 00000000 00:2a 4242                       ${path}`,
      `7f10a0100000-7f10a1000000 r-xp 00100000 00:2a 4242                       ${path}`,
    ]),
    "7ffc0a000000-7ffc0a021000 rw-p 00000000 00:00 0                          [stack]",
    "7f10b0000000-7f10b0021000 rw-p 00000000 00:00 0 ",
  ].join("\n");

describe("mappedLibvips", () => {
  it("names each library once and ignores other mappings", () => {
    expect(mappedLibvips(maps(custom, "/lib/libc.so.6"))).toEqual([custom]);
    expect(mappedLibvips(maps())).toEqual([]);
  });

  it("keeps spaces in a path", () => {
    expect(mappedLibvips(maps("/my libs/libvips-cpp.so.8"))).toEqual(["/my libs/libvips-cpp.so.8"]);
  });
});

describe("assertLibvipsOverride", () => {
  it("reads nothing when no override is configured", () => {
    const read = () => {
      throw new Error("not on linux");
    };

    expect(() => assertLibvipsOverride(undefined, read)).not.toThrow();
    expect(() => assertLibvipsOverride("", read)).not.toThrow();
  });

  it("accepts the override when it is the only libvips loaded", () => {
    expect(() => assertLibvipsOverride(custom, () => maps(custom))).not.toThrow();
  });

  it("refuses to boot when the preload was ignored", () => {
    expect(() => assertLibvipsOverride(custom, () => maps(stock))).toThrow(stock);
  });

  it("refuses to boot when both libraries are loaded", () => {
    expect(() => assertLibvipsOverride(custom, () => maps(custom, stock))).toThrow("and");
  });
});
