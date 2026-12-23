/** FusionCharts data sources for the Drill-down Map example. Pure functions of `DrillDownMap.data`. */
import { hoverFill, mapHover, rangeColor } from "@/lib/map-hover";
import { chartSkin, type ChartMode } from "@/lib/skins";
import { CONTINENTS, COUNTRIES, WORLD_TOTAL, type Continent, type ContinentId, type CountryRow, type SiteType } from "./DrillDownMap.data";

type Pair = Record<ChartMode, string>;
export type Filter = "all" | SiteType;

export const TYPE_NAME: Record<Filter, string> = { all: "All sites", cultural: "Cultural", natural: "Natural", mixed: "Mixed" };

/** Each filter's colour ramp, from few sites to many. */
export const RAMP: Record<Filter, [Pair, Pair]> = {
  all: [
    { dark: "#2e2a52", light: "#e6e0ff" },
    { dark: "#a58bff", light: "#5a3be0" },
  ],
  cultural: [
    { dark: "#3a2f1c", light: "#fdebc8" },
    { dark: "#f5b83d", light: "#b26a00" },
  ],
  natural: [
    { dark: "#1c3a2c", light: "#d5f2e0" },
    { dark: "#3dd68c", light: "#178a50" },
  ],
  mixed: [
    { dark: "#1d3150", light: "#d6e6fb" },
    { dark: "#5ea2ff", light: "#1f62c9" },
  ],
};
const INK: Pair = { dark: "#eef0f6", light: "#14161d" };
export const SEA: Pair = { dark: "#171a22", light: "#f4f6fa" };
const LAND: Pair = { dark: "#262b37", light: "#e3e7ee" };
const MUTED: Pair = { dark: "#9098aa", light: "#5a6175" };

