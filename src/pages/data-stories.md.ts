import type { APIRoute } from "astro";
import { dataStoriesTwin } from "@/lib/data-stories/markdown";
import { markdownResponse } from "@/lib/markdown/format";
import { markdownSite } from "@/lib/markdown/site";

/** The Markdown twin of the Data stories overview. */
export const GET: APIRoute = ({ site }) => markdownResponse(dataStoriesTwin(markdownSite(site)));
