import type { APIRoute } from "astro";
import { storyModel } from "@/components/story/model";
import { showcaseTwin } from "@/components/story/twin";
import { markdownResponse } from "@/lib/markdown/format";
import { markdownSite } from "@/lib/markdown/site";

/** The Markdown twin of the scroll story. */
export const GET: APIRoute = ({ site }) => markdownResponse(showcaseTwin(storyModel(), markdownSite(site)));
