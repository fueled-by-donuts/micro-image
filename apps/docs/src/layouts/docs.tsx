import cx from "classnames";
import type { ReactElement } from "react";
import { keepName } from "../components/prose.component";
import { nav } from "./nav";
import SiteLayout, { NavList, useIsCurrent, type PageMeta, type Sections } from "./site";

export type { Sections };

/** The page script marks the section in view. These pages ship no React to do it. */
function OnThisPage({ sections }: { sections: Sections }) {
  return (
    <nav aria-label="On this page" data-on-this-page className="text-sm">
      <p className="mb-2 font-semibold">On This Page</p>
      <ul>
        {Object.entries(sections).map(([id, title]) => (
          <li key={id}>
            <a
              href={`#${id}`}
              className="block py-1.5 leading-snug text-muted transition-colors duration-150 hover:text-ink aria-[current=location]:text-signal-ink"
            >
              {keepName(title)}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function PreviousAndNext() {
  const isCurrent = useIsCurrent();
  const links = nav.flatMap((group) => group.links);
  const index = links.findIndex((link) => isCurrent(link.href));
  const previous = links[index - 1];
  const next = links[index + 1];
  const linkClass =
    "group flex min-h-16 flex-col justify-center gap-0.5 py-3 text-muted transition-colors duration-150 hover:text-ink";

  return (
    <nav
      aria-label="Previous and next page"
      className="mt-20 grid grid-cols-2 border-t border-line text-sm"
    >
      <div>
        {previous && (
          <a href={previous.href} className={linkClass}>
            Previous
            <span className="text-base font-semibold text-ink">{previous.label}</span>
          </a>
        )}
      </div>
      <div className="border-l border-line pl-6 text-right">
        {next && (
          <a href={next.href} className={linkClass}>
            Next
            <span className="text-base font-semibold text-ink">{next.label}</span>
          </a>
        )}
      </div>
    </nav>
  );
}

/**
 * The layout of a docs page, for its `getLayout`. `sections` fills "On This Page".
 * `wide` gives that column to the page's figures, and the sections go in the sidebar.
 */
export default function docsLayout({
  sections,
  wide = false,
  ...meta
}: PageMeta & { sections?: Sections; wide?: boolean }) {
  return function getLayout(page: ReactElement) {
    return (
      <SiteLayout
        {...meta}
        title={`${meta.title} · micro-image`}
        sections={wide ? sections : undefined}
      >
        <div className="mx-auto flex w-full max-w-[88rem] px-5 sm:px-8">
          {/* wider than its text at both sides: a row's fill, and the focus ring around it */}
          <div className="sticky top-14 -ml-4 hidden h-[calc(100dvh-3.5rem)] w-60 shrink-0 overflow-y-auto border-r border-line py-10 pr-6 pl-4 lg:block">
            <nav aria-label="All pages">
              <NavList sections={wide ? sections : undefined} follow />
            </nav>
          </div>
          <main id="content" className="min-w-0 grow py-10 lg:pl-12 xl:py-14 xl:pl-16">
            <div className={cx("mx-auto lg:mx-0", wide ? "max-w-[60rem]" : "max-w-[46rem]")}>
              {page}
              <PreviousAndNext />
            </div>
          </main>
          {sections && !wide && (
            <div className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-52 shrink-0 overflow-y-auto py-14 pl-8 xl:block">
              <OnThisPage sections={sections} />
            </div>
          )}
        </div>
      </SiteLayout>
    );
  };
}
