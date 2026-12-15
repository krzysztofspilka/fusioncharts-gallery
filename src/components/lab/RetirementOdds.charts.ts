import { chartSkin, type ChartMode } from "@/lib/skins";
import { histogram, money, PATHS, type Outcome, type Plan } from "@/components/lab/RetirementOdds.sim";

export const BRAND = "#6d4bff";

export function tones(mode: ChartMode) {
  return mode === "dark"
    ? { goal: "#28d9c5", ink: "#e8ebf2", muted: "#9098aa", short: "#4a5163", track: "#262a36", red: "#ff6b9d", amber: "#f5a623", green: "#3dd68c" }
    : { goal: "#0a8f82", ink: "#14161d", muted: "#5a6175", short: "#c3c9d6", track: "#e6e9f0", red: "#c42a62", amber: "#b45309", green: "#13804f" };
}

const MONEY_FORMAT = {
  numberPrefix: "$",
  formatNumberScale: "1",
  numberScaleValue: "1000,1000,1000",
  numberScaleUnit: "K,M,B",
  decimals: "1",
  forceDecimals: "0",
};

function axisTop(max: number, divisions: number): number {
  const raw = max / divisions;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((s) => s * magnitude >= raw) ?? 10;
  return step * magnitude * divisions;
}

function labelStep(years: number, narrow: boolean): number {
  const step = years <= 12 ? 1 : years <= 24 ? 2 : 5;
  return narrow ? step * 2 : step;
}

export function fanSource(mode: ChartMode, plan: Plan, outcome: Outcome, firstYear: number, narrow: boolean) {
  const tone = tones(mode);
  const top = axisTop(Math.max(outcome.bands[outcome.bands.length - 1].p95, plan.goal) * 1.04, 4);
  const b = outcome.bands;
  const band = (name: string, alpha: string, value: (i: number) => number, tip: (i: number) => string) => ({
    seriesName: name,
    color: BRAND,
    alpha,
    data: b.map((_, i) => ({ value: Math.max(0, value(i)), toolText: tip(i) })),
  });

  return {
    chart: {
      ...chartSkin(mode),
      ...MONEY_FORMAT,
      showLegend: "0",
      drawCrossLine: "1",
      crossLineAlpha: mode === "dark" ? "14" : "10",
      showHoverEffect: "0",
      chartLeftMargin: "4",
      chartRightMargin: "8",
      chartTopMargin: "14",
      chartBottomMargin: "30",
      drawAnchors: "1",
      anchorAlpha: "0",
      anchorRadius: "4",
      pYAxisMinValue: "0",
      pYAxisMaxValue: String(top),
      sYAxisMinValue: "0",
      sYAxisMaxValue: String(top),
      syncAxisLimits: "1",
      setAdaptiveYMin: "0",
      adjustDiv: "0",
      numDivLines: "3",
      showSecondaryLimits: "0",
      showDivLineSecondaryValue: "0",
      labelStep: String(labelStep(plan.years, narrow)),
      labelDisplay: "none",
      animation: "1",
      animationDuration: "0.35",
    },
    categories: [{ category: b.map((_, i) => ({ label: String(firstYear + i) })) }],
    dataset: [
      band("Lowest 5%", "0", (i) => b[i].p5, (i) => `<b>${firstYear + i}</b>, year ${i}{br}5th: ${money(b[i].p5)}`),
      band("5th to 25th", mode === "dark" ? "22" : "16", (i) => b[i].p25 - b[i].p5, (i) => `25th: ${money(b[i].p25)}`),
      band("25th to 75th", mode === "dark" ? "46" : "34", (i) => b[i].p75 - b[i].p25, (i) => `75th: ${money(b[i].p75)}`),
      band("75th to 95th", mode === "dark" ? "22" : "16", (i) => b[i].p95 - b[i].p75, (i) => `95th: ${money(b[i].p95)}`),
      {
        seriesName: "Median",
        renderAs: "line",
        parentYAxis: "S",
        color: mode === "dark" ? "#b9a6ff" : "#4a2fd6",
        lineThickness: "2.5",
        drawAnchors: "1",
        anchorRadius: "4",
        anchorAlpha: "0",
        anchorHoverRadius: "5",
        anchorBgHoverColor: mode === "dark" ? "#b9a6ff" : "#4a2fd6",
        data: b.map((point) => ({ value: point.p50, toolText: `Median: ${money(point.p50)}` })),
      },
    ],
    trendlines: [
      {
        line: [
          {
            startValue: String(plan.goal),
            color: tone.goal,
            thickness: "2",
            dashed: "1",
            dashLen: "5",
            dashGap: "4",
            alpha: "100",
            valueOnRight: "1",
            displayValue: narrow ? "Goal" : `Goal ${money(plan.goal)}`,
          },
        ],
      },
    ],
  };
}

