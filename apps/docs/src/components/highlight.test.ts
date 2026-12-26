import { describe, expect, it } from "vitest";
import { highlight, type Language } from "./highlight";

const samples: Array<[Language, string]> = [
  [
    "tsx",
    `import Image from "@micro-image/image";

// the hero starts from the HTML
export default function Hero() {
  return <Image src="/dunes.jpg" width={5272} sizes="100vw" />;
}`,
  ],
  ["sh", `docker run -p 4000:4000 \\\n  -e CACHE_DIR=/cache ghcr.io/x # a comment`],
  ["http", "GET /cache?width=800 HTTP/1.1\nAccept: image/avif,*/*"],
];

const kindOf = (code: string, language: Language, text: string) =>
  highlight(code, language).find((token) => token.text === text)?.kind;

describe("highlight", () => {
  it.each(samples)("keeps every character of a %s sample", (language, code) => {
    const joined = highlight(code, language)
      .map((token) => token.text)
      .join("");

    expect(joined).toBe(code);
  });

  it("tells the parts of JSX apart", () => {
    const code = samples[0][1];

    expect(kindOf(code, "tsx", "import")).toBe("keyword");
    expect(kindOf(code, "tsx", `"/dunes.jpg"`)).toBe("string");
    expect(kindOf(code, "tsx", "<Image")).toBe("tag");
    expect(kindOf(code, "tsx", "sizes")).toBe("attribute");
    expect(kindOf(code, "tsx", "// the hero starts from the HTML")).toBe("comment");
  });

  it("keeps an attribute's value in one piece across lines", () => {
    const value = `"https://example.com/a.jpg 100w,\n  https://example.com/b.jpg 200w"`;

    expect(kindOf(`<img srcset=${value}>`, "tsx", value)).toBe("string");
  });

  it("does not colour a keyword inside a longer word or a string", () => {
    const tokens = highlight(`const important = "import from";`, "tsx");

    expect(tokens.filter((token) => token.kind === "keyword").map((token) => token.text)).toEqual([
      "const",
    ]);
  });
});
