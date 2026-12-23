import type { APIRoute } from "astro";
import { solutionsTwin } from "@/lib/markdown/pages";
import { markdownResponse } from "@/lib/markdown/format";
import { markdownSite } from "@/lib/markdown/site";

/** The Markdown twin of the Solutions page. */
export const GET: APIRoute = ({ site }) => markdownResponse(solutionsTwin(markdownSite(site)));
