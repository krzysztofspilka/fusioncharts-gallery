import { DASH_CHART_TEXT, toneHex, type Status, type TimeRange } from "@/components/dashboards/kit";
import { mapHover } from "@/lib/map-hover";
import { chartSkin, type ChartMode } from "@/lib/skins";
import {
  clockOf,
  DAY,
  DEST_LABEL,
  ganttStamp,
  HOME,
  HOSPITAL,
  incoming,
  LEVEL_LABEL,
  minuteOfDay,
  ROOM_LABEL,
  ROOMS,
  SEASON_LEN,
  seasonWeek,
  SERVICE_LABEL,
  shortDate,
  SITES,
  siteKpis,
  SOURCE_LABEL,
  stamp,
  UNITS,
  unitStats,
  type Dest,
  type Hospital,
  type Journey,
  type Level,
  type Sample5,
  type Service,
  type Source,
} from "@/components/dashboards/HospitalCapacity.sim";

type Pair = Record<ChartMode, string>;
export type ViewMode = "campus" | "system";

/** Series colours, a darker variant for the light theme so lines and text keep their contrast. */
export const C: Record<string, Pair> = {
  census: { dark: "#8a6cff", light: "#6d4bff" },
  forecast: { dark: "#b9a8ff", light: "#7d5cff" },
  staffed: { dark: "#e8ebf2", light: "#14161d" },
  wait: { dark: "#f5a623", light: "#c27c00" },
  treat: { dark: "#5b8def", light: "#3b6fd9" },
  board: { dark: "#ff6b9d", light: "#d93f75" },
  home: { dark: "#5fdcc0", light: "#0e9f90" },
  amb: { dark: "#f5a623", light: "#c27c00" },
  xfer: { dark: "#5b8def", light: "#3b6fd9" },
  sched: { dark: "#6b7385", light: "#a3aab8" },
  actual: { dark: "#28d9c5", light: "#0e9f90" },
  late: { dark: "#f5a623", light: "#d98a00" },
  hold: { dark: "#ff5d6c", light: "#e5384c" },
  det: { dark: "#f5a623", light: "#d98a00" },
  sep: { dark: "#ff6b9d", light: "#d93f75" },
  accepted: { dark: "#3dd68c", light: "#1fae6a" },
  declinedBed: { dark: "#ff5d6c", light: "#e5384c" },
  declinedOther: { dark: "#7d8497", light: "#9aa1b2" },
  ink: { dark: "#e8ebf2", light: "#14161d" },
  muted: { dark: "#9098aa", light: "#5a6175" },
  surface: { dark: "#14161d", light: "#ffffff" },
  surface2: { dark: "#1b1e27", light: "#f1f3f8" },
  grid: { dark: "#262a35", light: "#e7eaf1" },
  land: { dark: "#232734", light: "#e9ecf3" },
  landHover: { dark: "#2d3242", light: "#dde2ec" },
  flu: { dark: "#f5a623", light: "#c27c00" },
  covid: { dark: "#8a6cff", light: "#6d4bff" },
  rsv: { dark: "#28d9c5", light: "#0e9f90" },
  stateOcc: { dark: "#5b8def", light: "#3b6fd9" },
  stateIcu: { dark: "#ff6b9d", light: "#d93f75" },
};

/** Occupancy colour scale for the heat map: spare beds cool, full beds hot. */
export const HEAT_STOPS: Record<ChartMode, { min: number; max: number; code: string; label: string }[]> = {
  dark: [
    { min: 0, max: 70, code: "#1d3557", label: "Under 70%" },
    { min: 70, max: 85, code: "#2a6f97", label: "70 to 85%" },
    { min: 85, max: 95, code: "#22a39a", label: "85 to 95%" },
    { min: 95, max: 99.95, code: "#e0a43a", label: "95% or more" },
    { min: 99.95, max: 101, code: "#ff5d6c", label: "Full" },
  ],
  light: [
    { min: 0, max: 70, code: "#c2d3ea", label: "Under 70%" },
    { min: 70, max: 85, code: "#8fbadf", label: "70 to 85%" },
    { min: 85, max: 95, code: "#4cb8a8", label: "85 to 95%" },
    { min: 95, max: 99.95, code: "#f0b44c", label: "95% or more" },
    { min: 99.95, max: 101, code: "#e5384c", label: "Full" },
  ],
};

