import { CHARTS, type ChartMeta } from "@/lib/catalog";
import { buildDemo, type ChartConfig } from "@/lib/builders";
import { cartesian, marimekko, multiAxis } from "@/lib/thumbs/cartesian";
import { chord, funnel, pie, radar, radialBar, rings } from "@/lib/thumbs/radial";
import type { Raw } from "@/lib/thumbs/read";
import { heatmap, network, sankey, treemap } from "@/lib/thumbs/relation";
import { candlestick, gantt, kagi, timeseries, waterfall } from "@/lib/thumbs/time";
import { angular, bulb, bullet, cylinder, led, linearGauge, spark, thermometer } from "@/lib/thumbs/widgets";
import { bubble, scatter, spread } from "@/lib/thumbs/xy";

/**
 * Gallery thumbnails: a miniature of each demo's real chart (seed 0 data from its builder), drawn as SVG markup
 * on the server. Server-only: the gallery receives the finished strings, never this code or the builders.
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

export function thumbnail(meta: ChartMeta): string {
  const demo = buildDemo(meta.slug, "light", 0);
  if (!demo) return "";
  const ds = demo.config.dataSource as Raw;
  const draw = BY_TYPE[meta.type] ?? cartesian;
  return draw(meta, ds, demo.config);
}

let cache: Record<string, string> | null = null;

/** Every demo's thumbnail markup, keyed by slug. */
export function galleryThumbnails(): Record<string, string> {
  cache ??= Object.fromEntries(CHARTS.map((c) => [c.slug, thumbnail(c)]));
  return cache;
}
