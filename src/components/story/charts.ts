import type { Figure } from "@/components/story/model";

/*
 * FusionCharts configurations for the story's charts. They are drawn straight onto the scene, never in a card: Nova
 * Dark, transparent backgrounds, fills that let the scene show through, thin light rims and quiet axes. Each draws in
 * once and then holds still: nothing feeds or ticks. Sizes come in pixels, so the ring sits round the globe.
 */

type Attrs = Record<string, string | number>;
type FigureOf<K extends Figure["kind"]> = Extract<Figure, { kind: K }>;

/** Where a chart is drawn, in CSS pixels, and whether the screen is narrow. */
export interface Fit {
  width: number;
  height: number;
  narrow: boolean;
}

const FONT = "Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
const INK = { text: "#f6f4ff", muted: "#c9c6e6", grid: "#ffffff" };

/** A lighter tint of a colour, for the top of a gradient fill. */
function tint(hex: string, amount = 0.45): string {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * amount));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

function base(still: boolean, narrow: boolean): Attrs {
  const size = narrow ? "12" : "15";
  return {
    theme: "nova-dark",
    bgColor: "#000000",
    bgAlpha: "0",
    canvasBgAlpha: "0",
    showBorder: "0",
    showCanvasBorder: "0",
    caption: "",
    subCaption: "",
    captionFontSize: "0",
    baseFont: FONT,
    baseFontSize: size,
    baseFontColor: INK.muted,
    labelFontColor: INK.muted,
    labelFontSize: size,
    outCnvBaseFontColor: INK.muted,
    outCnvBaseFontSize: size,
    valueFontColor: INK.text,
    valueFontSize: size,
    valueFontBold: "1",
    legendItemFontColor: INK.text,
    legendItemFontSize: size,
    legendItemFontBold: "1",
    legendBgAlpha: "0",
    legendBorderAlpha: "0",
    legendShadow: "0",
    legendPosition: "bottom",
    showDetailedLegend: "0",
    showLegend: "0",
    divLineColor: INK.grid,
    divLineAlpha: "10",
    divLineDashed: "0",
    toolTipBgColor: "#1b1730",
    toolTipColor: "#ffffff",
    toolTipBorderAlpha: "0",
    toolTipBorderRadius: "8",
    toolTipPadding: "9",
    showToolTipShadow: "0",
    exportEnabled: "0",
    animation: still ? "0" : "1",
    animationDuration: "1.4",
    usePlotGradientColor: "1",
    plotFillAlpha: "82",
    chartLeftMargin: "0",
    chartRightMargin: "0",
    chartTopMargin: "4",
    // Clear of the corner where FusionCharts prints its trial notice.
    chartBottomMargin: "26",
  };
}

/** The row of each milestone: the two from the 1950s low, the rest climbing, as the field did. */
const ROWS = [1, 2.2, 3.4, 4.4, 5.4, 6.4];

/** Milestones in machines that learn, as glowing points on a line of years, each named beside it. */
/**
 * How long ago, on a logarithmic scale: the only form that shows 4.54 billion years and 57 years on one axis. The chart's
 * own axis would draw a line at every power of ten, so it is hidden and five plain lines are drawn instead, at 100, 10,000,
 * 1 million, 100 million and 10 billion years, each 100 times further back than the one below; the page says so. The
 * column the reader's line is about is lit, with its age; the others are ghosts.
 */
/** The deep-time chart's five lines, each 100 times further back than the one below. */
const GRID: [number, string][] = [
  [100, "100 years"],
  [10_000, "10,000 years"],
  [1_000_000, "1 million years"],
  [100_000_000, "100 million years"],
  [10_000_000_000, "10 billion years"],
];

export function deepTimeSource(fig: FigureOf<"deeptime">, still: boolean, fit: Fit, focus: number) {
  const words = (n: number) => (n >= 1e9 ? `${n / 1e9} billion years` : `${n.toLocaleString("en-US")} years`);
  return {
    chart: {
      ...base(still, fit.narrow),
      logBase: "10",
      yAxisMinValue: "1",
      yAxisMaxValue: "10000000000",
      showYAxisValues: "0",
      divLineAlpha: "0",
      chartLeftMargin: fit.narrow ? "0" : "6",
      showValues: "1",
      plotSpacePercent: fit.narrow ? "28" : "40",
      showPlotBorder: "1",
      plotBorderColor: "#ffffff",
      plotBorderThickness: "1",
      labelDisplay: "wrap",
      plotToolText: "<b>$label</b>: $displayValue ago",
      trendValueFontSize: fit.narrow ? "10" : "12",
      trendValueFontColor: "#a7a0c8",
      trendValueAlpha: "100",
    },
    categories: [{ category: fig.moments.map((m, i) => ({ label: m.label, ...(i === focus ? { labelFontColor: "#f6f4ff", labelFontBold: "1" } : {}) })) }],
    trendlines: [
      {
        line: GRID.map(([value, label]) => ({
          startvalue: String(value),
          displayvalue: fit.narrow ? label.replace(" years", "") : label,
          color: "#ffffff",
          alpha: "16",
          thickness: "1",
          valueOnRight: "1",
        })),
      },
    ],
    dataset: [
      {
        seriesname: "Years ago",
        data: fig.moments.map((m, i) => {
          const lit = i === focus;
          return {
            value: String(m.yearsAgo),
            displayValue: words(m.yearsAgo),
            showValue: lit ? "1" : "0",
            color: `${tint(m.color)},${m.color}`,
            alpha: lit ? "92" : "16",
            plotBorderAlpha: lit ? "45" : "12",
          };
        }),
      },
    ],
  };
}

