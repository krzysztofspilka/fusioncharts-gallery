import type { APIRoute, GetStaticPaths } from "astro";
import sharp from "sharp";
import { categoryOf, CHARTS, getChart } from "@/lib/catalog";
import { ogCardSvg } from "@/lib/discovery/og-card";
import { thumbnailFile } from "@/lib/thumbs";
import { outlineText } from "../_text-outlines";

/**
 * Each Charts and Stock demo's share picture, /og/demos/column-chart.png, drawn at build time from its dark gallery
 * tile: the card as SVG, its text turned into Inter outlines so no machine's fonts change it, then a PNG from sharp.
 */
export const getStaticPaths = (() => CHARTS.map((chart) => ({ params: { slug: chart.slug } }))) satisfies GetStaticPaths;

// sharp's cache can fail when many small images are drawn at once (lovell/sharp#3935), as Astro's own service notes.
sharp.cache(false);

/** Draws one demo's picture: its card as SVG, then a PNG. */
async function draw(slug: string): Promise<Uint8Array> {
  const meta = getChart(slug);
  const art = meta && (await thumbnailFile(meta.slug, "dark"));
  if (!meta || !art) throw new Error(`No share picture for "${slug}"`);
  const svg = ogCardSvg({
    title: meta.title,
    kicker: categoryOf(meta.slug) === "stock" ? "Stock chart demo with code" : meta.custom ? "Custom chart example with code" : "Chart demo with code",
    art,
  });
  return sharp(Buffer.from(outlineText(svg)), { failOn: "none" }).png().toBuffer();
}

/**
 * A build asks for the pictures one at a time, in catalog order. Drawing the next few as each is asked for keeps
 * sharp's threads busy, which makes the build several times quicker. The dev server draws only the one asked for.
 */
const AHEAD = 8;
const SLUGS = CHARTS.map((chart) => chart.slug);
const drawing = new Map<string, Promise<Uint8Array>>();
const picture = (slug: string): Promise<Uint8Array> => {
  if (!drawing.has(slug)) drawing.set(slug, draw(slug));
  return drawing.get(slug)!;
};

export const GET: APIRoute = async ({ params }) => {
  const slug = params.slug ?? "";
  if (import.meta.env.PROD) {
    const at = SLUGS.indexOf(slug);
    if (at >= 0) for (const next of SLUGS.slice(at + 1, at + 1 + AHEAD)) void picture(next).catch(() => undefined);
  }
  const data = await picture(slug);
  drawing.delete(slug);
  return new Response(data as Uint8Array<ArrayBuffer>, { headers: { "Content-Type": "image/png" } });
};
