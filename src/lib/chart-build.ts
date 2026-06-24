/**
 * Everything that turns a catalog slug into chart inputs:
 *   - sample datasets, organised by data *shape* (not by chart)
 *   - `buildChart`   → a ready-to-render FusionCharts `{ type, dataSource }`
 *   - `dataSummary`  → a plain-text table for the accessible chart summary
 *
 * Both builders read the same samples (via `seededSamples`), so the chart and
 * its data table can never disagree. `seed === 0` yields the canonical sample
 * data (deterministic, used for SSG and the code snippet); a non-zero seed
 * deterministically jitters the values — that powers the "Shuffle" playground.
 * Builders switch on the FusionCharts `type` alias, so friendly URL slugs are
 * free to change without touching this file.
 */
import { getChart } from "@/lib/catalog";
import { chartSkin, DATA_PALETTE, type ChartMode, type Skin } from "@/lib/skins";

/* ------------------------------------------------------------- base samples */

const BASE = {
  /** label/value — single series. column / bar / line / area / pie / donut. */
  single: [
    { label: "Direct", value: 4_280_000 },
    { label: "Partner", value: 3_120_000 },
    { label: "Marketplace", value: 2_460_000 },
    { label: "Reseller", value: 1_740_000 },
    { label: "OEM", value: 980_000 },
  ],
  /** categories + named series — multi-series & stacked. */
  multi: {
    categories: ["Q1", "Q2", "Q3", "Q4"],
    series: [
      { name: "Americas", data: [620_000, 712_000, 804_000, 905_000] },
      { name: "EMEA", data: [430_000, 498_000, 540_000, 612_000] },
      { name: "APAC", data: [248_000, 286_000, 352_000, 430_000] },
    ],
  },
  /** columns + an overlaid target line. mscombi2d. */
  combo: {
    categories: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
    bars: { name: "Revenue", data: [182_000, 196_000, 174_000, 224_000, 248_000, 271_000] },
    line: { name: "Target", data: [180_000, 190_000, 200_000, 210_000, 230_000, 250_000] },
  },
  /** x/y points — scatter. */
  xy: [
    { x: 12, y: 2.1 }, { x: 18, y: 2.8 }, { x: 24, y: 3.0 }, { x: 31, y: 3.9 },
    { x: 37, y: 4.2 }, { x: 44, y: 4.0 }, { x: 52, y: 5.1 }, { x: 58, y: 5.6 },
    { x: 66, y: 5.4 }, { x: 73, y: 6.3 }, { x: 81, y: 6.9 }, { x: 90, y: 7.4 },
  ],
  /** x/y/z bubbles — spend, ROI, reach. */
  bubble: [
    { name: "Search", x: 28, y: 3.4, z: 120 },
    { name: "Social", x: 44, y: 2.6, z: 240 },
    { name: "Email", x: 16, y: 4.8, z: 90 },
    { name: "Events", x: 62, y: 1.9, z: 60 },
    { name: "Content", x: 34, y: 4.1, z: 180 },
    { name: "Referral", x: 12, y: 5.6, z: 70 },
  ],
  /** matrix — heatmap of activity by weekday × time block. */
  matrix: {
    rows: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    columns: ["00–06", "06–12", "12–18", "18–24"],
    values: [
      [12, 64, 88, 40], [14, 72, 92, 46], [18, 80, 96, 52],
      [16, 76, 90, 60], [10, 58, 70, 84],
    ],
  },
  /** flow — sankey acquisition funnel. */
  flow: {
    nodes: ["Visitors", "Sign-ups", "Activated", "Trial", "Paid", "Churned"],
    links: [
      { from: "Visitors", to: "Sign-ups", value: 5200 },
      { from: "Sign-ups", to: "Activated", value: 3400 },
      { from: "Activated", to: "Trial", value: 2100 },
      { from: "Trial", to: "Paid", value: 1280 },
      { from: "Trial", to: "Churned", value: 820 },
    ],
  },
  /** hierarchy — treemap of revenue by product → plan. */
  hierarchy: {
    label: "Revenue",
    children: [
      { label: "Analytics", children: [{ label: "Pro", value: 1_820_000 }, { label: "Team", value: 1_240_000 }, { label: "Free", value: 360_000 }] },
      { label: "Dashboards", children: [{ label: "Pro", value: 1_460_000 }, { label: "Team", value: 980_000 }] },
      { label: "Embed", children: [{ label: "Enterprise", value: 2_100_000 }, { label: "Team", value: 720_000 }] },
    ],
  },
  /** single dial value — gauge. */
  gauge: { value: 74, min: 0, max: 100, label: "SLA attainment" },
};

type Samples = typeof BASE;

/* --------------------------------------------------------------- seed jitter */

