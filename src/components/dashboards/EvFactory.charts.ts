import { DASH_CHART_TEXT, toneHex } from "@/components/dashboards/kit";
import { chartSkin, type ChartMode } from "@/lib/skins";
import { PLAN, SHOPS, STATIONS, TAKT } from "@/components/dashboards/EvFactory.sim";
import { BLOCKED, INK, mix, MUTED, SHOP_COLORS, STARVED, STOPPED, SURFACE } from "@/components/dashboards/EvFactory.map";
import {
  CELL_LIMIT,
  CHARGE_SECONDS,
  CHARGE_TARGET,
  COOLANT_LIMIT,
  GROUPS,
  HOUSING_LIMIT,
  MODULES,
  type CarRecord,
  type Fill,
  type HalfHour,
  type Lever,
  type LeverId,
  type Reason,
  type secondsPerCar,
  type Step,
} from "@/components/dashboards/EvFactory.view";

/** The chart options of the electric car factory. Pure functions of the numbers they show. */

const n1 = (v: number) => v.toFixed(1);
const signed = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v)}`;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

const quiet = (mode: ChartMode) => ({
  ...chartSkin(mode),
  ...DASH_CHART_TEXT,
  showLegend: "0",
  // Clear of the trial watermark.
  chartBottomMargin: "30",
  chartLeftMargin: "2",
  chartRightMargin: "8",
  drawCrossLine: "0",
});

/* Seconds per car at each station -------------------------------------------------------------- */

export function cycleSource(rows: ReturnType<typeof secondsPerCar>, station: number, mode: ChartMode, narrow: boolean) {
  const top = Math.max(80, Math.ceil((Math.max(...rows.map((r) => r.total)) + 6) / 20) * 20);
  const tip = (m: number, what: string, v: number) => `<b>${STATIONS[m].name}</b>{br}${what} <b>${n1(v)} s</b> of ${n1(rows[m].total)} s per car`;
  const part = (what: string, of: (r: (typeof rows)[number]) => number, color: (m: number) => string) => ({
    seriesname: what,
    data: rows.map((r, m) => ({ value: n1(of(r)), color: color(m), alpha: m === station ? "100" : "88", toolText: tip(m, what, of(r)) })),
  });
  return {
    chart: {
      ...quiet(mode),
      animation: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: String(top),
      numDivLines: String(top / 20 - 1),
      adjustDiv: "0",
      numberSuffix: " s",
      decimals: "0",
      plotSpacePercent: "28",
      // Phones get bars, one row for each station, so every name fits.
      ...(narrow ? { maxLabelWidthPercent: "30" } : { labelDisplay: "rotate", slantLabel: "1" }),
      numVisiblePlot: String(STATIONS.length),
      showSum: "0",
      chartRightMargin: narrow ? "14" : "10",
      chartLeftMargin: narrow ? "0" : "2",
      showPlotBorder: "0",
      drawTrendRegion: "0",
      trendlineValuesOnOpp: "0",
    },
    categories: [{ category: STATIONS.map((s, m) => ({ label: s.name, fontColor: m === station ? INK[mode] : MUTED[mode], fontBold: m === station ? "1" : "0" })) }],
    dataset: [
      part("Working", (r) => r.working, (m) => SHOP_COLORS[mode][STATIONS[m].shop]),
      part("Stopped", (r) => r.stopped, () => STOPPED(mode)),
      part("Blocked", (r) => r.blocked, () => BLOCKED(mode)),
      part("Starved", (r) => r.starved, () => STARVED[mode]),
    ],
    trendlines: [{ line: [{ startValue: String(TAKT), color: INK[mode], thickness: "2", alpha: "90", dashed: "1", dashLen: "5", dashGap: "4", showOnTop: "1", displayValue: " ", toolText: `Takt, the time per car the plan allows: ${TAKT} s` }] }],
  };
}

/* Buffers around one station ------------------------------------------------------------------- */

const FILL_COLORS: Record<ChartMode, string[]> = { dark: ["#5b8def", "#28d9c5", "#ff9f6b"], light: ["#3b6fd9", "#0e9f90", "#d9692a"] };
export const fillColor = (label: string, mode: ChartMode) => FILL_COLORS[mode][label === "After it" ? 2 : label === "Packs before it" ? 1 : 0];

export function fillSource(times: string[], series: Fill[], mode: ChartMode) {
  return {
    chart: {
      ...quiet(mode),
      animation: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: "100",
      numDivLines: "3",
      adjustDiv: "0",
      numberSuffix: "%",
      drawAnchors: "0",
      lineThickness: "2.5",
      labelStep: String(Math.max(1, Math.ceil(times.length / 4))),
      labelDisplay: "none",
      drawCrossLine: "1",
      plotToolText: "$seriesName at $label{br}<b>$dataValue</b> full",
    },
    categories: [{ category: times.map((label) => ({ label })) }],
    dataset: series.map((s) => ({ seriesname: s.label, color: fillColor(s.label, mode), data: s.values.map((v) => ({ value: String(v) })) })),
  };
}

/* Cars each half hour -------------------------------------------------------------------------- */

export const halfColors = (mode: ChartMode) => ({
  over: mode === "dark" ? "#28d9c5" : "#0e9f90",
  under: mode === "dark" ? "#f5a623" : "#d18a10",
  ahead: mode === "dark" ? "#4a4487" : "#c3b8ff",
});

export function halfSource(rows: HalfHour[], times: string[], mode: ChartMode, narrow: boolean) {
  const c = halfColors(mode);
  return {
    chart: {
      ...quiet(mode),
      animation: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: "40",
      numDivLines: "3",
      adjustDiv: "0",
      plotSpacePercent: "24",
      labelStep: narrow ? "4" : "2",
      labelDisplay: "none",
      numVisiblePlot: String(rows.length),
      showSum: "0",
      showValues: "0",
      drawAnchors: "0",
      lineThickness: "2",
    },
    categories: [{ category: times.map((label) => ({ label })) }],
    dataset: [
      {
        seriesname: "Built",
        data: rows.map((r, i) => {
          // A half hour still running is measured against the share of it that has passed.
          const done = r.ahead === 0;
          return { value: String(r.built), color: done && r.built < Math.floor(r.plan) ? c.under : c.over, toolText: `From ${times[i]}{br}<b>${plural(r.built, "car")}</b> built${r.plan ? `, ${r.plan.toFixed(0)} planned` : " in overtime"}` };
        }),
      },
      { seriesname: "Forecast", color: c.ahead, data: rows.map((r, i) => ({ value: String(r.ahead), color: c.ahead, toolText: `From ${times[i]}{br}<b>${plural(r.ahead, "more car")}</b> expected` })) },
      {
        seriesname: "Plan",
        renderAs: "line",
        color: INK[mode],
        dashed: "1",
        dashLen: "5",
        dashGap: "4",
        data: rows.map((r) => (r.plan ? { value: n1(r.plan), toolText: `Plan <b>${PLAN} cars</b> a shift, 28 each half hour` } : { value: "" })),
      },
    ],
  };
}

/* What each choice wins back ------------------------------------------------------------------- */

const LEVER_COLORS: Record<ChartMode, Record<LeverId, string>> = {
  dark: { none: "#7f8aa3", crew: "#5b8def", pace: "#f5a623", overtime: "#e879c9", all: "#28d9c5" },
  light: { none: "#7b869e", crew: "#3b6fd9", pace: "#d18a10", overtime: "#c0399f", all: "#0e9f90" },
};

export function leverSource(rows: Lever[], mode: ChartMode) {
  const over = rows.map((r) => r.cars - PLAN);
  const lo = Math.min(-10, Math.floor((Math.min(...over) - 16) / 10) * 10);
  const hi = Math.max(10, Math.ceil((Math.max(...over) + 18) / 10) * 10);
  const now = rows[0].cars;
  return {
    chart: {
      ...quiet(mode),
      animation: "0",
      yAxisMinValue: String(lo),
      yAxisMaxValue: String(hi),
      numDivLines: "0",
      adjustDiv: "0",
      showYAxisValues: "0",
      divLineAlpha: "0",
      showZeroPlane: "0",
      showValues: "1",
      valueFontColor: INK[mode],
      valueFontBold: "1",
      placeValuesInside: "0",
      labelFontColor: INK[mode],
      plotSpacePercent: "34",
      maxLabelWidthPercent: "42",
      chartTopMargin: "18",
      chartRightMargin: "14",
    },
    data: rows.map((r) => ({
      label: r.label,
      value: String(r.cars - PLAN),
      displayValue: signed(r.cars - PLAN),
      color: LEVER_COLORS[mode][r.id],
      toolText: `<b>${r.label}</b>{br}Forecast ${r.cars} cars${r.id === "none" ? "" : r.on ? "{br}Already chosen" : `{br}${signed(r.cars - now)} cars. Click to choose it`}`,
    })),
    trendlines: [{ line: [{ startValue: "0", color: INK[mode], thickness: "2", dashed: "1", dashLen: "5", dashGap: "4", showOnTop: "1", displayValue: `Plan ${PLAN}`, valueOnRight: "0", toolText: `Plan ${PLAN} cars` }] }],
  };
}

/* How a stop spreads --------------------------------------------------------------------------- */

export const spreadColors = (mode: ChartMode) => {
  const base = SURFACE[mode];
  return [
    mode === "dark" ? "#1d3a37" : "#d5efe9",
    mix(base, BLOCKED(mode), 0.45),
    BLOCKED(mode),
    mix(base, STARVED[mode], 0.45),
    STARVED[mode],
    mix(base, STOPPED(mode), 0.55),
    STOPPED(mode),
  ];
};

const SPREAD_WORDS = ["Ran", "Blocked", "Blocked", "Starved", "Starved", "Stopped", "Stopped"];

export function spreadSource(grid: { cells: { level: number; seconds: number }[][] }, times: string[], station: number, mode: ChartMode, narrow: boolean) {
  const colors = spreadColors(mode);
  return {
    chart: {
      ...quiet(mode),
      animation: "0",
      showPlotBorder: "1",
      plotBorderColor: SURFACE[mode],
      plotBorderThickness: narrow ? "0.6" : "1",
      plotBorderAlpha: "100",
      plotFillAlpha: "100",
      showValues: "0",
      mapByCategory: "0",
      labelDisplay: "none",
      labelStep: narrow ? "4" : "3",
      divLineAlpha: "0",
      vDivLineAlpha: "0",
      chartTopMargin: "2",
      chartRightMargin: "2",
      yAxisValueFontSize: "13",
    },
    rows: { row: STATIONS.map((s, m) => ({ id: `s${m}`, label: s.name, labelFontColor: m === station ? INK[mode] : MUTED[mode], labelFontBold: m === station ? "1" : "0" })) },
    columns: { column: times.map((label, i) => ({ id: `t${i}`, label })) },
    dataset: [
      {
        data: grid.cells.flatMap((row, m) =>
          row.map((cell, i) => ({
            rowid: `s${m}`,
            columnid: `t${i}`,
            value: String(cell.level),
            displayValue: " ",
            toolText: `<b>${STATIONS[m].name}</b>, from ${times[i]}{br}${cell.level === 0 ? "Ran normally" : `${SPREAD_WORDS[cell.level]} for ${n1(cell.seconds / 60)} of 5 min`}`,
          })),
        ),
      },
    ],
    colorRange: { gradient: "0", color: colors.map((code, i) => ({ minValue: String(i - 0.5), maxValue: String(i + 0.5), code, label: SPREAD_WORDS[i] })) },
  };
}

/* From the plan to the forecast ---------------------------------------------------------------- */

export function bridgeSource(b: { steps: Step[]; plan: number; total: number }, mode: ChartMode, narrow: boolean) {
  let sum = b.plan;
  const levels = [b.plan, b.total, ...b.steps.map((s) => (sum += s.cars))];
  const lo = Math.floor((Math.min(...levels) - 14) / 20) * 20;
  const hi = Math.ceil((Math.max(...levels) + 10) / 20) * 20;
  const stepColor = (s: Step) => {
    if (s.station !== null) return SHOP_COLORS[mode][STATIONS[s.station].shop];
    if (s.cars > 0) return s.label === "Overtime" ? LEVER_COLORS[mode].overtime : toneHex("ok", mode);
    return s.label === "Still to come" ? STARVED[mode] : LEVER_COLORS[mode].pace;
  };
  return {
    chart: {
      ...quiet(mode),
      animation: "0",
      showValues: "1",
      valueFontColor: INK[mode],
      showSumAtEnd: "0",
      connectorDashed: "1",
      connectorColor: MUTED[mode],
      connectorAlpha: "60",
      plotSpacePercent: "26",
      numVisiblePlot: String(b.steps.length + 2),
      labelDisplay: "rotate",
      slantLabel: "1",
      yAxisMinValue: String(lo),
      yAxisMaxValue: String(hi),
      adjustDiv: "0",
      numDivLines: String((hi - lo) / 20 - 1),
      showYAxisValues: narrow ? "0" : "1",
    },
    data: [
      { label: "Plan", value: String(b.plan), displayValue: String(b.plan), color: INK[mode], toolText: `The plan for this shift{br}<b>${b.plan} cars</b>` },
      ...b.steps.map((s) => ({ label: s.label, value: String(s.cars), displayValue: signed(s.cars), color: stepColor(s), toolText: `<b>${s.label}</b>{br}${s.tip}{br}<b>${signed(s.cars)} cars</b>` })),
      { label: "Forecast", isSum: "1", displayValue: String(b.total), color: b.total >= b.plan ? toneHex("ok", mode) : STOPPED(mode), toolText: `Forecast for the end of the shift{br}<b>${b.total} cars</b>` },
    ],
  };
}

/* One car's battery ---------------------------------------------------------------------------- */

const cellColors = (mode: ChartMode) => ({ low: mode === "dark" ? "#5b8def" : "#3b6fd9", mid: mode === "dark" ? "#232a3a" : "#eef1f6", high: mode === "dark" ? "#28d9c5" : "#0e9f90" });

export function cellSource(car: CarRecord, mode: ChartMode, narrow: boolean) {
  const c = cellColors(mode);
  const cells = car.pack?.cells;
  return {
    chart: {
      ...quiet(mode),
      animation: "0",
      showPlotBorder: "1",
      plotBorderColor: SURFACE[mode],
      plotBorderThickness: "2",
      plotBorderAlpha: "100",
      plotFillAlpha: "100",
      showValues: narrow ? "0" : "1",
      valueFontColor: INK[mode],
      mapByCategory: "0",
      divLineAlpha: "0",
      vDivLineAlpha: "0",
      chartTopMargin: "2",
      chartRightMargin: "2",
      rotateLabels: "0",
      labelDisplay: "none",
    },
    rows: { row: Array.from({ length: GROUPS }, (_, g) => ({ id: `g${g}`, label: `Group ${g + 1}` })) },
    columns: { column: Array.from({ length: MODULES }, (_, m) => ({ id: `m${m}`, label: String(m + 1) })) },
    dataset: [
      {
        data: Array.from({ length: GROUPS }, (_, g) =>
          Array.from({ length: MODULES }, (_, m) => {
            const v = cells?.[g][m] ?? 0;
            const off = Math.abs(v) > CELL_LIMIT;
            return {
              rowid: `g${g}`,
              columnid: `m${m}`,
              value: n1(Math.max(-CELL_LIMIT, Math.min(CELL_LIMIT, v))),
              displayValue: cells ? signed(Math.round(v)) : " ",
              ...(off ? { color: STOPPED(mode), alpha: "100" } : {}),
              toolText: cells ? `<b>Module ${m + 1}, group ${g + 1}</b>{br}${n1(Math.abs(v))} mV ${v < 0 ? "below" : "above"} the pack average{br}Cell lot ${car.pack?.lots[m]}${off ? "{br}Outside the limit on the first test" : ""}` : "Not tested yet",
            };
          }),
        ).flat(),
      },
    ],
    colorRange: { gradient: "1", minValue: String(-CELL_LIMIT), code: c.low, color: [{ code: c.mid, minValue: String(-CELL_LIMIT), maxValue: "0" }, { code: c.high, minValue: "0", maxValue: String(CELL_LIMIT) }] },
  };
}

export function leakSource(kind: "coolant" | "housing", value: number, mode: ChartMode) {
  const limit = kind === "coolant" ? COOLANT_LIMIT : HOUSING_LIMIT;
  const top = limit * 1.3;
  const dark = mode === "dark";
  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      animation: "0",
      lowerLimit: "0",
      upperLimit: String(top),
      showValue: "0",
      showTickMarks: "0",
      showTickValues: "0",
      showLimits: "0",
      plotFillColor: value > limit ? STOPPED(mode) : kind === "coolant" ? (dark ? "#5b8def" : "#3b6fd9") : dark ? "#e879c9" : "#c0399f",
      plotFillAlpha: "100",
      plotFillPercent: "42",
      targetColor: INK[mode],
      targetThickness: "3",
      targetFillPercent: "84",
      showShadow: "0",
      chartTopMargin: "2",
      chartBottomMargin: "28",
      chartLeftMargin: "0",
      chartRightMargin: "2",
      plotToolText: `Leak rate <b>${n1(value)}</b> of ${limit} allowed`,
    },
    colorRange: {
      color: [
        { minValue: "0", maxValue: String(limit), code: dark ? "#262b38" : "#e3e7ef" },
        { minValue: String(limit), maxValue: String(top), code: mix(SURFACE[mode], STOPPED(mode), 0.3) },
      ],
    },
    value: n1(value),
    target: String(limit),
  };
}

export const chargeColor = (car: CarRecord, mode: ChartMode) => (car.charge && !car.charge.ok ? STOPPED(mode) : SHOP_COLORS[mode][4]);

export function chargeSource(car: CarRecord, mode: ChartMode) {
  const color = chargeColor(car, mode);
  return {
    chart: {
      ...quiet(mode),
      animation: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: "200",
      numDivLines: "3",
      adjustDiv: "0",
      numberSuffix: " kW",
      decimals: "0",
      drawAnchors: "0",
      plotFillAlpha: "45",
      lineThickness: "2",
      labelStep: "3",
      labelDisplay: "none",
      drawCrossLine: "1",
      plotToolText: "$seriesName after $label{br}<b>$dataValue</b>",
    },
    categories: [{ category: CHARGE_SECONDS.map((s) => ({ label: `${s} s` })) }],
    dataset: [
      ...(car.charge ? [{ seriesname: "This car", renderAs: "area", color, showPlotBorder: "1", plotBorderColor: color, plotBorderThickness: "2", data: car.charge.power.map((v) => ({ value: n1(v) })) }] : []),
      { seriesname: "Expected", renderAs: "line", color: INK[mode], dashed: "1", dashLen: "5", dashGap: "4", data: CHARGE_TARGET.map((v) => ({ value: String(v) })) },
    ],
  };
}

/* Why cars need repair ------------------------------------------------------------------------- */

const REASON_COLORS: Record<ChartMode, string[]> = {
  dark: ["#e879c9", "#28d9c5", "#9b85ff", "#a3cf4e", "#5b8def", "#f5a623", "#ff7a59"],
  light: ["#c0399f", "#0b7f73", "#6d4bff", "#567818", "#3b6fd9", "#a86a00", "#c9481f"],
};

export function reasonSource(rows: Reason[], mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...quiet(mode),
      animation: "0",
      showValues: "1",
      showLineValues: "0",
      placeValuesInside: "1",
      rotateValues: "0",
      valueFontBold: "1",
      valueFontColor: mode === "dark" ? "#0b0c10" : "#ffffff",
      lineColor: INK[mode],
      lineThickness: "2",
      anchorRadius: "3",
      anchorBgColor: SURFACE[mode],
      anchorBorderColor: INK[mode],
      plotSpacePercent: "28",
      labelDisplay: "rotate",
      slantLabel: "1",
      numVisiblePlot: String(rows.length),
      showSecondaryLimits: narrow ? "0" : "1",
      showDivLineSecondaryValue: narrow ? "0" : "1",
      chartRightMargin: "4",
      cumulativePlotToolText: "$label and those before it{br}<b>$cumulativePercentValue</b> of faults",
    },
    data: rows.map((r) => ({ label: r.name, value: String(r.count), color: REASON_COLORS[mode][r.k], toolText: `<b>${r.name}</b>{br}${plural(r.count, "car")} this shift{br}Click for the newest one` })),
  };
}

/* Electricity ---------------------------------------------------------------------------------- */

export function energySource(e: { shops: number[][] }, times: string[], mode: ChartMode, narrow: boolean) {
  const totals = times.map((_, i) => e.shops.reduce((a, s) => a + s[i], 0));
  const top = Math.max(1200, Math.ceil((Math.max(...totals) + 60) / 300) * 300);
  return {
    chart: {
      ...quiet(mode),
      animation: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: String(top),
      numDivLines: String(top / 300 - 1),
      adjustDiv: "0",
      formatNumberScale: "0",
      numberSuffix: narrow ? "" : " kWh",
      decimals: "0",
      drawAnchors: "0",
      plotFillAlpha: "85",
      labelStep: String(Math.max(1, Math.ceil(times.length / (narrow ? 4 : 8)))),
      labelDisplay: "none",
      drawCrossLine: "1",
      plotToolText: "$seriesName at $label{br}<b>$dataValue</b> for each car",
    },
    categories: [{ category: times.map((label) => ({ label })) }],
    // The largest shop sits at the bottom, on the steadiest baseline.
    dataset: [1, 0, 2, 3, 4].map((s) => ({ seriesname: SHOPS[s], color: SHOP_COLORS[mode][s], data: e.shops[s].map((v) => ({ value: v.toFixed(0) })) })),
  };
}