const FLOW_COLORS: Record<ChartMode, string[]> = {
  dark: ["#8a6cff", "#5b8def", "#28d9c5", "#f5a623", "#ff6b9d", "#b9a8ff", "#3dd68c", "#7d8497"],
  light: ["#6d4bff", "#3b6fd9", "#0e9f90", "#d98a00", "#d93f75", "#8f74f0", "#1fae6a", "#9aa1b2"],
};

const hex = (c: string) => c.replace("#", "");
const num = (n: number, d = 1) => (Math.round(n * 10 ** d) / 10 ** d).toString();
const LOGO_ROOM = "30";

/* Bed census heat map */

export interface HeatColumn {
  id: string;
  label: string;
  values: number[];
}

function nearest(samples: Sample5[], t: number): Sample5 | null {
  let best: Sample5 | null = null;
  for (const s of samples) {
    if (s.t > t + 0.5) break;
    best = s;
  }
  return best;
}

/** Columns of the heat map: hourly for 24 hours, or every 5 minutes for the last hour, then now. */
function heatColumns(s: Hospital, range: TimeRange, viewMode: ViewMode, narrow: boolean): HeatColumn[] {
  const rows = viewMode === "campus" ? UNITS.length : SITES.length + 1;
  const pick = (x: Sample5) => (viewMode === "campus" ? x.units : x.sites);
  const hour = range === "1h";
  const step = hour ? (narrow ? 10 : 5) : narrow ? 240 : 60;
  const count = hour ? (narrow ? 6 : 12) : narrow ? 6 : 24;
  const end = Math.floor((s.t - 1) / step) * step;
  const cols: HeatColumn[] = [];
  for (let k = count - 1; k >= 0; k--) {
    const at = end - k * step;
    const sample = nearest(s.five, at);
    if (!sample) continue;
    cols.push({ id: `c${at}`, label: hour ? clockOf(at) : clockOf(at).slice(0, 2), values: pick(sample).slice(0, rows) });
  }
  const units = unitStats(s);
  const campus = (units.reduce((a, u) => a + u.occupied, 0) / Math.max(1, units.reduce((a, u) => a + u.staffed, 0))) * 100;
  const now = viewMode === "campus" ? units.map((u) => u.occ) : [campus, ...siteKpis(s).map((x) => x.occ)];
  cols.push({ id: "now", label: "Now", values: now });
  return cols;
}

export function heatRows(viewMode: ViewMode, narrow: boolean): { id: string; label: string }[] {
  if (viewMode === "system") return [{ id: "r0", label: narrow ? "Kestrel Bay" : HOSPITAL }, ...SITES.map((x, i) => ({ id: `r${i + 1}`, label: narrow ? x.short : x.name }))];
  return UNITS.map((u, i) => ({ id: `r${i}`, label: narrow ? u.short + " " + u.name.split(" ").slice(2).join(" ") : u.name }));
}

export function heatSource(s: Hospital, range: TimeRange, viewMode: ViewMode, mode: ChartMode, narrow: boolean, selected: number | null) {
  const rows = heatRows(viewMode, narrow);
  const cols = heatColumns(s, range, viewMode, narrow);
  const stops = HEAT_STOPS[mode];
  const sel = selected !== null && selected < rows.length ? selected : -1;
  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      animation: "0",
      showLegend: "0",
      showValues: "0",
      showPlotBorder: "1",
      plotBorderThickness: "1.5",
      plotBorderColor: C.surface[mode],
      plotBorderAlpha: "100",
      mapByPercent: "0",
      xAxisPosition: "top",
      labelFontSize: "12",
      yAxisValueFontSize: "12",
      yAxisValueFontColor: C.muted[mode],
      chartTopMargin: "0",
      chartBottomMargin: LOGO_ROOM,
      chartLeftMargin: "0",
      chartRightMargin: "4",
      plotToolText: "<b>$rowLabel</b>{br}$columnLabel: $dataValue% full",
      showHoverEffect: "1",
      plotFillHoverAlpha: "85",
    },
    rows: { row: rows },
    columns: { column: cols.map((c) => ({ id: c.id, label: c.label })) },
    dataset: [
      {
        data: cols.flatMap((c) =>
          rows.map((r, i) => ({
            rowid: r.id,
            columnid: c.id,
            value: num(c.values[i] ?? 0),
            ...(i === sel ? { borderColor: C.ink[mode], borderThickness: "1", borderAlpha: "90" } : {}),
          })),
        ),
      },
    ],
    colorRange: {
      gradient: "0",
      color: stops.map((x) => ({ code: x.code, minValue: String(x.min), maxValue: String(x.max), label: x.label })),
    },
  };
}

