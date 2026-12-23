import type { APIRoute } from "astro";
import { homeTwin } from "@/lib/markdown/pages";
import { markdownResponse } from "@/lib/markdown/format";
import { markdownSite } from "@/lib/markdown/site";

/** The Markdown twin of the home page, at /index.md. */
export const GET: APIRoute = ({ site }) => markdownResponse(homeTwin(markdownSite(site)));
