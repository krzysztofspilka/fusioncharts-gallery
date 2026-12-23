import type { APIRoute, GetStaticPaths } from "astro";
import { CHARTS } from "@/lib/catalog";
import { thumbnailFile } from "@/lib/thumbs";

/** Gallery tile pictures, one per demo and theme, drawn at build time: /thumbs/light/column-chart.svg. */
export const getStaticPaths = (() =>
  (["light", "dark"] as const).flatMap((mode) => CHARTS.map((chart) => ({ params: { mode, slug: chart.slug } })))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ params }) => {
  const mode = params.mode === "light" ? "light" : "dark";
  const svg = await thumbnailFile(params.slug ?? "", mode);
  if (!svg) throw new Error(`No thumbnail for "${params.slug}"`);
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml; charset=utf-8" } });
};
