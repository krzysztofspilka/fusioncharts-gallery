/**
 * Chart configs for Trade chokepoints. Pure builders: they read the model for one week and
 * return FusionCharts JSON, which the component pushes through `setJSONData`.
 */
import { chartSkin, type ChartMode } from "@/lib/skins";
import { statusHex, type MapScale } from "@/components/dashboards/kit";
import { CHOKE, CHOKEPOINTS, COUNTRIES, MAJOR, NODE, PORTS, ZONE, project, type ChokeId, type ZoneId } from "./TradeChokepoints.geo";
import { LANES, chokeState, days1, money, type DrawEdge, type Model, type Routing } from "./TradeChokepoints.sim";

type Pair = Record<ChartMode, string>;

const SURFACE: Pair = { dark: "#14161d", light: "#ffffff" };
const LAND: Pair = { dark: "#2a2e3a", light: "#e2e5ec" };
const INK: Pair = { dark: "#e8ebf2", light: "#14161d" };
const MUTED: Pair = { dark: "#9098aa", light: "#5a6175" };
/** Lanes on their normal route. */
export const LANE: Pair = { dark: "#a9b8ff", light: "#3149c0" };
/** Rerouted lanes. */
export const REROUTE: Pair = { dark: "#f5a623", light: "#c27400" };
/** Lanes with no route. */
export const BLOCKED: Pair = { dark: "#ff5d6c", light: "#e5384c" };
const PORT_DOT: Pair = { dark: "#d5dae6", light: "#4a5266" };
/** The two lines of the daily chart. */
export const SERIES_A: Pair = { dark: "#5fdcc0", light: "#0b8a75" };
export const SERIES_B: Pair = { dark: "#f5a623", light: "#b86e00" };

export type Layer = "via" | "rerouted";

interface Stop {
  value: number;
  dark: string;
  light: string;
}

/** Share of a country's seaborne trade, percent. Values above the top stop are clamped: FusionMaps draws them white. */
export const RAMPS: Record<Layer, Stop[]> = {
  via: [
    { value: 0, dark: LAND.dark, light: LAND.light },
    { value: 5, dark: "#1e3a40", light: "#d2eee8" },
    { value: 15, dark: "#1d5f5a", light: "#9ad9cb" },
    { value: 30, dark: "#2a9584", light: "#4bb39f" },
    { value: 45, dark: "#5fdcc0", light: "#16866f" },
    { value: 60, dark: "#c6fff1", light: "#07554a" },
  ],
  rerouted: [
    { value: 0, dark: LAND.dark, light: LAND.light },
    { value: 5, dark: "#3b3122", light: "#f7ebd2" },
    { value: 15, dark: "#6a4c1a", light: "#f0cc8a" },
    { value: 30, dark: "#a8731a", light: "#dc9c32" },
    { value: 45, dark: "#f5a623", light: "#a86200" },
    { value: 60, dark: "#ffd796", light: "#6b3f00" },
  ],
};

const RAMP_TOP = 60;

