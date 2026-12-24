import type { APIRoute, GetStaticPaths } from "astro";
import { RIVALS } from "@/lib/comparisons";
import { comparisonTwin } from "@/lib/comparisons/markdown";
import { markdownResponse } from "@/lib/markdown/format";
import { markdownSite } from "@/lib/markdown/site";

/** The Markdown twin of each comparison: /comparisons/chart-js.md. */
export const getStaticPaths = (() => RIVALS.map((library) => ({ params: { slug: library.slug } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ params, site }) => markdownResponse(comparisonTwin(params.slug ?? "", markdownSite(site)));
