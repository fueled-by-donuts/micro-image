import type { PageConfig } from "next";
import type { PageWithLayout } from "./_app";
import { PageHeader } from "../components/prose.component";
import SiteLayout, { NavList } from "../layouts/site";

// static markup and plain links: nothing to hydrate, so ship no JavaScript
export const config: PageConfig = { unstable_runtimeJS: false };

const NotFound: PageWithLayout = () => (
  <main id="content" className="mx-auto max-w-[88rem] px-5 py-12 sm:px-8 sm:py-20">
    <PageHeader title="Page Not Found">
      <p>There is no page at this address. These are all the pages:</p>
    </PageHeader>
    <nav aria-label="Every page">
      <NavList className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4" />
    </nav>
  </main>
);

NotFound.getLayout = (page) => (
  <SiteLayout title="Page Not Found · micro-image" description="There is no page at this address.">
    {page}
  </SiteLayout>
);

export default NotFound;