/* Occupancy forecast (FusionTime) */

export const FORECAST_SCHEMA = [
  { name: "Time", type: "date", format: "%Y-%m-%d %H:%M" },
  { name: "Census", type: "number" },
  { name: "Forecast", type: "number" },
  { name: "Low", type: "number" },
  { name: "High", type: "number" },
  { name: "Staffed beds", type: "number" },
];

/** Last 24 hours of census every 30 minutes, then the 72-hour forecast. */
export function forecastRows(s: Hospital): (string | number | null)[][] {
  const rows: (string | number | null)[][] = [];
  // One row every 30 minutes, from the nearest earlier sample: FusionTime breaks the line at a missing bin.
  for (let m = Math.ceil((s.t - DAY) / 30) * 30; m < s.t; m += 30) {
    const x = nearest(s.five, m);
    if (x && m - x.t <= 15) rows.push([stamp(m, s.load.base), Math.round(x.census), null, null, null, x.staffed]);
  }
  const f = s.forecast;
  f.pts.forEach((p, i) => {
    const t = s.t + (p.t - f.t);
    if (i === 0) rows.push([stamp(t, s.load.base), Math.round(p.mean), Math.round(p.mean), Math.round(p.mean), Math.round(p.mean), p.staffed]);
    else rows.push([stamp(t, s.load.base), null, Math.round(p.mean), Math.round(p.lo), Math.round(p.hi), p.staffed]);
  });
  return rows;
}

export function forecastSource(table: unknown, s: Hospital, mode: ChartMode, narrow: boolean) {
  const text = { "font-family": "Inter, system-ui, sans-serif", fill: C.muted[mode], "font-size": narrow ? "12px" : "13px" };
  const staffed = s.forecast.pts[0]?.staffed ?? 1000;
  return {
    data: table,
    chart: {
      theme: "fusion",
      animation: "0",
      paletteColors: [C.census[mode], C.forecast[mode], C.forecast[mode], C.staffed[mode]].join(","),
      style: {
        background: { fill: C.surface[mode] },
        canvas: { fill: C.surface[mode], stroke: C.grid[mode], "stroke-width": 0 },
      },
    },
    caption: { text: "" },
    legend: { enabled: 0 },
    navigator: { enabled: 0 },
    extensions: { standardRangeSelector: { enabled: "0" }, customRangeSelector: { enabled: "0" }, standardrangeselector: { enabled: "0" }, customrangeselector: { enabled: "0" } },
    crossline: { style: { line: { stroke: C.census[mode], opacity: 0.45 } } },
    tooltip: {
      outputTimeFormat: { minute: "%a %H:%M", hour: "%a %H:%M" },
      style: {
        container: { "background-color": mode === "dark" ? "#1b1e27" : "#14161d", border: `1px solid ${mode === "dark" ? "#353b4a" : "#14161d"}`, "border-radius": "6px", padding: "8px", opacity: 1 },
        text: { "font-family": "Inter, system-ui, sans-serif", "font-size": "13px", color: mode === "dark" ? "#e8ebf2" : "#ffffff" },
        header: { "font-family": "Inter, system-ui, sans-serif", "font-size": "13px", "font-weight": 600, color: "#ffffff", padding: "0 0 4px" },
      },
    },
    yAxis: [
      {
        plot: [
          { value: "Census", type: "line", style: { line: { "stroke-width": 2 } } },
          { value: "Forecast", type: "line", style: { line: { "stroke-width": 2, "stroke-dasharray": "5 4" } } },
          { value: { high: "High", low: "Low" }, type: "area-range", name: "80% range", style: { area: { "fill-opacity": mode === "dark" ? 0.24 : 0.18 }, plot: { "fill-opacity": mode === "dark" ? 0.24 : 0.18 } } },
          { value: "Staffed beds", type: "step-line", style: { line: { "stroke-width": 1.5, "stroke-dasharray": "2 3", opacity: 0.7 } } },
        ],
        title: narrow ? "" : "Patients",
        min: Math.round(staffed * 0.82),
        max: Math.round(staffed * 1.1),
        referenceLine: [
          { label: "95%", value: Math.round(staffed * 0.95), style: { marker: { stroke: toneHex("warn", mode), "stroke-dasharray": "3 3", "stroke-width": 1 } } },
        ],
        style: { title: text, "tick-text": text },
      },
    ],
    xAxis: {
      plot: "Time",
      timemarker: [{ start: stamp(s.t, s.load.base), label: "Now", timeFormat: "%Y-%m-%d %H:%M", style: { marker: { fill: C.ink[mode], stroke: C.ink[mode], opacity: 0.15 } } }],
      style: { "tick-text": text },
    },
  };
}

