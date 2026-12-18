/** FusionCharts data sources for Sky over Europe. Pure functions of the model. */
import { statusHex, type MapScale } from "@/components/dashboards/kit";
import { chartSkin, type ChartMode } from "@/lib/skins";
import { AIRPORTS, COUNTRIES, CLOSED, project, REGIONS, type MapId } from "./AirTraffic.geo";
import { airportHour, type AirportNow, type Cause, type Cell, type RouteNow } from "./AirTraffic.sim";

type Pair = Record<ChartMode, string>;

const INK: Pair = { dark: "#e8ebf2", light: "#14161d" };
const SURFACE: Pair = { dark: "#14161d", light: "#ffffff" };
const LAND: Pair = { dark: "#252a36", light: "#e4e8ef" };
/** Sea: the map box and the chart background share it, so a centred map has no visible edges. */
export const SEA: Pair = { dark: "#171a22", light: "#f4f6fa" };
const MUTED: Pair = { dark: "#9098aa", light: "#5a6175" };
const VIOLET: Pair = { dark: "#8a6cff", light: "#6d4bff" };
export const TEAL: Pair = { dark: "#28d9c5", light: "#0b8f82" };
export const STORM: Pair = { dark: "#ff6b9d", light: "#d6336c" };
export const HOLD: Pair = { dark: "#f5a623", light: "#b86e00" };
export const PLANE: Pair = { dark: "#f4f1ff", light: "#1d2140" };

export type Layer = "flights" | "delay";

/** Country colour ramps, low to high. Shared by the map and the HTML legend. */
export const RAMPS: Record<Layer, { stops: number[]; colors: Pair[] }> = {
  flights: {
    stops: [0, 120, 360, 800],
    colors: [
      { dark: "#2a3142", light: "#e9edf5" },
      { dark: "#2f4a7a", light: "#b8c8ef" },
      { dark: "#4a6fd8", light: "#6f8fe6" },
      { dark: "#5fdcc0", light: "#14a58f" },
    ],
  },
  delay: {
    stops: [0, 300, 1200, 4000],
    colors: [
      { dark: "#2a3a33", light: "#e1f1e8" },
      { dark: "#7c6a2c", light: "#f5d78e" },
      { dark: "#d8891c", light: "#ef9a2e" },
      { dark: "#ff5d6c", light: "#e5384c" },
    ],
  },
};

export const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

const quiet = {
  animation: "0",
  showValues: "0",
  chartTopMargin: "8",
  // The trial watermark sits in the bottom-left corner. Keep axis labels clear of it.
  chartBottomMargin: "24",
  chartLeftMargin: "2",
  chartRightMargin: "6",
};

/* The map. */

export interface MapInput {
  map: MapId;
  layer: Layer;
  mode: ChartMode;
  narrow: boolean;
  /** Entity id to value, for the active layer. */
  values: Map<string, number>;
  /** Tooltip lines per entity. */
  tips: Map<string, string>;
  airports: AirportNow[];
  routes: RouteNow[];
  selected: number | null;
  cells: Cell[];
  scale: MapScale | null;
  /** Airport codes to label on the map. */
  labels: Set<string>;
}

function ramp(layer: Layer, mode: ChartMode) {
  const r = RAMPS[layer];
  return {
    gradient: "1",
    minvalue: "0",
    code: r.colors[0][mode],
    color: r.stops.slice(1).map((v, i) => ({ maxvalue: String(v), code: r.colors[i + 1][mode] })),
  };
}

function airportRadius(rate: number, narrow: boolean): number {
  return (2 + 11 * Math.pow(Math.max(0, rate) / 150, 0.75)) * (narrow ? 0.72 : 1);
}

function airportTip(a: AirportNow): string {
  const ap = AIRPORTS[a.index];
  const word = a.status === "critical" ? "Heavy delays" : a.status === "watch" ? "Delays building" : "Running normally";
  return [
    `<b>${ap.city} (${ap.code})</b>`,
    `${fmt(a.rate)} movements an hour, capacity ${fmt(a.cap)}`,
    `Average departure delay ${Math.round(a.delay)} min`,
    word,
    "Click for arrivals and departures",
  ].join("{br}");
}

