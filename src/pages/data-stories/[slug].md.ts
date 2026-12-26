import type { APIRoute, GetStaticPaths } from "astro";
import { DATA_STORIES } from "@/lib/data-stories";
import { dataStoryTwin } from "@/lib/data-stories/markdown";
import { markdownResponse } from "@/lib/markdown/format";
import { markdownSite } from "@/lib/markdown/site";

/** The Markdown twin of each data story, with the numbers behind its charts. */
export const getStaticPaths = (() => DATA_STORIES.map((story) => ({ params: { slug: story.slug } }))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ params, site }) => markdownResponse(await dataStoryTwin(params.slug ?? "", markdownSite(site)));
