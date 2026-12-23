import type { APIRoute } from "astro";
import { absoluteUrl, SITE_PAGES } from "@/lib/discovery/pages";
import { sitemapXml } from "@/lib/discovery/sitemap";

/** /sitemap.xml: every HTML page, dated with the build. Redirect pages, the 404 page and tile pictures stay out. */
export const GET: APIRoute = ({ site }) => {
  const urls = SITE_PAGES.map((path) => absoluteUrl(path, site!, import.meta.env.BASE_URL));
  return new Response(sitemapXml(urls, new Date()), { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