function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (shift: number) => Math.round(((pa >> shift) & 255) * (1 - t) + ((pb >> shift) & 255) * t);
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, "0")}`;
}

function rampColor(layer: Layer, value: number, mode: ChartMode): string {
  const ramp = RAMPS[layer];
  if (value <= 0) return ramp[0][mode];
  for (let i = 1; i < ramp.length; i++) {
    if (value <= ramp[i].value) return mix(ramp[i - 1][mode], ramp[i][mode], (value - ramp[i - 1].value) / (ramp[i].value - ramp[i - 1].value));
  }
  return ramp[ramp.length - 1][mode];
}

function colorRange(layer: Layer, mode: ChartMode) {
  const ramp = RAMPS[layer];
  return { gradient: "1", minvalue: "0", code: ramp[0][mode], color: ramp.slice(1).map((r) => ({ maxvalue: String(r.value), code: r[mode] })) };
}

export const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** A rich tooltip card. FusionCharts renders the HTML inside its own tooltip box. */
function card(title: string, rows: [string, string][], foot?: string, badge?: { text: string; color: string }): string {
  const head = `<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:4px"><span style="font-weight:600;font-size:13px">${esc(title)}</span>${
    badge ? `<span style="font-size:11px;font-weight:600;color:${badge.color}">${esc(badge.text)}</span>` : ""
  }</div>`;
  const lines = rows.map(([k, v]) => `<div style="display:flex;justify-content:space-between;gap:16px"><span style="opacity:.72">${esc(k)}</span><b style="font-weight:600">${esc(v)}</b></div>`).join("");
  return `<div style="min-width:210px;max-width:280px;line-height:1.55">${head}${lines}${foot ? `<div style="margin-top:6px;opacity:.72">${esc(foot)}</div>` : ""}</div>`;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;
const signed = (x: number) => `${x >= 0 ? "+" : "−"}${Math.abs(Math.round(x * 100))}%`;

/* The world map. */

export interface MapInput {
  model: Model;
  route: Routing;
  week: number;
  selected: ChokeId;
  layer: Layer;
  mode: ChartMode;
  /** Map width in px, for marker and line sizes. */
  width: number;
  narrow: boolean;
  scale: MapScale | null;
  zones: { zone: ZoneId; closed: boolean }[];
}

/** Marker radius for a number of ships a day. Area grows with traffic. */
export function chokeRadius(ships: number, width: number): number {
  const k = Math.max(0.4, Math.min(1.3, width / 1400));
  return Math.max(3, 1.35 * Math.sqrt(Math.max(0, ships)) * k);
}

/** Line width for ships a week on one leg. */
export function laneWidth(ships: number, width: number): number {
  const k = Math.max(0.45, Math.min(1.3, width / 1400));
  return Math.max(0.8, (0.6 + 0.2 * Math.sqrt(ships)) * k);
}

function mapChart(mode: ChartMode, narrow: boolean) {
  return {
    ...chartSkin(mode),
    animation: "0",
    showLegend: "0",
    showLabels: "0",
    showToolTip: "1",
    showToolTipShadow: "0",
    toolTipBgAlpha: "96",
    nullEntityColor: LAND[mode],
    nullEntityAlpha: "100",
    entityBorderColor: SURFACE[mode],
    entityBorderThickness: "0.5",
    entityBorderAlpha: "100",
    showEntityHoverEffect: "1",
    entityBorderHoverColor: INK[mode],
    entityBorderHoverThickness: "1",
    entityBorderHoverAlpha: "70",
    entityFillHoverAlpha: "100",
    adjustViewPortForMarkers: "0",
    showMarkerLabels: narrow ? "0" : "1",
    markerFontColor: INK[mode],
    markerFontSize: "11",
    markerBorderHoverColor: INK[mode],
    markerBorderHoverThickness: "2",
    showConnectorLabels: "0",
    showConnectorToolTip: "1",
    connectorHoverAlpha: "100",
    chartTopMargin: "0",
    chartBottomMargin: "0",
    chartLeftMargin: "0",
    chartRightMargin: "0",
  };
}

function countryTip(input: MapInput, i: number): string {
  const { route, selected } = input;
  const c = COUNTRIES[i];
  const via = route.share[selected][i];
  const rows: [string, string][] = [[`Trade through ${CHOKE[selected].short}`, pct(via)]];
  if (route.closed.length) rows.push(["Rerouted or stuck", pct(route.rerouted[i])]);
  if (route.blocked[i] > 0.005) rows.push(["With no sea route", pct(route.blocked[i])]);
  return card(c.name, rows, "Share of seaborne trade, from a simple trade model");
}

function chokeTip(input: MapInput, id: ChokeId): string {
  const s = chokeState(input.model, id, input.week);
  const ch = CHOKE[id];
  const rows: [string, string][] = [
    ["Ships a day", fmt(s.ships)],
    ["Normal for this week", fmt(s.normal)],
    ["Change", signed(s.ratio - 1)],
  ];
  const lanes = input.route.lanes.filter((l) => l.via.includes(id)).length;
  rows.push(["Lanes through it", String(lanes)]);
  return card(ch.name, rows, id === input.selected ? ch.links : `${ch.links}. Click to select`, { text: s.word, color: statusHex(s.status, input.mode) });
}

function portTip(input: MapInput, id: string): string {
  const p = PORTS.find((x) => x.id === id)!;
  const lanes = LANES.map((l, i) => ({ l, i })).filter(({ l }) => l.from === id || l.to === id);
  const rows: [string, string][] = lanes.slice(0, 4).map(({ l, i }) => {
    const r = input.route.lanes[i];
    const other = l.from === id ? l.to : l.from;
    const name = PORTS.find((x) => x.id === other)?.name ?? other;
    return [name, r.status === "blocked" ? "No route" : r.status === "rerouted" ? `+${days1(r.addedDays ?? 0)} days` : `${days1(r.days)} days`];
  });
  return card(p.name, rows, lanes.length ? `${p.country}. Voyage times on its lanes` : `${p.country}. Hub port`);
}

function edgeTip(input: MapInput, e: DrawEdge): string {
  const rows: [string, string][] = e.lanes
    .map((i) => ({ i, ships: LANES[i].ships }))
    .sort((a, b) => b.ships - a.ships)
    .slice(0, 5)
    .map(({ i }) => {
      const r = input.route.lanes[i];
      const tag = r.status === "blocked" ? ", stuck" : r.status === "rerouted" ? ", rerouted" : "";
      return [LANES[i].name, `${LANES[i].ships} a week${tag}`];
    });
  const more = e.lanes.length > 5 ? `And ${e.lanes.length - 5} more lanes` : undefined;
  return card("Ships a week on this leg", rows, more);
}

function scaled(scale: MapScale, x: number, y: number): [number, number] {
  return [x * scale.s + scale.tx, y * scale.s + scale.ty];
}

/** Security zones as FusionCharts path annotations, placed by latitude and longitude. */
function zoneAnnotations(input: MapInput) {
  const { scale, zones, mode, narrow } = input;
  if (!scale || !zones.length) return undefined;
  const items: object[] = [];
  for (const { zone, closed } of zones) {
    const z = ZONE[zone];
    const pts = z.path.map(([lat, lon]) => {
      const p = project(lat, lon);
      return scaled(scale, p.x, p.y);
    });
    const d = `M ${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L ")} Z`;
    const color = closed ? BLOCKED[mode] : REROUTE[mode];
    items.push({
      id: `tc-zone-${zone}`,
      type: "path",
      path: d,
      fillColor: color,
      fillAlpha: mode === "dark" ? "30" : "22",
      color,
      alpha: "100",
      thickness: "1.5",
      dashed: "1",
      dashLen: "5",
      dashGap: "3",
    });
    if (!narrow) {
      // The label sits east of the zone, over open sea, on its own box so it reads over lanes.
      const xs = pts.map((p) => p[0]);
      const ys = pts.map((p) => p[1]);
      items.push({
        id: `tc-zone-label-${zone}`,
        type: "text",
        text: closed ? "Closed to through traffic" : "Security warning",
        x: String(Math.max(...xs) + 8),
        y: String(Math.min(...ys) + 2),
        align: "left",
        vAlign: "bottom",
        fontSize: "11",
        bold: "1",
        color,
        bgColor: SURFACE[mode],
        borderColor: color,
        borderThickness: "1",
        padding: "3",
      });
    }
  }
  return { autoScale: "0", groups: [{ id: "tc-zones", showBelow: "0", items }] };
}