/* Incoming patients: map and arrivals Gantt */

export interface MarkerItem {
  id: string;
  shapeid: string;
  x: string;
  y: string;
  radius: string;
  fillcolor: string;
  fillalpha: string;
  bordercolor: string;
  borderthickness: string;
  tooltext: string;
}

function mapMarkers(s: Hospital, viewMode: ViewMode, mode: ChartMode, narrow: boolean): MarkerItem[] {
  const t = s.t;
  const sites = siteKpis(s);
  const statusOf = (occ: number): Status => (occ >= 100 ? "critical" : occ >= 95 ? "watch" : "normal");
  const scale = narrow ? 0.8 : 1;
  const items: MarkerItem[] = [];
  SITES.forEach((site, i) => {
    const occ = sites[i].occ;
    const st = statusOf(occ);
    const system = viewMode === "system";
    items.push({
      id: `site${i}`,
      shapeid: "circle",
      x: num(site.x),
      y: num(site.y),
      radius: num((system ? 6 + site.beds / 60 : 4) * scale),
      fillcolor: system ? toneHex(st === "normal" ? "ok" : st === "watch" ? "warn" : "bad", mode) : C.sched[mode],
      fillalpha: system ? "85" : "70",
      bordercolor: C.surface[mode],
      borderthickness: "1",
      tooltext: `<b>${site.name}</b>{br}${occ.toFixed(0)}% full, ${sites[i].board} ED boarders`,
    });
  });
  if (viewMode === "campus") {
    for (const inc of incoming(s)) {
      const mins = Math.max(0, Math.round(inc.eta - t));
      const amb = inc.kind === "amb";
      items.push({
        id: `${inc.kind}${inc.id}`,
        shapeid: amb ? "triangle" : "diamond",
        x: num(inc.x),
        y: num(inc.y),
        radius: num((amb ? 5 : 5.5) * scale),
        fillcolor: amb ? (inc.esi <= 2 ? C.hold[mode] : C.amb[mode]) : C.xfer[mode],
        fillalpha: "95",
        bordercolor: C.surface[mode],
        borderthickness: "1",
        tooltext: `<b>${inc.label}</b>{br}${inc.detail}{br}${mins ? `Arrives in ${mins} min` : "Arriving now"}`,
      });
    }
  }
  const home = viewMode === "system" ? unitStats(s).reduce((a, u) => a + u.occupied, 0) / Math.max(1, unitStats(s).reduce((a, u) => a + u.staffed, 0)) * 100 : null;
  items.push({
    id: "home",
    shapeid: "circle",
    x: num(HOME.x),
    y: num(HOME.y),
    radius: num(8 * scale),
    fillcolor: C.home[mode],
    fillalpha: "100",
    bordercolor: C.ink[mode],
    borderthickness: "2",
    tooltext: `<b>${HOSPITAL}</b>${home !== null ? `{br}${home.toFixed(0)}% full` : ""}`,
  });
  return items;
}

const COUNTIES = ["019", "001", "007", "005", "023", "021", "025", "009", "017", "027", "013", "015", "011", "003"];

export function mapSource(s: Hospital, viewMode: ViewMode, mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      animation: "0",
      showLegend: "0",
      showLabels: "0",
      showToolTip: "1",
      // Marker labels draw at NaN on the map's first, throwaway frame and log SVG errors, so names live in tooltips.
      showMarkerLabels: "0",
      showMarkerToolTip: "1",
      nullEntityColor: C.land[mode],
      nullEntityAlpha: "100",
      entityBorderColor: C.surface[mode],
      entityBorderThickness: "1",
      entityBorderAlpha: "100",
      // The counties carry no data, so they keep still under the pointer.
      ...mapHover(mode),
      chartTopMargin: "0",
      chartBottomMargin: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
    },
    data: COUNTIES.map((id) => ({ id, showToolTip: "0" })),
    markers: { items: mapMarkers(s, viewMode, mode, narrow) },
  };
}

/**
 * The Gantt's share of the chart width, from the measured width, so the label column fits its longest label and
 * never scrolls. FusionCharts' own default leaves the column too narrow on small panels. See docs/dashboards/DESIGN.md.
 */
