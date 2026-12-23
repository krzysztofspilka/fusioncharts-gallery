import { statusHex, type Status } from "@/components/dashboards/kit";
import { chartSkin, type ChartMode } from "@/lib/skins";
import { mapHover } from "@/lib/map-hover";
import { CELLS, ROWS, TACTICS } from "@/components/dashboards/SecurityOps.attack";
import { ANALYSTS, COUNTRIES, COVERAGE_TARGET, DATE, GROUPS, HQ, NL, PROFILE, SEVERITY_LABEL, SEVERITIES, SLA, SOURCES, TIER_LABEL, type SlaSeverity, type Tier } from "@/components/dashboards/SecurityOps.data";
import {
  clock,
  clockS,
  COVERAGE,
  hourOf,
  incidentsOf,
  LIVE_DT,
  span,
  STREAM_N,
  TICK_MS,
  type GNode,
  type Incident,
  type Period,
  type Point,
  type Soc,
} from "@/components/dashboards/SecurityOps.sim";
import { KEV_GROUPS, type KevWeek } from "@/components/dashboards/SecurityOps.kev";

export type Range = "live" | "1h" | "24h" | "replay";

const FONT = "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
const surface = (mode: ChartMode) => (mode === "dark" ? "#14161d" : "#ffffff");
const surface2 = (mode: ChartMode) => (mode === "dark" ? "#1b1e27" : "#f1f3f8");
const ink = (mode: ChartMode) => (mode === "dark" ? "#e8ebf2" : "#14161d");
const text = (mode: ChartMode) => (mode === "dark" ? "#9098aa" : "#5a6175");
const grid = (mode: ChartMode) => (mode === "dark" ? "#262a35" : "#e2e6ee");
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

/* ---------------------------------------------------------------- palettes */

export const SOURCE_COLORS: Record<ChartMode, string[]> = {
  dark: ["#8a6cff", "#28d9c5", "#5b8def", "#ff6b9d", "#a3adc2"],
  light: ["#6d4bff", "#0fa596", "#3b78e7", "#d9467c", "#7c8aa8"],
};

export const SEVERITY_COLORS: Record<ChartMode, string[]> = {
  dark: ["#ff5d6c", "#ff9452", "#f2c94c", "#7c8aa8"],
  light: ["#e5384c", "#ea6a1f", "#c99a06", "#a3adc2"],
};

export const HEAT_BANDS = [
  { min: -0.5, max: 0.5, label: "Covered, no alerts" },
  { min: 0.5, max: 9.5, label: "1 to 9" },
  { min: 9.5, max: 24.5, label: "10 to 24" },
  { min: 24.5, max: 49.5, label: "25 to 49" },
  { min: 49.5, max: 1e6, label: "50 or more" },
];

export const HEAT_COLORS: Record<ChartMode, string[]> = {
  dark: ["#232838", "#2f3164", "#4a40a3", "#7058e6", "#b2a2ff"],
  light: ["#e9ecf3", "#d9d2ff", "#b5a6ff", "#8a6cff", "#5636d6"],
};
export const GAP_COLOR: Record<ChartMode, string> = { dark: "#171a22", light: "#fafbfd" };
export const HATCH_COLOR: Record<ChartMode, string> = { dark: "#6a7186", light: "#99a1b3" };
export const incidentHex = (mode: ChartMode) => statusHex("critical", mode);

export const LOAD_BANDS = [
  { min: -0.5, max: 2.5, label: "0 to 2" },
  { min: 2.5, max: 5.5, label: "3 to 5" },
  { min: 5.5, max: 8.5, label: "6 to 8" },
  { min: 8.5, max: 100, label: "9 or more" },
];
export const LOAD_COLORS: Record<ChartMode, string[]> = {
  dark: ["#1b3436", "#1f6b64", "#27a596", "#7eeedb"],
  light: ["#ddf3ef", "#93ddd1", "#2fb3a1", "#0b6e63"],
};

export const TIER_COLORS: Record<ChartMode, Record<Tier, string>> = {
  dark: { 1: "#7a5cf0", 2: "#3f69c9", 3: "#4a5366" },
  light: { 1: "#6d4bff", 2: "#3b6fd6", 3: "#5d6779" },
};

export const ORIGIN_COLORS: Record<ChartMode, string> = { dark: "#5b8def", light: "#3b78e7" };

/* ---------------------------------------------------------------- ATT&CK heat map */

const HATCH = "╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱";

