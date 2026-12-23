/**
 * FusionCharts data sources for the territory designer: the US map, a split state's county map, and the linked
 * charts. Pure builders: they take the model and return JSON.
 */

import { hoverFill, mapHover } from "@/lib/map-hover";
import { chartSkin, type ChartMode } from "@/lib/skins";
import { statusHex, type MapScale } from "@/components/dashboards/kit";
import { SPLIT_MAPS, STATE_ROWS, US_PROJ } from "./SalesTerritories.data";
import {
  ACCOUNTS,
  BAND,
  CAPACITY,
  STATE_CODES,
  STATE_UNITS,
  TERRITORIES,
  UNITS,
  bandText,
  drive,
  fmtM,
  hoursText,
  isSplit,
  stateLabelSpot,
  stateName,
  stateShares,
  toMap,
  usLabelSpot,
  type Metrics,
  type Plan,
  type SplitCode,
  type TerritoryStat,
} from "./SalesTerritories.sim";

type Pair = Record<ChartMode, string>;

const SURFACE: Pair = { dark: "#14161d", light: "#ffffff" };
const INK: Pair = { dark: "#e8ebf2", light: "#14161d" };
const MUTED: Pair = { dark: "#9098aa", light: "#5a6175" };
const DOT: Pair = { dark: "#0c0b14", light: "#14161d" };
const DOT_EDGE: Pair = { dark: "#f2f4f8", light: "#ffffff" };

const fillOf = (t: number, mode: ChartMode) => TERRITORIES[t].fill[mode];
export const inkOf = (t: number, mode: ChartMode) => TERRITORIES[t].ink[mode];

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** A rich tooltip card. FusionCharts renders the HTML inside its own tooltip box. */
function card(title: string, rows: [string, string][], foot?: string, swatch?: string): string {
  const dot = swatch ? `<span style="display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:6px;background:${swatch}"></span>` : "";
  const lines = rows.map(([k, v]) => `<div style="display:flex;justify-content:space-between;gap:16px"><span style="opacity:.72">${esc(k)}</span><b style="font-weight:600">${esc(v)}</b></div>`).join("");
  return `<div style="min-width:220px;line-height:1.55"><div style="font-weight:600;font-size:13px;margin-bottom:4px">${dot}${esc(title)}</div>${lines}${foot ? `<div style="margin-top:6px;opacity:.72">${esc(foot)}</div>` : ""}</div>`;
}

/* What the map shows --------------------------------------------------------------------------------- */

export interface MapView {
  plan: Plan;
  metrics: Metrics;
  /** The rep that clicks assign to. */
  selected: number;
  mode: ChartMode;
  narrow: boolean;
  /** Map box width in px, for marker sizes. */
  width: number;
}

const uri = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

/** A rep's home base: a person in a disc of the territory's colour. */
function repSvg(t: number, px: number, selected: boolean, mode: ChartMode): string {
  const ring = selected ? INK[mode] : mode === "dark" ? "#0c0b14" : "#ffffff";
  const glyph = mode === "dark" ? "#0c0b14" : "#ffffff";
  return uri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.6" fill="${inkOf(t, mode)}" stroke="${ring}" stroke-width="${selected ? 2.2 : 1.6}"/><circle cx="12" cy="9.3" r="3.3" fill="${glyph}"/><path d="M6.3 17.9c.7-3 3-4.6 5.7-4.6s5 1.6 5.7 4.6Z" fill="${glyph}"/></svg>`,
  );
}

/** A split state: a disc in its two largest owners' colours. */
function splitSvg(a: number, b: number, px: number, mode: ChartMode): string {
  const ring = mode === "dark" ? "#0c0b14" : "#ffffff";
  return uri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 20 20"><path d="M10 2.2A7.8 7.8 0 0 0 10 17.8Z" fill="${inkOf(a, mode)}"/><path d="M10 2.2A7.8 7.8 0 0 1 10 17.8Z" fill="${inkOf(b, mode)}"/><circle cx="10" cy="10" r="7.8" fill="none" stroke="${ring}" stroke-width="1.6"/><path d="M10 2.2V17.8" stroke="${ring}" stroke-width="1.2"/></svg>`,
  );
}

