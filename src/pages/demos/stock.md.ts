import type { APIRoute } from "astro";
import { galleryTwin } from "@/lib/markdown/pages";
import { markdownResponse } from "@/lib/markdown/format";
import { markdownSite } from "@/lib/markdown/site";

/** The Markdown twin of the Stock gallery: every demo, with links to its own twin. */
export const GET: APIRoute = ({ site }) => markdownResponse(galleryTwin("stock", markdownSite(site)));