export function mapSource(input: MapInput) {
  const { route, mode, width, narrow, layer, selected, week, model } = input;
  const values = layer === "via" ? route.share[selected] : route.rerouted;
  const data = COUNTRIES.map((c, i) => {
    const v = Math.min(RAMP_TOP, values[i] * 100);
    return { id: c.id, value: v.toFixed(1), fillHoverColor: rampColor(layer, v, mode), toolText: countryTip(input, i) };
  });

  // Connectors only need markers at the nodes they touch.
  const used = new Set<string>();
  for (const e of route.edges) {
    used.add(e.a);
    used.add(e.b);
  }

  const items: object[] = [];
  for (const id of used) {
    const n = NODE[id];
    if (n.kind === "way" || n.kind === "hidden") {
      items.push({ id: `w${id}`, shapeid: "circle", x: String(n.x), y: String(n.y), radius: "0.5", fillalpha: "0", borderalpha: "0", showtooltip: "0", showhovereffect: "0" });
    }
  }
  const portR = Math.max(2, Math.min(3.4, width / 400));
  for (const p of PORTS) {
    const n = NODE[p.id];
    items.push({ id: `p${p.id}`, shapeid: "circle", x: String(n.x), y: String(n.y), radius: portR.toFixed(1), fillcolor: PORT_DOT[mode], fillalpha: "90", bordercolor: SURFACE[mode], borderthickness: "1", borderalpha: "90", tooltext: portTip(input, p.id) });
  }
  // Chokepoints last, so they sit on top of lanes and ports.
  for (const ch of [...CHOKEPOINTS].sort((a, b) => (a.id === selected ? 1 : b.id === selected ? -1 : 0))) {
    const n = NODE[ch.id];
    const s = chokeState(model, ch.id, week);
    const sel = ch.id === selected;
    items.push({
      id: `k${ch.id}`,
      shapeid: "circle",
      x: String(n.x),
      y: String(n.y),
      radius: chokeRadius(s.ships, width).toFixed(1),
      fillcolor: statusHex(s.status, mode),
      fillalpha: s.closed ? "55" : "80",
      bordercolor: sel ? INK[mode] : SURFACE[mode],
      borderthickness: sel ? "2.5" : "1.2",
      borderalpha: "100",
      label: ch.short,
      labelpos: ch.labelPos,
      tooltext: chokeTip(input, ch.id),
    });
  }

  const base: object[] = [];
  const over: object[] = [];
  const stuck: object[] = [];
  for (const e of route.edges) {
    const moving = e.normal + e.rerouted;
    const tip = edgeTip(input, e);
    const from = NODE[e.a].kind === "choke" ? `k${e.a}` : NODE[e.a].kind === "port" ? `p${e.a}` : `w${e.a}`;
    const to = NODE[e.b].kind === "choke" ? `k${e.b}` : NODE[e.b].kind === "port" ? `p${e.b}` : `w${e.b}`;
    if (moving > 0) base.push({ from, to, color: LANE[mode], alpha: mode === "dark" ? "50" : "45", thickness: laneWidth(moving, width).toFixed(1), tooltext: tip });
    if (e.rerouted > 0) over.push({ from, to, color: REROUTE[mode], alpha: "95", thickness: laneWidth(e.rerouted, width).toFixed(1), tooltext: tip });
    if (e.blocked > 0 && moving === 0) stuck.push({ from, to, color: BLOCKED[mode], alpha: "85", thickness: narrow ? "1" : "1.4", dashed: "1", dashlen: "4", dashgap: "3", tooltext: tip });
  }

  const annotations = zoneAnnotations(input);
  return {
    chart: mapChart(mode, narrow),
    colorrange: colorRange(layer, mode),
    data,
    markers: { items, connectors: [...base, ...over, ...stuck] },
    ...(annotations ? { annotations } : {}),
  };
}