/** Where the split badge sits on the US map: away from the big metros. */
const SPLIT_BADGE: Record<SplitCode, [number, number]> = { CA: [36.4, -118.9], TX: [31.2, -100.2] };

function mapChart(mode: ChartMode, narrow: boolean, county: boolean) {
  return {
    ...chartSkin(mode),
    animation: "0",
    showLegend: "0",
    showLabels: "0",
    showToolTip: "1",
    showToolTipShadow: "0",
    toolTipBgAlpha: "96",
    showMarkerLabels: "0",
    showMarkerToolTip: "1",
    showConnectorLabels: narrow ? "0" : "1",
    showConnectorToolTip: "1",
    connectorFontSize: "11",
    connectorLabelColor: INK[mode],
    connectorLabelBgColor: SURFACE[mode],
    connectorLabelBorderColor: MUTED[mode],
    nullEntityColor: mode === "dark" ? "#262a35" : "#e3e6ed",
    nullEntityAlpha: "100",
    entityBorderColor: SURFACE[mode],
    entityBorderThickness: county ? "0.35" : "0.9",
    entityBorderAlpha: "100",
    ...mapHover(mode),
    entityBorderHoverThickness: county ? "1.2" : "2",
    showMarkerHoverEffect: "0",
    showConnectorHoverEffect: "1",
    adjustViewPortForMarkers: "0",
    chartTopMargin: "0",
    chartBottomMargin: "0",
    chartLeftMargin: "0",
    chartRightMargin: "0",
  };
}

/** The categorical colour range: territory t is the value t + 1. */
function territoryRange(mode: ChartMode, reps: number) {
  return {
    gradient: "0",
    color: TERRITORIES.slice(0, Math.max(reps, 1)).map((d, t) => ({ minvalue: String(t + 0.5), maxvalue: String(t + 1.5), code: fillOf(t, mode), displayValue: d.name })),
  };
}

/** Pixel radius of an account: area grows with revenue. */
function radiusOf(revenue: number, k: number): number {
  return +(k * (1.7 + 5.2 * Math.sqrt(revenue / 4))).toFixed(1);
}

/** Marker size factor for the box width. */
const sizeK = (width: number) => Math.max(0.55, Math.min(1.1, width / 1100));

function accountTip(ai: number, plan: Plan): string {
  const a = ACCOUNTS[ai];
  const t = plan.owner[a.unit];
  const def = TERRITORIES[t];
  const d = drive(def.base.lat, def.base.lon, a.lat, a.lon);
  return card(
    a.name,
    [
      ["Location", `${a.city}, ${a.state}`],
      ["Revenue", `${fmtM(a.revenue, 2)} a year`],
      ["Visits", `${a.visits} a month`],
      ["Territory", t < plan.reps ? def.name : "None"],
      [`Drive from ${def.base.city}`, hoursText(d.hours)],
    ],
    a.industry,
  );
}

function repTip(s: TerritoryStat | undefined, t: number): string {
  const def = TERRITORIES[t];
  const rows: [string, string][] = [
    ["Territory", def.name],
    ["Based in", `${def.base.city}, ${def.base.state}`],
  ];
  if (s && s.units.length) {
    rows.push(["Potential", `${fmtM(s.potential)}, ${bandText(s.off, s.band).toLowerCase()}`], ["Key accounts", String(s.accounts)], ["Visits", `${Math.round(s.visits)} a month`]);
    if (s.farthest) rows.push(["Farthest account", hoursText(s.farthest.hours)]);
  } else rows.push(["States", "None yet"]);
  return card(def.rep, rows, "Click to pick this rep");
}

/** One label per territory: a box with its name and potential, in pixels. */
/** A box in pixels: left, top, right, bottom. */
type Box = [number, number, number, number];

const overlap = (a: Box, b: Box) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));