/** Small deterministic PRNG (mulberry32) so each seed gives a stable dataset. */
function rng(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** Canonical samples for seed 0; a jittered copy (±40%) for any non-zero seed. */
function seededSamples(seed: number): Samples {
  if (!seed) return BASE;
  const rand = rng(seed);
  const f = () => 0.6 + rand() * 0.8; // 0.6 … 1.4
  const i = (n: number) => Math.max(1, Math.round(n * f()));
  const d = (n: number) => Math.round(n * f() * 10) / 10;

  return {
    single: BASE.single.map((s) => ({ ...s, value: i(s.value) })),
    multi: {
      categories: BASE.multi.categories,
      series: BASE.multi.series.map((s) => ({ name: s.name, data: s.data.map(i) })),
    },
    combo: {
      categories: BASE.combo.categories,
      bars: { name: BASE.combo.bars.name, data: BASE.combo.bars.data.map(i) },
      line: { name: BASE.combo.line.name, data: BASE.combo.line.data.map(i) },
    },
    xy: BASE.xy.map((p) => ({ x: i(p.x), y: d(p.y) })),
    bubble: BASE.bubble.map((b) => ({ ...b, x: i(b.x), y: d(b.y), z: i(b.z) })),
    matrix: { rows: BASE.matrix.rows, columns: BASE.matrix.columns, values: BASE.matrix.values.map((r) => r.map((v) => Math.min(100, i(v)))) },
    flow: { nodes: BASE.flow.nodes, links: BASE.flow.links.map((l) => ({ ...l, value: i(l.value) })) },
    hierarchy: {
      label: BASE.hierarchy.label,
      children: BASE.hierarchy.children.map((b) => ({ label: b.label, children: b.children.map((leaf) => ({ ...leaf, value: i(leaf.value) })) })),
    },
    gauge: { ...BASE.gauge, value: Math.min(100, i(BASE.gauge.value)) },
  };
}

/* ------------------------------------------------ extra (non-jittered) data */
// Maps, finance, project and time-series demos use fixed datasets (Shuffle is
// most meaningful for the core cartesian charts, so these ignore the seed).

// World map = 6 continents (ids from the bundled geography); USA = state codes.
const WORLD: [string, number][] = [
  ["NA", 920], ["SA", 340], ["EU", 760], ["AS", 880], ["AF", 210], ["AU", 180],
];
const USA: [string, number][] = [
  ["CA", 980], ["TX", 720], ["NY", 760], ["FL", 540], ["IL", 420], ["PA", 380],
  ["OH", 300], ["GA", 320], ["NC", 280], ["MI", 260], ["WA", 340], ["AZ", 240],
  ["MA", 360], ["CO", 250], ["OR", 190], ["NV", 170],
];

const OHLC = [
  { o: 142, h: 150, l: 139, c: 148 }, { o: 148, h: 152, l: 144, c: 146 },
  { o: 146, h: 149, l: 138, c: 141 }, { o: 141, h: 147, l: 140, c: 145 },
  { o: 145, h: 158, l: 145, c: 156 }, { o: 156, h: 161, l: 152, c: 153 },
  { o: 153, h: 155, l: 146, c: 150 }, { o: 150, h: 159, l: 149, c: 158 },
  { o: 158, h: 166, l: 157, c: 164 }, { o: 164, h: 168, l: 159, c: 161 },
];

const WATERFALL: { label: string; value: number; sum?: boolean }[] = [
  { label: "Revenue", value: 1_000_000 },
  { label: "COGS", value: -400_000 },
  { label: "OpEx", value: -250_000 },
  { label: "Tax", value: -90_000 },
  { label: "Net profit", value: 0, sum: true },
];

// 24-month dense series for the zoom line.
const ZOOM_MONTHS = Array.from({ length: 24 }, (_, i) => {
  const date = new Date(2024, i, 1);
  return date.toLocaleString("en", { month: "short", year: "2-digit" });
});
const ZOOM_A = [120, 132, 128, 145, 150, 162, 158, 171, 169, 184, 190, 205, 198, 214, 222, 235, 230, 248, 256, 270, 268, 284, 292, 305];
const ZOOM_B = [90, 96, 101, 99, 110, 118, 115, 124, 130, 128, 139, 146, 150, 158, 162, 159, 170, 178, 184, 181, 192, 200, 205, 213];

// Time-series schema + rows (FusionChart builds the DataStore at render time).
const TS_SCHEMA = [
  { name: "Date", type: "date", format: "%Y-%m-%d" },
  { name: "Active users", type: "number" },
];
const TS_DATA: [string, number][] = Array.from({ length: 120 }, (_, i) => {
  const date = new Date(2025, 0, 1 + i * 3);
  const iso = date.toISOString().slice(0, 10);
  const base = 2400 + i * 11;
  const wobble = Math.round(Math.sin(i / 4) * 180 + (i % 7) * 24);
  return [iso, base + wobble] as [string, number];
});

// Net profit / loss — signed columns straddling a zero baseline (negative-columns).
const NET_PROFIT: [string, number][] = [
  ["Jan", 320_000], ["Feb", -110_000], ["Mar", 180_000],
  ["Apr", -60_000], ["May", 240_000], ["Jun", 90_000],
];

// Revenue across 12 markets with long names — for the rotated-label demo.
const COUNTRY_REVENUE: [string, number][] = [
  ["United States", 4_820_000], ["United Kingdom", 3_110_000], ["Germany", 2_740_000],
  ["Netherlands", 1_980_000], ["Australia", 1_760_000], ["Singapore", 1_540_000],
  ["United Arab Emirates", 1_320_000], ["South Korea", 1_180_000], ["Switzerland", 1_040_000],
  ["New Zealand", 920_000], ["Saudi Arabia", 860_000], ["Czech Republic", 740_000],
];

// Population pyramid — age bands, male (drawn left) vs female (drawn right).
const PYRAMID = {
  bands: ["0–9", "10–19", "20–29", "30–39", "40–49", "50–59", "60–69", "70+"],
  male: [2_100_000, 1_980_000, 2_050_000, 1_870_000, 1_620_000, 1_340_000, 980_000, 720_000],
  female: [2_010_000, 1_890_000, 1_990_000, 1_810_000, 1_580_000, 1_410_000, 1_120_000, 940_000],
};

// Requests/sec by tier across quarters — spans orders of magnitude for the log axis.
const LOG_SERIES = {
  categories: ["Q1", "Q2", "Q3", "Q4"],
  series: [
    { name: "Edge cache", data: [50_000, 62_000, 78_000, 95_000] },
    { name: "App tier", data: [5_000, 6_200, 7_400, 9_100] },
    { name: "Database", data: [500, 540, 640, 720] },
    { name: "Errors", data: [50, 42, 61, 38] },
  ],
};

// A/B/n conversion rate with a confidence interval per variant (error-bar).
const ERRORBAR = [
  { label: "Control (A)", value: 3.2, err: 0.45 },
  { label: "Variant B", value: 3.8, err: 0.52 },
  { label: "Variant C", value: 4.1, err: 0.61 },
  { label: "Variant D", value: 3.55, err: 0.4 },
];

// Conversion-rate % line on the secondary axis of the dual-axis demo (aligned to combo months).
const DUAL_PCT = [2.4, 2.7, 2.5, 3.1, 3.4, 3.8];

// 12-point micro-series for the sparkline / spark-column tiles.
const SPARK_LINE = [182, 196, 174, 224, 248, 271, 263, 289, 305, 298, 331, 352];
const SPARK_COL = [12, 15, 11, 18, 21, 19, 24, 27, 23, 29, 33, 31];
// Win / loss / tie outcomes per week (FusionCharts encodes these as "W"/"L"/"D").
const WINLOSS = ["W", "W", "L", "W", "D", "W", "L", "W", "W", "D", "L", "W", "W", "W"];

// Service uptime with SLA trend zones (trend-zones).
const UPTIME = { categories: ["Q1", "Q2", "Q3", "Q4"], data: [99.2, 99.6, 98.8, 99.7] };

/* -------------------------------------------------------------- chart config */

export interface ChartConfig {
  type: string;
  dataSource: Record<string, unknown>;
  /** Present only for time series — FusionChart turns these into a DataStore. */
  tsSchema?: unknown[];
  tsData?: unknown[][];
}

type Attrs = Record<string, unknown>;

const merge = (skin: Skin, extra: Attrs): Attrs => ({ ...skin, ...extra });
const str = (n: number) => String(n);

/** Build the FusionCharts `{ type, dataSource }` for a live chart, themed by mode. */
export function buildChart(slug: string, mode: ChartMode, seed = 0): ChartConfig | null {
  const meta = getChart(slug);
  if (!meta || meta.status !== "live") return null;

  const skin = chartSkin(mode);
  const type = meta.type;
  const s = seededSamples(seed);

  // Feature-variant demos reuse a base FusionCharts type but need their own data
  // and attributes; they're dispatched on `variant` before the type switch.
  // (Map demos also use `variant`, but with names handled inside the maps case.)
  switch (meta.variant) {
    /* negative columns — signed bars from a shared zero baseline */
    case "negative":
      return {
        type,
        dataSource: {
          chart: merge(skin, {
            xAxisName: "Month",
            yAxisName: "Net profit / loss",
            numberPrefix: "$",
            formatNumberScale: "1",
            setAdaptiveYMin: "0",
            showValues: "1",
            placeValuesInside: "0",
            valueFontBold: "1",
            plotToolText: "<b>$label</b><br/>$value",
          }),
          data: NET_PROFIT.map(([label, v]) => ({
            label,
            value: str(v),
            color: v >= 0 ? DATA_PALETTE[6] : DATA_PALETTE[4],
          })),
        },
      };

    /* data labels — values printed inside each column */
    case "labels":
      return {
        type,
        dataSource: {
          chart: merge(skin, {
            xAxisName: "Channel",
            yAxisName: "Revenue",
            numberPrefix: "$",
            formatNumberScale: "1",
            showValues: "1",
            placeValuesInside: "1",
            rotateValues: "0",
            valueFontColor: "#ffffff",
            valueFontBold: "1",
            valueFontSize: "12",
            plotToolText: "<b>$label</b><br/>$value",
          }),
          data: s.single.map((d) => ({ label: d.label, value: str(d.value) })),
        },
      };

    /* rotated labels — many long category names slanted to stay legible */
    case "rotated":
      return {
        type,
        dataSource: {
          chart: merge(skin, {
            xAxisName: "Country",
            yAxisName: "Revenue",
            numberPrefix: "$",
            formatNumberScale: "1",
            labelDisplay: "rotate",
            slantLabel: "1",
            rotateLabels: "1",
            labelStep: "1",
            showValues: "0",
            plotToolText: "<b>$label</b><br/>$value",
          }),
          data: COUNTRY_REVENUE.map(([label, v]) => ({ label, value: str(v) })),
        },
      };

    /* styled pie — gradient fills, exploded leading slice, smart leader-line labels */
    case "styled":
      return {
        type,
        dataSource: {
          chart: merge(skin, {
            numberPrefix: "$",
            showPercentInTooltip: "1",
            showPercentValues: "1",
            showLabels: "1",
            enableSmartLabels: "1",
            manageLabelOverflow: "1",
            enableSlicing: "1",
            startingAngle: "235",
            usePlotGradientColor: "1",
            plotGradientColor: "#ffffff",
            plotFillAngle: "120",
            plotFillAlpha: "98",
            slicingDistance: "14",
            showPlotBorder: "1",
            plotBorderColor: mode === "dark" ? "#14161d" : "#ffffff",
            plotBorderThickness: "1",
            smartLineThickness: "1",
            smartLineColor: skin.labelFontColor,
            smartLineAlpha: "60",
            labelDistance: "6",
            plotToolText: "<b>$label</b><br/>$value · $percentValue",
          }),
          data: s.single.map((d, i) => ({
            label: d.label,
            value: str(d.value),
            ...(i === 0 ? { isSliced: "1" } : {}),
          })),
        },
      };

    /* line with shaded SLA trend zones (trendlines sit beside the dataset) */
    case "trendzones":
      return {
        type,
        dataSource: {
          chart: merge(skin, {
            xAxisName: "Quarter",
            yAxisName: "Uptime",
            numberSuffix: "%",
            yAxisMinValue: "95",
            yAxisMaxValue: "100",
            lineThickness: "2.5",
            anchorRadius: "4",
            anchorBorderThickness: "2",
            plotToolText: "<b>$seriesName</b><br/>$label: $dataValue%",
          }),
          categories: [{ category: UPTIME.categories.map((label) => ({ label })) }],
          dataset: [{ seriesname: "Service uptime", data: UPTIME.data.map((v) => ({ value: str(v) })) }],
          trendlines: [
            {
              line: [
                { startValue: "99.9", endValue: "100", isTrendZone: "1", color: DATA_PALETTE[6], alpha: "12", displayValue: "SLA target", valueOnRight: "1" },
                { startValue: "99", endValue: "99.9", isTrendZone: "1", color: DATA_PALETTE[3], alpha: "10", displayValue: "At risk", valueOnRight: "1" },
              ],
            },
          ],
        },
      };

    /* population pyramid — male series negated so bars mirror left of zero */
    case "pyramid":
      return {
        type,
        dataSource: {
          chart: merge(skin, {
            xAxisName: "Age band",
            yAxisName: "Population",
            plotSpacePercent: "10",
            showValues: "0",
            formatNumberScale: "1",
            numberScaleUnit: "K,M",
            numberScaleValue: "1000,1000",
            plotToolText: "<b>$seriesName, $label</b><br/>$dataValue",
          }),
          categories: [{ category: PYRAMID.bands.map((label) => ({ label })) }],
          dataset: [
            {
              seriesname: "Male",
              color: DATA_PALETTE[2],
              data: PYRAMID.male.map((v, i) => ({
                value: str(-v),
                toolText: `<b>Male, ${PYRAMID.bands[i]}</b><br/>${v.toLocaleString()}`,
              })),
            },
            {
              seriesname: "Female",
              color: DATA_PALETTE[4],
              data: PYRAMID.female.map((v, i) => ({
                value: str(v),
                toolText: `<b>Female, ${PYRAMID.bands[i]}</b><br/>${v.toLocaleString()}`,
              })),
            },
          ],
        },
      };
  }

  switch (type) {
    /* single-series cartesian: column / bar / 3D / pareto */
    case "column2d":
    case "bar2d":
    case "column3d":
    case "bar3d":
    case "pareto2d":
      return {
        type,
        dataSource: {
          chart: merge(skin, {
            xAxisName: "Channel",
            yAxisName: "Revenue",
            numberPrefix: "$",
            ...(type === "pareto2d" ? { lineThickness: "2.5", showSecondaryLimits: "1" } : {}),
            // 3D: kill the lighting + canvas gradient so the plot sits flat on the dark card.
            ...(type === "column3d" || type === "bar3d"
              ? { use3DLighting: "0", canvasBgAlpha: "0", showCanvasBg: "0" }
              : {}),
          }),
          data: s.single.map((d) => ({ label: d.label, value: str(d.value) })),
        },
      };

    /* pie family: pie / donut / 3D / funnel / pyramid */
    case "pie2d":
    case "pie3d":
    case "doughnut2d":
    case "doughnut3d":
    case "funnel":
    case "pyramid": {
      const donut = type === "doughnut2d" || type === "doughnut3d";
      const funnelLike = type === "funnel" || type === "pyramid";
      return {
        type,
        dataSource: {
          chart: merge(skin, {
            numberPrefix: "$",
            showPercentInTooltip: "1",
            showPercentValues: "1",
            showLabels: "1",
            enableSmartLabels: "1",
            manageLabelOverflow: "1",
            enableSlicing: "1",
            plotFillAlpha: "95",
            // Let the slice auto-size to the panel; only set the donut hole.
            ...(donut ? { doughnutRadius: "52%" } : {}),
            ...(funnelLike ? { isHollow: "0", labelDistance: "8", is2D: "1" } : {}),
            // 3D pie/donut: flatten the lighting bevel so it isn't washed light on dark.
            ...(type === "pie3d" || type === "doughnut3d" ? { use3DLighting: "0" } : {}),
            plotToolText: "<b>$label</b><br/>$value · $percentValue",
          }),
          data: s.single.map((d) => ({ label: d.label, value: str(d.value) })),
        },
      };
    }

    /* multi-series: grouped/stacked column-bar-line-area, spline, step, radar */
    case "mscolumn2d":
    case "msbar2d":
    case "msline":
    case "msarea":
    case "msspline":
    case "mssplinearea":
    case "msstepline":
    case "stackedarea2d":
    case "radar": {
      const lineLike = type === "msline" || type === "msspline" || type === "msstepline";
      const areaLike = type === "msarea" || type === "mssplinearea" || type === "stackedarea2d";
      return {
        type,
        dataSource: {
          chart: merge(skin, {
            xAxisName: "Quarter",
            yAxisName: "Revenue",
            numberPrefix: "$",
            ...(lineLike ? { lineThickness: "2.5", anchorRadius: "4", anchorBorderThickness: "2" } : {}),
            ...(areaLike ? { plotFillAlpha: "40", lineThickness: "2" } : {}),
            ...(type === "radar" ? { radarFillAlpha: "12" } : {}),
          }),
          categories: [{ category: s.multi.categories.map((label) => ({ label })) }],
          dataset: s.multi.series.map((ser) => ({ seriesname: ser.name, data: ser.data.map((v) => ({ value: str(v) })) })),
        },
      };
    }

    /* marimekko — column width tracks each quarter's total, height the mix */
    case "marimekko":
      return {
        type,
        dataSource: {
          chart: merge(skin, {
            xAxisName: "Quarter",
            yAxisName: "Revenue share",
            numberPrefix: "$",
            showValues: "0",
            plotToolText: "<b>$seriesName</b> · $label<br/>$dataValue ($percentValue)",
          }),
          categories: [{ category: s.multi.categories.map((label) => ({ label })) }],
          dataset: s.multi.series.map((ser) => ({
            seriesname: ser.name,
            data: ser.data.map((v) => ({ value: str(v) })),
          })),
        },
      };

    /* stacked column / bar */
    case "stackedcolumn2d":
    case "stackedbar2d":
      return {
        type,
        dataSource: {
          chart: merge(skin, { xAxisName: "Quarter", yAxisName: "Revenue", numberPrefix: "$", showSum: "1" }),
          categories: [{ category: s.multi.categories.map((label) => ({ label })) }],
          dataset: s.multi.series.map((ser) => ({ seriesname: ser.name, data: ser.data.map((v) => ({ value: str(v) })) })),
        },
      };

    /* combination: columns + target line */
    case "mscombi2d":
      return {
        type,
        dataSource: {
          chart: merge(skin, { xAxisName: "Month", yAxisName: "Revenue", numberPrefix: "$" }),
          categories: [{ category: s.combo.categories.map((label) => ({ label })) }],
          dataset: [
            { seriesname: s.combo.bars.name, data: s.combo.bars.data.map((v) => ({ value: str(v) })) },
            { seriesname: s.combo.line.name, renderas: "line", lineThickness: "2.5", anchorRadius: "4", data: s.combo.line.data.map((v) => ({ value: str(v) })) },
          ],
        },
      };

    /* scatter — three colored series with large markers */
    case "scatter":
    case "zoomscatter": {
      const groups = ["Enterprise", "Mid-market", "SMB"];
      return {
        type,
        dataSource: {
          chart: merge(skin, {
            xAxisName: "Monthly spend ($K)",
            yAxisName: "Conversion (%)",
            xAxisMinValue: "0",
            yAxisMinValue: "0",
            plotToolText: "<b>$seriesName</b><br/>$$xDataValue K · $yDataValue%",
          }),
          dataset: groups.map((name, gi) => ({
            seriesname: name,
            anchorRadius: "7",
            anchorBorderThickness: "2",
            anchorBgColor: DATA_PALETTE[gi],
            anchorBorderColor: DATA_PALETTE[gi],
            // every 3rd point, offset per series so the clouds separate
            data: s.xy
              .filter((_, i) => i % 3 === gi)
              .map((p) => ({ x: str(p.x), y: str(Math.round((p.y + gi * 0.9) * 10) / 10) })),
          })),
        },
      };
    }

    /* bubble */
    /* bubble — one coloured series per channel (x = spend, y = ROI, z = reach) */
    case "bubble":
      return {
        type,
        dataSource: {
          chart: merge(skin, {
            xAxisName: "Spend ($K)",
            yAxisName: "ROI (x)",
            xAxisMinValue: "0",
            yAxisMinValue: "0",
            plotFillAlpha: "80",
            showLegend: "1",
            drawQuadrant: "0",
            plotToolText: "<b>$seriesName</b><br/>Spend $xDataValueK · ROI $yDataValuex · Reach $zDataValueK",
          }),
          dataset: s.bubble.map((b, idx) => ({
            seriesname: b.name,
            color: DATA_PALETTE[idx % DATA_PALETTE.length],
            data: [{ x: str(b.x), y: str(b.y), z: str(b.z) }],
          })),
        },
      };

    /* heatmap — strong low→high gradient so cells are clearly distinct */
    case "heatmap": {
      const data: Attrs[] = [];
      s.matrix.rows.forEach((row, r) =>
        s.matrix.columns.forEach((col, c) => data.push({ rowid: row, columnid: col, value: str(s.matrix.values[r][c]) })),
      );
      return {
        type,
        dataSource: {
          chart: merge(skin, {
            xAxisName: "Time block",
            yAxisName: "Weekday",
            showplotborder: "1",
            plotborderalpha: "20",
            plotbordercolor: mode === "dark" ? "#0b0c10" : "#ffffff",
            showvalues: "1",
            valueFontColor: "#ffffff",
            valueFontBold: "1",
            mapbypercent: "0",
            plottooltext: "<b>$rowLabel · $columnLabel</b><br/>$dataValue sessions",
          }),
          rows: { row: s.matrix.rows.map((label) => ({ id: label, label })) },
          columns: { column: s.matrix.columns.map((label) => ({ id: label, label })) },
          dataset: [{ data }],
          colorrange: {
            gradient: "1",
            minvalue: "0",
            code: "#1c2541",
            startlabel: "Low",
            endlabel: "High",
            color: [
              { code: "#3b5bd9", maxvalue: "35" },
              { code: "#28d9c5", maxvalue: "65" },
              { code: "#f5a623", maxvalue: "85" },
              { code: "#ff6b6b", maxvalue: "100" },
            ],
          },
        },
      };
    }

    /* sankey */
    case "sankey":
      return {
        type,
        dataSource: {
          chart: merge(skin, { orientation: "horizontal", nodelabelposition: "inside", linkalpha: "30", linkhoveralpha: "60", nodewidth: "12" }),
          nodes: s.flow.nodes.map((label, idx) => ({ label, color: DATA_PALETTE[idx % DATA_PALETTE.length] })),
          links: s.flow.links.map((l) => ({ from: l.from, to: l.to, value: str(l.value) })),
        },
      };

    /* treemap — nested rectangles sized by value (root/branch sums must be set) */
    case "treemap": {
      // Explicit per-branch colours (one hue per product), with each plan tinted
      // by its share of the branch. Reliable + dark-readable — unlike a heat
      // colorRange, which renders grey here and adds an out-of-place legend.
      const hex = (c: string) => c.replace("#", "");
      const branches = s.hierarchy.children.map((branch, bi) => {
        const sum = branch.children.reduce((acc, leaf) => acc + leaf.value, 0);
        const peak = Math.max(...branch.children.map((l) => l.value));
        const color = hex(DATA_PALETTE[bi % DATA_PALETTE.length]);
        return {
          label: branch.label,
          value: str(sum),
          fillcolor: color,
          data: branch.children.map((leaf) => ({
            label: leaf.label,
            value: str(leaf.value),
            fillcolor: color,
            alpha: str(Math.round(60 + 40 * (leaf.value / peak))),
          })),
        };
      });
      const total = branches.reduce((acc, b) => acc + Number(b.value), 0);
      return {
        type,
        dataSource: {
          chart: merge(skin, {
            algorithm: "squarified",
            showchildlabels: "1",
            showParent: "1",
            parentLabelLineHeight: "18",
            horizontalPadding: "1",
            verticalPadding: "1",
            plotborderthickness: "2",
            plotbordercolor: hex(mode === "dark" ? "#14161d" : "#ffffff"),
            labelFontColor: "ffffff",
            valueFontColor: "ffffff",
            labelFontSize: "13",
            labelGlow: "0",
            showLegend: "0",
            numberPrefix: "$",
            plottooltext: "<b>$label</b><br/>$value",
          }),
          data: [
            {
              label: s.hierarchy.label,
              value: str(total),
              fillcolor: hex(mode === "dark" ? "#1b1e27" : "#e9ecf3"),
              data: branches,
            },
          ],
        },
      };
    }

    /* angular gauge */
    case "angulargauge":
      return {
        type,
        dataSource: {
          chart: merge(skin, {
            lowerLimit: str(s.gauge.min),
            upperLimit: str(s.gauge.max),
            numberSuffix: "%",
            showValue: "1",
            valueBelowPivot: "1",
            // No fixed pixel radius — let the gauge auto-fill the panel.
            gaugeInnerRadius: "62%",
            majorTMNumber: "6",
            majorTMColor: skin.labelFontColor,
            majorTMAlpha: "40",
            tickValueDistance: "10",
            showGaugeBorder: "0",
            pivotRadius: "8",
            pivotFillColor: skin.valueFontColor,
          }),
          colorRange: {
            color: [
              { minValue: "0", maxValue: "60", code: DATA_PALETTE[7] },
              { minValue: "60", maxValue: "85", code: DATA_PALETTE[3] },
              { minValue: "85", maxValue: "100", code: DATA_PALETTE[1] },
            ],
          },
          dials: { dial: [{ value: str(s.gauge.value), bgColor: skin.valueFontColor, baseWidth: "8", radius: "82%" }] },
        },
      };

    /* maps — world (continents) / usa (states), three variants */
    case "maps/world":
    case "maps/usa": {
      const base = type === "maps/world" ? WORLD : USA;
      const isWorld = type === "maps/world";
      const variant = meta.variant ?? "revenue";
      const factor = variant === "users" ? 1.3 : 1;
      const data = base.map(([id, v]) => ({ id, value: str(Math.round(v * factor)) }));
      const max = Math.max(...data.map((d) => Number(d.value)));

      const colorrange =
        variant === "bands"
          ? {
              gradient: "0",
              color: [
                { minvalue: "0", maxvalue: "300", code: DATA_PALETTE[1], displayValue: "Tier 3" },
                { minvalue: "300", maxvalue: "600", code: DATA_PALETTE[3], displayValue: "Tier 2" },
                { minvalue: "600", maxvalue: str(max + 1), code: DATA_PALETTE[0], displayValue: "Tier 1" },
              ],
            }
          : {
              gradient: "1",
              minvalue: "0",
              code: variant === "users" ? DATA_PALETTE[2] : mode === "dark" ? "#2a2546" : "#ece9fb",
              startlabel: "Low",
              endlabel: "High",
              color: [{ maxvalue: str(max), code: variant === "users" ? DATA_PALETTE[7] : DATA_PALETTE[0] }],
            };

      return {
        type,
        dataSource: {
          chart: merge(skin, {
            showLabels: isWorld ? "1" : "0",
            nullEntityColor: mode === "dark" ? "#222634" : "#e9edf5",
            nullEntityAlpha: "70",
            entityFillHoverColor: DATA_PALETTE[0],
            entityFillHoverAlpha: "85",
            borderColor: mode === "dark" ? "#0b0c10" : "#ffffff",
            borderThickness: "0.5",
            showLegend: "1",
            legendPosition: "bottom",
            numberPrefix: variant === "revenue" ? "$" : "",
            numberSuffix: variant === "bands" ? "" : "K",
            entityToolText: "<b>$lName</b><br/>$value",
          }),
          colorrange,
          data,
        },
      };
    }

    /* candlestick — OHLC */
    case "candlestick":
      return {
        type,
        dataSource: {
          chart: merge(skin, {
            xAxisName: "Session",
            yAxisName: "Price",
            numberPrefix: "$",
            bearBorderColor: DATA_PALETTE[4],
            bearFillColor: DATA_PALETTE[4],
            bullBorderColor: DATA_PALETTE[6],
            bullFillColor: DATA_PALETTE[6],
            plottooltext: "O $open · H $high · L $low · C $close",
          }),
          categories: [{ category: OHLC.map((_, i) => ({ label: `S${i + 1}`, x: str(i + 1) })) }],
          dataset: [
            {
              data: OHLC.map((d, i) => ({
                x: str(i + 1),
                open: str(d.o),
                high: str(d.h),
                low: str(d.l),
                close: str(d.c),
              })),
            },
          ],
        },
      };

    /* zoom line — dense series with drag-to-zoom */
    case "zoomline":
      return {
        type,
        dataSource: {
          chart: merge(skin, { xAxisName: "Month", yAxisName: "Sessions", numberSuffix: "K", lineThickness: "2" }),
          categories: [{ category: ZOOM_MONTHS.map((label) => ({ label })) }],
          dataset: [
            { seriesname: "Organic", data: ZOOM_A.map((v) => ({ value: str(v) })) },
            { seriesname: "Paid", data: ZOOM_B.map((v) => ({ value: str(v) })) },
          ],
        },
      };

    /* waterfall — additive bridge to a total */
    case "waterfall2d":
      return {
        type,
        dataSource: {
          chart: merge(skin, {
            yAxisName: "USD",
            numberPrefix: "$",
            showValues: "1",
            connectorColor: skin.labelFontColor,
            connectorAlpha: "40",
            plotFillAlpha: "90",
          }),
          data: WATERFALL.map((w) =>
            w.sum
              ? { label: w.label, issum: "1", color: DATA_PALETTE[0] }
              : { label: w.label, value: str(w.value), color: w.value >= 0 ? DATA_PALETTE[6] : DATA_PALETTE[7] },
          ),
        },
      };

    /* gantt — processes + tasks on a two-level (quarter → month) date timeline */
    case "gantt": {
      // FusionCharts' gantt header/process panes don't inherit the chart bg, so
      // theme them explicitly or they render light on the dark card.
      const headerBg = mode === "dark" ? "#1b1e27" : "#f1f3f8";
      const headerFg = mode === "dark" ? "#e8ebf2" : "#14161d";
      const gridLine = mode === "dark" ? "#2a2f3c" : "#e2e6ee";
      const months = [
        { start: "01/01/2026", end: "01/31/2026", label: "Jan" },
        { start: "02/01/2026", end: "02/28/2026", label: "Feb" },
        { start: "03/01/2026", end: "03/31/2026", label: "Mar" },
        { start: "04/01/2026", end: "04/30/2026", label: "Apr" },
        { start: "05/01/2026", end: "05/31/2026", label: "May" },
        { start: "06/01/2026", end: "06/30/2026", label: "Jun" },
      ];
      return {
        type,
        dataSource: {
          chart: merge(skin, {
            dateFormat: "mm/dd/yyyy",
            ganttPaneDuration: "6",
            ganttPaneDurationUnit: "m",
            ganttWidthPercent: "78",
            // The date-header band background is a CHART attr (categoryBgColor),
            // not a categories-object one — that's the key to theming the header.
            categoryBgColor: headerBg,
            gridColor: gridLine,
            gridResizeBarColor: gridLine,
            gridResizeBarThickness: "1",
            altHGridColor: mode === "dark" ? "#ffffff" : "#0b0c10",
            altHGridAlpha: "4",
            canvasBorderAlpha: "0",
            showTaskName: "0",
            taskBarRoundRadius: "3",
          }),
          // Two header rows: quarters (broad) over months (fine) for a clear grid.
          // Colour both the level wrapper AND each item — the gantt only honours
          // per-item cosmetics for the date band, so set them on every category.
          categories: [
            {
              bgcolor: headerBg,
              fontcolor: headerFg,
              fontsize: "12",
              isbold: "1",
              align: "center",
              category: [
                { start: "01/01/2026", end: "03/31/2026", label: "Q1 2026", bgColor: headerBg, fontColor: headerFg },
                { start: "04/01/2026", end: "06/30/2026", label: "Q2 2026", bgColor: headerBg, fontColor: headerFg },
              ],
            },
            {
              bgcolor: headerBg,
              fontcolor: skin.labelFontColor,
              fontsize: "11",
              align: "center",
              category: months.map((m) => ({ ...m, bgColor: headerBg, fontColor: skin.labelFontColor })),
            },
          ],
          processes: {
            headertext: "Workstream",
            headerbgcolor: headerBg,
            headerfontcolor: headerFg,
            headerfontsize: "12",
            headervalign: "middle",
            headeralign: "left",
            bgcolor: headerBg,
            fontcolor: skin.valueFontColor,
            fontsize: "12",
            align: "left",
            process: [
              { label: "Design", id: "1", bgColor: headerBg, fontColor: skin.valueFontColor },
              { label: "Build", id: "2", bgColor: headerBg, fontColor: skin.valueFontColor },
              { label: "QA", id: "3", bgColor: headerBg, fontColor: skin.valueFontColor },
              { label: "Launch", id: "4", bgColor: headerBg, fontColor: skin.valueFontColor },
            ],
          },
          tasks: {
            task: [
              { processid: "1", label: "Wireframes", start: "01/06/2026", end: "02/06/2026", id: "t1", color: DATA_PALETTE[0] },
              { processid: "2", label: "Implementation", start: "02/02/2026", end: "04/20/2026", id: "t2", color: DATA_PALETTE[2] },
              { processid: "3", label: "Test & fix", start: "04/06/2026", end: "05/22/2026", id: "t3", color: DATA_PALETTE[3] },
              { processid: "4", label: "GA release", start: "05/25/2026", end: "06/19/2026", id: "t4", color: DATA_PALETTE[6] },
            ],
          },
        },
      };
    }

    /* time series — DataStore is created by FusionChart from tsSchema/tsData */
    case "timeseries":
      return {
        type,
        tsSchema: TS_SCHEMA,
        tsData: TS_DATA,
        dataSource: {
          chart: { theme: mode === "dark" ? "candy" : "fusion" },
          caption: { text: "" },
          yaxis: [{ plot: { value: "Active users", type: "line" }, title: "Active users" }],
        },
      };

    /* horizontal linear gauge — single KPI on a banded track */
    case "hlineargauge":
      return {
        type,
        dataSource: {
          chart: merge(skin, {
            lowerLimit: str(s.gauge.min),
            upperLimit: str(s.gauge.max),
            numberSuffix: "%",
            valueFontBold: "1",
            pointerOnLatestValue: "1",
            gaugeRoundRadius: "5",
            ticksBelowGauge: "1",
            majorTMNumber: "5",
            minorTMNumber: "0",
            majorTMColor: skin.labelFontColor,
            chartTopMargin: "16",
            chartBottomMargin: "16",
            showGaugeBorder: "0",
          }),
          colorRange: {
            color: [
              { minValue: "0", maxValue: "60", code: DATA_PALETTE[7] },
              { minValue: "60", maxValue: "85", code: DATA_PALETTE[3] },
              { minValue: "85", maxValue: "100", code: DATA_PALETTE[1] },
            ],
          },
          pointers: { pointer: [{ value: str(s.gauge.value) }] },
        },
      };

    /* thermometer — single value within a range */
    case "thermometer":
      return {
        type,
        dataSource: {
          chart: merge(skin, {
            lowerLimit: str(s.gauge.min),
            upperLimit: str(s.gauge.max),
            numberSuffix: "%",
            thmFillColor: DATA_PALETTE[0],
            showGaugeBorder: "0",
            valueFontBold: "1",
            showHoverEffect: "1",
          }),
          value: str(s.gauge.value),
        },
      };

    /* box & whisker — distribution per cohort */
    case "boxandwhisker2d": {
      const boxes = [
        { name: "Q1", v: [42, 55, 63, 71, 88] },
        { name: "Q2", v: [48, 60, 68, 78, 95] },
        { name: "Q3", v: [51, 64, 72, 83, 99] },
        { name: "Q4", v: [55, 69, 79, 90, 110] },
      ];
      return {
        type,
        dataSource: {
          chart: merge(skin, { xAxisName: "Quarter", yAxisName: "Deal size ($K)", numberSuffix: "K" }),
          categories: [{ category: boxes.map((b) => ({ label: b.name })) }],
          dataset: [{ seriesName: "Deals", data: boxes.map((b) => ({ value: b.v.join(",") })) }],
        },
      };
    }

    /* dual-axis combination — revenue columns (primary $) + conversion line (secondary %) */
    case "mscombidy2d":
      return {
        type,
        dataSource: {
          chart: merge(skin, {
            xAxisName: "Month",
            pYAxisName: "Revenue",
            numberPrefix: "$",
            sYAxisName: "Conversion rate",
            sNumberSuffix: "%",
            sYAxisMinValue: "0",
            sYAxisMaxValue: "5",
            setAdaptiveSYMin: "0",
            plotToolText: "<b>$seriesName</b><br/>$label: $dataValue",
          }),
          categories: [{ category: s.combo.categories.map((label) => ({ label })) }],
          dataset: [
            { seriesname: s.combo.bars.name, renderas: "column", data: s.combo.bars.data.map((v) => ({ value: str(v) })) },
            {
              seriesname: "Conversion %",
              parentYAxis: "S",
              renderas: "line",
              lineThickness: "2.5",
              anchorRadius: "4",
              anchorBorderThickness: "2",
              data: DUAL_PCT.map((v) => ({ value: str(v) })),
            },
          ],
        },
      };

    /* stacked + grouped column — region clusters, each bar stacked New vs Expansion */
    case "msstackedcolumn2d":
      return {
        type,
        dataSource: {
          chart: merge(skin, {
            xAxisName: "Quarter",
            yAxisName: "Revenue",
            numberPrefix: "$",
            showSum: "1",
            plotToolText: "<b>$seriesName</b><br/>$label: $dataValue",
          }),
          categories: [{ category: s.multi.categories.map((label) => ({ label })) }],
          dataset: s.multi.series.map((ser) => {
            const nw = ser.data.map((v) => Math.round(v * 0.6));
            return {
              dataset: [
                { seriesname: `${ser.name} · New`, data: nw.map((v) => ({ value: str(v) })) },
                { seriesname: `${ser.name} · Expansion`, data: ser.data.map((v, i) => ({ value: str(v - nw[i]) })) },
              ],
            };
          }),
        },
      };

    /* log-axis multi-series line — series spanning orders of magnitude */
    case "logmsline":
      return {
        type,
        dataSource: {
          chart: merge(skin, {
            xAxisName: "Quarter",
            yAxisName: "Requests / sec (log)",
            logBase: "10",
            adjustLogDiv: "1",
            formatNumberScale: "1",
            lineThickness: "2.5",
            anchorRadius: "4",
            anchorBorderThickness: "2",
            plotToolText: "<b>$seriesName</b><br/>$label: $dataValue",
          }),
          categories: [{ category: LOG_SERIES.categories.map((label) => ({ label })) }],
          dataset: LOG_SERIES.series.map((ser) => ({ seriesname: ser.name, data: ser.data.map((v) => ({ value: str(v) })) })),
        },
      };

    /* error bar — point estimate + confidence-interval whisker per category */
    case "errorbar2d":
      return {
        type,
        dataSource: {
          chart: merge(skin, {
            xAxisName: "Variant",
            yAxisName: "Conversion rate",
            numberSuffix: "%",
            errorBarColor: skin.labelFontColor,
            errorBarThickness: "2",
            errorBarWidth: "8",
            halfErrorBar: "0",
            showValues: "1",
            plotToolText: "<b>$label</b><br/>Conversion: $dataValue%",
          }),
          categories: [{ category: ERRORBAR.map((d) => ({ label: d.label })) }],
          dataset: [{ seriesname: "Conversion", data: ERRORBAR.map((d) => ({ value: str(d.value), errorValue: str(d.err) })) }],
        },
      };

    /* horizontal bullet graph — measure vs target over qualitative bands */
    case "hbullet":
      return {
        type,
        dataSource: {
          chart: merge(skin, {
            lowerLimit: str(s.gauge.min),
            upperLimit: str(s.gauge.max),
            numberSuffix: "%",
            showValue: "1",
            valueFontBold: "1",
            targetColor: DATA_PALETTE[7],
            targetThickness: "3",
            plotFillColor: DATA_PALETTE[0],
            plotFillPercent: "55",
            showGaugeBorder: "0",
            chartTopMargin: "12",
            chartBottomMargin: "12",
            plotTooltext: "SLA attainment: <b>$value%</b> vs target 90%",
          }),
          colorRange: {
            color: [
              { minValue: "0", maxValue: "60", code: DATA_PALETTE[7] },
              { minValue: "60", maxValue: "85", code: DATA_PALETTE[3] },
              { minValue: "85", maxValue: "100", code: DATA_PALETTE[1] },
            ],
          },
          value: str(s.gauge.value),
          target: "90",
        },
      };

    /* sparkline — axis-less micro line with open/close/high/low anchors */
    case "sparkline":
      return {
        type,
        dataSource: {
          chart: merge(skin, {
            numberPrefix: "$",
            numberSuffix: "K",
            setAdaptiveYMin: "1",
            showOpenValue: "1",
            showCloseValue: "1",
            showHighLowValue: "1",
            highColor: DATA_PALETTE[6],
            lowColor: DATA_PALETTE[4],
            openColor: skin.labelFontColor,
            closeColor: DATA_PALETTE[0],
            lineColor: DATA_PALETTE[0],
            lineThickness: "2",
            anchorRadius: "2",
            periodLength: "4",
            periodColor: mode === "dark" ? "#1c2541" : "#eef1f7",
            periodAlpha: "12",
          }),
          dataset: [{ data: SPARK_LINE.map((v) => ({ value: str(v) })) }],
        },
      };

    /* spark column — axis-less micro columns with high/low highlighting */
    case "sparkcolumn":
      return {
        type,
        dataSource: {
          chart: merge(skin, {
            numberSuffix: "K",
            setAdaptiveYMin: "1",
            showHighLowValue: "1",
            plotFillColor: DATA_PALETTE[0],
            plotFillAlpha: "85",
            highColor: DATA_PALETTE[6],
            lowColor: DATA_PALETTE[4],
            periodLength: "4",
            periodColor: mode === "dark" ? "#1c2541" : "#eef1f7",
            periodAlpha: "12",
          }),
          dataset: [{ data: SPARK_COL.map((v) => ({ value: str(v) })) }],
        },
      };

    /* win/loss — axis-less ternary ticks (values are the strings W / L / D) */
    case "sparkwinloss":
      return {
        type,
        dataSource: {
          chart: merge(skin, {
            winColor: DATA_PALETTE[6],
            lossColor: DATA_PALETTE[4],
            drawColor: DATA_PALETTE[3],
            scoreLessColor: mode === "dark" ? "#5b647a" : "#c7cdd9",
            plotFillAlpha: "90",
            showValue: "0",
          }),
          dataset: [{ data: WINLOSS.map((o) => ({ value: o })) }],
        },
      };

    default:
      return null;
  }
}

/* -------------------------------------------------------------- data summary */

export interface DataTable {
  caption: string;
  head: string[];
  rows: string[][];
}

// Auto-scaled currency, mirroring the charts' formatNumberScale (K / M).
const money = (n: number): string => {
  const sign = n < 0 ? "-" : "";
  const a = Math.abs(n);
  if (a >= 1_000_000) return `${sign}$${(a / 1_000_000).toFixed(2).replace(/\.?0+$/, "")}M`;
  if (a >= 1_000) return `${sign}$${Math.round(a / 1_000)}K`;
  return `${sign}$${a}`;
};

/** Plain-text table behind a chart, powering the accessible `<details>` summary. */
export function dataSummary(slug: string, seed = 0): DataTable | null {
  const meta = getChart(slug);
  if (!meta || meta.status !== "live") return null;
  const s = seededSamples(seed);

  // Variant demos that diverge from their base type's data get their own summary.
  switch (meta.variant) {
    case "negative":
      return { caption: "Monthly net profit / loss.", head: ["Month", "Net profit / loss"], rows: NET_PROFIT.map(([m, v]) => [m, money(v)]) };
    case "rotated":
      return { caption: "Revenue by country (12 markets).", head: ["Country", "Revenue"], rows: COUNTRY_REVENUE.map(([c, v]) => [c, money(v)]) };
    case "pyramid":
      return {
        caption: "Population by age band and gender (absolute counts).",
        head: ["Age band", "Male", "Female"],
        rows: PYRAMID.bands.map((b, i) => [b, PYRAMID.male[i].toLocaleString(), PYRAMID.female[i].toLocaleString()]),
      };
    case "trendzones":
      return {
        caption: "Service uptime per quarter against the SLA band.",
        head: ["Quarter", "Uptime", "SLA band"],
        rows: UPTIME.categories.map((q, i) => {
          const v = UPTIME.data[i];
          return [q, `${v}%`, v >= 99.9 ? "On target" : v >= 99 ? "At risk" : "Below"];
        }),
      };
  }

  switch (meta.type) {
    case "column2d":
    case "bar2d":
    case "column3d":
    case "bar3d":
    case "pareto2d":
      return { caption: "Revenue by acquisition channel.", head: ["Channel", "Revenue"], rows: s.single.map((d) => [d.label, money(d.value)]) };

    case "pie2d":
    case "pie3d":
    case "doughnut2d":
    case "doughnut3d":
    case "funnel":
    case "pyramid": {
      const total = s.single.reduce((sum, d) => sum + d.value, 0);
      return {
        caption: "Share of revenue by channel.",
        head: ["Channel", "Revenue", "Share"],
        rows: s.single.map((d) => [d.label, money(d.value), `${((d.value / total) * 100).toFixed(1)}%`]),
      };
    }

    case "mscolumn2d":
    case "msbar2d":
    case "msline":
    case "msarea":
    case "msspline":
    case "mssplinearea":
    case "msstepline":
    case "stackedarea2d":
    case "radar":
    case "marimekko":
    case "stackedcolumn2d":
    case "stackedbar2d":
      return {
        caption: "Revenue by region across quarters.",
        head: ["Quarter", ...s.multi.series.map((ser) => ser.name)],
        rows: s.multi.categories.map((q, idx) => [q, ...s.multi.series.map((ser) => money(ser.data[idx]))]),
      };

    case "mscombi2d":
      return {
        caption: "Monthly revenue against target.",
        head: ["Month", s.combo.bars.name, s.combo.line.name],
        rows: s.combo.categories.map((m, idx) => [m, money(s.combo.bars.data[idx]), money(s.combo.line.data[idx])]),
      };

    case "scatter":
    case "zoomscatter":
      return { caption: "Monthly spend versus conversion rate.", head: ["Spend ($K)", "Conversion (%)"], rows: s.xy.map((p) => [String(p.x), p.y.toFixed(1)]) };

    case "bubble":
      return {
        caption: "Channel spend, ROI and reach.",
        head: ["Channel", "Spend ($K)", "ROI (x)", "Reach (K)"],
        rows: s.bubble.map((b) => [b.name, String(b.x), b.y.toFixed(1), String(b.z)]),
      };

    case "heatmap":
      return {
        caption: "Sessions by weekday and time block.",
        head: ["Weekday", ...s.matrix.columns],
        rows: s.matrix.rows.map((row, r) => [row, ...s.matrix.values[r].map((v) => String(v))]),
      };

    case "sankey":
      return { caption: "Acquisition flow between stages.", head: ["From", "To", "Users"], rows: s.flow.links.map((l) => [l.from, l.to, l.value.toLocaleString()]) };

    case "treemap": {
      const rows: string[][] = [];
      s.hierarchy.children.forEach((branch) => branch.children.forEach((leaf) => rows.push([branch.label, leaf.label, money(leaf.value)])));
      return { caption: "Revenue by product and plan.", head: ["Product", "Plan", "Revenue"], rows };
    }

    case "angulargauge":
      return { caption: "Single KPI against its range.", head: ["Metric", "Value", "Range"], rows: [[s.gauge.label, `${s.gauge.value}%`, `${s.gauge.min}–${s.gauge.max}%`]] };

    case "maps/world":
    case "maps/usa": {
      const base = meta.type === "maps/world" ? WORLD : USA;
      const factor = meta.variant === "users" ? 1.3 : 1;
      return {
        caption: meta.type === "maps/world" ? "Value by world region." : "Value by US state.",
        head: [meta.type === "maps/world" ? "Region" : "State", "Value"],
        rows: base.map(([id, v]) => [id, `${Math.round(v * factor)}K`]),
      };
    }

    case "candlestick":
      return {
        caption: "Open / high / low / close per session.",
        head: ["Session", "Open", "High", "Low", "Close"],
        rows: OHLC.map((d, i) => [`S${i + 1}`, `$${d.o}`, `$${d.h}`, `$${d.l}`, `$${d.c}`]),
      };

    case "zoomline":
      return {
        caption: "Sessions by month (organic vs paid).",
        head: ["Month", "Organic", "Paid"],
        rows: ZOOM_MONTHS.map((m, i) => [m, `${ZOOM_A[i]}K`, `${ZOOM_B[i]}K`]),
      };

    case "waterfall2d":
      return {
        caption: "Additive bridge from revenue to profit.",
        head: ["Step", "Amount"],
        rows: WATERFALL.map((w) => [w.label, w.sum ? "= total" : money(w.value)]),
      };

    case "gantt":
      return {
        caption: "Tasks by workstream.",
        head: ["Workstream", "Task", "Start", "End"],
        rows: [
          ["Design", "Wireframes", "06 Jan", "06 Feb"],
          ["Build", "Implementation", "02 Feb", "20 Apr"],
          ["QA", "Test & fix", "06 Apr", "22 May"],
          ["Launch", "GA release", "25 May", "19 Jun"],
        ],
      };

    case "timeseries":
      return {
        caption: "Active users over time (first rows of 120).",
        head: ["Date", "Active users"],
        rows: TS_DATA.slice(0, 8).map(([date, v]) => [date, String(v)]),
      };

    case "hlineargauge":
    case "thermometer":
      return { caption: "Single KPI against its range.", head: ["Metric", "Value", "Range"], rows: [[s.gauge.label, `${s.gauge.value}%`, `${s.gauge.min}–${s.gauge.max}%`]] };

    case "boxandwhisker2d":
      return {
        caption: "Deal-size distribution per quarter (min · Q1 · median · Q3 · max).",
        head: ["Quarter", "Min", "Q1", "Median", "Q3", "Max"],
        rows: [
          ["Q1", "$42K", "$55K", "$63K", "$71K", "$88K"],
          ["Q2", "$48K", "$60K", "$68K", "$78K", "$95K"],
          ["Q3", "$51K", "$64K", "$72K", "$83K", "$99K"],
          ["Q4", "$55K", "$69K", "$79K", "$90K", "$110K"],
        ],
      };

    case "mscombidy2d":
      return {
        caption: "Monthly revenue against conversion rate.",
        head: ["Month", s.combo.bars.name, "Conversion %"],
        rows: s.combo.categories.map((m, i) => [m, money(s.combo.bars.data[i]), `${DUAL_PCT[i]}%`]),
      };

    case "msstackedcolumn2d":
      return {
        caption: "Revenue by region and motion across quarters.",
        head: ["Quarter", ...s.multi.series.flatMap((ser) => [`${ser.name} New`, `${ser.name} Exp.`])],
        rows: s.multi.categories.map((q, qi) => [
          q,
          ...s.multi.series.flatMap((ser) => {
            const nw = Math.round(ser.data[qi] * 0.6);
            return [money(nw), money(ser.data[qi] - nw)];
          }),
        ]),
      };

    case "logmsline":
      return {
        caption: "Requests per second by tier across quarters (log scale).",
        head: ["Quarter", ...LOG_SERIES.series.map((ser) => ser.name)],
        rows: LOG_SERIES.categories.map((q, i) => [q, ...LOG_SERIES.series.map((ser) => ser.data[i].toLocaleString())]),
      };

    case "errorbar2d":
      return {
        caption: "A/B/n conversion rate with confidence interval per variant.",
        head: ["Variant", "Conversion", "± CI"],
        rows: ERRORBAR.map((d) => [d.label, `${d.value}%`, `±${d.err}`]),
      };

    case "hbullet":
      return {
        caption: "KPI measure against target.",
        head: ["Metric", "Value", "Target", "Range"],
        rows: [[s.gauge.label, `${s.gauge.value}%`, "90%", `${s.gauge.min}–${s.gauge.max}%`]],
      };

    case "sparkline":
      return { caption: "Monthly revenue trend (12 points).", head: ["Month", "Revenue"], rows: SPARK_LINE.map((v, i) => [`M${i + 1}`, `$${v}K`]) };

    case "sparkcolumn":
      return { caption: "Weekly signups (12 points).", head: ["Week", "Signups"], rows: SPARK_COL.map((v, i) => [`W${i + 1}`, `${v}K`]) };

    case "sparkwinloss":
      return {
        caption: "Weekly target outcome (met / missed / tied).",
        head: ["Week", "Outcome"],
        rows: WINLOSS.map((o, i) => [`W${i + 1}`, o === "W" ? "Met" : o === "L" ? "Missed" : "Tied"]),
      };

    default:
      return null;
  }
}