function routeTip(r: RouteNow): string {
  const a = AIRPORTS.find((x) => x.code === r.route.a)!;
  const b = AIRPORTS.find((x) => x.code === r.route.b)!;
  return [
    `<b>${a.city} to ${b.city}</b>`,
    `${r.perHour.toFixed(1)} flights an hour, both ways`,
    `Average delay ${Math.round(r.delay)} min`,
    `Top airline ${r.airline}`,
  ].join("{br}");
}

function routeColor(delay: number, mode: ChartMode): string {
  return statusHex(delay >= 30 ? "critical" : delay >= 15 ? "watch" : "normal", mode);
}

/** Inset entities of the country maps, drawn away from their real place. */
const INSETS: Partial<Record<MapId, string[]>> = { france: ["024", "025", "026", "027", "028"], spain: ["006"] };

/** Off-screen stand-in for a storm cell that does not exist yet, so annotation ids stay stable. */
const NO_PATH = "M-40,-40L-39,-40L-39,-39Z";
export const CELL_SLOTS = 9;

/** Storm cell outline in chart pixels. */
function cellPath(map: MapId, pts: [number, number][] | null, scale: MapScale | null): string {
  if (!pts || !scale) return NO_PATH;
  return (
    pts
      .map(([lat, lon], i) => {
        const p = project(map, lat, lon);
        return `${i ? "L" : "M"}${(p.x * scale.s + scale.tx).toFixed(1)},${(p.y * scale.s + scale.ty).toFixed(1)}`;
      })
      .join("") + "Z"
  );
}

export function cellPaths(map: MapId, cells: Cell[], scale: MapScale | null): { outer: string[]; core: string[] } {
  const outer: string[] = [];
  const core: string[] = [];
  for (let i = 0; i < CELL_SLOTS; i++) {
    const c = cells.find((x) => x.id === i);
    outer.push(cellPath(map, c ? c.outline : null, scale));
    core.push(cellPath(map, c ? c.core : null, scale));
  }
  return { outer, core };
}

