import type { APIRoute } from "astro";
import { markdownResponse } from "@/lib/markdown/format";
import { markdownSite } from "@/lib/markdown/site";
import { integrationsTwin } from "@/lib/integrations/markdown";

/** The Markdown twin of the Integrations page: every integration, group by group. */
export const GET: APIRoute = ({ site }) => markdownResponse(integrationsTwin(markdownSite(site)));
