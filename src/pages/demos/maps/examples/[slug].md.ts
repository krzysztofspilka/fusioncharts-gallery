import type { APIRoute, GetStaticPaths } from "astro";
import { loadAllBuilders } from "@/lib/builders";
import { MAP_EXAMPLES } from "@/lib/map-demos";
import { markdownResponse } from "@/lib/markdown/format";
import { mapExampleTwin } from "@/lib/markdown/maps";
import { markdownSite } from "@/lib/markdown/site";

/** The Markdown twin of each map example: /demos/maps/examples/air-traffic.md. */
export const getStaticPaths = (() => MAP_EXAMPLES.map((example) => ({ params: { slug: example.slug } }))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ params, site }) => {
  await loadAllBuilders();
  return markdownResponse(mapExampleTwin(params.slug ?? "", markdownSite(site)));
};
