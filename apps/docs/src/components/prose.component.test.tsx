// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it } from "vitest";
import { A, Code, P, Table } from "./prose.component";

afterEach(cleanup);

/** Every piece of text the browser can't break. */
const unbroken = (container: Element) =>
  Array.from(container.querySelectorAll(".whitespace-nowrap"), (piece) => piece.textContent);

describe("prose", () => {
  it("keeps the project's name on one line, however deep it is", () => {
    const { container } = render(
      <P>
        micro-image is <A href="/install">on npm, as micro-image</A>, and{" "}
        <strong>micro-image</strong> is on GitHub.
      </P>
    );

    expect(unbroken(container)).toEqual(["micro-image", "micro-image", "micro-image"]);
    expect(container.textContent).toBe(
      "micro-image is on npm, as micro-image, and micro-image is on GitHub."
    );
  });

  it("ends a link that leaves the site in an arrow, on the line of its last word", () => {
    render(
      <P>
        <A href="/install">Install it</A>, or read <A href="https://example.com">the issue</A>.
      </P>
    );

    expect(screen.getByRole("link", { name: "Install it" }).querySelector("svg")).toBeNull();
    const issue = screen.getByRole("link", { name: "the issue" });
    // a line can break beside a picture, and never at a word joiner
    expect(issue.querySelector(".whitespace-nowrap > svg")).not.toBeNull();
    expect(issue.textContent).toBe("the issue\u2060\u2060");
  });

  it("breaks code only when it is too long for a phone", () => {
    const { container } = render(
      <P>
        <Code>@micro-image/image</Code>
        <Code>https://images.example.com/cache?image=a.jpg</Code>
      </P>
    );

    expect(unbroken(container)).toEqual(["@micro-image/image"]);
  });
});

describe("a table", () => {
  it("names each row by its first cell, and sets text in backticks as code", () => {
    render(
      <Table
        head={["Prop", "Default"]}
        rows={[
          ["`loading`", '`"lazy"`'],
          ["`alt`", "none"],
        ]}
      />
    );

    expect(screen.getAllByRole("rowheader").map((cell) => cell.textContent)).toEqual([
      "loading",
      "alt",
    ]);
    expect(screen.getByText('"lazy"').tagName).toBe("CODE");
    expect(screen.getByText("none").tagName).toBe("TD");
  });
});
