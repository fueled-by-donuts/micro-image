import { rolldown } from "rolldown";
import { mkdtemp, readdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";

const SRC = dirname(fileURLToPath(import.meta.url));
const PROVIDERS = join(SRC, "../../micro-image-markup/src/providers");
/** What an app that passes no provider gets, so every bundle keeps it. */
const FALLBACK = "micro-image";

/**
 * This file has no single source to sit beside, so it breaks the colocation rule
 * in `.claude/skills/testing/conventions.md`. What it tests is the package's whole
 * entry graph — `index.tsx` and `providers.ts` into `@micro-image/markup` — and the defect it
 * guards against (BUG-35) is a property of the graph, not of one module.
 */

/** Every provider module, read from disk so a newly added one is covered without an edit here. */
async function providerNames(): Promise<string[]> {
  const files = await readdir(PROVIDERS);
  return files
    .filter((file) => file.endsWith(".ts") && !file.endsWith(".d.ts"))
    .map((file) => basename(file, ".ts"))
    .filter((name) => name !== "base" && !name.endsWith(".test") && !name.endsWith(".bench"));
}

const exportName = (file: string) => file.replace(/-(\w)/g, (_, letter) => letter.toUpperCase());

/**
 * Bundles a minimal consumer that imports one provider, or none, against the package source and reports how much of
 * each provider module survived tree-shaking.
 *
 * The module graph is the assertion, not the byte count. Rolldown keeps an entry
 * in `chunk.modules` for every module it visited and sets `renderedLength` to the
 * source it actually kept, so a fully shaken provider reads as 0 — and a provider
 * dropped from the graph entirely reads as 0 too, which is the same answer.
 * Matching identifiers in the minified output would not work: minification renames
 * them. Byte counts live in `scripts/provider-size.mjs`; a budget would churn on a
 * pre-1.0 library, and the structural fact is the one worth gating on.
 *
 * Source, not `dist/`: the `test` task does not depend on `build`, and the shape of
 * the code is the subject. The packaging is already right — `sideEffects: false`
 * and real ESM. See docs/adr/0011-provider-selection.md.
 */
async function retainedProviderBytes(selected?: string): Promise<Record<string, number>> {
  const dir = await mkdtemp(join(tmpdir(), "micro-image-shake-"));
  const consumer = join(dir, "consumer.js");

  // Written without JSX so the fixture needs no transform of its own.
  await writeFile(
    consumer,
    `import { createElement } from "react";
import Image, { ImageCacheProvider } from ${JSON.stringify(join(SRC, "index.tsx"))};
${selected ? `import { ${exportName(selected)} as provider } from ${JSON.stringify(join(SRC, "providers.ts"))};` : "const provider = undefined;"}

export const App = () =>
  createElement(
    ImageCacheProvider,
    { provider, cacheProxyUrl: "https://cdn.example.com/cache" },
    createElement(Image, {
      src: "https://example.com/hero.jpg",
      width: 1600,
      height: 900,
      alt: "hero",
    }),
  );
`
  );

  const build = await rolldown({
    input: consumer,
    external: ["react", "react-dom", "react/jsx-runtime"],
    treeshake: true,
  });
  const { output } = await build.generate({ format: "esm", minify: true });
  await build.close();

  const chunk = output.find((entry) => entry.type === "chunk");
  if (!chunk || chunk.type !== "chunk") {
    throw new Error("rolldown produced no chunk for the consumer fixture");
  }

  const retained: Record<string, number> = {};
  for (const provider of await providerNames()) {
    const suffix = join("providers", `${provider}.ts`);
    const visited = Object.entries(chunk.modules).find(([id]) => id.endsWith(suffix));
    retained[provider] = visited ? visited[1].renderedLength : 0;
  }
  return retained;
}

/** The providers whose code reached the bundle, in the order `providerNames` lists them. */
const shipped = (retained: Record<string, number>) =>
  Object.keys(retained).filter((provider) => retained[provider] > 0);

describe("provider tree-shaking", () => {
  it("BUG-35: a consumer that selects one provider should ship no other", async () => {
    const providers = await providerNames();
    expect(providers).toContain(FALLBACK);
    expect(providers.length).toBeGreaterThan(1);

    for (const selected of providers) {
      const expected = providers.filter((name) => name === selected || name === FALLBACK);
      expect(shipped(await retainedProviderBytes(selected))).toEqual(expected);
    }
  }, 60_000);

  it("ships only micro-image to a consumer that selects none", async () => {
    expect(shipped(await retainedProviderBytes())).toEqual([FALLBACK]);
  }, 60_000);
});
