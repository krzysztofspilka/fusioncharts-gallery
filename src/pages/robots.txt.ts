import type { APIRoute } from "astro";
import { indexingEnabled } from "@/lib/discovery/indexing";
import { LLMS_FULL_PATH, LLMS_PATH } from "@/lib/discovery/llms";
import { absoluteUrl } from "@/lib/discovery/pages";
import { robotsTxt } from "@/lib/discovery/robots";
import { chartHref } from "@/lib/catalog";
import { markdownPathFor } from "@/lib/markdown/paths";

/** /robots.txt, open only on an indexable build: see `lib/discovery/indexing`. The text is in `lib/discovery/robots`. */
export const GET: APIRoute = ({ site }) => {
  const url = (path: string) => absoluteUrl(path, site!, import.meta.env.BASE_URL);
  const body = robotsTxt({
    indexing: indexingEnabled(),
    sitemap: url("/sitemap.xml"),
    llms: url(LLMS_PATH),
    llmsFull: url(LLMS_FULL_PATH),
    markdownExample: url(markdownPathFor(chartHref({ slug: "column-chart" })) ?? "/index.md"),
  });
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
