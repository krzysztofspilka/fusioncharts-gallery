import type { APIRoute } from "astro";
import { mapExplorerTwin } from "@/lib/markdown/maps";
import { markdownResponse } from "@/lib/markdown/format";
import { markdownSite } from "@/lib/markdown/site";

/** The Markdown twin of the Map explorer: the main maps, each with the address that opens it. */
export const GET: APIRoute = ({ site }) => markdownResponse(mapExplorerTwin(markdownSite(site)));
