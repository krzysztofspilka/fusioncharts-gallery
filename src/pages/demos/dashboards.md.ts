import type { APIRoute } from "astro";
import { dashboardsTwin } from "@/lib/markdown/dashboards";
import { markdownResponse } from "@/lib/markdown/format";
import { markdownSite } from "@/lib/markdown/site";

/** The Markdown twin of the Dashboards gallery: every dashboard, by category. */
export const GET: APIRoute = ({ site }) => markdownResponse(dashboardsTwin(markdownSite(site)));