/** Moves a label box off rep icons, drive-time labels and earlier labels: the first nearby spot that is clear, or the least covered. */
function placeLabel(x: number, y: number, w: number, h: number, taken: Box[]): [number, number] {
  const dy = h + 8;
  const dx = w / 2 + 24;
  const tries: [number, number][] = [[0, 0], [0, -dy], [0, dy], [-dx, 0], [dx, 0], [-dx, -dy], [dx, -dy], [-dx, dy], [dx, dy], [0, -2 * dy], [0, 2 * dy]];
  let best: [number, number] = [x, y];
  let bestHit = Infinity;
  for (const [ox, oy] of tries) {
    const b: Box = [x + ox - w / 2, y + oy - h / 2, x + ox + w / 2, y + oy + h / 2];
    const hit = taken.reduce((s, o) => s + overlap(b, o), 0);
    if (hit < bestHit - 1) {
      bestHit = hit;
      best = [x + ox, y + oy];
    }
    if (hit === 0) break;
  }
  return best;
}

function labelItems(spots: { t: number; at: { x: number; y: number }; stat: TerritoryStat }[], scale: MapScale, mode: ChartMode, narrow: boolean, prefix: string, obstacles: Box[], size: { w: number; h: number }) {
  // The chart's own size: the map is centred in it, so the margins match on both sides.
  const W = 2 * scale.tx + scale.s * size.w;
  const H = 2 * scale.ty + scale.s * size.h;
  const items: object[] = [];
  const taken = [...obstacles];
  for (const { t, at, stat } of spots) {
    const name = TERRITORIES[t].name;
    const value = `${fmtM(stat.potential)}, ${bandText(stat.off, stat.band).toLowerCase()}`;
    const w = narrow ? name.length * 6 + 10 : Math.max(name.length * 7.4, value.length * 6.1) + 16;
    const h = narrow ? 18 : 36;
    const [px, py] = placeLabel(scale.tx + scale.s * at.x, scale.ty + scale.s * at.y, w, h, taken);
    const x = Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, px));
    const y = Math.max(h / 2 + 2, Math.min(H - h / 2 - 2, py));
    taken.push([x - w / 2 - 4, y - h / 2 - 4, x + w / 2 + 4, y + h / 2 + 4]);
    items.push({
      id: `${prefix}box${t}`,
      type: "rectangle",
      x: (x - w / 2).toFixed(1),
      y: (y - h / 2).toFixed(1),
      tox: (x + w / 2).toFixed(1),
      toy: (y + h / 2).toFixed(1),
      radius: "5",
      fillColor: SURFACE[mode],
      fillAlpha: mode === "dark" ? "86" : "90",
      showBorder: "1",
      borderColor: inkOf(t, mode),
      borderThickness: "1.4",
      borderAlpha: "100",
    });
    items.push({ id: `${prefix}name${t}`, type: "text", text: name, x: x.toFixed(1), y: (narrow ? y : y - 8).toFixed(1), align: "center", vAlign: "middle", fontSize: narrow ? "10" : "12", bold: "1", color: INK[mode] });
    if (!narrow) items.push({ id: `${prefix}value${t}`, type: "text", text: value, x: x.toFixed(1), y: (y + 8).toFixed(1), align: "center", vAlign: "middle", fontSize: "11", color: MUTED[mode] });
  }
  return { autoScale: "0", showBelow: "0", groups: [{ id: "stlabels", showBelow: "0", items }] };
}

