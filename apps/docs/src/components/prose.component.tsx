import cx from "classnames";
import React from "react";
import Scroll from "./scroll.component";

type Props = React.PropsWithChildren<{ className?: string }>;

const Name = () => <span className="whitespace-nowrap">micro-image</span>;

/** Keeps the name on one line, however deep it is. A browser would break it at its hyphen. */
export function keepName(children: React.ReactNode): React.ReactNode {
  return React.Children.map(children, (child) => {
    if (typeof child === "string") {
      return child
        .split(/(micro-image)/)
        .map((part, index) => (part === "micro-image" ? <Name key={index} /> : part));
    }
    // Code looks at its text to decide how it wraps
    const isNested = React.isValidElement<React.PropsWithChildren>(child) && child.type !== Code;
    if (!isNested || !child.props.children) return child;
    return React.cloneElement(child, undefined, keepName(child.props.children));
  });
}

/** Lines of prose stop here, also on a page whose figures are wider. */
const measure = "max-w-[46rem]";

/** The top of a page: its name, then the one paragraph to read if you read one. */
export function PageHeader({ title, children }: React.PropsWithChildren<{ title: string }>) {
  return (
    <header className="mb-12">
      <h1 className="display text-4xl sm:text-5xl">{title}</h1>
      <div
        className={cx(
          measure,
          "mt-5 flex flex-col gap-4 text-lg leading-relaxed text-pretty text-muted"
        )}
      >
        {keepName(children)}
      </div>
    </header>
  );
}

export function H2({ id, children, className }: Props & { id: string }) {
  return (
    <h2
      id={id}
      className={cx("display mt-16 mb-4 text-2xl first:mt-0 sm:text-[1.75rem]", className)}
    >
      <a href={`#${id}`} className="hover:underline hover:decoration-signal hover:decoration-2">
        {keepName(children)}
      </a>
    </h2>
  );
}

export function P({ children, className }: Props) {
  return (
    <p className={cx(measure, "my-4 text-[1.0625rem] leading-[1.7] text-pretty", className)}>
      {keepName(children)}
    </p>
  );
}

export function List({ children }: Props) {
  return (
    <ul
      className={cx(
        measure,
        "my-4 flex list-disc flex-col gap-2 pl-5 text-[1.0625rem] leading-[1.7] text-pretty marker:text-muted"
      )}
    >
      {keepName(children)}
    </ul>
  );
}

export function Code({ children }: Props) {
  // `clone` closes the box where a line breaks. It also turns `text-pretty` off for the
  // whole paragraph, so only code too long for one line on a phone gets it.
  const breaks = typeof children !== "string" || children.length > 28;
  return (
    <code
      className={cx(
        "rounded-sm bg-well px-1 py-0.5 text-[0.8125em] font-stretch-[80%] ring-1 ring-line ring-inset",
        breaks ? "box-decoration-clone [overflow-wrap:anywhere]" : "whitespace-nowrap"
      )}
    >
      {children}
    </code>
  );
}

/** Ends a link that leaves the site. */
export const Leaving = () => (
  <svg
    viewBox="0 0 10 10"
    className="ml-[0.25em] inline size-[0.8em] align-baseline opacity-70"
    aria-hidden="true"
  >
    <path d="M2 8.5 8.5 2M3 2h5.5v5.5" fill="none" stroke="currentColor" strokeWidth="1.25" />
  </svg>
);

/** `alone`: not inside a sentence, so it is as tall as a button. */
export function A({ href, alone, children }: Props & { href: string; alone?: boolean }) {
  return (
    <a
      href={href}
      className={cx(
        "font-medium underline decoration-signal decoration-1 underline-offset-[3px] transition-[text-decoration-thickness] duration-150 hover:decoration-2",
        alone && "inline-block min-h-9 content-center pointer-coarse:min-h-11"
      )}
    >
      {keepName(children)}
      {href.startsWith("http") && (
        // a line can break on both sides of a picture: the word joiners stop it, so the
        // arrow stays with the last word, and the full stop with the arrow
        <span className="whitespace-nowrap" aria-hidden="true">
          {"\u2060"}
          <Leaving />
          {"\u2060"}
        </span>
      )}
    </a>
  );
}

