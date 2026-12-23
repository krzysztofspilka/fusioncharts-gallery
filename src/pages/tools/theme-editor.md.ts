import type { APIRoute } from "astro";
import { themeEditorTwin } from "@/lib/markdown/pages";
import { markdownResponse } from "@/lib/markdown/format";
import { markdownSite } from "@/lib/markdown/site";

/** The Markdown twin of the Theme Editor. */
export const GET: APIRoute = ({ site }) => markdownResponse(themeEditorTwin(markdownSite(site)));
