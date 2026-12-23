import type { APIRoute } from "astro";
import { lensTwin } from "@/lib/markdown/pages";
import { markdownResponse } from "@/lib/markdown/format";
import { markdownSite } from "@/lib/markdown/site";

/** The Markdown twin of the Lens page. */
export const GET: APIRoute = ({ site }) => markdownResponse(lensTwin(markdownSite(site)));