/** Tactics as columns, techniques as cells. Colour is alerts today; hatched cells have no detection. Cells in the selected incident turn red. */
export function heatSource(s: Soc, mode: ChartMode, highlight: Set<number>, selected: number | null, hatch: number, compact: boolean) {
  const red = incidentHex(mode);
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showValues: "0",
      showLegend: "0",
      showPlotBorder: "1",
      plotBorderColor: surface(mode),
      plotBorderThickness: "1.5",
      plotBorderAlpha: "100",
      plotFillAlpha: "100",
      valueFontColor: HATCH_COLOR[mode],
      valueFontSize: "8",
      valueFontBold: "0",
      chartTopMargin: "0",
      chartBottomMargin: "30",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      canvasPadding: "0",
      xAxisPosition: "top",
      labelFontSize: compact ? "10" : "11",
      labelFontColor: text(mode),
      showYAxisLabels: "0",
      showHoverEffect: "1",
      plotFillHoverAlpha: "80",
      showToolTip: "1",
    },
    rows: { row: Array.from({ length: ROWS }, (_, i) => ({ id: `r${i}`, label: " " })) },
    columns: { column: TACTICS.map((t, i) => ({ id: `c${i}`, label: compact ? t.tiny : t.short })) },
    dataset: [
      {
        data: CELLS.map((c, i) => {
          const p = PROFILE[c.id];
          const alerts = s.cells[i];
          const inIncident = highlight.has(i);
          const tip = [
            `<b>${c.id} ${c.name}</b>`,
            TACTICS[c.tactic].name,
            p.covered ? `${fmt(alerts)} alert${alerts === 1 ? "" : "s"} today` : "No detection coverage",
            p.priority ? "Priority technique" : "",
            inIncident ? "Seen in the selected incident" : "",
          ]
            .filter(Boolean)
            .join("{br}");
          const cell: Record<string, string> = {
            rowid: `r${c.row}`,
            columnid: `c${c.tactic}`,
            value: p.covered ? String(alerts) : "-1",
            toolText: tip,
          };
          if (!p.covered) {
            cell.showValue = "1";
            cell.displayValue = HATCH.slice(0, hatch);
          }
          if (inIncident) cell.color = red;
          if (selected === i) cell.alpha = "70";
          return cell;
        }),
      },
    ],
    colorRange: {
      gradient: "0",
      minValue: "-1.5",
      color: [
        { minValue: "-1.5", maxValue: "-0.5", code: GAP_COLOR[mode], label: "No detection" },
        ...HEAT_BANDS.map((b, i) => ({ minValue: String(b.min), maxValue: String(b.max), code: HEAT_COLORS[mode][i], label: b.label })),
      ],
    },
  };
}

/* ---------------------------------------------------------------- ingestion */

const cadence = { refreshInterval: String(TICK_MS / 1000), updateInterval: String(TICK_MS / 2000) };

function streamChart(mode: ChartMode, narrow: boolean, sets: number) {
  return {
    ...chartSkin(mode),
    ...cadence,
    animation: "0",
    numDisplaySets: String(sets),
    showRealTimeValue: "0",
    showLegend: "0",
    numDivLines: "3",
    labelDisplay: "none",
    showLabels: "1",
    chartLeftMargin: "2",
    chartRightMargin: "6",
    chartTopMargin: "10",
    xAxisNameFontSize: "11",
    yAxisNameFontSize: "11",
    formatNumberScale: "0",
    yAxisNameFontColor: text(mode),
    xAxisName: narrow ? "" : " ",
  };
}

interface Series {
  points: { label: string; show: boolean; v: number[] }[];
  sets: number;
  caption: string;
}

/** The ingestion window for a time range: 5 s points live, 1 min points for an hour, 15 min points for a day. */
export function ingestionSeries(s: Soc, range: Range): Series {
  if (range === "1h") {
    return { points: s.minutes.map((m, i) => ({ label: clock(m.t), show: i % 10 === 0, v: m.eps })), sets: s.minutes.length, caption: "Last hour, 1 min average" };
  }
  if (range === "24h") {
    const out: Series["points"] = [];
    for (let i = 0; i + 3 <= s.buckets.length; i += 3) {
      const group = s.buckets.slice(i, i + 3);
      out.push({ label: clock(group[0].t), show: (i / 3) % 16 === 0, v: SOURCES.map((_, k) => group.reduce((a, b) => a + b.eps[k], 0) / group.length) });
    }
    return { points: out, sets: out.length, caption: "Last 24 h, 15 min average" };
  }
  return {
    points: s.stream.map((p, i) => ({ label: streamLabel(p, s.stream[i - 1]), show: showStreamLabel(p, s.stream[i - 1]), v: p.eps })),
    sets: STREAM_N,
    caption: s.scenario ? "Every 40 s of the scenario" : `Every ${LIVE_DT} s, last 5 min`,
  };
}

/** Live points are 5 s apart and get a label each minute. Scenario points are 40 s apart and get one every 10 minutes. */
function showStreamLabel(p: Point, prev: Point | undefined): boolean {
  if (!prev) return false;
  const period = p.t - prev.t > 10 ? 600 : 60;
  return Math.floor(p.t / period) > Math.floor(prev.t / period);
}

const streamLabel = (p: Point, prev: Point | undefined) => (prev && p.t - prev.t > 10 ? clock(p.t) : clockS(p.t));

export function ingestionSource(s: Soc, range: Range, mode: ChartMode, narrow: boolean) {
  const series = ingestionSeries(s, range);
  return {
    chart: {
      ...streamChart(mode, narrow, series.sets),
      chartBottomMargin: "30",
      yAxisName: narrow ? "" : "Thousand events / s",
      yAxisMinValue: "0",
      yAxisMaxValue: "180",
      plotFillAlpha: "78",
      showPlotBorder: "1",
      plotBorderThickness: "1",
      plotBorderAlpha: "90",
      plotToolText: "$seriesName{br}$label, <b>$dataValue k</b> events / s",
      drawAnchors: "0",
    },
    categories: [{ category: series.points.map((p) => ({ label: p.label, showLabel: p.show ? "1" : "0" })) }],
    dataset: SOURCES.map((src, k) => ({
      seriesname: src.name,
      color: SOURCE_COLORS[mode][k],
      plotBorderColor: SOURCE_COLORS[mode][k],
      data: series.points.map((p) => ({ value: (p.v[k] / 1000).toFixed(1) })),
    })),
  };
}

