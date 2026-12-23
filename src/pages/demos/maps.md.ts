import type { APIRoute } from "astro";
import { mapsTwin } from "@/lib/markdown/maps";
import { markdownResponse } from "@/lib/markdown/format";
import { markdownSite } from "@/lib/markdown/site";

/** The Markdown twin of the Maps overview: the Map explorer and every map example. */
export const GET: APIRoute = ({ site }) => markdownResponse(mapsTwin(markdownSite(site)));