/** Readable text on a fill: dark on light colours, light on dark ones. */
function inkOn(fill: string | undefined): string {
  if (!fill) return INK.dark;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(fill.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.5 ? INK.light : INK.dark;
}

export const countOf = (r: Pick<CountryRow, SiteType>, f: Filter) => (f === "all" ? r.cultural + r.natural + r.mixed : r[f]);

/** A continent's sums over the countries counted with it. */
export function continentSums(id: ContinentId) {
  const rows = COUNTRIES[id].filter((r) => !r.away);
  const sum = (t: SiteType) => rows.reduce((s, r) => s + r[t], 0);
  return { cultural: sum("cultural"), natural: sum("natural"), mixed: sum("mixed"), countries: rows.length };
}

function ramp(filter: Filter, min: number, max: number, mode: ChartMode) {
  const [lo, hi] = RAMP[filter];
  return { gradient: "1", minvalue: String(min), code: lo[mode], color: [{ maxvalue: String(Math.max(min + 1, max)), code: hi[mode] }] };
}

const baseChart = (mode: ChartMode) => ({
  ...chartSkin(mode),
  animation: "0",
  showLegend: "0",
  showToolTip: "1",
  nullEntityColor: LAND[mode],
  nullEntityAlpha: "100",
  entityBorderColor: SEA[mode],
  entityBorderThickness: "0.7",
  entityBorderAlpha: "100",
  ...mapHover(mode),
  chartTopMargin: "4",
  chartBottomMargin: "4",
  chartLeftMargin: "4",
  chartRightMargin: "4",
  bgColor: SEA[mode],
  bgAlpha: "100",
  canvasBgAlpha: "0",
  showCanvasBorder: "0",
  showBorder: "0",
});

/** The world map: each continent shaded by the sites of its countries, labelled with the count. */
export function worldSource(filter: Filter, mode: ChartMode, narrow: boolean) {
  const values = CONTINENTS.map((c) => countOf(continentSums(c.id), filter));
  const range = ramp(filter, Math.min(...values), Math.max(...values), mode);
  return {
    chart: {
      ...baseChart(mode),
      showLabels: narrow ? "0" : "1",
      includeNameInLabels: "0",
      includeValueInLabels: "1",
      entityLabelFontColor: INK[mode],
      labelFontColor: INK[mode],
      labelFontSize: "12",
      labelFontBold: "1",
    },
    colorrange: range,
    data: CONTINENTS.map((c, i) => {
      const sums = continentSums(c.id);
      const value = String(values[i]);
      return {
        id: c.world,
        value,
        displayValue: `${c.name} ${values[i]}`,
        // Labels sit on their own fill: dark text on a light continent, light text on a dark one.
        fontColor: inkOn(rangeColor(value, range)),
        toolText: [`<b>${c.name}</b>`, `${values[i]} ${filter === "all" ? "sites" : `${TYPE_NAME[filter].toLowerCase()} sites`} in ${sums.countries} countries`, "Click to open its countries"].join("{br}"),
        ...hoverFill(rangeColor(value, range), mode),
      };
    }),
  };
}

/** A continent's map: each country shaded by its sites of the chosen type. */
export function continentSource(id: ContinentId, filter: Filter, selected: string | null, mode: ChartMode) {
  const rows = COUNTRIES[id].filter((r) => countOf(r, filter) > 0);
  const values = rows.map((r) => countOf(r, filter));
  const range = ramp(filter, Math.min(1, ...values), Math.max(1, ...values), mode);
  return {
    chart: { ...baseChart(mode), showLabels: "0" },
    colorrange: range,
    data: rows.map((r) => {
      const value = String(countOf(r, filter));
      const on = r.id === selected;
      return {
        id: r.id,
        value,
        toolText: [`<b>${r.name}</b>`, `${countOf(r, "all")} sites`, `Cultural ${r.cultural}`, `Natural ${r.natural}`, `Mixed ${r.mixed}`, r.away ? "Counted with Europe" : "Click for its sites"].join("{br}"),
        ...hoverFill(rangeColor(value, range), mode),
        ...(on ? { borderColor: INK[mode], borderThickness: "2.4", borderAlpha: "100" } : {}),
      };
    }),
  };
}

const TYPES: SiteType[] = ["cultural", "natural", "mixed"];

/** Sites by type, stacked: continents at the world level, the top countries inside a continent. */
export function barsSource(continent: Continent | null, filter: Filter, selected: string | null, mode: ChartMode, narrow: boolean) {
  const rows = continent
    ? COUNTRIES[continent.id]
        .filter((r) => !r.away)
        .slice(0, narrow ? 8 : 12)
        .map((r) => ({ key: r.id, label: r.name, ...r }))
    : CONTINENTS.map((c) => ({ key: c.id, label: c.name, ...continentSums(c.id) })).sort((a, b) => countOf(b, "all") - countOf(a, "all"));
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showValues: "0",
      showSum: "1",
      sumFontColor: MUTED[mode],
      showLegend: "1",
      legendPosition: "top",
      legendItemFontSize: "11",
      numDivLines: "3",
      plotSpacePercent: "30",
      labelFontSize: narrow ? "10" : "11",
      chartTopMargin: "4",
      // Room under the axis for the trial notice.
      chartBottomMargin: "34",
      chartRightMargin: "16",
      plotToolText: "$label{br}$seriesName: $dataValue",
    },
    categories: [{ category: rows.map((r) => ({ label: r.label })) }],
    dataset: TYPES.map((t) => ({
      seriesName: TYPE_NAME[t],
      color: RAMP[t][1][mode],
      data: rows.map((r) => ({ value: String(r[t]), alpha: (filter !== "all" && filter !== t) || (selected && r.key !== selected) ? "40" : "92" })),
    })),
  };
}

/** The split by type for the world or a continent, as a doughnut. A click on a slice filters the map. */
export function typesSource(continent: Continent | null, filter: Filter, mode: ChartMode) {
  const sums = continent ? continentSums(continent.id) : WORLD_TOTAL;
  const total = sums.cultural + sums.natural + sums.mixed;
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "1",
      legendPosition: "bottom",
      legendItemFontSize: "11",
      showLabels: "0",
      showValues: "0",
      showPercentInTooltip: "0",
      decimals: "0",
      doughnutRadius: "62%",
      pieRadius: "88%",
      centerLabel: `${total}`,
      defaultCenterLabel: `${total.toLocaleString("en-US")}`,
      centerLabelFontSize: "20",
      centerLabelColor: INK[mode],
      centerLabelBold: "1",
      enableSlicing: "0",
      enableSmartLabels: "0",
      startingAngle: "90",
      chartBottomMargin: "30",
      plotToolText: "$label: $dataValue sites, $percentValue",
    },
    data: TYPES.map((t) => ({ label: TYPE_NAME[t], value: String(sums[t]), color: RAMP[t][1][mode], alpha: filter === "all" || filter === t ? "100" : "35" })),
  };
}
