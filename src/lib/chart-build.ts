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
    { label: "Direct", value: 4280 },
    { label: "Partner", value: 3120 },
    { label: "Marketplace", value: 2460 },
    { label: "Reseller", value: 1740 },
    { label: "OEM", value: 980 },
  ],
  /** categories + named series — multi-series & stacked. */
  multi: {
    categories: ["Q1", "Q2", "Q3", "Q4"],
    series: [
      { name: "Americas", data: [620, 712, 804, 905] },
      { name: "EMEA", data: [430, 498, 540, 612] },
      { name: "APAC", data: [248, 286, 352, 430] },
    ],
  },
  /** columns + an overlaid target line. mscombi2d. */
  combo: {
    categories: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
    bars: { name: "Revenue", data: [182, 196, 174, 224, 248, 271] },
    line: { name: "Target", data: [180, 190, 200, 210, 230, 250] },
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
      { label: "Analytics", children: [{ label: "Pro", value: 1820 }, { label: "Team", value: 1240 }, { label: "Free", value: 360 }] },
      { label: "Dashboards", children: [{ label: "Pro", value: 1460 }, { label: "Team", value: 980 }] },
      { label: "Embed", children: [{ label: "Enterprise", value: 2100 }, { label: "Team", value: 720 }] },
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
  { label: "Revenue", value: 1000 },
  { label: "COGS", value: -400 },
  { label: "OpEx", value: -250 },
  { label: "Tax", value: -90 },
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
            numberSuffix: "K",
            ...(type === "pareto2d" ? { lineThickness: "2.5", showSecondaryLimits: "1" } : {}),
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
            numberSuffix: "K",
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
            plotToolText: "<b>$label</b><br/>$$dataValue ($percentValue)",
          }),
          data: s.single.map((d) => ({ label: d.label, value: str(d.value) })),
        },
      };
    }

    /* multi-series: grouped/stacked column-bar-line-area, spline, step, radar, marimekko */
    case "mscolumn2d":
    case "msbar2d":
    case "msline":
    case "msarea":
    case "msspline":
    case "mssplinearea":
    case "msstepline":
    case "stackedarea2d":
    case "radar":
    case "marimekko": {
      const lineLike = type === "msline" || type === "msspline" || type === "msstepline";
      const areaLike = type === "msarea" || type === "mssplinearea" || type === "stackedarea2d";
      return {
        type,
        dataSource: {
          chart: merge(skin, {
            xAxisName: "Quarter",
            yAxisName: "Revenue",
            numberPrefix: "$",
            numberSuffix: "K",
            ...(lineLike ? { lineThickness: "2.5", anchorRadius: "4", anchorBorderThickness: "2" } : {}),
            ...(areaLike ? { plotFillAlpha: "40", lineThickness: "2" } : {}),
            ...(type === "radar" ? { radarFillAlpha: "12" } : {}),
          }),
          categories: [{ category: s.multi.categories.map((label) => ({ label })) }],
          dataset: s.multi.series.map((ser) => ({ seriesname: ser.name, data: ser.data.map((v) => ({ value: str(v) })) })),
        },
      };
    }

    /* stacked column / bar */
    case "stackedcolumn2d":
    case "stackedbar2d":
      return {
        type,
        dataSource: {
          chart: merge(skin, { xAxisName: "Quarter", yAxisName: "Revenue", numberPrefix: "$", numberSuffix: "K", showSum: "1" }),
          categories: [{ category: s.multi.categories.map((label) => ({ label })) }],
          dataset: s.multi.series.map((ser) => ({ seriesname: ser.name, data: ser.data.map((v) => ({ value: str(v) })) })),
        },
      };

    /* combination: columns + target line */
    case "mscombi2d":
      return {
        type,
        dataSource: {
          chart: merge(skin, { xAxisName: "Month", yAxisName: "Revenue", numberPrefix: "$", numberSuffix: "K" }),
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
    case "bubble":
      return {
        type,
        dataSource: {
          chart: merge(skin, { xAxisName: "Spend ($K)", yAxisName: "ROI (x)", xAxisMinValue: "0", yAxisMinValue: "0", plotFillAlpha: "55" }),
          dataset: [{ seriesname: "Channels", data: s.bubble.map((b) => ({ x: str(b.x), y: str(b.y), z: str(b.z), name: b.name })) }],
        },
      };

    /* heatmap */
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
            plotborderalpha: "10",
            plotbordercolor: mode === "dark" ? "#0b0c10" : "#ffffff",
            mapbypercent: "0",
            plottooltext: "<b>$rowLabel · $columnLabel</b><br/>$dataValue sessions",
          }),
          rows: { row: s.matrix.rows.map((label) => ({ id: label, label })) },
          columns: { column: s.matrix.columns.map((label) => ({ id: label, label })) },
          dataset: [{ data }],
          colorrange: { gradient: "1", minvalue: "0", code: DATA_PALETTE[2], startlabel: "Low", endlabel: "High", color: [{ code: DATA_PALETTE[0], maxvalue: "100" }] },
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
      const branches = s.hierarchy.children.map((branch) => {
        const sum = branch.children.reduce((acc, leaf) => acc + leaf.value, 0);
        return {
          label: branch.label,
          value: str(sum),
          data: branch.children.map((leaf) => ({ label: leaf.label, value: str(leaf.value) })),
        };
      });
      const total = branches.reduce((acc, b) => acc + Number(b.value), 0);
      const maxLeaf = Math.max(...s.hierarchy.children.flatMap((b) => b.children.map((l) => l.value)));
      return {
        type,
        dataSource: {
          chart: merge(skin, {
            algorithm: "squarified",
            showchildlabels: "1",
            showParent: "1",
            parentLabelLineHeight: "16",
            horizontalPadding: "1",
            verticalPadding: "1",
            plotborderthickness: "1",
            plotbordercolor: mode === "dark" ? "0b0c10" : "ffffff",
            labelFontColor: "ffffff",
            labelGlow: "0",
            numberPrefix: "$",
            numberSuffix: "K",
            plottooltext: "<b>$label</b><br/>$$value K",
          }),
          colorrange: {
            mapbypercent: "0",
            gradient: "1",
            minvalue: "0",
            code: DATA_PALETTE[2],
            startlabel: "Low",
            endlabel: "High",
            color: [{ code: DATA_PALETTE[0], maxvalue: str(maxLeaf) }],
          },
          data: [{ label: s.hierarchy.label, value: str(total), data: branches }],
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
            gaugeOuterRadius: "115",
            gaugeInnerRadius: "78",
            majorTMNumber: "6",
            majorTMColor: skin.labelFontColor,
            majorTMAlpha: "40",
            tickValueDistance: "8",
            showGaugeBorder: "0",
            pivotRadius: "6",
            pivotFillColor: skin.valueFontColor,
          }),
          colorRange: {
            color: [
              { minValue: "0", maxValue: "60", code: DATA_PALETTE[7] },
              { minValue: "60", maxValue: "85", code: DATA_PALETTE[3] },
              { minValue: "85", maxValue: "100", code: DATA_PALETTE[1] },
            ],
          },
          dials: { dial: [{ value: str(s.gauge.value), bgColor: skin.valueFontColor, baseWidth: "6", radius: "82" }] },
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
            yAxisName: "USD (K)",
            numberPrefix: "$",
            numberSuffix: "K",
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

    /* gantt — processes + tasks on a date timeline */
    case "gantt":
      return {
        type,
        dataSource: {
          chart: merge(skin, { dateFormat: "mm/dd/yyyy", ganttPaneDuration: "6", ganttPaneDurationUnit: "m", showTaskName: "1" }),
          categories: [
            {
              category: [
                { start: "01/01/2026", end: "03/31/2026", label: "Q1 2026" },
                { start: "04/01/2026", end: "06/30/2026", label: "Q2 2026" },
              ],
            },
          ],
          processes: {
            headertext: "Workstream",
            fontColor: skin.labelFontColor,
            fontSize: "12",
            isbold: "0",
            align: "left",
            headerfontsize: "12",
            process: [
              { label: "Design", id: "1" },
              { label: "Build", id: "2" },
              { label: "QA", id: "3" },
              { label: "Launch", id: "4" },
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
            chartBottomMargin: "20",
            valueFontBold: "1",
            pointerOnLatestValue: "1",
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
            thmOriginX: "10",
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

const money = (n: number) => `$${n.toLocaleString()}K`;

/** Plain-text table behind a chart, powering the accessible `<details>` summary. */
export function dataSummary(slug: string, seed = 0): DataTable | null {
  const meta = getChart(slug);
  if (!meta || meta.status !== "live") return null;
  const s = seededSamples(seed);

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
        rows: WATERFALL.map((w) => [w.label, w.sum ? "= total" : `$${w.value}K`]),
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

    default:
      return null;
  }
}
