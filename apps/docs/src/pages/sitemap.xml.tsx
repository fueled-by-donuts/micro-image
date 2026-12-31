import type { GetServerSideProps } from "next";
import { nav, siteUrl } from "../layouts/nav";

/** Every page in the menu, for search engines. */
export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  const urls = nav.flatMap(({ links }) =>
    links.map(({ href }) => `<url><loc>${siteUrl(href)}</loc></url>`)
  );
  res.setHeader("Content-Type", "application/xml");
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.end(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`
  );
  return { props: {} };
};

export default function Sitemap() {
  return null;
}
