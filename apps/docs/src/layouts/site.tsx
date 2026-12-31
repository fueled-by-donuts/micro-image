import cx from "classnames";
import localFont from "next/font/local";
import Head from "next/head";
import { useRouter } from "next/router";
import React from "react";
import { ImageCacheProvider } from "@micro-image/image";
import { keepName, Leaving } from "../components/prose.component";
import { markdownPath, nav, repositoryUrl, siteUrl, type NavLink } from "./nav";

const archivo = localFont({
  src: "../fonts/archivo.woff2",
  weight: "400 800",
  declarations: [{ prop: "font-stretch", value: "100% 115%" }],
  variable: "--font-archivo",
  display: "swap",
  // globals.css has its faces, one for each weight and width the site uses
  fallback: ["Archivo Fallback"],
  adjustFontFallback: false,
});

const martianMono = localFont({
  src: "../fonts/martian-mono.woff2",
  weight: "300 600",
  declarations: [{ prop: "font-stretch", value: "75% 100%" }],
  variable: "--font-martian-mono",
  display: "swap",
  adjustFontFallback: false,
});

export interface PageMeta {
  title: string;
  description: string;
}

export function useIsCurrent() {
  const { asPath } = useRouter();
  // Both paths are root-relative, so any base resolves them; pathname drops query and hash.
  const current = new URL(asPath, "http://n").pathname;
  return (href: string) => current === href;
}

/** A jump inside the page loads nothing, so the phone menu would stay open over it. */
function closeMenu(event: React.MouseEvent<HTMLElement>) {
  event.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover();
}

const row =
  "flex min-h-9 items-center rounded-md px-3 text-[0.9375rem] transition-colors duration-150 pointer-coarse:min-h-11";
// in dark, `well` is as dark as the page
const otherRow = "text-muted hover:bg-well hover:text-ink dark:hover:bg-panel";

/** Section titles by the id their heading carries. */
export type Sections = Readonly<Record<string, string>>;

interface NavListProps {
  className?: string;
  /** Go under the page the reader is on. */
  sections?: Sections;
  /** Lets the page script mark the section in view. */
  follow?: boolean;
}