function ganttWidth(width: number | undefined, labels: string[], fontPx: number): string | undefined {
  if (!width) return undefined;
  const longest = Math.max(...labels.map((l) => l.length));
  const column = longest * fontPx * 0.62 + 24;
  return String(Math.round(Math.min(90, Math.max(50, 100 - (column / width) * 100))));
}

/** The next arrivals as a Gantt: each bar runs from departure to the expected arrival. */
export function arrivalsSource(s: Hospital, mode: ChartMode, narrow: boolean, width?: number) {
  const t = s.t;
  const list = incoming(s).slice(0, narrow ? 6 : 9);
  const from = Math.floor((t - 15) / 30) * 30;
  const to = from + 150;
  const head = C.surface2[mode];
  const ticks: { start: string; end: string; label: string }[] = [];
  // Below about 560 px a half-hour column is too narrow for its time, so the columns go hourly.
  const step = narrow || (width ?? 0) < 560 ? 60 : 30;
  for (let m = from; m < to; m += step) ticks.push({ start: ganttStamp(m, s.load.base), end: ganttStamp(Math.min(to, m + step), s.load.base), label: m + step > to ? "" : clockOf(m) });
  const labels = list.length ? list.map((x) => (x.kind === "amb" ? `${x.label}, ESI ${x.esi}` : x.label.replace("Transfer from ", "From "))) : ["No arrivals due"];
  const share = ganttWidth(width, ["Arriving", ...labels], narrow ? 12 : 13);
  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      animation: "0",
      dateFormat: "mm/dd/yyyy",
      outputDateFormat: "hh:mn",
      ...(share ? { ganttWidthPercent: share } : {}),
      ganttPaneDuration: "150",
      ganttPaneDurationUnit: "mn",
      canvasBorderAlpha: "0",
      showTaskName: "0",
      taskBarRoundRadius: "3",
      taskBarFillMix: "{light+0}",
      gridBorderAlpha: "0",
      gridResizeBarAlpha: "0",
      showFullDataTable: "0",
      categoryBgColor: head,
      categoryFontColor: C.muted[mode],
      categoryFontSize: "12",
      processFontSize: narrow ? "12" : "13",
      vGridLineAlpha: "8",
      hoverBandAlpha: "0",
      showHoverEffect: "0",
      chartBottomMargin: LOGO_ROOM,
      plotToolText: "<b>$processName</b>{br}$label",
    },
    categories: [{ bgColor: head, category: ticks.map((x) => ({ ...x, bgColor: head, fontColor: C.muted[mode] })) }],
    processes: {
      headerText: "Arriving",
      headerAlign: "left",
      headerFontSize: "13",
      headerFontColor: C.muted[mode],
      headerBgColor: head,
      bgColor: C.surface[mode],
      fontColor: C.ink[mode],
      align: "left",
      process: list.length ? list.map((x, i) => ({ id: `p${x.kind}${x.id}`, label: labels[i] })) : [{ id: "none", label: labels[0] }],
    },
    tasks: {
      task: list.map((x) => ({
        processId: `p${x.kind}${x.id}`,
        start: ganttStamp(Math.max(from, x.from), s.load.base),
        end: ganttStamp(Math.min(to, Math.max(x.eta, t + 1)), s.load.base),
        color: x.kind === "amb" ? (x.esi <= 2 ? C.hold[mode] : C.amb[mode]) : C.xfer[mode],
        alpha: "90",
        height: "46%",
        topPadding: "27%",
        label: `${x.detail}, due ${clockOf(x.eta)}`,
      })),
    },
    trendlines: [{ line: [{ start: ganttStamp(t, s.load.base), displayValue: "Now", color: hex(C.ink[mode]), thickness: "1", alpha: "60", dashed: "1" }] }],
  };
}

/* Discharge pipeline */

export const FUNNEL_STAGES = ["Expected today", "Order written", "Ready to leave", "Left"];
export const FUNNEL_COLORS: Record<ChartMode, string[]> = { dark: ["#8a6cff", "#5b8def", "#28d9c5", "#3dd68c"], light: ["#6d4bff", "#3b6fd9", "#0e9f90", "#1fae6a"] };

