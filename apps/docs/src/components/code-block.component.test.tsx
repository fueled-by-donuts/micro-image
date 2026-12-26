// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import React from "react";
import { afterEach, expect, it } from "vitest";
import CodeBlock from "./code-block.component";

afterEach(cleanup);

it("shows the code exactly as written, where the copy button looks for it", () => {
  const code = `import Image from "@micro-image/image";\n\n<Image src="./a.jpg" width={3} />`;
  const { container } = render(
    <CodeBlock title="app.tsx" language="tsx">
      {code}
    </CodeBlock>
  );

  // document-script.ts copies the first `code` under `data-code`
  const listing = container.querySelector("[data-copy]")!.closest("[data-code]")!;
  expect(listing.querySelector("code")!.textContent).toBe(code);
});
