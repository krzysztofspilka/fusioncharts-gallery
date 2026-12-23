import type { APIRoute } from "astro";
import { galleryTwin } from "@/lib/markdown/pages";
import { markdownResponse } from "@/lib/markdown/format";
import { markdownSite } from "@/lib/markdown/site";

/** The Markdown twin of the Charts gallery: every demo, with links to its own twin. */
export const GET: APIRoute = ({ site }) => markdownResponse(galleryTwin("charts", markdownSite(site)));
