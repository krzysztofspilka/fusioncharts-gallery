import { getChart, type ChartMeta } from "@/lib/catalog";
import { buildDemo, loadAllBuilders, type ChartConfig } from "@/lib/builders";
import { cartesian, marimekko, multiAxis } from "@/lib/thumbs/cartesian";
import { chord, funnel, pie, radar, radialBar, rings } from "@/lib/thumbs/radial";
import type { Raw } from "@/lib/thumbs/read";
import { heatmap, network, sankey, treemap } from "@/lib/thumbs/relation";
import { blocks, candlestick, gantt, kagi, pointFigure, timeseries, waterfall } from "@/lib/thumbs/time";
import { angular, bulb, bullet, cylinder, led, linearGauge, spark, thermometer } from "@/lib/thumbs/widgets";
import { bubble, scatter, spread } from "@/lib/thumbs/xy";
import { drawing } from "@/lib/thumbs/drawing";
import { inBuild } from "@/lib/thumbs/svg";

/**
 * Gallery thumbnails: a miniature of each demo's real chart (seed 0 data from its builder), drawn as SVG at build
 * time and served as a small cached image per theme from /thumbs/<mode>/<slug>.svg. Server-only: pages carry an
 * image link per tile, never the markup, this code or the builders.
 */

type Draw = (meta: ChartMeta, ds: Raw, config: ChartConfig) => string;

const live = (config: ChartConfig) => Boolean(config.feed);

const BY_TYPE: Record<string, Draw> = {
  pie2d: pie,
  pie3d: pie,
  doughnut2d: pie,
  doughnut3d: pie,
  funnel,
  pyramid: funnel,
  multilevelpie: rings,
  sunburst: rings,
  radar,
  marimekko,
  chord,
  radialbar: radialBar,
  heatmap,
  treemap,
  sankey,
  dragnode: network,
  scatter,
  selectscatter: scatter,
  zoomscatter: scatter,
  errorscatter: scatter,
  bubble,
  boxandwhisker2d: spread,
  errorbar2d: spread,
  errorline: spread,
  candlestick,
  kagi,
  waterfall2d: waterfall,
  gantt,
  timeseries: (meta, _ds, config) => timeseries(meta, config),
  multiaxisline: multiAxis,
  angulargauge: (meta, ds, config) => angular(meta, ds, live(config)),
  hlineargauge: (meta, ds, config) => linearGauge(meta, ds, live(config)),
  thermometer: (meta, ds, config) => thermometer(meta, ds, live(config)),
  bulb: (meta, ds, config) => bulb(meta, ds, live(config)),
  cylinder: (meta, ds, config) => cylinder(meta, ds, live(config)),
  hbullet: bullet,
  vbullet: bullet,
  hled: led,
  vled: led,
  sparkline: spark,
  sparkcolumn: spark,
  sparkwinloss: spark,
};

/** Demos whose chart type draws something else: renko and line-break boxes on stacked columns, X and O boxes on a scatter. */
const BY_SLUG: Record<string, Draw> = {
  "renko-chart": blocks,
  "three-line-break": blocks,
  "point-and-figure": pointFigure,
};

type Mode = "light" | "dark";

/**
 * The dark theme's neutrals (card, text, labels, axis names, hover band) and their light-theme twins. The drawers turn
 * light-theme neutrals into the page's theme colours, so a dark build hands them the light twins; its data colours,
 * the nova-dark palette and tints mixed for a dark card, stay as the dark chart draws them.
 */
const DARK_NEUTRALS: Record<string, string> = {
  "14161d": "#ffffff",
  f4f5f9: "#1F2333",
  b7bbd6: "#3A3F55",
  "8a90a8": "#666B80",
  "161a2e": "#F1F0FC",
};

/** Hex digits of a colour string, lower case, without the "#". */
const digits = (v: string): string => v.replace(/^#/, "").toLowerCase();

/**
 * The dark build's data source with each dark neutral swapped for its light twin where the light build has that twin
 * in the same place (a card-coloured border, a value colour). A dark literal used for itself, such as a night side
 * that is dark in both themes, stays.
 */
function lightNeutrals(dark: unknown, light: unknown): unknown {
  if (typeof dark === "string") {
    const twin = DARK_NEUTRALS[digits(dark)];
    return twin && typeof light === "string" && digits(light) === digits(twin) ? light : dark;
  }
  if (Array.isArray(dark)) return dark.map((v, i) => lightNeutrals(v, Array.isArray(light) ? light[i] : undefined));
  if (dark && typeof dark === "object" && Object.getPrototypeOf(dark) === Object.prototype) {
    const twin = light && typeof light === "object" ? (light as Record<string, unknown>) : {};
    return Object.fromEntries(Object.entries(dark).map(([k, v]) => [k, lightNeutrals(v, twin[k])]));
  }
  return dark;
}

/** A tile drawn from the demo as the given theme builds it. */
function thumbnail(meta: ChartMeta, mode: Mode): string {
  const demo = buildDemo(meta.slug, mode, 0);
  if (!demo) return "";
  let config = demo.config;
  if (mode === "dark") {
    const light = buildDemo(meta.slug, "light", 0)?.config.dataSource;
    config = { ...config, dataSource: lightNeutrals(config.dataSource, light) as ChartConfig["dataSource"] };
  }
  return inBuild(mode, () => {
    // Custom drawings are annotation shapes on a hidden chart: the card shows the shapes, not the empty chart.
    if (meta.custom && !meta.builtFrom) return drawing(config);
    const ds = config.dataSource as Raw;
    const draw = BY_SLUG[meta.slug] ?? BY_TYPE[meta.type] ?? cartesian;
    return draw(meta, ds, config);
  });
}

/**
 * The site's theme colours the markup uses. An image can't read the page's CSS variables, so each theme gets its
 * own file with the colours filled in. These must match `src/styles/global.css`; a unit test checks that they do.
 */
export const THUMB_COLOURS: Record<"light" | "dark", Record<string, string>> = {
  light: { surface: "#ffffff", "surface-2": "#f1f3f8", border: "#e6e9f0", "border-strong": "#cdd4e0", text: "#14161d", "text-muted": "#5a6175", "text-dim": "#646b7f" },
  dark: { surface: "#14161d", "surface-2": "#1b1e27", border: "#262a36", "border-strong": "#353b4a", text: "#e8ebf2", "text-muted": "#9098aa", "text-dim": "#868ea1" },
};

const cache = new Map<string, string>();

/** A finished SVG file for one demo's gallery tile in one theme, or null for an unknown demo. */
export async function thumbnailFile(slug: string, mode: Mode): Promise<string | null> {
  const meta = getChart(slug);
  if (!meta) return null;
  await loadAllBuilders();
  const key = `${mode}:${slug}`;
  if (!cache.has(key)) cache.set(key, thumbnail(meta, mode));
  const colours = THUMB_COLOURS[mode];
  const markup = (cache.get(key) ?? "").replace(/var\(--([a-z0-9-]+)\)/g, (all, name: string) => colours[name] ?? all);
  // Text is tiny on purpose: about 7 px at a typical tile width.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90" style="fill:${colours["text-dim"]};font-size:4px;font-family:Inter,system-ui,-apple-system,sans-serif">${markup}</svg>`;
}