/**
 * World population as one thin glowing line over a faint violet haze that fades to nothing, with three quiet milestones.
 * The page writes the line in from the left.
 */
export function populationSource(fig: FigureOf<"population">, still: boolean, fit: Fit) {
  const at = new Map(fig.milestones.map((m) => [m.year, m.label]));
  const last = fig.years.length - 1;
  return {
    chart: {
      ...base(still, fit.narrow),
      animation: "0",
      numberSuffix: " bn",
      yAxisMinValue: "0",
      yAxisMaxValue: "9",
      numDivLines: "2",
      adjustDiv: "0",
      decimals: "1",
      labelStep: fit.narrow ? "20" : "10",
      divLineAlpha: "7",
      drawCrossLine: "1",
      crossLineColor: "#a58cff",
      crossLineAlpha: "30",
      // Room on the right for the last point's label, which sits centred on it.
      chartRightMargin: fit.narrow ? "30" : "70",
      plotToolText: "$label: $dataValue people",
    },
    categories: [{ category: fig.years.map((y) => ({ label: String(y) })) }],
    dataset: [
      {
        seriesname: "Haze",
        renderAs: "area",
        showValues: "0",
        color: "#7a5cff",
        alpha: "16",
        plotBorderAlpha: "0",
        showPlotBorder: "0",
        includeInLegend: "0",
        plotToolText: "",
        data: fig.billions.map((b) => ({ value: String(b) })),
      },
      {
        seriesname: "World population",
        renderAs: "line",
        color: "#c3b2ff",
        lineThickness: fit.narrow ? "2" : "2.5",
        drawAnchors: "1",
        anchorRadius: "0",
        anchorAlpha: "0",
        data: fig.billions.map((b, i) => {
          const label = at.get(fig.years[i]);
          const lead = i === last;
          return {
            value: String(b),
            ...(label || lead
              ? {
                  anchorRadius: lead ? "6" : "4",
                  anchorAlpha: "100",
                  anchorBgColor: lead ? "#ffc56b" : "#c3b2ff",
                  anchorBorderColor: lead ? "#ffe6b8" : "#ffffff",
                  anchorBorderThickness: "1",
                  showValue: "1",
                  displayValue: lead ? `${Math.round(b * 10) / 10} billion${fit.narrow ? "" : `, ${fig.years[i]}`}` : label,
                  valueFontColor: lead ? "#ffd9a0" : "#cfc6ff",
                  valuePosition: "above",
                }
              : { showValue: "0" }),
          };
        }),
      },
    ],
  };
}

/** The share of people online as a ring round the globe: the part that is lit, and the part still dark. */
export function onlineSource(fig: FigureOf<"online">, still: boolean, fit: Fit & { globe: number }) {
  const inner = Math.round(fit.globe * 1.28);
  const outer = Math.round(inner + Math.max(22, fit.globe * 0.34));
  return {
    chart: {
      ...base(still, fit.narrow),
      chartBottomMargin: "0",
      pieRadius: outer,
      doughnutRadius: inner,
      startingAngle: "90",
      showLabels: "0",
      showValues: "0",
      enableSlicing: "0",
      enableRotation: "0",
      use3DLighting: "0",
      showShadow: "0",
      showPlotBorder: "1",
      plotBorderColor: "#ffffff",
      plotBorderThickness: "1",
      plotBorderAlpha: "30",
      plotToolText: "<b>$label</b>: $value%",
    },
    data: [
      { label: "Online", value: String(fig.share), color: "#d9ccff,#8d6bff", alpha: "85" },
      { label: "Not yet online", value: String(Math.round((100 - fig.share) * 10) / 10), color: "#3a3260", alpha: "55" },
    ],
  };
}

export function milestonesSource(fig: FigureOf<"milestones">, still: boolean, fit: Fit) {
  return {
    chart: {
      ...base(still, fit.narrow),
      // Room either side for the names of the first and last milestones, which sit centred on their points.
      xAxisMinValue: "1922",
      xAxisMaxValue: "2048",
      yAxisMinValue: "0",
      yAxisMaxValue: "7",
      showYAxisValues: "0",
      numDivLines: "0",
      showVDivLines: "1",
      vDivLineAlpha: "8",
      numVDivLines: "8",
      xAxisValueDecimals: "0",
      showXAxisLine: "1",
      xAxisLineColor: "#cfc6ff",
      xAxisLineAlpha: "40",
      showValues: "1",
      valueFontSize: fit.narrow ? "11" : "14",
      valueFontColor: INK.text,
      plotToolText: "<b>$xValue</b>: $displayValue",
    },
    categories: [{ category: (fit.narrow ? [1950, 1970, 1990, 2010, 2030] : [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020, 2030]).map((x) => ({ label: String(x), x: String(x), showVerticalLine: "0" })) }],
    dataset: [
      {
        seriesname: "Milestones",
        drawLine: "0",
        anchorRadius: fit.narrow ? "7" : "10",
        anchorBorderThickness: "2",
        anchorBorderColor: "#ffffff",
        data: fig.items.map((m, i) => ({
          x: String(m.year),
          // Each on its own row, rising with the years, so no two names share a line.
          y: String(ROWS[i] ?? 1 + i),
          anchorBgColor: m.color,
          color: m.color,
          displayValue: fit.narrow ? String(m.year) : `${m.year}: ${m.label}`,
        })),
      },
    ],
  };
}