/** The sections of a long page, for a layout with no room for them at the side. */
export function Contents({ sections }: { sections: Readonly<Record<string, string>> }) {
  return (
    <nav aria-label="On this page" className="my-10 border-y border-line py-5">
      <p className="mb-1 text-sm font-semibold">On This Page</p>
      <ul className="grid gap-x-10 sm:grid-cols-2">
        {Object.entries(sections).map(([id, title]) => (
          <li key={id}>
            <a
              href={`#${id}`}
              className="block py-2.5 text-[0.9375rem] leading-snug text-muted transition-colors duration-150 hover:text-ink"
            >
              {keepName(title)}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Names the table under it. */
export const TableTitle = ({ children }: Props) => (
  <p className="mt-8 -mb-3 text-[0.9375rem] font-semibold text-pretty">{keepName(children)}</p>
);

/** Tables under a figure that has already told their story, closed until someone wants a number. */
export function Fold({ title, children }: React.PropsWithChildren<{ title: string }>) {
  return (
    <details className="group my-6 border-y border-line">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2.5 text-[0.9375rem] font-medium decoration-signal decoration-2 underline-offset-[3px] hover:underline [&::-webkit-details-marker]:hidden">
        <svg
          viewBox="0 0 18 18"
          className="size-[18px] shrink-0 -rotate-90 fill-none stroke-muted group-open:rotate-0"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path d="m4.5 7 4.5 4.5L13.5 7" />
        </svg>
        {title}
      </summary>
      {children}
    </details>
  );
}

type Row = readonly React.ReactNode[];

/** What goes in a cell. Text in backticks becomes code, as it does in Markdown. */
const cellContent = (cell: React.ReactNode) =>
  keepName(
    typeof cell === "string"
      ? cell.split("`").map((part, index) => (index % 2 ? <Code key={index}>{part}</Code> : part))
      : cell
  );

/**
 * A table of a name, a short value and a sentence, on a phone: the name and the
 * value share a line, and the sentence goes under both.
 */
const stackedRow = "max-sm:grid max-sm:grid-cols-[auto_1fr]";
const stackedCells = [
  "",
  "max-sm:border-0 max-sm:pr-0 max-sm:text-right",
  "max-sm:col-span-2 max-sm:border-0 max-sm:px-0 max-sm:pt-0",
];

/**
 * Side-by-side numbers. Every column after the first gets a left rule, so they
 * read as columns. `highlight` is the row the page is about.
 */
export function Table({
  head,
  rows,
  highlight,
  wrap = false,
}: {
  head: Row;
  rows: readonly Row[];
  highlight?: number;
  /** For a name, a value and a sentence about it. Numbers stay on one line. */
  wrap?: boolean;
}) {
  const cellClass = (column: number) =>
    cx(
      column === 0 ? "py-2.5 pr-4" : "border-l border-line px-3 py-2.5",
      wrap && stackedCells[column]
    );

  return (
    <Scroll className="my-6 border-y border-line">
      <table
        className={cx(
          "w-full border-collapse text-left text-[0.9375rem] leading-normal tabular-nums",
          wrap && "max-sm:block max-sm:[&>*]:block"
        )}
      >
        <thead>
          <tr className={cx("border-b border-line-strong", wrap && stackedRow)}>
            {head.map((cell, column) => (
              <th
                key={column}
                scope="col"
                className={cx(
                  cellClass(column),
                  "align-bottom font-semibold",
                  wrap && column === 2 && "max-sm:sr-only"
                )}
              >
                {cellContent(cell)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr
              key={index}
              className={cx("border-b border-line last:border-0", wrap && stackedRow)}
            >
              {row.map((cell, column) =>
                column === 0 ? (
                  <th
                    key={column}
                    scope="row"
                    className={cx(
                      cellClass(column),
                      "align-top",
                      index === highlight ? "font-semibold" : "font-medium"
                    )}
                  >
                    {cellContent(cell)}
                  </th>
                ) : (
                  <td
                    key={column}
                    className={cx(
                      cellClass(column),
                      "align-top",
                      !wrap && "whitespace-nowrap",
                      index === highlight && "font-semibold"
                    )}
                  >
                    {cellContent(cell)}
                  </td>
                )
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </Scroll>
  );
}
