import type { APIRoute } from "astro";
import { comparisonsTwin } from "@/lib/comparisons/markdown";
import { markdownResponse } from "@/lib/markdown/format";
import { markdownSite } from "@/lib/markdown/site";

/** The Markdown twin of the Comparisons overview: every library side by side, and a link to each comparison. */
export const GET: APIRoute = ({ site }) => markdownResponse(comparisonsTwin(markdownSite(site)));
