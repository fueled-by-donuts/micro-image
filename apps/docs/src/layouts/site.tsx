import cx from "classnames";
import localFont from "next/font/local";
import Head from "next/head";
import { useRouter } from "next/router";
import React from "react";
import { ImageCacheProvider } from "@micro-image/image";
import { keepName, Leaving } from "../components/prose.component";
import { nav, repositoryUrl, type NavLink } from "./nav";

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
              const parts = [...(link.parts ?? []), ...(current ? ownSections : [])];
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
                            {keepName(part.label)}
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
  return (
    <div className={cx(archivo.variable, martianMono.variable, "flex flex-col font-sans")}>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
      </Head>
      <a
        href="#content"
        className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:top-2 focus-visible:left-2 focus-visible:z-30 focus-visible:bg-ink focus-visible:px-4 focus-visible:py-2 focus-visible:text-paper"
      >
        Skip to the content
      </a>
      <Header sections={sections} />
      <ImageCacheProvider
        provider="micro-image"
        cacheProxyUrl={process.env.NEXT_PUBLIC_IMAGE_PROXY_URL}
      >
        <div className="grow">{children}</div>
      </ImageCacheProvider>
      <Footer />
    </div>
  );
}
