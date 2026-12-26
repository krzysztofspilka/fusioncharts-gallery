import type { APIRoute } from "astro";
import { docTwin } from "@/lib/docs/markdown";
import { DOCS_ROOT } from "@/lib/docs/outline";
import { markdownResponse } from "@/lib/markdown/format";
import { markdownSite } from "@/lib/markdown/site";

/** The Markdown twin of the docs' home page: the table of contents. */
export const GET: APIRoute = ({ site }) => markdownResponse(docTwin(DOCS_ROOT, markdownSite(site))!);