/* Country ranking: share of trade through the selected chokepoint, or rerouted. */

export interface RankRow {
  index: number;
  label: string;
  value: number;
}

export function rankRows(route: Routing, layer: Layer, selected: ChokeId): RankRow[] {
  const values = layer === "via" ? route.share[selected] : route.rerouted;
  return COUNTRIES.map((c, index) => ({ index, label: c.short, value: values[index] * 100 }))
    .filter((r) => r.value >= 0.5 && MAJOR.has(COUNTRIES[r.index].name))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10);
}

export function rankSource(rows: RankRow[], layer: Layer, mode: ChartMode, narrow: boolean, what: string) {
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showValues: "1",
      showLegend: "0",
      valueFontColor: INK[mode],
      valueFontSize: "11",
      placeValuesInside: "0",
      showYAxisValues: "0",
      numDivLines: "0",
      divLineAlpha: "0",
      plotSpacePercent: "28",
      chartLeftMargin: "4",
      chartRightMargin: narrow ? "10" : "16",
      chartTopMargin: "2",
      chartBottomMargin: "26",
      labelFontSize: narrow ? "11" : "12",
      labelFontColor: INK[mode],
      maxLabelWidthPercent: "36",
      yAxisMinValue: "0",
      yAxisMaxValue: "70",
      numberSuffix: "%",
      decimals: "0",
      showToolTip: "1",
    },
    data: rows.length
      ? rows.map((r) => ({
          label: r.label,
          value: r.value.toFixed(0),
          color: rampColor(layer, Math.max(r.value, 18), mode),
          toolText: `${esc(COUNTRIES[r.index].name)}{br}${r.value.toFixed(0)}% of seaborne trade ${esc(what)}`,
        }))
      : [{ label: " ", value: "0", alpha: "0", showValue: "0", toolText: "No trade" }],
  };
}

