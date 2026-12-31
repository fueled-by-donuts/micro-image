import type { NextApiRequest, NextApiResponse } from "next";
import { expect, it, vi } from "vitest";
import handler from "../pages/api/not-found";

function ask(url: string) {
  const response = {
    status: vi.fn<(code: number) => unknown>().mockReturnThis(),
    setHeader: vi.fn<() => unknown>().mockReturnThis(),
    send: vi.fn<(text: string) => void>(),
  };
  handler({ url } as NextApiRequest, response as unknown as NextApiResponse);
  return { status: response.status.mock.calls[0][0], text: response.send.mock.calls[0][0] };
}

it("stays a 404, and lists the closest pages first", () => {
  const { status, text } = ask("/how-it-work.md?x=1");
  expect(status).toBe(404);
  expect(text).toContain("There is no page at /how-it-work.md.");
  expect(text.match(/^- .*$/gm)?.[0]).toBe(
    "- [How It Works](https://docs.example.com/how-it-works.md)"
  );
  expect(text).toContain("https://docs.example.com/install.md");
});