export function histogramSource(mode: ChartMode, plan: Plan, outcome: Outcome) {
  const tone = tones(mode);
  const { bins, step } = histogram(outcome.finals, plan.goal);
  const last = bins.length - 1;
  const position = plan.goal / step - 0.5;
  const before = Math.max(0, Math.min(last - 1, Math.floor(position)));
  const offset = Math.max(0, Math.min(1, position - before));
  const shown = Math.max(1, Math.round(bins.length / 6));
  const data: Record<string, string>[] = [];

  bins.forEach((bin, i) => {
    const reaches = (bin.from + bin.to) / 2 >= plan.goal;
    const range = i === last ? `${money(bin.from)} or more` : `${money(bin.from)} to ${money(bin.to)}`;
    const paths = Math.round((bin.share * PATHS) / 100);
    data.push({
      label: i % shown === 0 ? money(bin.from) : "",
      value: bin.share.toFixed(1),
      color: reaches ? BRAND : tone.short,
      alpha: reaches ? "90" : "100",
      toolText: `<b>${range}</b>{br}${paths} of ${PATHS.toLocaleString("en-US")} futures`,
    });
    if (i === before) {
      data.push({
        vline: "true",
        linePosition: offset.toFixed(3),
        color: tone.goal,
        thickness: "2",
        dashed: "1",
        dashLen: "5",
        dashGap: "4",
        alpha: "100",
        label: "\u00a0Goal",
        labelPosition: "0",
        labelHAlign: "left",
        labelColor: tone.goal,
        showLabelBackground: "0",
        showLabelBorder: "0",
      });
    }
  });

  return {
    chart: {
      ...chartSkin(mode),
      numberSuffix: "%",
      decimals: "1",
      yAxisValueDecimals: "0",
      showLegend: "0",
      drawCrossLine: "0",
      plotSpacePercent: "12",
      chartTopMargin: "26",
      numDivLines: "3",
      labelDisplay: "none",
      rotateLabels: "0",
      chartLeftMargin: "4",
      chartRightMargin: "8",
      showLabels: "1",
      chartBottomMargin: "30",
      animation: "1",
      animationDuration: "0.35",
    },
    data,
  };
}

export function gaugeSource(mode: ChartMode, value: number) {
  const tone = tones(mode);
  return {
    chart: {
      ...chartSkin(mode),
      lowerLimit: "0",
      upperLimit: "100",
      numberSuffix: "%",
      showValue: "1",
      valueBelowPivot: "1",
      valueFontSize: "30",
      valueFontColor: tone.ink,
      valueFontBold: "0",
      gaugeFillMix: "{light-0}",
      gaugeFillRatio: "100",
      gaugeInnerRadius: "78%",
      gaugeStartAngle: "180",
      gaugeEndAngle: "0",
      showGaugeBorder: "0",
      majorTMNumber: "6",
      minorTMNumber: "3",
      majorTMHeight: "8",
      minorTMHeight: "4",
      majorTMColor: tone.muted,
      minorTMColor: tone.muted,
      majorTMAlpha: "70",
      minorTMAlpha: "40",
      majorTMThickness: "1.5",
      tickValueDistance: "8",
      placeTicksInside: "0",
      placeValuesInside: "0",
      tickValueStep: "1",
      pivotRadius: "7",
      pivotFillColor: tone.ink,
      pivotFillMix: "{light-0}",
      pivotBorderThickness: "0",
      showPivotBorder: "0",
      chartTopMargin: "4",
      chartBottomMargin: "26",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      showToolTip: "0",
      animation: "1",
    },
    colorRange: {
      color: [
        { minValue: "0", maxValue: "50", code: tone.red, alpha: "85" },
        { minValue: "50", maxValue: "80", code: tone.amber, alpha: "85" },
        { minValue: "80", maxValue: "100", code: tone.green, alpha: "85" },
      ],
    },
    dials: {
      dial: [{ value: String(value), bgColor: tone.ink, borderAlpha: "0", baseWidth: "7", topWidth: "1", radius: "98", rearExtension: "0" }],
    },
  };
}