function stateTip(code: string, v: MapView): string {
  const { plan, selected } = v;
  const shares = stateShares(plan, code);
  const units = STATE_UNITS[code];
  const accounts = units.reduce((s, i) => s + UNITS[i].accounts.length, 0);
  const revenue = units.reduce((s, i) => s + UNITS[i].accounts.reduce((r, ai) => r + ACCOUNTS[ai].revenue, 0), 0);
  const potential = units.reduce((s, i) => s + UNITS[i].potential, 0);
  const visits = units.reduce((s, i) => s + UNITS[i].visits, 0);
  const top = shares[0];
  const rows: [string, string][] = [];
  if (shares.length > 1) for (const x of shares) rows.push([TERRITORIES[x.t].name, `${Math.round(x.share * 100)}% of potential`]);
  else rows.push(["Territory", `${TERRITORIES[top.t].name}, ${TERRITORIES[top.t].rep}`]);
  rows.push(["Potential", fmtM(potential)], ["Key accounts", `${accounts}, ${fmtM(revenue)}`], ["Visits", `${Math.round(visits)} a month`]);
  const foot = isSplit(code)
    ? "Click to edit its counties"
    : top.t === selected && shares.length === 1
      ? `Already with ${TERRITORIES[selected].rep}`
      : `Click to give it to ${TERRITORIES[selected].rep}`;
  return card(stateName(code), rows, foot, fillOf(top.t, v.mode));
}

/** The US map: states coloured by territory, key accounts, rep bases, reach lines and territory labels. */
export function usSource(v: MapView, scale: MapScale | null) {
  const { plan, metrics, mode, narrow, selected } = v;
  const k = sizeK(v.width);
  const data = STATE_CODES.map((code) => {
    const owner = stateShares(plan, code)[0]?.t ?? 0;
    return { id: code, value: String(owner + 1), toolText: stateTip(code, v), ...hoverFill(fillOf(owner, mode), mode) };
  });
  const repPx = Math.round((narrow ? 16 : 24) * Math.min(1, k + 0.15));
  const shapes: object[] = [{ id: "acc", type: "circle", fillColor: DOT[mode], fillAlpha: "72", borderColor: DOT_EDGE[mode], borderThickness: narrow ? "0.6" : "1", borderAlpha: "90" }];
  const items: object[] = [];
  for (const a of ACCOUNTS) {
    const p = toMap(US_PROJ, a.lat, a.lon);
    items.push({ id: a.id, shapeid: "acc", x: p.x.toFixed(2), y: p.y.toFixed(2), radius: String(radiusOf(a.revenue, k)), tooltext: accountTip(a.i, plan) });
  }
  for (const code of ["CA", "TX"] as SplitCode[]) {
    const shares = stateShares(plan, code);
    if (shares.length < 2) continue;
    shapes.push({ id: `split${code}`, type: "image", url: splitSvg(shares[0].t, shares[1].t, Math.round(repPx * 0.8), mode), labelPadding: "0" });
    const p = toMap(US_PROJ, ...SPLIT_BADGE[code]);
    items.push({
      id: `split${code}`,
      shapeid: `split${code}`,
      x: p.x.toFixed(2),
      y: p.y.toFixed(2),
      tooltext: card(`${stateName(code)} is split`, shares.map((x) => [TERRITORIES[x.t].name, `${Math.round(x.share * 100)}%, ${fmtM(x.potential)}`]), "Click the state to edit its counties"),
    });
  }
  const connectors: object[] = [];
  for (const s of metrics.stats) {
    const def = TERRITORIES[s.t];
    const id = `rep${s.t}`;
    shapes.push({ id, type: "image", url: repSvg(s.t, s.t === selected ? Math.round(repPx * 1.25) : repPx, s.t === selected, mode), labelPadding: "0" });
    const p = toMap(US_PROJ, def.base.lat, def.base.lon);
    items.push({ id, shapeid: id, x: p.x.toFixed(2), y: p.y.toFixed(2), tooltext: repTip(s, s.t) });
    if (s.farthest) {
      const a = ACCOUNTS[s.farthest.account];
      connectors.push({
        from: id,
        to: a.id,
        // Connector labels on a map's very first draw land at NaN, so they arrive with the second draw.
        ...(scale ? { label: hoursText(s.farthest.hours) } : {}),
        color: INK[mode],
        alpha: s.t === selected ? "95" : "70",
        thickness: s.t === selected ? "2" : "1.3",
        dashed: "1",
        dashLen: "4",
        dashGap: "3",
        tooltext: card(`${def.rep} to ${a.name}`, [
          ["Farthest account", `${a.city}, ${a.state}`],
          ["Road", `${Math.round(s.farthest.miles).toLocaleString("en-US")} miles`],
          ["Drive", hoursText(s.farthest.hours)],
        ]),
      });
    }
  }
  const spots = metrics.stats.flatMap((stat) => {
    const at = usLabelSpot(stat.units);
    return at ? [{ t: stat.t, at, stat }] : [];
  });
  const obstacles: Box[] = [];
  if (scale) {
    const px = (lat: number, lon: number) => {
      const p = toMap(US_PROJ, lat, lon);
      return { x: scale.tx + scale.s * p.x, y: scale.ty + scale.s * p.y };
    };
    for (const s of metrics.stats) {
      const b = TERRITORIES[s.t].base;
      const r = px(b.lat, b.lon);
      const half = repPx * 0.7;
      obstacles.push([r.x - half, r.y - half, r.x + half, r.y + half]);
      if (s.farthest && !narrow) {
        const a = ACCOUNTS[s.farthest.account];
        const q = px(a.lat, a.lon);
        const mx = (r.x + q.x) / 2;
        const my = (r.y + q.y) / 2;
        const lw = hoursText(s.farthest.hours).length * 3.4 + 6;
        obstacles.push([mx - lw, my - 10, mx + lw, my + 10]);
      }
    }
  }
  return {
    chart: mapChart(mode, narrow, false),
    colorrange: territoryRange(mode, plan.reps),
    data,
    markers: { shapes, items, connectors },
    // On a phone the US map is too small for nine labels; the rep list under it carries the names.
    ...(scale && !narrow ? { annotations: labelItems(spots, scale, mode, narrow, "us", obstacles, US_PROJ) } : {}),
  };
}