export function ingestionFeed(p: Point, prev: Point | undefined): string {
  return `&label=${streamLabel(p, prev)}&showLabel=${showStreamLabel(p, prev) ? 1 : 0}&value=${p.eps.map((v) => (v / 1000).toFixed(1)).join("|")}`;
}

/* ---------------------------------------------------------------- alerts by severity */

export function severitySeries(s: Soc, range: Range): { cols: { label: string; show: boolean; sev: number[] }[]; sets: number; per: string } {
  if (range === "24h") {
    const cols: { label: string; show: boolean; sev: number[] }[] = [];
    for (let i = 0; i + 12 <= s.buckets.length; i += 12) {
      const group = s.buckets.slice(i, i + 12);
      cols.push({ label: clock(group[0].t), show: (i / 12) % 4 === 0, sev: [0, 1, 2, 3].map((k) => group.reduce((a, b) => a + b.sev[k], 0)) });
    }
    return { cols, sets: cols.length, per: "hour" };
  }
  const recent = s.buckets.slice(-12);
  return { cols: recent.map((b, i) => ({ label: clock(b.t), show: i % 3 === 0, sev: b.sev })), sets: 12, per: "5 min" };
}

export function severitySource(s: Soc, range: Range, mode: ChartMode, narrow: boolean) {
  const series = severitySeries(s, range);
  return {
    chart: {
      ...streamChart(mode, narrow, series.sets),
      chartBottomMargin: "30",
      yAxisName: narrow ? "" : `Alerts per ${series.per}`,
      yAxisMinValue: "0",
      yAxisMaxValue: range === "24h" ? "160" : "20",
      plotSpacePercent: "28",
      plotToolText: "$seriesName{br}$label, <b>$dataValue</b> alerts",
    },
    categories: [{ category: series.cols.map((c) => ({ label: c.label, showLabel: c.show ? "1" : "0" })) }],
    dataset: SEVERITIES.map((sev, k) => ({ seriesname: SEVERITY_LABEL[sev], color: SEVERITY_COLORS[mode][k], data: series.cols.map((c) => ({ value: String(c.sev[k]) })) })),
  };
}

export function severityFeed(b: Period, index: number): string {
  return `&label=${clock(b.t)}&showLabel=${index % 3 === 0 ? 1 : 0}&value=${b.sev.join("|")}`;
}

/* ---------------------------------------------------------------- funnel */

export function funnelSource(f: { events: number; alerts: number; triaged: number; incidents: number; confirmed: number }, mode: ChartMode, narrow: boolean) {
  const stages: [string, number, string][] = [
    ["Events", f.events, `${(f.events / 1e9).toFixed(2)} billion`],
    ["Alerts", f.alerts, fmt(f.alerts)],
    ["Triaged", f.triaged, fmt(f.triaged)],
    ["Incidents", f.incidents, fmt(f.incidents)],
    ["Confirmed", f.confirmed, fmt(f.confirmed)],
  ];
  const colors = mode === "dark" ? ["#3a3f73", "#5546b8", "#7058e6", "#9a84ff", "#ff5d6c"] : ["#c9c0ff", "#a796ff", "#8a6cff", "#6a4be6", "#e5384c"];
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      is2D: "1",
      streamlinedData: "1",
      useSameSlantAngle: "1",
      showLabels: "1",
      showValues: "1",
      showPercentValues: "0",
      labelDistance: narrow ? "4" : "10",
      plotBorderThickness: "1",
      plotBorderColor: surface(mode),
      plotBorderAlpha: "100",
      plotFillAlpha: "100",
      showPlotBorder: "1",
      labelFontSize: "11",
      labelFontColor: ink(mode),
      baseFontColor: ink(mode),
      valueFontColor: ink(mode),
      chartTopMargin: "4",
      chartBottomMargin: "30",
      chartRightMargin: narrow ? "4" : "10",
      showToolTip: "1",
      plotToolText: "<b>$displayValue</b>",
    },
    // Widths follow the logarithm, so a billion events and three incidents both stay visible.
    data: stages.map(([label, value, shown], i) => ({
      label,
      value: Math.max(0.3, Math.log10(Math.max(1, value)) + 0.3).toFixed(3),
      displayValue: `${label} ${shown}`,
      color: colors[i],
    })),
  };
}

/* ---------------------------------------------------------------- attack origins */

export function originStatus(s: Soc, i: number): Status {
  if (i === NL && flagged(s)) return "critical";
  return s.origins.suspicious[i] >= 60 ? "watch" : "normal";
}

/** True while a sign-in from the Amsterdam hosting provider is part of an open incident. */
export function flagged(s: Soc): boolean {
  return incidentsOf(s).some((inc) => inc.scenario && inc.closed === null && inc.nodes.some((n) => n.id === "ams-host") && inc.contained === null);
}