/** The whole site's links, grouped, for the sidebar, the phone menu and the 404 page. */
export function NavList({
  className = "flex flex-col gap-7",
  sections = {},
  follow = false,
}: NavListProps) {
  const isCurrent = useIsCurrent();
  const ownSections = Object.entries(sections).map(([id, label]) => ({ href: `#${id}`, label }));
  return (
    <ul className={className}>
      {nav.map((group) => (
        <li key={group.title}>
          <p className="mb-2 text-sm font-semibold">{group.title}</p>
          <ul className="-mx-3">
            {group.links.map((link) => {
              const current = isCurrent(link.href);
              const parts = current ? ownSections : [];
              return (
                <li key={link.href}>
                  <a
                    href={link.href}
                    aria-current={current ? "page" : undefined}
                    className={cx(
                      row,
                      current ? "bg-well font-medium text-ink dark:bg-panel" : otherRow
                    )}
                  >
                    {link.label}
                  </a>
                  {parts.length > 0 && (
                    <ul className="pl-4" data-on-this-page={follow && current ? "" : undefined}>
                      {parts.map((part) => (
                        <li key={part.href}>
                          <a
                            href={part.href}
                            onClick={closeMenu}
                            className={cx(
                              row,
                              otherRow,
                              "py-1.5 leading-snug aria-[current=location]:text-signal-ink"
                            )}
                          >
                            {/* one item in the row, also when it holds the name */}
                            <span>{keepName(part.label)}</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ul>
  );
}

const headerLinks: NavLink[] = [
  { href: "/install", label: "Docs" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/comparison", label: "Comparison" },
];

const iconButton =
  "grid size-10 cursor-pointer place-items-center rounded-md text-muted transition-[color,scale] duration-150 hover:text-ink active:scale-95";

function Header({ sections }: { sections?: Sections }) {
  const isCurrent = useIsCurrent();
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper">
      <div className="mx-auto flex h-14 max-w-[88rem] items-center gap-2 px-5 sm:px-8">
        <a href="/" className="mr-auto flex min-h-10 items-center gap-2.5">
          <svg viewBox="0 0 14.69 13.446" className="h-6 shrink-0" fill="currentColor" aria-hidden>
            <path d="M10.074 10.346C10.93 10.346 11.624 11.04 11.624 11.896C11.624 12.752 10.93 13.446 10.074 13.446C9.218 13.446 8.524 12.752 8.524 11.896C8.524 11.04 9.218 10.346 10.074 10.346ZM11.674 7.642C12.493 7.642 13.157 8.305 13.157 9.124C13.157 9.943 12.493 10.607 11.674 10.607C10.856 10.607 10.192 9.943 10.192 9.124C10.192 8.305 10.856 7.642 11.674 7.642ZM13.274 4.938C14.056 4.938 14.69 5.571 14.69 6.353C14.69 7.135 14.056 7.769 13.274 7.769C12.493 7.769 11.859 7.135 11.859 6.353C11.859 5.571 12.493 4.938 13.274 4.938ZM6.874 10.547C7.619 10.547 8.223 11.151 8.223 11.896C8.223 12.64 7.619 13.244 6.874 13.244C6.13 13.244 5.526 12.64 5.526 11.896C5.526 11.151 6.13 10.547 6.874 10.547ZM8.474 7.843C9.182 7.843 9.756 8.417 9.756 9.124C9.756 9.832 9.182 10.406 8.474 10.406C7.767 10.406 7.193 9.832 7.193 9.124C7.193 8.417 7.767 7.843 8.474 7.843ZM10.074 5.139C10.745 5.139 11.288 5.683 11.288 6.353C11.288 7.024 10.745 7.567 10.074 7.567C9.404 7.567 8.861 7.024 8.861 6.353C8.861 5.683 9.404 5.139 10.074 5.139ZM11.674 2.435C12.308 2.435 12.821 2.949 12.821 3.582C12.821 4.215 12.308 4.729 11.674 4.729C11.041 4.729 10.528 4.215 10.528 3.582C10.528 2.949 11.041 2.435 11.674 2.435ZM3.674 10.816C4.271 10.816 4.754 11.3 4.754 11.896C4.754 12.492 4.271 12.975 3.674 12.975C3.078 12.975 2.595 12.492 2.595 11.896C2.595 11.3 3.078 10.816 3.674 10.816ZM5.274 8.112C5.833 8.112 6.287 8.565 6.287 9.124C6.287 9.683 5.833 10.137 5.274 10.137C4.715 10.137 4.262 9.683 4.262 9.124C4.262 8.565 4.715 8.112 5.274 8.112ZM6.874 5.408C7.396 5.408 7.819 5.831 7.819 6.353C7.819 6.875 7.396 7.298 6.874 7.298C6.353 7.298 5.929 6.875 5.929 6.353C5.929 5.831 6.353 5.408 6.874 5.408ZM8.474 2.704C8.959 2.704 9.352 3.097 9.352 3.582C9.352 4.067 8.959 4.46 8.474 4.46C7.99 4.46 7.597 4.067 7.597 3.582C7.597 3.097 7.99 2.704 8.474 2.704ZM10.074 0C10.522 0 10.885 0.363 10.885 0.811C10.885 1.258 10.522 1.621 10.074 1.621C9.627 1.621 9.264 1.258 9.264 0.811C9.264 0.363 9.627 0 10.074 0ZM2.074 8.381C2.485 8.381 2.818 8.714 2.818 9.124C2.818 9.535 2.485 9.868 2.074 9.868C1.664 9.868 1.331 9.535 1.331 9.124C1.331 8.714 1.664 8.381 2.074 8.381ZM3.674 5.677C4.048 5.677 4.351 5.98 4.351 6.353C4.351 6.727 4.048 7.029 3.674 7.029C3.301 7.029 2.998 6.727 2.998 6.353C2.998 5.98 3.301 5.677 3.674 5.677ZM5.274 2.973C5.611 2.973 5.883 3.246 5.883 3.582C5.883 3.918 5.611 4.191 5.274 4.191C4.938 4.191 4.666 3.918 4.666 3.582C4.666 3.246 4.938 2.973 5.274 2.973ZM6.874 0.269C7.174 0.269 7.416 0.511 7.416 0.811C7.416 1.11 7.174 1.352 6.874 1.352C6.575 1.352 6.333 1.11 6.333 0.811C6.333 0.511 6.575 0.269 6.874 0.269ZM0.474 5.879C0.736 5.879 0.949 6.091 0.949 6.353C0.949 6.615 0.736 6.828 0.474 6.828C0.212 6.828 0 6.615 0 6.353C0 6.091 0.212 5.879 0.474 5.879ZM2.074 3.175C2.299 3.175 2.482 3.357 2.482 3.582C2.482 3.807 2.299 3.989 2.074 3.989C1.85 3.989 1.667 3.807 1.667 3.582C1.667 3.357 1.85 3.175 2.074 3.175ZM3.674 0.471C3.862 0.471 4.014 0.623 4.014 0.811C4.014 0.998 3.862 1.151 3.674 1.151C3.487 1.151 3.334 0.998 3.334 0.811C3.334 0.623 3.487 0.471 3.674 0.471Z" />
          </svg>
          <span className="text-lg font-bold tracking-[-0.03em] whitespace-nowrap font-stretch-[112%]">
            micro-image
          </span>
          <span className="spec text-muted max-[22rem]:hidden">
            {process.env.MICRO_IMAGE_VERSION}
          </span>
        </a>

        <nav aria-label="Main" className="hidden items-center md:flex">
          {headerLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              aria-current={isCurrent(link.href) ? "page" : undefined}
              className="flex min-h-10 items-center px-3 text-[0.9375rem] text-muted transition-colors duration-150 hover:text-ink aria-[current=page]:text-ink"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <button
          type="button"
          data-theme-toggle
          aria-label="Switch between light and dark"
          className={iconButton}
        >
          <svg viewBox="0 0 20 20" className="size-[1.125rem]" aria-hidden="true">
            <circle cx="10" cy="10" r="7.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="M10 2.75a7.25 7.25 0 0 1 0 14.5z" fill="currentColor" />
          </svg>
        </button>
        <a href={repositoryUrl} aria-label="micro-image on GitHub" className={iconButton}>
          <svg viewBox="0 0 16 16" className="size-[1.125rem]" fill="currentColor" aria-hidden>
            <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8" />
          </svg>
        </a>

        {/* the popover API opens this without a script, on every page */}
        <button
          type="button"
          popoverTarget="site-menu"
          aria-label="Open the menu"
          className={cx(iconButton, "-mr-2 lg:hidden")}
        >
          <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true">
            <path d="M3 6.5h14M3 13.5h14" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </button>
      </div>

      <div
        id="site-menu"
        popover="auto"
        className="top-14 right-0 bottom-0 left-auto m-0 h-auto w-72 max-w-full overflow-y-auto border-l border-line bg-paper px-5 py-7 text-ink backdrop:bg-paper/60"
      >
        <nav aria-label="All pages">
          <NavList sections={sections} />
        </nav>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-[88rem] flex-wrap items-center justify-between gap-x-8 px-5 py-6 text-sm text-muted sm:px-8">
        <p>
          Photo by{" "}
          <a
            href="https://unsplash.com/photos/bA32w6lebJg"
            className="inline-flex min-h-10 items-center underline decoration-line-strong underline-offset-[3px] transition-colors duration-150 hover:text-ink"
          >
            NEOM on Unsplash
            <Leaving />
          </a>
        </p>
        <ul className="-mr-2 flex gap-2">
          {[
            { href: repositoryUrl, label: "GitHub" },
            { href: "https://www.npmjs.com/package/@micro-image/image", label: "npm" },
          ].map(({ href, label }) => (
            <li key={href}>
              <a
                href={href}
                className="flex min-h-10 min-w-10 items-center justify-center px-2 transition-colors duration-150 hover:text-ink"
              >
                {label}
                <Leaving />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}

/** Fonts, head tags, header, footer and the image provider: all pages but the benchmark share them. */
export default function SiteLayout({
  title,
  description,
  sections,
  children,
}: React.PropsWithChildren<PageMeta & { sections?: Sections }>) {
  const isCurrent = useIsCurrent();
  // the 404 page answers at any address, and has none of its own
  const page = nav.flatMap((group) => group.links).find((link) => isCurrent(link.href));
  return (
    <div className={cx(archivo.variable, martianMono.variable, "flex flex-col font-sans")}>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="icon" href="/favicon.ico" sizes="32x32" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {page && <link rel="canonical" href={siteUrl(page.href)} />}
        {page && <link rel="alternate" type="text/markdown" href={markdownPath(page.href)} />}
        {page && <meta property="og:url" content={siteUrl(page.href)} />}
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="micro-image" />
        {/* made from apps/docs/share/card.html */}
        <meta property="og:image" content={siteUrl("/share.png")} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta
          property="og:image:alt"
          content="Images sized to the box they fill. On a desert photo, the code that shows it names a 3,580 KB file. At 300px wide on a 2× screen, the browser downloads 15 KB."
        />
        <meta name="twitter:card" content="summary_large_image" />
      </Head>
      <a
        href="#content"
        className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:top-2 focus-visible:left-2 focus-visible:z-30 focus-visible:bg-ink focus-visible:px-4 focus-visible:py-2 focus-visible:text-paper"
      >
        Skip to the content
      </a>
      <Header sections={sections} />
      <ImageCacheProvider cacheProxyUrl={process.env.NEXT_PUBLIC_IMAGE_PROXY_URL}>
        <div className="grow">{children}</div>
      </ImageCacheProvider>
      <Footer />
    </div>
  );
}
