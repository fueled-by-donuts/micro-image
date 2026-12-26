import { Html, Head, Main, NextScript, type DocumentProps } from "next/document";

export default function Document({ __NEXT_DATA__ }: DocumentProps) {
  // the benchmark page measures image markup, so nothing else may run on it
  const isDocs = __NEXT_DATA__.page !== "/bench";

  return (
    <Html lang="en" className="dark">
      <Head>
        {isDocs && (
          <script
            async
            src="https://analytics.fueledbydonuts.ai/script.js"
            data-website-id="09d4f14d-63b2-4224-8b4e-c371aaeec1d9"
            data-domains="micro-image.sirois.xyz"
          />
        )}
      </Head>
      <body className="bg-mauve-1 dark:bg-mauvedark-1 text-mauve-12 dark:text-mauvedark-12 min-h-screen">
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
