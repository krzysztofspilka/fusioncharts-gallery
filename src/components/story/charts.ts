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


/**
 * The Earth's history as one day, one zoom at a time: a linear gauge read up to midnight, with what happens in it marked
 * by thin lines. Each zoom is an honest linear scale; the next zoom is the last sliver of this one.
 */
export function daySource(fig: FigureOf<"day">, still: boolean, fit: Fit, focus: number) {
  const zoom = fig.zooms[Math.max(0, Math.min(fig.zooms.length - 1, focus))];
  const hours = zoom.unit === "h";
  // Seconds before midnight run up to 0 at midnight, on the right, as negative values on a forward scale: FusionCharts
  // places trend labels as if a reversed scale were not reversed, so the scale is never reversed.
  const at = (v: number) => (hours ? v : -v);
  const decimals = zoom.max >= 10 ? 0 : zoom.max >= 1 ? 1 : 3;
  const size = fit.narrow ? "12" : "15";
  const first = Math.max(...zoom.marks.map((m) => m.value));
  return {
    chart: {
      ...base(still, fit.narrow),
      animation: "0",
      lowerLimit: hours ? "0" : String(-zoom.max),
      upperLimit: hours ? String(zoom.max) : "0",
      numberSuffix: hours ? " h" : " s",
      decimals: String(decimals),
      forceTickValueDecimals: "1",
      tickValueDecimals: String(decimals),
      majorTMNumber: hours ? "5" : "4",
      minorTMNumber: "4",
      majorTMColor: "#ffffff",
      majorTMAlpha: "40",
      minorTMColor: "#ffffff",
      minorTMAlpha: "18",
      majorTMHeight: "10",
      minorTMHeight: "5",
      tickValueDistance: "10",
      showGaugeBorder: "0",
      gaugeFillMix: "{light-10},{dark-10}",
      gaugeFillRatio: "50,50",
      showValue: "0",
      pointerRadius: "0",
      pointerBgAlpha: "0",
      pointerBorderAlpha: "0",
      chartTopMargin: fit.narrow ? "30" : "40",
      chartBottomMargin: "26",
      chartLeftMargin: fit.narrow ? "18" : "24",
      chartRightMargin: fit.narrow ? "52" : "90",
      trendValueFontSize: size,
      trendValueFontBold: "1",
      trendValueFontColor: "#ffe2b0",
      baseFontSize: size,
    },
    colorRange: {
      color: [
        { minValue: hours ? "0" : String(-zoom.max), maxValue: hours ? String(zoom.max) : "0", code: "#2b2452", alpha: "95" },
        ...(hours ? [] : [{ minValue: String(-first), maxValue: "0", code: "#8a6cff", alpha: "95" }]),
      ],
    },
    pointers: { pointer: [{ value: String(at(zoom.marks[0].value)), alpha: "0" }] },
    trendPoints: {
      point: zoom.marks.map((m) => ({
        startValue: String(at(m.value)),
        displayValue: hours ? m.label : `${m.label}, ${m.text}`,
        color: "#ffd9a0",
        thickness: "2",
        alpha: "100",
        useMarker: "1",
        markerColor: "#ffc56b",
        markerBorderColor: "#ffffff",
        markerRadius: fit.narrow ? "5" : "7",
        dashed: "0",
      })),
    },
  };
}

/** How far we reached, on one honest scale: the Moon's 384,400 km beside Voyager 1's 25.9 billion. */
export function spaceSource(fig: FigureOf<"space">, still: boolean, fit: Fit) {
  return {
    chart: {
      ...base(still, fit.narrow),
      numberSuffix: " bn km",
      decimals: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: "30",
      numDivLines: "2",
      adjustDiv: "0",
      divLineAlpha: "9",
      showValues: "1",
      valueFontSize: fit.narrow ? "14" : "18",
      labelFontSize: fit.narrow ? "13" : "16",
      labelFontColor: "#ece8f8",
      labelFontBold: "1",
      plotSpacePercent: "45",
      showPlotBorder: "1",
      plotBorderColor: "#ffffff",
      plotBorderAlpha: "30",
      chartRightMargin: fit.narrow ? "10" : "30",
      plotToolText: "<b>$label</b>: $displayValue",
    },
    data: fig.bars.map((b) => ({ label: b.label, value: String(b.km / 1e9), displayValue: b.text, color: `${tint(b.color)},${b.color}` })),
  };
}

/**
 * World population as one thin glowing line over a faint violet haze, with two quiet milestones and today's count at the
 * end. The page writes the line in as the reader scrolls.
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

/** The row of each milestone: the two from the 1950s low, the rest climbing, as the field did. */
const ROWS = [1, 2.2, 3.6, 4.9, 6.2];

/** Milestones in machines that learn, as glowing points joined by one quiet line through the years, each named. */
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
    categories: [
      {
        category: (fit.narrow ? [1950, 1970, 1990, 2010, 2030] : [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020, 2030]).map((x) => ({
          label: String(x),
          x: String(x),
          showVerticalLine: "0",
        })),
      },
    ],
    dataset: [
      {
        seriesname: "Milestones",
        drawLine: "1",
        lineThickness: "1.5",
        lineAlpha: "45",
        color: "#b49cff",
        anchorRadius: fit.narrow ? "7" : "10",
        anchorBorderThickness: "2",
        anchorBorderColor: "#ffffff",
        data: fig.items.map((m, i) => ({
          x: String(m.year),
          y: String(ROWS[i] ?? 1 + i),
          anchorBgColor: m.color,
          color: m.color,
          displayValue: fit.narrow ? String(m.year) : `${m.year}: ${m.label}`,
        })),
      },
    ],
  };
}