/* Voyage days per lane: the normal voyage plus what rerouting adds. */

export function laneRows(route: Routing, count: number): number[] {
  return LANES.map((_, i) => i)
    .sort((a, b) => {
      const ra = route.lanes[a];
      const rb = route.lanes[b];
      const ka = ra.status === "blocked" ? 1000 : (ra.addedDays ?? 0);
      const kb = rb.status === "blocked" ? 1000 : (rb.addedDays ?? 0);
      return kb - ka || LANES[b].ships - LANES[a].ships;
    })
    .slice(0, count);
}

export function laneSource(route: Routing, rows: number[], mode: ChartMode, narrow: boolean) {
  const muted = mode === "dark" ? "#4a5163" : "#c3c8d4";
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      showValues: "1",
      showSum: "0",
      // Values sit inside amber and red bars: dark text reads on both, in both themes.
      valueFontColor: "#14161d",
      valueFontSize: "11",
      valueFontBold: "1",
      placeValuesInside: "0",
      showYAxisValues: "1",
      yAxisMinValue: "0",
      numDivLines: narrow ? "1" : "3",
      plotSpacePercent: "30",
      chartLeftMargin: "4",
      chartRightMargin: narrow ? "10" : "18",
      chartTopMargin: "2",
      labelFontSize: narrow ? "11" : "12",
      labelFontColor: INK[mode],
      maxLabelWidthPercent: narrow ? "40" : "36",
      numberSuffix: " d",
      decimals: "0",
      showToolTip: "1",
    },
    categories: [{ category: rows.map((i) => ({ label: narrow ? LANES[i].name.replace(" to ", " – ") : LANES[i].name })) }],
    dataset: [
      {
        seriesname: "Normal voyage",
        data: rows.map((i) => {
          const r = route.lanes[i];
          const blocked = r.status === "blocked";
          return {
            value: r.normalDays.toFixed(1),
            color: blocked ? BLOCKED[mode] : muted,
            alpha: blocked ? "70" : "100",
            showValue: blocked ? "1" : "0",
            displayValue: blocked ? "No sea route" : undefined,
            toolText: blocked
              ? `${esc(LANES[i].name)}{br}No sea route while ${esc(r.blockedBy.map((c) => CHOKE[c].short).join(" and "))} is closed`
              : `${esc(LANES[i].name)}{br}${days1(r.normalDays)} days on the normal route`,
          };
        }),
      },
      {
        seriesname: "Added by rerouting",
        data: rows.map((i) => {
          const r = route.lanes[i];
          const added = r.status === "rerouted" ? (r.addedDays ?? 0) : 0;
          return {
            value: added.toFixed(1),
            color: REROUTE[mode],
            showValue: added >= 0.5 ? "1" : "0",
            displayValue: `+${days1(added)} d`,
            toolText: `${esc(LANES[i].name)}{br}${added > 0 ? `+${days1(added)} days, ${money(r.extraFuel)} more fuel a voyage` : "Normal route"}`,
          };
        }),
      },
    ],
  };
}