export function funnelSource(values: [number, number, number, number], mode: ChartMode) {
  const labels = FUNNEL_STAGES;
  const colors = FUNNEL_COLORS[mode];
  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      animation: "0",
      showLegend: "0",
      streamlinedData: "1",
      isHollow: "0",
      // Stage names and counts are listed beside the funnel: early in the day the narrow stages would overlap.
      showValues: "0",
      showLabels: "0",
      showPercentValues: "0",
      plotFillAlpha: "88",
      showPlotBorder: "1",
      plotBorderColor: C.surface[mode],
      plotBorderThickness: "2",
      chartTopMargin: "6",
      chartBottomMargin: "30",
      plotToolText: "<b>$label</b>{br}$value patients",
    },
    // A streamlined funnel paints each slice with the colour of the stage below it, so shift the colours up by one:
    // the slice between two stages then wears the colour of the stage it starts from.
    data: labels.map((label, i) => ({ label, value: String(values[i]), color: colors[Math.max(0, i - 1)] })),
  };
}

/* Patient flow */

const SOURCES: Source[] = ["ed", "or", "transfer", "direct"];
const SERVICES_ORDER: Service[] = ["med", "surg", "card", "onc", "wc", "bh"];
const LEVELS: Level[] = ["icu", "sdu", "ward"];
const DESTS: (Dest | "in")[] = ["home", "care", "snf", "rehab", "other", "in"];

const nodeLabel = {
  // Short source names, so they fit left of the first column of bands.
  src: (x: Source) => (x === "ed" ? "Emergency" : x === "or" ? "OR" : SOURCE_LABEL[x]),
  svc: (x: Service) => SERVICE_LABEL[x],
  lvl: (x: Level) => (x === "ward" ? "Ward bed" : LEVEL_LABEL[x]),
  dest: (x: Dest | "in") => (x === "in" ? "Still in hospital" : DEST_LABEL[x]),
};

export interface FlowLink {
  from: string;
  to: string;
  value: number;
  match: (j: Journey) => boolean;
}

export function flowLinks(list: Journey[]): FlowLink[] {
  const links: FlowLink[] = [];
  const add = (from: string, to: string, match: (j: Journey) => boolean) => {
    const value = list.filter(match).length;
    if (value > 0) links.push({ from, to, value, match });
  };
  for (const a of SOURCES) for (const b of SERVICES_ORDER) add(nodeLabel.src(a), nodeLabel.svc(b), (j) => j.src === a && j.svc === b);
  for (const b of SERVICES_ORDER) for (const c of LEVELS) add(nodeLabel.svc(b), nodeLabel.lvl(c), (j) => j.svc === b && j.lvl === c);
  for (const c of LEVELS) for (const d of DESTS) add(nodeLabel.lvl(c), nodeLabel.dest(d), (j) => j.lvl === c && j.dest === d);
  return links;
}

export function sankeySource(links: FlowLink[], mode: ChartMode, narrow: boolean, selected: string | null) {
  const colors = FLOW_COLORS[mode];
  const names = [...SOURCES.map(nodeLabel.src), ...SERVICES_ORDER.map(nodeLabel.svc), ...LEVELS.map(nodeLabel.lvl), ...DESTS.map(nodeLabel.dest)];
  const used = new Set(links.flatMap((l) => [l.from, l.to]));
  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      animation: "0",
      orientation: "horizontal",
      nodeLabelPosition: narrow ? "inside" : "start",
      nodeLabelFontSize: narrow ? "12" : "13",
      nodeLabelFontColor: C.ink[mode],
      nodeLabelFontBold: "0",
      textOutline: "0",
      nodeWidth: "10",
      nodeSpacing: narrow ? "4" : "6",
      linkAlpha: selected ? "18" : "32",
      linkHoverAlpha: "70",
      linkColor: "blend",
      showLegend: "0",
      chartLeftMargin: "4",
      chartRightMargin: "4",
      chartBottomMargin: LOGO_ROOM,
      plotToolText: "<b>$fromLabel to $toLabel</b>{br}$value patients",
    },
    nodes: names.filter((n) => used.has(n)).map((label, i) => ({ label, color: label === "Still in hospital" ? C.sched[mode] : colors[i % colors.length] })),
    links: links.map((l) => ({ from: l.from, to: l.to, value: String(l.value), ...(selected === `${l.from}|${l.to}` ? { alpha: "75" } : {}) })),
  };
}

/* Operating rooms */

