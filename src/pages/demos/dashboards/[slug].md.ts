import type { APIRoute, GetStaticPaths } from "astro";
import { DASHBOARDS } from "@/lib/dashboards";
import { dashboardTwin } from "@/lib/markdown/dashboards";
import { markdownResponse } from "@/lib/markdown/format";
import { markdownSite } from "@/lib/markdown/site";

/** The Markdown twin of each dashboard: /demos/dashboards/trading-desk.md. */
export const getStaticPaths = (() => DASHBOARDS.map((dashboard) => ({ params: { slug: dashboard.slug } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ params, site }) => markdownResponse(dashboardTwin(params.slug ?? "", markdownSite(site)));
