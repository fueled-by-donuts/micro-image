import type { GetServerSidePropsContext } from "next";
import { expect, it, vi } from "vitest";
import { nav } from "../layouts/nav";
import { getServerSideProps } from "../pages/sitemap.xml";

it("lists every page in the menu", async () => {
  const res = { setHeader: vi.fn<() => void>(), end: vi.fn<(xml: string) => void>() };
  await getServerSideProps({ res } as unknown as GetServerSidePropsContext);

  const [xml] = res.end.mock.calls[0];
  const paths = Array.from(xml.matchAll(/<loc>https:\/\/docs\.example\.com(.*?)<\/loc>/g)).map(
    ([, path]) => path
  );
  expect(paths).toEqual(nav.flatMap(({ links }) => links.map(({ href }) => href)));
});