export function orGanttSource(s: Hospital, mode: ChartMode, narrow: boolean, compact = narrow, width?: number) {
  const t = s.t;
  const day0 = Math.floor(t / DAY) * DAY;
  const from = day0 + 7 * 60;
  const to = day0 + 19 * 60;
  const head = C.surface2[mode];
  const hours: { start: string; end: string; label: string }[] = [];
  for (let m = from; m < to; m += 60) hours.push({ start: ganttStamp(m, s.load.base), end: ganttStamp(m + 60, s.load.base), label: narrow ? (Math.floor((m - day0) / 60) % 2 ? "" : clockOf(m).slice(0, 2)) : compact ? clockOf(m).slice(0, 2) : clockOf(m) });
  const tasks: object[] = [];
  const clip = (m: number) => ganttStamp(Math.min(to, Math.max(from, m)), s.load.base);
  for (const c of s.cases) {
    if (c.ss >= to) continue;
    const pid = `r${c.room}`;
    tasks.push({ processId: pid, start: clip(c.ss), end: clip(c.se), color: C.sched[mode], alpha: "45", height: "30%", topPadding: "8%", label: `Scheduled ${clockOf(c.ss)} to ${clockOf(c.se)}` });
    if (c.start === null) continue;
    const late = c.start - c.ss > 15;
    const end = c.end ?? Math.min(t, c.start + c.dur);
    tasks.push({
      processId: pid,
      start: clip(c.start),
      end: clip(Math.max(end, c.start + 2)),
      color: late ? C.late[mode] : C.actual[mode],
      alpha: "95",
      height: "46%",
      topPadding: "44%",
      label: `${c.end === null ? "In surgery since" : "Operated"} ${clockOf(c.start)}${late ? `, started ${Math.round(c.start - c.ss)} min late` : ""}`,
    });
    if (c.end !== null) {
      const out = c.out ?? t;
      if (out - c.end >= 2) {
        tasks.push({
          processId: pid,
          start: clip(c.end),
          end: clip(out),
          color: C.hold[mode],
          alpha: "100",
          height: "46%",
          topPadding: "44%",
          label: `Held in surgery ${Math.round(out - c.end)} min waiting for a recovery bay`,
        });
      }
    }
  }
  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      animation: "0",
      dateFormat: "mm/dd/yyyy",
      outputDateFormat: "hh:mn",
      ...(width ? { ganttWidthPercent: ganttWidth(width, ["Room", ...Array.from({ length: ROOMS }, (_, r) => ROOM_LABEL(r))], 12) } : {}),
      useVerticalScrolling: "0",
      canvasBorderAlpha: "0",
      showTaskName: "0",
      taskBarRoundRadius: "2",
      gridBorderAlpha: "0",
      gridResizeBarAlpha: "0",
      categoryBgColor: head,
      categoryFontColor: C.muted[mode],
      categoryFontSize: "12",
      processFontSize: "12",
      vGridLineAlpha: "8",
      hoverBandAlpha: "0",
      showHoverEffect: "0",
      chartBottomMargin: LOGO_ROOM,
      plotToolText: "<b>$processName</b>{br}$label",
    },
    categories: [{ bgColor: head, category: hours.map((x) => ({ ...x, bgColor: head, fontColor: C.muted[mode] })) }],
    processes: {
      headerText: "Room",
      headerAlign: "left",
      headerFontSize: "12",
      headerFontColor: C.muted[mode],
      headerBgColor: head,
      bgColor: C.surface[mode],
      fontColor: C.ink[mode],
      align: "left",
      process: Array.from({ length: ROOMS }, (_, r) => ({ id: `r${r}`, label: ROOM_LABEL(r) })),
    },
    tasks: { task: tasks },
    trendlines: minuteOfDay(t) >= 7 * 60 && minuteOfDay(t) < 19 * 60 ? [{ line: [{ start: ganttStamp(t, s.load.base), displayValue: "Now", color: hex(C.ink[mode]), thickness: "1", alpha: "60", dashed: "1" }] }] : [],
  };
}

/* The real season: Massachusetts, week by week */

const SEASON_COLUMNS = [
  { key: "flu", name: "Flu" },
  { key: "covid", name: "COVID-19" },
  { key: "rsv", name: "RSV" },
] as const;

/** The month's name on its first week ending, so the axis reads by month. */
function weekLabel(iso: string): { label: string; month: boolean } {
  const label = shortDate(iso).split(" ")[0];
  return { label, month: Number(iso.slice(8, 10)) <= 7 };
}

/**
 * Weekly respiratory admissions as stacked columns, with inpatient and ICU occupancy as lines on the right axis.
 * Weeks up to `week` are drawn in full and the rest of the season is faint, so the replay shows what is still to come.
 */
