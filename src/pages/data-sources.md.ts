import type { APIRoute } from "astro";
import { dataSourcesTwin } from "@/lib/data-sources/markdown";
import { markdownResponse } from "@/lib/markdown/format";
import { markdownSite } from "@/lib/markdown/site";

/** The Markdown twin of the Data sources overview: every data source as a table row, group by group. */
export const GET: APIRoute = ({ site }) => markdownResponse(dataSourcesTwin(markdownSite(site)));
