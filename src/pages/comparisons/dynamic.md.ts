import type { APIRoute } from "astro";
import { dynamicTwin } from "@/lib/comparisons/markdown";
import { markdownResponse } from "@/lib/markdown/format";
import { markdownSite } from "@/lib/markdown/site";

/** The Markdown twin of Dynamic Comparison: every library's short answers, group by group. */
export const GET: APIRoute = ({ site }) => markdownResponse(dynamicTwin(markdownSite(site)));
