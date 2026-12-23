import type { APIRoute, GetStaticPaths } from "astro";
import { groupsIn } from "@/lib/catalog";
import { loadAllBuilders } from "@/lib/builders";
import { chartTwin } from "@/lib/markdown/charts";
import { markdownResponse } from "@/lib/markdown/format";
import { markdownSite } from "@/lib/markdown/site";

/** The Markdown twin of each Stock demo: /demos/stock/candlestick.md. */
export const getStaticPaths = (() =>
  groupsIn("stock").flatMap((group) => group.items.map((chart) => ({ params: { slug: chart.slug } })))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ params, site }) => {
  await loadAllBuilders();
  return markdownResponse(chartTwin(params.slug ?? "", markdownSite(site)));
};
