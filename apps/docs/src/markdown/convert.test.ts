// @vitest-environment jsdom
import { expect, it } from "vitest";
import { toMarkdown } from "./convert";

const convert = (html: string) =>
  toMarkdown(new DOMParser().parseFromString(`<main>${html}</main>`, "text/html"));

it("keeps headings, links, code and lists", () => {
  expect(
    convert(
      `<h2 id="a"><a href="#a">Title</a></h2><p>Set <code>src</code>, see <a href="/usage#first">Usage</a>.</p><ul><li>One</li><li>Two</li></ul>`
    )
  ).toBe(
    "## Title\n\nSet `src`, see [Usage](https://docs.example.com/usage.md#first).\n\n- One\n- Two"
  );
});

it("names a listing's file, and leaves the copy button out", () => {
  expect(
    convert(
      `<div data-code><div>app.tsx<button>Copy</button></div><pre><code><span>&lt;Image</span><!-- --><span> /&gt;</span></code></pre></div>`
    )
  ).toBe("app.tsx:\n\n```tsx\n<Image />\n```");
});

it("writes a table, and escapes the bars in its cells", () => {
  expect(
    convert(
      `<table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><th>x</th><td>1|2</td></tr></tbody></table>`
    )
  ).toBe("| A | B |\n| --- | --- |\n| x | 1\\|2 |");
});

it("says which option a figure shows, and what the others are", () => {
  expect(
    convert(
      `<div role="radiogroup" aria-label="Screen"><label><input type="radio" checked><span>Laptop</span></label><label><input type="radio"><span>Phone</span></label></div>`
    )
  ).toBe("Screen: Laptop (or Phone)");
});

it("leaves out what only a script fills in, and what is hidden", () => {
  expect(
    convert(
      `<p>Measuring the file…</p><dl><dt>Box</dt><dd>…</dd><dt>Time</dt><dd><span aria-hidden="true">999 ms</span><span>5 ms</span></dd></dl><nav>Next</nav>`
    )
  ).toBe("- Time: 5 ms");
});

it("puts a space where only CSS keeps two things apart", () => {
  expect(convert(`<p>decode<span class="block">instead of 50</span></p>`)).toBe(
    "decode instead of 50"
  );
  expect(convert(`<p><span>download</span><span>instead of 50</span></p>`)).toBe(
    "download instead of 50"
  );
});