export function mapSource(input: MapInput) {
  const { map, layer, mode, narrow, values, tips, airports, routes, selected, cells, scale, labels } = input;
  const storm = STORM[mode];
  const paths = cellPaths(map, cells, scale);
  // Values past the top of the ramp would fall outside the colour range and draw white. Tooltips keep the real number.
  const top = RAMPS[layer].stops[RAMPS[layer].stops.length - 1];
  const shade = (v: number | undefined) => String(Math.round(Math.min(top, Math.max(0, v ?? 0))));
  const entities =
    map === "europe"
      ? COUNTRIES.map((c) => {
          const v = values.get(c.id);
          const tip = tips.get(c.id) ?? `<b>${c.name}</b>`;
          if (CLOSED.has(c.id)) return { id: c.id, toolText: `<b>${c.name}</b>{br}No flights in this sample` };
          return { id: c.id, value: shade(v), toolText: tip, showLabel: "0" };
        })
      : [
          ...REGIONS[map].map(([id, name]) => {
            const v = values.get(id);
            return { id, value: shade(v), toolText: tips.get(id) ?? `<b>${name}</b>`, showLabel: "0" };
          }),
          // Overseas insets sit where they are not, and planes fly over them. Paint them as sea.
          ...(INSETS[map] ?? []).map((id) => ({ id, color: SEA[mode], alpha: "100", borderAlpha: "0", showHoverEffect: "0", showToolTip: "0", showLabel: "0" })),
        ];

  const selectedCode = selected === null ? null : AIRPORTS[selected].code;
  const items = airports.map((a) => {
    const ap = AIRPORTS[a.index];
    const p = project(map, ap.lat, ap.lon);
    const on = selectedCode === ap.code;
    return {
      id: ap.code.toLowerCase(),
      shapeid: "circle",
      x: p.x.toFixed(2),
      y: p.y.toFixed(2),
      radius: airportRadius(a.rate, narrow).toFixed(1),
      fillcolor: statusHex(a.status, mode),
      fillalpha: selectedCode && !on ? "55" : "88",
      bordercolor: on ? INK[mode] : SURFACE[mode],
      borderthickness: on ? "2.5" : "1.2",
      label: labels.has(ap.code) || on ? ap.code : "",
      labelpos: "right",
      tooltext: airportTip(a),
    };
  });

  const touches = (r: RouteNow) => selectedCode !== null && (r.route.a === selectedCode || r.route.b === selectedCode);
  // Label the three busiest routes, or the selected airport's three busiest. More labels pile up over the hubs.
  const pool = [...routes].filter((r) => selectedCode === null || touches(r)).sort((a, b) => b.perHour - a.perHour);
  const labelled = new Set(pool.slice(0, narrow ? 0 : 3).map((r) => r.route));
  const connectors = routes.map((r) => {
    const on = touches(r);
    const dim = selectedCode !== null && !on;
    return {
      from: r.route.a.toLowerCase(),
      to: r.route.b.toLowerCase(),
      color: routeColor(r.delay, mode),
      alpha: dim ? "14" : on ? "95" : "60",
      thickness: (0.8 + r.perHour * (narrow ? 0.5 : 0.9)).toFixed(1),
      label: labelled.has(r.route) ? `${r.perHour.toFixed(1)} an hour` : "",
      tooltext: routeTip(r),
      showhovereffect: "1",
      hovercolor: INK[mode],
      hoveralpha: "90",
    };
  });

  const wxItems = [];
  for (let i = 0; i < CELL_SLOTS; i++) {
    wxItems.push({ id: `wxo${i}`, type: "path", path: paths.outer[i], fillColor: storm, fillAlpha: mode === "dark" ? "20" : "24", color: storm, alpha: "75", thickness: "1.2" });
  }
  for (let i = 0; i < CELL_SLOTS; i++) {
    wxItems.push({ id: `wxc${i}`, type: "path", path: paths.core[i], fillColor: storm, fillAlpha: mode === "dark" ? "42" : "46", color: storm, alpha: "0", thickness: "0" });
  }

  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      showLabels: "0",
      showToolTip: "1",
      showMarkerLabels: "1",
      markerFontColor: INK[mode],
      markerFontSize: narrow ? "9" : "11",
      markerBorderHoverColor: INK[mode],
      markerFillHoverAlpha: "100",
      showMarkerToolTip: "1",
      showConnectorLabels: "1",
      showConnectorToolTip: "1",
      connectorFontColor: INK[mode],
      connectorFontSize: "10",
      connectorLabelBgColor: SURFACE[mode],
      connectorLabelBorderColor: SURFACE[mode],
      nullEntityColor: LAND[mode],
      nullEntityAlpha: "100",
      entityBorderColor: SURFACE[mode],
      entityBorderThickness: "0.7",
      entityBorderAlpha: "100",
      showEntityHoverEffect: "1",
      entityFillHoverColor: mode === "dark" ? "#3a4256" : "#cfd7e6",
      entityFillHoverAlpha: "100",
      entityBorderHoverColor: INK[mode],
      entityBorderHoverThickness: "1",
      chartTopMargin: "0",
      chartBottomMargin: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      bgColor: SEA[mode],
      bgAlpha: "100",
      canvasBgAlpha: "0",
    },
    colorrange: ramp(layer, mode),
    data: entities,
    markers: { items, connectors },
    // Map annotations default to below the countries; storm cells must sit on top of them.
    annotations: { autoScale: "0", showBelow: "0", groups: [{ id: "wx", showBelow: "0", items: wxItems }] },
  };
}

/* Network flights per hour, today against the same day last year. */

