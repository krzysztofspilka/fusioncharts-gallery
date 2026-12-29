import type { APIRoute } from "astro";
import { LLMS_PATH } from "@/lib/discovery/llms";
import { llmsFullTxt } from "@/lib/discovery/llms-full";
import { absoluteUrl, SITE_PAGES } from "@/lib/discovery/pages";
import { markdownFor } from "@/lib/markdown";
import { markdownPathFor } from "@/lib/markdown/paths";
import { markdownSite } from "@/lib/markdown/site";
import { isWithin, ROUTES } from "@/lib/routes";

/**
 * /llms-full.txt: every page with a Markdown twin, condensed into one file, in the sitemap's order: the home page, each
 * section's overview and its pages, then the tools. The API reference is left out: its 117 pages of settings are for
 * looking up, and would be most of the file. See `lib/discovery/llms-full`.
 */
export const GET: APIRoute = async ({ site }) => {
  const markdown = markdownSite(site);
  const url = (path: string) => absoluteUrl(path, site!, import.meta.env.BASE_URL);
  const pages = [];
  for (const path of SITE_PAGES) {
    if (isWithin(path, ROUTES.docsApi)) continue;
    const twin = markdownPathFor(path);
    const text = twin && (await markdownFor(path, markdown));
    if (twin && text) pages.push({ markdown: text, twinUrl: url(twin) });
  }
  return new Response(llmsFullTxt(pages, url(LLMS_PATH)), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
