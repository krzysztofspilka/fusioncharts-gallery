import type { APIRoute, GetStaticPaths } from "astro";
import { categoryOf, CHARTS, getChart } from "@/lib/catalog";
import { ogCardSvg } from "@/lib/discovery/og-card";
import { thumbnailFile } from "@/lib/thumbs";

/**
 * Each Charts and Stock demo's share picture, /og/demos/column-chart.png, drawn at build time from its dark gallery
 * tile. Astro's own image service turns the SVG into a PNG with sharp, which Astro installs, so no package is added.
 */
export const getStaticPaths = (() => CHARTS.map((chart) => ({ params: { slug: chart.slug } }))) satisfies GetStaticPaths;

type SharpService = (typeof import("astro/assets/services/sharp"))["default"];
type Transform = SharpService["transform"];

/**
 * The service loads from Astro's own folder when the page is drawn, rather than being bundled into the build, so its
 * `import("sharp")` finds the copy Astro installed. With pnpm, sharp is reachable only from there.
 */
const SERVICE = "astro/assets/services/sharp";
let service: Promise<SharpService> | undefined;
const loadService = () => (service ??= import(/* @vite-ignore */ SERVICE).then((module: { default: SharpService }) => module.default));

/** The image settings the service reads: its defaults, with SVG input allowed, since the SVG is the site's own. */
const IMAGE_CONFIG = { service: { entrypoint: SERVICE, config: {} }, dangerouslyProcessSVG: true } as unknown as Parameters<Transform>[2];
const logger = { warn: (message: string) => console.warn(message) } as unknown as Parameters<Transform>[3];

const rasterize = async (svg: string, name: string): Promise<Uint8Array> =>
  (await (await loadService()).transform(new TextEncoder().encode(svg), { src: `${name}.svg`, format: "png" }, IMAGE_CONFIG, logger)).data;

/**
 * The pictures' text uses the build machine's fonts. A machine with none draws no text at all, so the build says so
 * once: a word drawn on a blank square gives the same PNG as the blank square alone.
 */
let fontCheck: Promise<void> | undefined;
const checkFonts = () =>
  (fontCheck ??= (async () => {
    const square = (text: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="40"><text x="4" y="28" font-family="sans-serif" font-size="24">${text}</text></svg>`;
    const [word, blank] = await Promise.all([rasterize(square("Hg"), "font-check"), rasterize(square(""), "font-check")]);
    if (word.length === blank.length && word.every((byte, i) => byte === blank[i])) {
      console.warn("[og] No sans-serif font was found, so the share pictures in /og/demos have no text. Install one, such as DejaVu Sans.");
    }
  })());

/** Draws one demo's picture: its card as SVG, then a PNG. */
async function draw(slug: string): Promise<Uint8Array> {
  await checkFonts();
  const meta = getChart(slug);
  const art = meta && (await thumbnailFile(meta.slug, "dark"));
  if (!meta || !art) throw new Error(`No share picture for "${slug}"`);
  const svg = ogCardSvg({
    title: meta.title,
    kicker: categoryOf(meta.slug) === "stock" ? "Stock chart demo with code" : meta.custom ? "Custom chart example with code" : "Chart demo with code",
    art,
  });
  return rasterize(svg, slug);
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