export function mapSource(s: Soc, mode: ChartMode) {
  const max = Math.max(...COUNTRIES.map((c) => c.blocked));
  const hot = flagged(s);
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLabels: "0",
      showLegend: "0",
      entityFillColor: mode === "dark" ? "#262b38" : "#e3e7ef",
      // Every area is empty here, so FusionCharts paints it with the null colour, a mid grey by default.
      nullEntityColor: mode === "dark" ? "#262b38" : "#e3e7ef",
      nullEntityAlpha: "100",
      ...mapHover(mode),
      showEntityToolTip: "0",
      entityBorderColor: surface(mode),
      entityBorderThickness: "0.6",
      showMarkerLabels: "0",
      markerFillAlpha: "85",
      markerBorderColor: surface(mode),
      markerBorderThickness: "1.5",
      chartTopMargin: "0",
      chartBottomMargin: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
    },
    data: [],
    markers: {
      items: [
        ...COUNTRIES.map((c, i) => {
          const st = originStatus(s, i);
          const radius = 3 + 9 * Math.sqrt(s.origins.blocked[i] / max);
          return {
            id: c.id,
            shapeid: "circle",
            x: String(c.x),
            y: String(c.y),
            radius: radius.toFixed(1),
            fillcolor: st === "normal" ? ORIGIN_COLORS[mode] : statusHex(st, mode),
            tooltext: `<b>${c.name}</b>{br}${fmt(s.origins.blocked[i])} blocked in the last hour{br}${fmt(s.origins.suspicious[i])} suspicious${i === NL && hot ? "{br}Source of the impossible-travel sign-in" : ""}`,
          };
        }),
        {
          id: "HQ",
          shapeid: "triangle",
          x: String(HQ.x),
          y: String(HQ.y),
          radius: "6",
          fillcolor: ink(mode),
          tooltext: `<b>${HQ.name}</b>`,
        },
      ],
      shapes: [{ id: "triangle", type: "polygon", sides: "3", radius: "6", fillcolor: ink(mode), fillAlpha: "100" }],
      connectors: hot
        ? [{ from: "NL", to: "HQ", color: statusHex("critical", mode), alpha: "90", thickness: "2", dashed: "1", dashLen: "5", dashGap: "3", tooltext: "Impossible-travel sign-in to dana.whitlow" }]
        : [],
    },
  };
}

/* ---------------------------------------------------------------- coverage radar */

export function radarSource(mode: ChartMode, narrow: boolean) {
  const purple = mode === "dark" ? "#8a6cff" : "#6d4bff";
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: "100",
      numDivLines: "3",
      numberSuffix: "%",
      showYAxisValues: "0",
      radarFillColor: surface(mode),
      radarBorderColor: grid(mode),
      radarBorderAlpha: "100",
      radarSpikeColor: grid(mode),
      radarSpikeAlpha: "100",
      divLineColor: grid(mode),
      divLineAlpha: "100",
      plotFillAlpha: "28",
      plotBorderThickness: "2",
      anchorRadius: "3",
      anchorBorderThickness: "0",
      labelFontSize: narrow ? "9" : "10",
      chartTopMargin: "4",
      chartBottomMargin: "30",
      chartLeftMargin: "4",
      chartRightMargin: "4",
      plotToolText: "$label{br}$seriesName <b>$dataValue</b>",
    },
    categories: [{ category: TACTICS.map((t) => ({ label: t.short })) }],
    dataset: [
      {
        seriesname: "Target",
        color: text(mode),
        plotFillAlpha: "0",
        plotBorderDashed: "1",
        plotBorderThickness: "1",
        anchorAlpha: "0",
        data: TACTICS.map(() => ({ value: String(COVERAGE_TARGET) })),
      },
      {
        seriesname: "Covered",
        color: purple,
        anchorBgColor: purple,
        data: COVERAGE.byTactic.map((v) => ({ value: v.toFixed(0) })),
      },
    ],
  };
}

/* ---------------------------------------------------------------- targeted assets */

export function treemapSource(counts: number[], mode: ChartMode, narrow: boolean) {
  const total = counts.reduce((a, b) => a + b, 0);
  const order = GROUPS.map((g, i) => ({ g, i, n: counts[i] })).sort((a, b) => b.n - a.n);
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      algorithm: "squarified",
      showParent: "0",
      showChildLabels: "1",
      horizontalPadding: "0",
      verticalPadding: "0",
      plotBorderThickness: "2",
      plotBorderColor: surface(mode),
      labelFontColor: "#ffffff",
      labelFontSize: narrow ? "10" : "11",
      labelGlow: "0",
      showLegend: "0",
      showNavigationBar: "0",
      hideTitle: "1",
      plotToolText: "<b>$label</b>{br}$dataValue alerts in the last hour",
      chartTopMargin: "0",
      chartBottomMargin: "30",
      chartLeftMargin: "0",
      chartRightMargin: "0",
    },
    data: [
      {
        label: "All assets",
        value: String(Math.max(1, total)),
        fillcolor: surface2(mode),
        data: order.map(({ g, n }) => ({
          label: n / Math.max(1, total) >= 0.045 ? `${g.short} ${n}` : " ",
          value: String(Math.max(0.6, n)),
          fillcolor: TIER_COLORS[mode][g.tier],
          tooltext: `<b>${g.name}</b>{br}${n} alert${n === 1 ? "" : "s"} in the last hour{br}${TIER_LABEL[g.tier]}{br}${fmt(g.assets)} assets`,
        })),
      },
    ],
  };
}

