const escapeXml = (text: string): string =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

/**
 * A sitemap in the sitemaps.org format: one `<url>` per page, each with its absolute address and the date the site was
 * built, as YYYY-MM-DD. Pages change only when the site is rebuilt, so the build date is an honest `lastmod`.
 */
export function sitemapXml(urls: readonly string[], lastmod: Date): string {
  const date = lastmod.toISOString().slice(0, 10);
  const entries = urls.map((url) => `  <url>\n    <loc>${escapeXml(url)}</loc>\n    <lastmod>${date}</lastmod>\n  </url>`);
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    "</urlset>",
    "",
  ].join("\n");
}