/* Daily transits: FusionTime, the selected chokepoint and its main alternative. */

export function timeSchema(names: string[]) {
  return [{ name: "Date", type: "date", format: "%Y-%m-%d" }, ...names.map((name) => ({ name, type: "number" }))];
}

export interface TimeMark {
  day: number;
  /** For a band. */
  end?: number;
  label: string;
  kind: "event" | "now" | "ahead" | "bad";
}

export function timeSource(table: unknown, names: string[], marks: TimeMark[], window: { from: string; to: string } | null, mode: ChartMode, narrow: boolean, iso: (d: number) => string) {
  const text = { "font-family": "Inter, system-ui, sans-serif", fill: MUTED[mode] };
  const markColor = (k: TimeMark["kind"]) => (k === "bad" ? BLOCKED[mode] : k === "event" ? REROUTE[mode] : k === "ahead" ? MUTED[mode] : INK[mode]);
  return {
    data: table,
    chart: {
      theme: "fusion",
      animation: "0",
      paletteColors: [SERIES_A[mode], SERIES_B[mode]].join(","),
      style: {
        background: { fill: SURFACE[mode] },
        canvas: { fill: SURFACE[mode], stroke: SURFACE[mode], "stroke-width": 0 },
      },
    },
    caption: { text: "" },
    legend: { enabled: 0 },
    navigator: { enabled: 0 },
    extensions: { standardRangeSelector: { enabled: "0" }, customRangeSelector: { enabled: "0" }, standardrangeselector: { enabled: "0" }, customrangeselector: { enabled: "0" } },
    crossline: { style: { line: { stroke: INK[mode], opacity: 0.3 } } },
    tooltip: {
      outputTimeFormat: { day: "%-d %b %Y" },
      style: {
        container: { "background-color": mode === "dark" ? "#1b1e27" : "#14161d", border: `1px solid ${mode === "dark" ? "#353b4a" : "#14161d"}`, "border-radius": "6px", padding: "8px", opacity: 1 },
        text: { "font-family": "Inter, system-ui, sans-serif", "font-size": "12px", color: mode === "dark" ? "#e8ebf2" : "#ffffff" },
        header: { "font-family": "Inter, system-ui, sans-serif", "font-size": "12px", "font-weight": 600, color: "#ffffff", padding: "0 0 4px" },
      },
    },
    yAxis: [
      {
        plot: names.map((value) => ({ value, type: "line", style: { line: { "stroke-width": 1.6 }, plot: { "stroke-width": 1.6 } } })),
        title: narrow ? "" : "Ships a day",
        min: 0,
        style: { title: text, "tick-text": text },
      },
    ],
    xAxis: {
      plot: "Date",
      ...(window ? { initialInterval: window } : {}),
      timemarker: marks.map((m) => ({
        start: iso(m.day),
        ...(m.end !== undefined ? { end: iso(m.end) } : {}),
        label: m.label,
        timeFormat: "%Y-%m-%d",
        ...(m.end === undefined ? { type: "full" } : {}),
        style: {
          marker: { fill: markColor(m.kind), stroke: markColor(m.kind), opacity: m.kind === "ahead" ? 0.08 : m.kind === "now" ? 0.45 : 0.75 },
          text: { ...text, fill: markColor(m.kind) },
        },
      })),
      style: { "tick-text": text },
    },
  };
}
