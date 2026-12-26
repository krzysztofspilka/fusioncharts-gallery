/** The site an address sits on, as a short label for a link: "chartjs.org". */
export function siteOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/**
 * The `rel` of a link out of the Comparisons section. Links to FusionCharts' own sites pass search ranking as usual;
 * links to anyone else's, such as another library's docs or a package page, are marked nofollow.
 */
export function externalRel(url: string): string {
  try {
    const host = new URL(url).hostname;
    if (host === "fusioncharts.com" || host.endsWith(".fusioncharts.com")) return "noopener";
  } catch {
    // An address that doesn't parse is treated as someone else's.
  }
  return "nofollow noopener noreferrer";
}
