import type { APIRoute, GetStaticPaths } from "astro";
import { dataSourcePageTwin } from "@/lib/data-sources/markdown";
import { DATA_SOURCE_PAGES } from "@/lib/data-sources/pages";
import { markdownResponse } from "@/lib/markdown/format";
import { markdownSite } from "@/lib/markdown/site";

/** The Markdown twin of each data source page: /data-sources/json.md. */
export const getStaticPaths = (() => DATA_SOURCE_PAGES.map((page) => ({ params: { slug: page.slug } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ params, site }) => markdownResponse(dataSourcePageTwin(params.slug ?? "", markdownSite(site)));
