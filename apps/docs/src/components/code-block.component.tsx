import cx from "classnames";
import React from "react";
import { highlight, type Language, type TokenKind } from "./highlight";
import Scroll from "./scroll.component";

const colours: Record<TokenKind, string | undefined> = {
  plain: undefined,
  comment: "text-muted italic",
  string: "text-signal-ink",
  keyword: "text-muted",
  tag: "font-medium",
  attribute: "text-muted",
};

export function Highlighted({ code, language }: { code: string; language: Language }) {
  return highlight(code, language).map((token, index) => (
    <span key={index} className={colours[token.kind]}>
      {token.text}
    </span>
  ));
}

/** On a phone, a one-line listing wraps, indented after its first line. A longer one scrolls. */
export const wrapOneLine = (code: string) =>
  !code.includes("\n") &&
  "max-sm:block max-sm:pl-[2ch] max-sm:-indent-[2ch] max-sm:whitespace-pre-wrap";

/** Handled by the script in `document-script.ts`, so it works on a page with no React. */
export function CopyButton({ className }: { className?: string }) {
  return (
    <button
      type="button"
      data-copy
      className={cx(
        "group inline-grid h-8 cursor-pointer place-items-center rounded-md px-2.5 text-[0.8125rem] font-medium text-muted transition-[color,scale] duration-150 hover:text-ink active:scale-[0.97] pointer-coarse:h-10",
        className
      )}
    >
      {/* both in one cell, so the button keeps its width */}
      <span className="[grid-area:1/1] group-data-copied:invisible">Copy</span>
      <span className="invisible text-ink [grid-area:1/1] group-data-copied:visible">Copied</span>
    </button>
  );
}

/** A listing with the file it belongs in, or the place it runs, on its top edge. */
export default function CodeBlock({
  title,
  language,
  children,
  className,
}: {
  title: string;
  language: Language;
  children: string;
  className?: string;
}) {
  return (
    <div
      data-code
      className={cx("min-w-0 overflow-hidden rounded-lg border border-line bg-panel", className)}
    >
      <div className="flex min-h-10 items-center justify-between border-b border-line pr-1.5 pl-4 text-[0.8125rem] text-muted">
        {title}
        <CopyButton />
      </div>
      <Scroll as="pre" className="p-4 text-[0.8125rem] leading-6">
        <code className={cx("font-stretch-[80%]", wrapOneLine(children))}>
          <Highlighted code={children} language={language} />
        </code>
      </Scroll>
    </div>
  );
}
