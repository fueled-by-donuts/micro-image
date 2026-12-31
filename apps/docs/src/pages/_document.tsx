import { Html, Head, Main, NextScript, type DocumentProps } from "next/document";
import { documentScript } from "../document-script";

// a build without an address is a local one, and its visits don't count
const docsUrl = process.env.NEXT_PUBLIC_DOCS_URL;

/**
 * Fetches a page of the site when the mouse rests on its link, or a finger touches it.
 * Only the HTML: rendering it early would count a visit and ask the proxy for its photos.
 */
const prefetchRules = JSON.stringify({
  prefetch: [
    {
      where: { and: [{ href_matches: "/*" }, { not: { selector_matches: "[href^='#']" } }] },
      eagerness: "moderate",
    },
  ],
});

export default function Document({ __NEXT_DATA__ }: DocumentProps) {
  // the benchmark page measures image markup, so nothing else may run on it
  const isDocs = __NEXT_DATA__.page !== "/bench";

  return (
    <Html lang="en" className="dark" suppressHydrationWarning>
      <Head>
        {isDocs && (
          <>
            <script dangerouslySetInnerHTML={{ __html: documentScript }} />
            <script type="speculationrules" dangerouslySetInnerHTML={{ __html: prefetchRules }} />
            {docsUrl && (
              <script
                async
                src="https://analytics.fueledbydonuts.ai/script.js"
                data-website-id="09d4f14d-63b2-4224-8b4e-c371aaeec1d9"
                data-domains={new URL(docsUrl).hostname}
              />
            )}
          </>
        )}
      </Head>
      <body className="bg-paper text-ink min-h-screen">
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