/** A split state's counties, coloured by territory, with its accounts and any rep based there. */
export function stateSource(code: SplitCode, v: MapView, scale: MapScale | null) {
  const { plan, metrics, mode, narrow, selected } = v;
  const m = SPLIT_MAPS[code];
  const k = sizeK(v.width) * 1.25;
  const units = STATE_UNITS[code];
  const data = units.map((i) => {
    const u = UNITS[i];
    const t = plan.owner[i];
    const revenue = u.accounts.reduce((s, ai) => s + ACCOUNTS[ai].revenue, 0);
    return {
      id: u.county!,
      value: String(t + 1),
      ...hoverFill(fillOf(t, mode), mode),
      toolText: card(
        u.name,
        [
          ["Territory", `${TERRITORIES[t].name}, ${TERRITORIES[t].rep}`],
          ["Potential", fmtM(u.potential, 2)],
          ["Key accounts", u.accounts.length ? `${u.accounts.length}, ${fmtM(revenue)}` : "None"],
          ["Visits", `${u.visits.toFixed(1)} a month`],
        ],
        t === selected ? `Already with ${TERRITORIES[selected].rep}` : `Click to give it to ${TERRITORIES[selected].rep}`,
        fillOf(t, mode),
      ),
    };
  });
  const shapes: object[] = [{ id: "acc", type: "circle", fillColor: DOT[mode], fillAlpha: "72", borderColor: DOT_EDGE[mode], borderThickness: "1", borderAlpha: "90" }];
  const items: object[] = [];
  for (const i of units)
    for (const ai of UNITS[i].accounts) {
      const a = ACCOUNTS[ai];
      const p = toMap(m.proj, a.lat, a.lon);
      items.push({ id: a.id, shapeid: "acc", x: p.x.toFixed(2), y: p.y.toFixed(2), radius: String(radiusOf(a.revenue, k)), tooltext: accountTip(ai, plan) });
    }
  const repPx = narrow ? 18 : 26;
  metrics.stats.forEach((s) => {
    const def = TERRITORIES[s.t];
    if (def.base.state !== code) return;
    const id = `rep${s.t}`;
    shapes.push({ id, type: "image", url: repSvg(s.t, s.t === selected ? Math.round(repPx * 1.2) : repPx, s.t === selected, mode), labelPadding: "0" });
    const p = toMap(m.proj, def.base.lat, def.base.lon);
    items.push({ id, shapeid: id, x: p.x.toFixed(2), y: p.y.toFixed(2), tooltext: repTip(s, s.t) });
  });
  const obstacles: Box[] = [];
  if (scale)
    for (const s of metrics.stats) {
      const b = TERRITORIES[s.t].base;
      if (b.state !== code) continue;
      const p = toMap(m.proj, b.lat, b.lon);
      const x = scale.tx + scale.s * p.x;
      const y = scale.ty + scale.s * p.y;
      obstacles.push([x - repPx * 0.7, y - repPx * 0.7, x + repPx * 0.7, y + repPx * 0.7]);
    }
  const parts = new Map<number, number[]>();
  for (const i of units) parts.set(plan.owner[i], [...(parts.get(plan.owner[i]) ?? []), i]);
  const spots = [...parts.entries()].flatMap(([t, list]) => {
    const at = stateLabelSpot(list);
    const stat = metrics.stats[t];
    return at && stat ? [{ t, at, stat }] : [];
  });
  return {
    chart: mapChart(mode, narrow, true),
    colorrange: territoryRange(mode, plan.reps),
    data,
    markers: { shapes, items },
    ...(scale ? { annotations: labelItems(spots, scale, mode, narrow, "st", obstacles, m.proj) } : {}),
  };
}

