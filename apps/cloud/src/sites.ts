/** One customer. The list is the `SITES` variable in `wrangler.jsonc`. */
export interface Site {
  /** Names the site's files and counts, so it must never change. Letters, digits and dashes. */
  id: string;
  /** Hostnames that answer for this site. */
  hosts: string[];
  /** Origins its images may come from, such as `https://www.acme.example`. */
  sources: string[];
  /** Loads answered in a calendar month (UTC). Past it, browsers are sent to the original. */
  monthlyLoads: number;
  /** Images made in a month. Past it, images already made are served and new ones are not. */
  monthlyNewImages: number;
}

export function siteByHost(sites: readonly Site[], host: string): Site | undefined {
  return sites.find((site) => site.hosts.includes(host));
}

export function siteById(sites: readonly Site[], id: string): Site | undefined {
  return sites.find((site) => site.id === id);
}

/**
 * The image url in one spelling, so a fragment or a capital in the host cannot make a second
 * copy. Undefined when it is not an absolute http(s) url, and `allowed` says if it is the site's.
 */
export function readSource(
  site: Site,
  image: string
): { url: string; allowed: boolean } | undefined {
  const url = URL.parse(image);

  if (url?.protocol !== "http:" && url?.protocol !== "https:") {
    return undefined;
  }

  url.hash = "";
  return { url: url.href, allowed: site.sources.includes(url.origin) };
}