export function seasonSource(week: number, mode: ChartMode, narrow: boolean) {
  const weeks = Array.from({ length: SEASON_LEN }, (_, i) => seasonWeek(i));
  const alpha = (i: number) => (i < week ? "80" : i === week ? "100" : "16");
  const tip = (i: number, text: string) => `<b>Week to ${shortDate(weeks[i].end)}</b>{br}${text}`;
  const category: object[] = [];
  weeks.forEach((w, i) => {
    const { label, month } = weekLabel(w.end);
    category.push({ label, showLabel: month ? "1" : "0" });
    if (i === week) category.push({ vline: "true", linePosition: "0", color: C.ink[mode], alpha: "45", dashed: "1", thickness: "1" });
  });
  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      animation: "0",
      showLegend: "0",
      showValues: "0",
      formatNumberScale: "0",
      pYAxisName: narrow ? "" : "Admissions a week",
      sYAxisName: narrow ? "" : "Beds occupied",
      sNumberSuffix: "%",
      pYAxisMaxValue: "2000",
      sYAxisMinValue: "60",
      sYAxisMaxValue: "100",
      numDivLines: "3",
      adjustDiv: "0",
      plotSpacePercent: "25",
      labelDisplay: "none",
      labelFontSize: "12",
      lineThickness: "2",
      anchorRadius: "2.5",
      drawAnchors: "1",
      chartBottomMargin: LOGO_ROOM,
    },
    categories: [{ category }],
    dataset: [
      ...SEASON_COLUMNS.map((series) => ({
        seriesname: series.name,
        color: C[series.key][mode],
        data: weeks.map((w, i) => ({ value: String(w[series.key]), alpha: alpha(i), toolText: tip(i, `${series.name}: ${w[series.key].toLocaleString("en-US")} admissions`) })),
      })),
      ...(["occ", "icu"] as const).map((key) => {
        const name = key === "occ" ? "Inpatient beds occupied" : "ICU beds occupied";
        const color = C[key === "occ" ? "stateOcc" : "stateIcu"][mode];
        return {
          seriesname: name,
          parentYAxis: "S",
          renderAs: "line",
          color,
          anchorBgColor: color,
          anchorBorderColor: color,
          data: weeks.map((w, i) => (i <= week ? { value: num(w[key]), toolText: tip(i, `${name}: ${num(w[key])}%`) } : { value: "" })),
        };
      }),
    ],
  };
}

/** Home's version: how many beds are free in a few units, hour by hour. The greener, the more. */
export const READY_STOPS: { min: number; max: number; code: string; label: string }[] = [
  { min: 0, max: 0.5, code: "#efe9fb", label: "None" },
  { min: 0.5, max: 2.5, code: "#cfe9ff", label: "1 or 2" },
  { min: 2.5, max: 5.5, code: "#8fdcc4", label: "3 to 5" },
  { min: 5.5, max: 99, code: "#2fbf95", label: "6 or more" },
];
/** Units with a name anyone knows, by their short code. */
const READY_UNITS: Readonly<Record<string, string>> = { W3: "Maternity", W4: "Newborn care", W5: "Children", M7: "Heart care", L2: "Surgery", S3: "Intensive care", S7: "Burn care", B5: "Stem cell care" };

export function readySource(s: Hospital, mode: ChartMode, narrow: boolean) {
  const { chart } = heatSource(s, "24h", "campus", mode, narrow, null);
  const picked = UNITS.flatMap((unit, i) => (READY_UNITS[unit.short] ? [{ unit, i, name: READY_UNITS[unit.short] }] : []));
  // Every second hour, and the present one at the end.
  const all = heatColumns(s, "24h", "campus", narrow);
  const cols = all.filter((_, i) => (all.length - 1 - i) % (narrow ? 1 : 2) === 0);
  return {
    chart: { ...chart, plotToolText: "<b>$rowLabel</b>{br}$columnLabel: $dataValue beds ready", plotBorderThickness: "3", showValues: narrow ? "0" : "1", valueFontSize: "13", valueFontColor: C.ink[mode], yAxisValueFontSize: "13", labelFontSize: "12" },
    rows: { row: picked.map(({ unit, name }) => ({ id: unit.short, label: name })) },
    columns: { column: cols.map((c) => ({ id: c.id, label: c.label === "Now" ? "Now" : `${c.label}:00` })) },
    dataset: [{ data: cols.flatMap((c) => picked.map(({ unit, i }) => ({ rowid: unit.short, columnid: c.id, value: String(Math.max(0, Math.round(unit.beds * (1 - Math.min(100, c.values[i] ?? 0) / 100)))) }))) }],
    colorRange: { gradient: "0", color: READY_STOPS.map((x) => ({ code: x.code, minValue: String(x.min), maxValue: String(x.max), label: x.label })) },
  };
}