/* Linked charts ------------------------------------------------------------------------------------------ */

const base = (mode: ChartMode) => ({ ...chartSkin(mode), animation: "1", animationDuration: "0.5", showLegend: "0" });

/** Every bullet shares one scale so lengths compare across territories. */
export function bulletMax(target: number, metrics: Metrics): number {
  const top = Math.max(target * 1.6, ...metrics.stats.map((s) => s.potential * 1.05));
  return Math.ceil(top / 10) * 10;
}

/** Revenue potential against the target band: below, inside and above the band are three shaded ranges. */
export function bulletSource(stat: TerritoryStat, target: number, max: number, mode: ChartMode) {
  const def = TERRITORIES[stat.t];
  const lo = target * (1 - BAND);
  const hi = target * (1 + BAND);
  return {
    chart: {
      ...base(mode),
      lowerLimit: "0",
      upperLimit: String(max),
      numberPrefix: "$",
      numberSuffix: "M",
      decimals: "1",
      showValue: "0",
      plotFillColor: inkOf(stat.t, mode),
      plotFillPercent: "42",
      plotFillAlpha: "100",
      targetColor: INK[mode],
      targetThickness: "2",
      targetCapStyle: "round",
      showGaugeBorder: "0",
      showTickMarks: "0",
      showTickValues: "0",
      showLimits: "0",
      chartTopMargin: "8",
      chartBottomMargin: "8",
      chartLeftMargin: "0",
      chartRightMargin: "2",
      plotToolText: `${def.name}: ${fmtM(stat.potential)} against a ${fmtM(target)} target`,
    },
    colorRange: {
      color: [
        { minValue: "0", maxValue: lo.toFixed(2), code: MUTED[mode], alpha: mode === "dark" ? "16" : "14" },
        { minValue: lo.toFixed(2), maxValue: hi.toFixed(2), code: statusHex("normal", mode), alpha: mode === "dark" ? "34" : "30" },
        { minValue: hi.toFixed(2), maxValue: String(max), code: MUTED[mode], alpha: mode === "dark" ? "16" : "14" },
      ],
    },
    value: Math.min(max, stat.potential).toFixed(2),
    target: target.toFixed(2),
  };
}