/* ---------------------------------------------------------------- incident timeline */

const ZERO = Date.UTC(DATE.y, DATE.m - 1, DATE.d);

/** FusionCharts Gantt date for a simulated time, which can run past midnight. */
function stamp(t: number): string {
  const d = new Date(ZERO + Math.floor(t) * 1000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getUTCMonth() + 1)}/${p(d.getUTCDate())}/${d.getUTCFullYear()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}`;
}

function windowOf(inc: Incident, now: number): { from: number; to: number; step: number } {
  const ends = inc.tasks.map((k) => k.end ?? now);
  const last = Math.max(inc.detected, ...ends, ...inc.marks.map((m) => m.t), inc.contained ?? 0, inc.closed === null && inc.contained === null ? now : 0);
  const length = last - inc.start;
  const step = length > 50 * 60 ? 600 : 300;
  const from = Math.floor((inc.start - 120) / step) * step;
  const to = Math.ceil((last + 120) / step) * step;
  return { from, to, step };
}

export function ganttSource(inc: Incident, now: number, mode: ChartMode, narrow: boolean, width = 800) {
  const win = windowOf(inc, now);
  // Widen the time blocks until each one has room for its label.
  const paneWidth = (width * (narrow ? 68 : 76)) / 100;
  let step = win.step;
  while (step < 3600 && paneWidth / Math.max(1, (win.to - win.from) / step) < 54) step *= 2;
  const from = Math.floor(win.from / step) * step;
  const to = Math.ceil(win.to / step) * step;
  const blocks: { start: string; end: string; label: string }[] = [];
  for (let t = from; t < to; t += step) blocks.push({ start: stamp(t), end: stamp(t + step), label: clock(t) });
  const header = surface2(mode);
  const purple = mode === "dark" ? "#8a6cff" : "#6d4bff";
  const missed = mode === "dark" ? "#4a5163" : "#b8bfcc";
  const green = statusHex("normal", mode);
  const amber = statusHex("watch", mode);
  const rowsUsed = inc.rows;
  // Label a bar only when its text fits before the next label in the row and inside the pane.
  const pane = paneWidth;
  const pxPerSecond = pane / Math.max(1, to - from);
  const labelled = new Set<number>();
  const rightEdge = new Map<string, number>();
  inc.tasks
    .map((k, i) => ({ k, i }))
    .sort((a, b) => a.k.start - b.k.start)
    .forEach(({ k, i }) => {
      const x = (k.start - from) * pxPerSecond;
      const end = x + k.label.length * 5.9;
      if (narrow || end > pane - 4 || x < (rightEdge.get(k.row) ?? -Infinity) + 10) return;
      labelled.add(i);
      rightEdge.set(k.row, end);
    });
  const tasks = inc.tasks.map((k, i) => {
    const end = k.end ?? now;
    return {
      id: `t${i}`,
      processid: `p${rowsUsed.indexOf(k.row)}`,
      start: stamp(k.start),
      end: stamp(Math.max(end, k.start + 45)),
      label: labelled.has(i) ? k.label : "",
      color: k.detected === null ? missed : purple,
      alpha: k.end === null ? "70" : "100",
      height: "52%",
      toolText: `<b>${k.label}</b>{br}${clock(k.start)} to ${k.end === null ? "now" : clock(k.end)}{br}${k.detected === null ? "Not detected" : `Detected ${clock(k.detected)}, ${span(Math.max(0, k.detected - k.start))} after it began`}`,
    };
  });
  const responseRow = rowsUsed.indexOf("Response");
  const responseTasks = inc.marks.map((m, i) => ({
    id: `m${i}`,
    processid: `p${responseRow}`,
    start: stamp(m.t),
    end: stamp(m.t + 40),
    label: "",
    color: m.kind === "contain" ? green : amber,
    alpha: "0",
    height: "40%",
    toolText: `<b>${m.label}</b>{br}${clock(m.t)}`,
  }));
  const milestones = [
    ...inc.tasks
      .map((k, i) => ({ k, i }))
      .filter(({ k }) => k.detected !== null)
      .map(({ k, i }) => ({
        date: stamp(k.detected!),
        taskid: `t${i}`,
        shape: "star",
        numSides: "5",
        radius: narrow ? "6" : "7",
        color: amber,
        borderColor: surface(mode),
        borderThickness: "1",
        toolText: `<b>Detected</b>{br}${k.label}{br}${clock(k.detected!)}`,
      })),
    ...inc.marks.map((m, i) => ({
      date: stamp(m.t),
      taskid: `m${i}`,
      shape: "polygon",
      numSides: "4",
      radius: narrow ? "6" : "7",
      color: m.kind === "contain" ? green : amber,
      borderColor: surface(mode),
      borderThickness: "1",
      toolText: `<b>${m.label}</b>{br}${clock(m.t)}`,
    })),
  ];
  const lines = [{ start: stamp(inc.detected), displayValue: "Detected", color: amber, thickness: "1", dashed: "1", alpha: "80" }];
  if (inc.contained !== null) lines.push({ start: stamp(inc.contained), displayValue: `Contained, ${span(inc.contained - inc.detected)}`, color: green, thickness: "1", dashed: "1", alpha: "90" });
  else if (inc.closed === null && now < to) lines.push({ start: stamp(now), displayValue: "Now", color: ink(mode), thickness: "1", dashed: "0", alpha: "35" });
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      dateFormat: "mm/dd/yyyy",
      outputDateFormat: "hh:mn",
      ganttPaneDuration: String(Math.round((to - from) / 60)),
      ganttPaneDurationUnit: "mn",
      canvasBorderAlpha: "0",
      showCanvasBorder: "0",
      gridBorderColor: grid(mode),
      gridBorderAlpha: "100",
      gridResizeBarColor: grid(mode),
      gridResizeBarThickness: "1",
      ganttLineColor: grid(mode),
      ganttLineAlpha: "100",
      vGridLineColor: grid(mode),
      showTaskLabels: narrow ? "0" : "1",
      showTaskNames: narrow ? "0" : "1",
      taskLabelsAlign: "left",
      taskBarRoundRadius: "3",
      taskBarFillMix: "{light+0}",
      taskBarFillRatio: "100",
      showSlackAsFill: "0",
      showShadow: "0",
      plotBorderAlpha: "0",
      showTaskStartDate: "0",
      showTaskEndDate: "0",
      showPercentLabel: "0",
      baseFontSize: narrow ? "10" : "11",
      baseFontColor: text(mode),
      taskLabelsFontColor: ink(mode),
      trendlinesBelowTasks: "1",
      chartTopMargin: "0",
      chartBottomMargin: "30",
      chartLeftMargin: "0",
      chartRightMargin: "4",
      scrollToDate: stamp(from),
    },
    categories: [{ bgColor: header, fontColor: text(mode), fontSize: "10", align: "left", category: blocks.map((b) => ({ ...b, bgColor: header, fontColor: text(mode) })) }],
    processes: {
      headerText: "Step",
      headerBgColor: header,
      headerFontColor: ink(mode),
      headerFontSize: "11",
      headerAlign: "left",
      headerVAlign: "middle",
      bgColor: header,
      fontColor: ink(mode),
      fontSize: narrow ? "10" : "11",
      align: "left",
      process: rowsUsed.map((r, i) => ({ id: `p${i}`, label: r, bgColor: header, fontColor: ink(mode) })),
    },
    tasks: { task: [...tasks, ...responseTasks] },
    milestones: { milestone: milestones },
    trendlines: [{ line: lines }],
  };
}

/* ---------------------------------------------------------------- lateral movement */

const ROLE_WORD: Record<GNode["role"], string> = { compromised: "Compromised", touched: "Touched", blocked: "Blocked" };
const CONTAIN_WORD: Record<GNode["kind"], string> = { host: "Isolated", account: "Disabled", external: "Revoked" };

export function nodeState(n: GNode, contained: Record<string, number>): { word: string; status: Status } {
  if (contained[n.id] !== undefined) return { word: CONTAIN_WORD[n.kind], status: "offline" };
  if (n.kind === "external") return n.role === "blocked" ? { word: "Blocked", status: "normal" } : { word: "Attacker", status: "critical" };
  if (n.role === "compromised") return { word: ROLE_WORD.compromised, status: "critical" };
  if (n.role === "touched") return { word: ROLE_WORD.touched, status: "watch" };
  return { word: ROLE_WORD.blocked, status: "normal" };
}

const NODE_FILL: Record<ChartMode, Record<Status, string>> = {
  dark: { normal: "#173326", watch: "#4a3714", critical: "#4e1c25", offline: "#232837" },
  light: { normal: "#ddf5e8", watch: "#fdebc8", critical: "#fbd5da", offline: "#eef0f5" },
};

export function graphSource(inc: Incident, contained: Record<string, number>, mode: ChartMode, narrow: boolean, selected: string | null) {
  const byId = Object.fromEntries(inc.nodes.map((n) => [n.id, n]));
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      viewMode: "1",
      enableLink: "0",
      showFormBtn: "0",
      showRestoreBtn: "0",
      is3D: "0",
      use3DLighting: "0",
      xAxisMinValue: "0",
      xAxisMaxValue: "100",
      yAxisMinValue: "0",
      yAxisMaxValue: "100",
      showYAxisValues: "0",
      showXAxisValues: "0",
      showLimits: "0",
      numDivLines: "0",
      divLineAlpha: "0",
      numVDivLines: "0",
      showVDivLines: "0",
      showLegend: "0",
      showPlotBorder: "1",
      plotBorderThickness: "2",
      baseFontSize: narrow ? "10" : "11",
      baseFontColor: ink(mode),
      chartTopMargin: "6",
      chartBottomMargin: "6",
      chartLeftMargin: "6",
      chartRightMargin: "6",
      canvasPadding: "0",
    },
    dataset: [
      {
        data: inc.nodes.map((n) => {
          const st = nodeState(n, contained);
          const edge = statusHex(st.status, mode);
          const picked = selected === n.id;
          const base = {
            id: n.id,
            label: `${n.label}{br}${st.word}`,
            x: String(narrow ? n.nx : n.x),
            y: String(100 - (narrow ? n.ny : n.y)),
            color: NODE_FILL[mode][st.status],
            alpha: "100",
            borderColor: picked ? ink(mode) : edge,
            labelFontColor: ink(mode),
            labelFontBold: picked ? "1" : "0",
            toolText: `<b>${n.label}</b>{br}${n.kind === "host" ? "Host" : n.kind === "account" ? "Account" : "Outside the network"}{br}${st.word}, ${n.note.toLowerCase()}`,
          };
          if (n.kind === "account") return { ...base, shape: "circle", radius: narrow ? "46" : "56" };
          return { ...base, shape: "rect", width: narrow ? "96" : "116", height: narrow ? "38" : "42", radius: narrow ? "48" : "58" };
        }),
      },
    ],
    connectors: [
      {
        stdThickness: "2",
        connector: inc.links
          .filter((l) => byId[l.from] && byId[l.to])
          .map((l) => {
            const target = nodeState(byId[l.to], contained);
            const color = l.blocked ? statusHex("normal", mode) : target.status === "offline" ? (mode === "dark" ? "#4a5163" : "#b3bac8") : statusHex(target.status === "watch" ? "watch" : "critical", mode);
            return {
              from: l.from,
              to: l.to,
              color,
              alpha: "90",
              strength: "1",
              arrowAtStart: "0",
              arrowAtEnd: "1",
              dashed: l.blocked ? "1" : "0",
              toolText: `${byId[l.from].label} to ${byId[l.to].label}{br}${l.label}`,
            };
          }),
      },
    ],
  };
}

/* ---------------------------------------------------------------- response times */

export const RESPONSE_SCHEMA = [
  { name: "Week", type: "date", format: "%Y-%m-%d" },
  { name: "Time to detect", type: "number" },
  { name: "Time to respond", type: "number" },
];

function isoDay(offset: number): string {
  const d = new Date(ZERO + offset * 86_400_000);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

export function responseRows(s: Soc, sev: SlaSeverity): (string | number)[][] {
  return s.weeks.map((w) => [isoDay(w.day), +w.mttd[sev].toFixed(1), +w.mttr[sev].toFixed(1)]);
}

export function responseSource(table: unknown, sev: SlaSeverity, mode: ChartMode, narrow: boolean) {
  const t = { text: text(mode), ink: ink(mode), grid: grid(mode), surface: surface(mode), surface2: surface2(mode) };
  const style = { "font-family": FONT, fill: t.text, "font-size": narrow ? 10 : 11 };
  const detect = mode === "dark" ? "#28d9c5" : "#0fa596";
  const respond = mode === "dark" ? "#8a6cff" : "#6d4bff";
  const amber = statusHex("watch", mode);
  const ref = (label: string, value: number) => ({ label, value, style: { marker: { stroke: amber, "stroke-dasharray": "4 3", "stroke-width": 1.2 }, text: { ...style, fill: amber } } });
  return {
    data: table,
    chart: {
      theme: mode === "dark" ? "candy" : "fusion",
      paletteColors: `${detect},${respond}`,
      style: { background: { fill: t.surface }, canvas: { fill: t.surface, stroke: t.grid, "stroke-width": 1 } },
    },
    caption: { text: "" },
    legend: { enabled: "0" },
    navigator: { enabled: 0 },
    extensions: { standardrangeselector: { enabled: "0" }, customrangeselector: { enabled: "0" }, standardRangeSelector: { enabled: "0" }, customRangeSelector: { enabled: "0" } },
    yAxis: [
      {
        plot: [{ value: "Time to detect", type: "line", style: { line: { "stroke-width": 2 } } }],
        title: narrow ? "" : "Detect",
        min: 0,
        format: { suffix: "" },
        referenceLine: [ref(`${SLA.detect[sev]} min target`, SLA.detect[sev])],
        style: { title: style, "tick-text": style, "grid-line": { stroke: t.grid } },
      },
      {
        plot: [{ value: "Time to respond", type: "line", style: { line: { "stroke-width": 2 } } }],
        title: narrow ? "" : "Respond",
        min: 0,
        format: { suffix: "" },
        referenceLine: [ref(`${SLA.respond[sev]} min target`, SLA.respond[sev])],
        style: { title: style, "tick-text": style, "grid-line": { stroke: t.grid } },
      },
    ],
    xAxis: { plot: "Week", timemarker: [], style: { "tick-text": style } },
    crossline: { style: { line: { stroke: t.text, opacity: 0.6 } } },
    tooltip: {
      outputTimeFormat: { day: "Week of %-d %b" },
      style: {
        container: { "background-color": mode === "dark" ? "#1b1e27" : "#14161d", border: `1px solid ${mode === "dark" ? "#353b4a" : "#14161d"}`, "border-radius": "6px", padding: "8px", opacity: 1 },
        text: { "font-family": FONT, "font-size": "12px", color: mode === "dark" ? "#c2c8d6" : "#ffffff" },
        header: { "font-family": FONT, "font-size": "12px", "font-weight": 600, color: "#ffffff", padding: "0 0 4px" },
      },
    },
  };
}

/* ---------------------------------------------------------------- known exploited vulnerabilities */

/** One colour per CWE group, with the last two, other and none given, kept neutral. */
const CWE_COLORS: Record<ChartMode, string[]> = {
  dark: ["#ff6b9d", "#8a6cff", "#5b8def", "#28d9c5", "#f2c94c", "#ff9452", "#a3adc2", "#6a7186"],
  light: ["#d9467c", "#6d4bff", "#3b78e7", "#0fa596", "#c99a06", "#ea6a1f", "#7c8aa8", "#a3adc2"],
};

/** Weekly additions to CISA's catalog, stacked by CVSS band. Weeks still to come stay empty. */
export function kevWeeklySource(weeks: KevWeek[], mode: ChartMode, narrow: boolean) {
  const step = narrow ? 6 : 4;
  const busiest = Math.max(0, ...weeks.map((w) => (w.counts ?? []).reduce((a, b) => a + b, 0)));
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      numDivLines: "3",
      plotSpacePercent: "30",
      yAxisMinValue: "0",
      yAxisMaxValue: String(Math.max(10, Math.ceil((busiest + 1) / 5) * 5)),
      yAxisName: narrow ? "" : "CVEs added",
      yAxisNameFontSize: "11",
      labelFontSize: narrow ? "10" : "11",
      labelDisplay: "none",
      chartTopMargin: "10",
      chartBottomMargin: "30",
      chartLeftMargin: "2",
      chartRightMargin: "6",
      showPlotBorder: "0",
      plotToolText: "$seriesName, week of $label{br}<b>$dataValue</b> added",
    },
    categories: [{ category: weeks.map((w, i) => ({ label: w.label, showLabel: i % step === 0 ? "1" : "0" })) }],
    dataset: SEVERITIES.map((sev, k) => ({
      seriesname: SEVERITY_LABEL[sev],
      color: SEVERITY_COLORS[mode][k],
      // Zero stays blank, so an empty band draws no sliver.
      data: weeks.map((w) => ({ value: w.counts?.[k] ? String(w.counts[k]) : "" })),
    })),
  };
}

/** Additions by CWE group, largest first, with other and none given last. */
export function kevGroupSource(counts: number[], mode: ChartMode, narrow: boolean) {
  const order = KEV_GROUPS.map((name, i) => ({ name, i, n: counts[i] })).sort((a, b) => (a.i >= 6 || b.i >= 6 ? a.i - b.i : b.n - a.n || a.i - b.i));
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showValues: "1",
      valueFontColor: ink(mode),
      valueFontSize: "11",
      numDivLines: "2",
      showYAxisValues: "0",
      divLineAlpha: "0",
      plotSpacePercent: "32",
      labelFontSize: narrow ? "10" : "11",
      maxLabelWidthPercent: "60",
      chartTopMargin: "0",
      chartBottomMargin: "30",
      chartLeftMargin: "0",
      chartRightMargin: "10",
      showPlotBorder: "0",
      plotToolText: "$label{br}<b>$dataValue</b> added in 90 days",
    },
    data: order.map((o) => ({ label: o.name, value: String(o.n), color: CWE_COLORS[mode][o.i] })),
  };
}

/* ---------------------------------------------------------------- analyst load */

export function loadSource(s: Soc, mode: ChartMode, narrow: boolean) {
  const first = s.load.hour - 23;
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showValues: "0",
      showLegend: "0",
      showPlotBorder: "1",
      plotBorderColor: surface(mode),
      plotBorderThickness: "1",
      plotBorderAlpha: "100",
      plotFillAlpha: "100",
      chartTopMargin: "0",
      chartBottomMargin: "30",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      canvasPadding: "0",
      labelFontSize: narrow ? "9" : "10",
      labelDisplay: "none",
      showHoverEffect: "1",
      plotFillHoverAlpha: "80",
    },
    rows: { row: ANALYSTS.map((a, i) => ({ id: `a${i}`, label: a.name })) },
    columns: {
      column: Array.from({ length: 24 }, (_, j) => {
        const h = Math.round(hourOf((first + j) * 3600));
        return { id: `h${j}`, label: j === 23 ? "Now" : j % 4 === 3 ? String(h).padStart(2, "0") : " " };
      }),
    },
    dataset: [
      {
        data: ANALYSTS.flatMap((a, i) =>
          s.load.rows[i].flatMap((v, j) =>
            v === null
              ? []
              : [
                  {
                    rowid: `a${i}`,
                    columnid: `h${j}`,
                    value: String(v),
                    toolText: `<b>${a.name}</b>{br}${clock((first + j) * 3600)} hour{br}${v} open case${v === 1 ? "" : "s"}`,
                  },
                ],
          ),
        ),
      },
    ],
    colorRange: {
      gradient: "0",
      minValue: "0",
      color: LOAD_BANDS.map((b, i) => ({ minValue: String(b.min), maxValue: String(b.max), code: LOAD_COLORS[mode][i], label: b.label })),
    },
  };
}
