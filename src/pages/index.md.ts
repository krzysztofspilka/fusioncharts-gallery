import type { APIRoute } from "astro";
import { markdownResponse } from "@/lib/markdown/format";
import { homeMarkdown } from "@/lib/markdown/index";
import { markdownSite } from "@/lib/markdown/site";

/** The Markdown twin of the home page, at /index.md: the page itself, then a guide to the rest of the site. */
export const GET: APIRoute = ({ site }) => markdownResponse(homeMarkdown(markdownSite(site)));