/** Key accounts and monthly visits per territory, with each rep's visit capacity. */
export function workloadSource(metrics: Metrics, mode: ChartMode, narrow: boolean) {
  const stats = metrics.stats;
  return {
    chart: {
      ...base(mode),
      showLegend: "1",
      legendPosition: "top",
      legendItemFontSize: "11",
      plotSpacePercent: narrow ? "30" : "40",
      showValues: narrow ? "0" : "1",
      valueFontSize: "10",
      placeValuesInside: "0",
      yAxisMaxValue: "120",
      numDivLines: "3",
      plotToolText: "$label: $value $seriesName",
      chartRightMargin: "16",
    },
    categories: [{ category: stats.map((s) => ({ label: TERRITORIES[s.t].name })) }],
    dataset: [
      { seriesName: "key accounts", color: MUTED[mode], data: stats.map((s) => ({ value: String(s.accounts) })) },
      {
        seriesName: "visits a month",
        color: mode === "dark" ? "#8a6cff" : "#6d4bff",
        data: stats.map((s) => ({ value: String(Math.round(s.visits)), color: s.visits > CAPACITY ? statusHex("critical", mode) : undefined })),
      },
    ],
    trendlines: [{ line: [{ startValue: String(CAPACITY), color: INK[mode], alpha: "55", thickness: "1.5", dashed: "1", displayValue: `Capacity ${CAPACITY}`, valueOnRight: "1" }] }],
  };
}

const SCORE_BANDS: [number, number, "critical" | "watch" | "normal", string][] = [
  [0, 65, "critical", "Unbalanced"],
  [65, 80, "watch", "Uneven"],
  [80, 100, "normal", "Balanced"],
];

export function scoreStatus(score: number) {
  return SCORE_BANDS.find(([lo, hi]) => score >= lo && score <= hi) ?? SCORE_BANDS[0];
}

/** The balance score as a dial. */
export function gaugeSource(score: number, mode: ChartMode, reduced: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      animation: reduced ? "0" : "1",
      lowerLimit: "0",
      upperLimit: "100",
      showValue: "1",
      valueFontSize: "26",
      valueFontColor: INK[mode],
      valueFontBold: "0",
      valueBelowPivot: "1",
      gaugeFillMix: "{light-0}",
      gaugeOuterRadius: "100",
      gaugeInnerRadius: "72%",
      showGaugeBorder: "0",
      majorTMNumber: "6",
      minorTMNumber: "1",
      majorTMHeight: "6",
      majorTMColor: MUTED[mode],
      tickValueDistance: "8",
      pivotRadius: "6",
      pivotFillColor: INK[mode],
      pivotFillMix: "{light-0}",
      showPivotBorder: "0",
      chartTopMargin: "8",
      chartBottomMargin: "0",
      chartLeftMargin: "6",
      chartRightMargin: "6",
      toolTipBgColor: SURFACE[mode],
      plotToolText: "Balance score $value",
    },
    colorRange: { color: SCORE_BANDS.map(([lo, hi, s]) => ({ minValue: String(lo), maxValue: String(hi), code: statusHex(s, mode), alpha: "85" })) },
    dials: { dial: [{ value: String(score), bgColor: INK[mode], borderAlpha: "0", baseWidth: "6", topWidth: "1", radius: "88%" }] },
  };
}

export const gaugeFeed = (score: number) => `&value=${score}`;

/* Export ------------------------------------------------------------------------------------------------- */

const csvCell = (s: string | number) => (typeof s === "number" ? String(s) : /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);

/** The assignment table: one row per state, or per county for the split states. */
export function assignmentCsv(plan: Plan): string {
  const rows: (string | number)[][] = [["State", "County", "Territory", "Rep", "Potential ($M)", "Key accounts", "Visits a month"]];
  const codes = Object.keys(STATE_ROWS).sort((a, b) => stateName(a).localeCompare(stateName(b)));
  for (const code of codes)
    for (const i of STATE_UNITS[code]) {
      const u = UNITS[i];
      const t = plan.owner[i];
      rows.push([stateName(code), u.county ? u.name : "", TERRITORIES[t].name, TERRITORIES[t].rep, +u.potential.toFixed(2), u.accounts.length, +u.visits.toFixed(1)]);
    }
  return rows.map((r) => r.map(csvCell).join(",")).join("\n");
}
