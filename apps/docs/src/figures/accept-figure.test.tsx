// @vitest-environment jsdom
import { render } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { pick, resetBrowser, stubBrowser, visibleText } from "../test-helpers";
import AcceptFigure from "./accept-figure";
import { browsers } from "./browsers";
import { variantBytes } from "./ladder";

beforeEach(() => stubBrowser());
afterEach(resetBrowser);

describe("one URL asked for by different browsers", () => {
  it.each(browsers)("shows what $name sends and gets", ({ name, accept, served }) => {
    const { container } = render(<AcceptFigure />);
    pick("Browser", name);

    expect(visibleText(container.querySelector("pre")!).split("\n")).toEqual([
      "GET /cache?image=…&width=800",
      `Accept: ${accept}`,
      "",
      "200 OK",
      `Content-Type: image/${served}`,
      `Content-Length: ${variantBytes(800, served)}`,
      "Vary: Accept",
      "Cache-Control: public, max-age=2592000, …, immutable",
    ]);
  });
});
