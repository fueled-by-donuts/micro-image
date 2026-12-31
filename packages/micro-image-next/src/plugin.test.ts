import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";
import { afterEach, describe, expect, it, vi } from "vitest";
import { withMicroImage } from "./plugin";

afterEach(() => vi.unstubAllEnvs());

const metaOptions = (config: NextConfig) => {
  const rule = config.turbopack!.rules!["**/*"] as {
    loaders: { loader: string; options: { origin?: string; cacheDirectory: string } }[];
  };
  return rule.loaders[0].options;
};

describe("withMicroImage", () => {
  it("keeps the config it is given, its own rules included", () => {
    const config = withMicroImage({
      basePath: "/docs",
      turbopack: { root: "/repo", rules: { "*.svg": { loaders: ["svg"], as: "*.js" } } },
    });

    expect(config.basePath).toBe("/docs");
    expect(config.turbopack!.root).toBe("/repo");
    expect(Object.keys(config.turbopack!.rules!)).toEqual(["**/*.{js,jsx,tsx}", "**/*", "*.svg"]);
  });

  it.each(["image", "next", "react"])(
    "sends a file that imports @micro-image/%s to its JSX loader",
    (name) => {
      const rule = withMicroImage().turbopack!.rules!["**/*.{js,jsx,tsx}"] as {
        condition: { all: [unknown, { content: RegExp }] };
      };

      expect(`import Image from "@micro-image/${name}";`).toMatch(rule.condition.all[1].content);
    }
  );

  it("tells @micro-image/react that its images are read, and keeps the app's own env", () => {
    expect(withMicroImage({ env: { API: "https://api.example" } }).env).toEqual({
      API: "https://api.example",
      MICRO_IMAGE_PLUGIN: "next",
    });
  });

  it("adds its loaders to webpack before the app's own function runs", () => {
    const seen: number[] = [];
    const config = withMicroImage({
      webpack(webpackConfig) {
        seen.push(webpackConfig.module.rules.length);
        return webpackConfig;
      },
    });
    const webpackConfig = { module: { rules: [] } };

    expect(config.webpack!(webpackConfig, {} as never)).toBe(webpackConfig);
    expect(seen).toEqual([2]);
  });

  it("tells webpack's cache apart two builds with different origins", () => {
    const identFor = (origin: string) => {
      const rules: { resourceQuery?: RegExp; use: { ident: string }[] }[] = [];
      withMicroImage({}, { origin }).webpack!({ module: { rules } }, {} as never);
      return rules.find((rule) => rule.resourceQuery)!.use[0].ident;
    };

    expect(identFor("https://one.example")).toBe(identFor("https://one.example"));
    expect(identFor("https://one.example")).not.toBe(identFor("https://two.example"));
  });

  it("wraps a config function without losing what it returns", async () => {
    const config = withMicroImage(async (phase) => ({ basePath: `/${phase}` }), {
      origin: "https://site.example",
    });

    const resolved = await config("phase-production-build", { defaultConfig: {} });
    expect(resolved.basePath).toBe("/phase-production-build");
    expect(metaOptions(resolved).origin).toBe("https://site.example");
  });

  it("builds with origin, and leaves it out when there is none for the loader to report", () => {
    vi.stubEnv("NODE_ENV", "production");

    expect(metaOptions(withMicroImage({}, { origin: "https://a.example" })).origin).toBe(
      "https://a.example"
    );
    expect(metaOptions(withMicroImage()).origin).toBeUndefined();
  });

  it("passes Turbopack only what JSON keeps, or Next stops before the loader runs", () => {
    vi.stubEnv("NODE_ENV", "production");

    for (const options of [{}, { origin: "https://a.example" }]) {
      const passed = metaOptions(withMicroImage({}, options));
      expect(JSON.parse(JSON.stringify(passed))).toStrictEqual(passed);
    }
  });

  it("points the proxy at the dev server in dev, whatever the built site's origin", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("PORT", "3005");
    const options = { origin: "https://a.example" };

    expect(metaOptions(withMicroImage({}, options)).origin).toBe("http://localhost:3005");
    expect(
      metaOptions(withMicroImage({}, { ...options, devOrigin: "http://host.docker.internal:3000" }))
        .origin
    ).toBe("http://host.docker.internal:3000");

    vi.stubEnv("__NEXT_EXPERIMENTAL_HTTPS", "1");
    expect(metaOptions(withMicroImage({}, options)).origin).toBe("https://localhost:3005");
  });

  it("keeps metadata under the output directory's cache, which survives a build", () => {
    expect(metaOptions(withMicroImage({ distDir: "out" })).cacheDirectory).toBe(
      join("out", "cache", "micro-image")
    );
  });

  it("tells server components where the proxy is, and leaves an unset one to the environment", () => {
    const options = { cacheProxyUrl: "https://i.example/cache", lookupTimeout: 500 };

    expect(withMicroImage({ env: { OWN: "1" } }, options).env).toEqual({
      OWN: "1",
      MICRO_IMAGE_PLUGIN: "next",
      MICRO_IMAGE_PROXY_URL: "https://i.example/cache",
      MICRO_IMAGE_LOOKUP_TIMEOUT: "500",
    });
    expect(withMicroImage({ env: { OWN: "1" } }).env).toEqual({
      OWN: "1",
      MICRO_IMAGE_PLUGIN: "next",
    });
  });

  it("sends files that import the server component to the JSX loader", () => {
    const rule = withMicroImage().turbopack!.rules!["**/*.{js,jsx,tsx}"] as {
      condition: { all: [unknown, { content: RegExp }] };
    };

    expect(rule.condition.all[1].content.test('from "@micro-image/next/server"')).toBe(true);
    expect(rule.condition.all[1].content.test('from "@micro-image/next/plugin"')).toBe(false);
  });

  it("names loaders that exist", () => {
    for (const name of ["jsx-loader", "meta-loader"]) {
      expect(existsSync(fileURLToPath(new URL(`./${name}.ts`, import.meta.url)))).toBe(true);
    }
  });
});