const HOURS = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, "0")}:00`);

/** Hour labels every 3 hours (6 on phones). Midnight stays unlabelled: the trial watermark sits under it. */
function hourCategories(narrow: boolean) {
  const step = narrow ? 6 : 3;
  return [{ category: HOURS.map((label, h) => ({ label, showLabel: h > 0 && h % step === 0 ? "1" : "0" })) }];
}

export function hourlySource(today: (number | null)[], lastYear: number[], mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      ...quiet,
      showLegend: "1",
      legendPosition: "top",
      legendItemFontSize: "11",
      numberSuffix: "",
      yAxisMaxValue: "3000",
      yAxisMinValue: "0",
      numDivLines: "3",
      drawAnchors: "0",
      labelDisplay: "none",
      lineThickness: "2.4",
      showToolTip: "1",
      plotToolText: "$seriesName, $label{br}$dataValue flights",
      drawCrossLine: "1",
    },
    categories: hourCategories(narrow),
    dataset: [
      { seriesName: "Same day last year", color: MUTED[mode], dashed: "1", dashLen: "4", dashGap: "3", lineThickness: "1.6", data: lastYear.map((v) => ({ value: String(v) })) },
      { seriesName: "Today", color: VIOLET[mode], data: today.map((v) => (v === null ? {} : { value: String(v) })) },
    ],
  };
}

/* Delay minutes by cause, a Pareto chart that re-sorts itself. */

export function paretoSource(causes: { cause: Cause; minutes: number }[], mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      ...quiet,
      showLegend: "0",
      pYAxisName: "",
      sYAxisName: "",
      showCumulativeLine: "1",
      lineColor: INK[mode],
      lineAlpha: "55",
      lineThickness: "1.6",
      anchorRadius: "3",
      anchorBgColor: INK[mode],
      anchorBorderColor: SURFACE[mode],
      showSecondaryLimits: "1",
      showDivLineSecondaryValue: "0",
      numDivLines: "3",
      formatNumberScale: "1",
      numberScaleValue: "1000",
      numberScaleUnit: "k",
      decimals: "0",
      labelFontSize: narrow ? "9" : "11",
      labelDisplay: narrow ? "rotate" : "wrap",
      slantLabel: "1",
      plotToolText: "$label{br}$dataValue delay minutes today",
    },
    data: causes.map(({ cause, minutes }) => ({
      label: narrow ? short(cause) : cause,
      value: String(minutes),
      color: cause === "Weather" ? STORM[mode] : VIOLET[mode],
      alpha: cause === "Weather" ? "95" : "80",
    })),
  };
}

function short(cause: Cause): string {
  return { "ATC capacity": "Capacity", "ATC staffing": "Staffing", Weather: "Weather", "Airport capacity": "Airport", "Airspace management": "Airspace", Other: "Other" }[cause];
}

/* One airport, hour by hour: arrivals and departures with the declared capacity. */

export function airportSource(index: number, t: number, storm: boolean, mode: ChartMode, narrow: boolean) {
  const hNow = Math.floor((((t % 1440) + 1440) % 1440) / 60);
  const rows = Array.from({ length: 24 }, (_, h) => airportHour(index, h, storm));
  const future = (h: number) => (h > hNow ? "35" : "92");
  return {
    chart: {
      ...chartSkin(mode),
      ...quiet,
      showLegend: "1",
      legendPosition: "top",
      legendItemFontSize: "11",
      numDivLines: "3",
      plotSpacePercent: "30",
      labelDisplay: "none",
      drawAnchors: "0",
      plotToolText: "$seriesName, $label{br}$dataValue an hour",
    },
    categories: hourCategories(narrow),
    dataset: [
      { seriesName: "Arrivals", color: TEAL[mode], data: rows.map((r, h) => ({ value: String(r.arr), alpha: future(h) })) },
      { seriesName: "Departures", color: VIOLET[mode], data: rows.map((r, h) => ({ value: String(r.dep), alpha: future(h) })) },
      { seriesName: "Capacity, both ways", renderAs: "line", color: INK[mode], alpha: "55", lineThickness: "1.6", dashed: "1", data: rows.map((r) => ({ value: String(r.cap) })) },
    ],
  };
}
