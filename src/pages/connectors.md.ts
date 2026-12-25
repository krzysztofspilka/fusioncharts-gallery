import type { APIRoute } from "astro";
import { connectorsTwin } from "@/lib/connectors/markdown";
import { markdownResponse } from "@/lib/markdown/format";
import { markdownSite } from "@/lib/markdown/site";

/** The Markdown twin of the Connectors page: every connector as a table row, section by section. */
export const GET: APIRoute = ({ site }) => markdownResponse(connectorsTwin(markdownSite(site)));
