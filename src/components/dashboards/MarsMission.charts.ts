import { chartSkin, type ChartMode } from "@/lib/skins";
import { toneHex } from "@/components/dashboards/kit";
import {
  ARRIVAL_DAY,
  CAREER_LIMIT,
  clock,
  CO2_ALARM,
  CO2_CAUTION,
  CREW,
  HISTORY,
  lightSeconds,
  RAD_ALARM,
  RESERVE_DAYS,
  TICK_MS,
  type Sample,
  type Ship,
  type Tone,
} from "@/components/dashboards/MarsMission.sim";
import {
  hourLabel,
  MARATHON_SOL,
  RANGE,
  SOL_DRIVE,
  SOL_ODOMETER,
  solNumber,
  stepAt,
  TICKS_PER_STEP,
  valueAt,
  WINDOW,
  type Metric,
} from "@/components/dashboards/MarsMission.jezero";

/** Series colours, checked for colour-blind separation against both chart surfaces. */
export const SERIES = {
  purple: { dark: "#8a6cff", light: "#6d4bff" },
  teal: { dark: "#17a897", light: "#0f9e8f" },
  blue: { dark: "#5b8def", light: "#3b6fd8" },
  pink: { dark: "#f0568e", light: "#d6457a" },
  quiet: { dark: "#4a5066", light: "#c3c9d6" },
} as const;

const ink = (mode: ChartMode) => (mode === "dark" ? "#e8ebf2" : "#14161d");
const showLabel = (tick: number, narrow: boolean) => (tick % (narrow ? 40 : 20) === 0 ? "1" : "0");

function stream(mode: ChartMode) {
  return {
    ...chartSkin(mode),
    refreshInterval: String(TICK_MS / 1000),
    updateInterval: String(TICK_MS / 2000),
    animation: "0",
    numDisplaySets: String(HISTORY),
    showRealTimeValue: "0",
    showLegend: "0",
    numDivLines: "3",
    labelDisplay: "none",
    showLabels: "1",
    drawAnchors: "0",
    lineThickness: "2",
    chartLeftMargin: "2",
    chartRightMargin: "6",
    chartTopMargin: "10",
    formatNumberScale: "0",
    thousandSeparatorPosition: "3",
  };
}

const categories = (h: Sample[], narrow: boolean) => [{ category: h.map((s) => ({ label: clock(s.tick), showLabel: showLabel(s.tick, narrow) })) }];

export function co2Source(h: Sample[], mode: ChartMode, narrow: boolean) {
  const color = SERIES.teal[mode];
  return {
    chart: {
      ...stream(mode),
      paletteColors: color,
      plotFillAlpha: "22",
      showPlotBorder: "1",
      plotBorderColor: color,
      plotBorderThickness: "2",
      plotBorderAlpha: "100",
      yAxisMinValue: "1000",
      yAxisMaxValue: "6000",
      numberSuffix: " ppm",
      plotToolText: "$label, CO2 <b>$dataValue</b>",
    },
    categories: categories(h, narrow),
    dataset: [{ seriesname: "Cabin CO2", data: h.map((s) => ({ value: s.co2.toFixed(0) })) }],
    trendlines: [
      {
        line: [
          { startvalue: String(CO2_CAUTION), color: toneHex("warn", mode), displayvalue: "Caution", dashed: "1", thickness: "1", valueOnRight: "1" },
          { startvalue: String(CO2_ALARM), color: toneHex("bad", mode), displayvalue: "Alarm", dashed: "1", thickness: "1", valueOnRight: "1" },
        ],
      },
    ],
  };
}

export const co2Feed = (s: Sample, narrow: boolean) => `&label=${clock(s.tick)}&showLabel=${showLabel(s.tick, narrow)}&value=${s.co2.toFixed(0)}`;

/** `high` switches to a storm scale fixed at 55,000 µSv/h, so the axis labels get room before the peak arrives. */
export function radSource(h: Sample[], mode: ChartMode, narrow: boolean, high: boolean) {
  return {
    chart: {
      ...stream(mode),
      paletteColors: `${SERIES.blue[mode]},${SERIES.purple[mode]}`,
      yAxisMinValue: "0",
      yAxisMaxValue: high ? "55000" : "120",
      numberSuffix: " µSv/h",
      ...(high ? { formatNumberScale: "1", numberScaleValue: "1000", numberScaleUnit: "K", decimals: "1" } : {}),
      plotToolText: "$label, $seriesName <b>$dataValue</b>",
    },
    categories: categories(h, narrow),
    dataset: [
      { seriesname: "Habitat", data: h.map((s) => ({ value: s.habitat.toFixed(0) })) },
      { seriesname: "Crew average", data: h.map((s) => ({ value: s.crew.toFixed(0) })) },
    ],
    trendlines: high
      ? [{ line: [{ startvalue: String(RAD_ALARM), color: toneHex("bad", mode), displayvalue: "Alarm", dashed: "1", thickness: "1", valueOnRight: "1" }] }]
      : [],
  };
}

export const radFeed = (s: Sample, narrow: boolean) =>
  `&label=${clock(s.tick)}&showLabel=${showLabel(s.tick, narrow)}&value=${s.habitat.toFixed(0)}|${s.crew.toFixed(0)}`;

export function powerSource(h: Sample[], mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...stream(mode),
      paletteColors: `${SERIES.teal[mode]},${SERIES.purple[mode]}`,
      yAxisMinValue: "14",
      yAxisMaxValue: "22",
      numberSuffix: " kW",
      decimals: "1",
      forceDecimals: "1",
      plotToolText: "$label, $seriesName <b>$dataValue</b>",
    },
    categories: categories(h, narrow),
    dataset: [
      { seriesname: "Generation", data: h.map((s) => ({ value: s.gen.toFixed(2) })) },
      { seriesname: "Load", data: h.map((s) => ({ value: s.load.toFixed(2) })) },
    ],
  };
}

export const powerFeed = (s: Sample, narrow: boolean) =>
  `&label=${clock(s.tick)}&showLabel=${showLabel(s.tick, narrow)}&value=${s.gen.toFixed(2)}|${s.load.toFixed(2)}`;

/** Heart-rate sparkline for one crew member. */
export function sparkSource(values: number[], mode: ChartMode) {
  const color = SERIES.purple[mode];
  return {
    chart: {
      ...chartSkin(mode),
      bgAlpha: "0",
      canvasBgAlpha: "0",
      lineColor: color,
      lineThickness: "1.5",
      showOpenAnchor: "0",
      showCloseAnchor: "1",
      showHighAnchor: "0",
      showLowAnchor: "0",
      closeColor: color,
      anchorRadius: "2.5",
      showOpenValue: "0",
      showCloseValue: "0",
      showHighLowValue: "0",
      setAdaptiveYMin: "1",
      chartLeftMargin: "0",
      chartRightMargin: "4",
      chartTopMargin: "4",
      chartBottomMargin: "4",
      periodLength: "0",
      animation: "0",
      numberSuffix: " bpm",
      decimals: "0",
      plotToolText: "$dataValue",
    },
    dataset: [{ data: values.map((v) => ({ value: v.toFixed(1) })) }],
  };
}

/** One-way and round-trip light time across the whole mission, past solid and future dashed. */
export function lightSource(today: number, mode: ChartMode, narrow: boolean) {
  const days = Array.from({ length: 49 }, (_, i) => i * 5);
  const step = narrow ? 60 : 30;
  const category: object[] = [];
  days.forEach((d, i) => {
    if (i > 0 && today > days[i - 1] && today <= d) {
      category.push({ vline: "true", label: "Today", linePosition: String((today - days[i - 1]) / 5), color: ink(mode), alpha: "60", thickness: "1", dashed: "0" });
    }
    if (d === ARRIVAL_DAY) {
      category.push({ vline: "true", label: "Mars orbit", linePosition: "1", color: toneHex("info", mode), alpha: "70", thickness: "1", dashed: "1" });
    }
    category.push({ label: String(d), showLabel: d % step === 0 ? "1" : "0" });
  });
  const point = (d: number, k: number) => ({ value: ((lightSeconds(d) * k) / 60).toFixed(2), dashed: d > today ? "1" : "0" });
  return {
    chart: {
      ...chartSkin(mode),
      showLegend: "0",
      drawAnchors: "0",
      lineThickness: "2",
      numDivLines: "3",
      yAxisMinValue: "0",
      numberSuffix: " min",
      decimals: "1",
      labelDisplay: "none",
      xAxisName: "Mission day",
      xAxisNameFontSize: "11",
      vLineLabelBgColor: mode === "dark" ? "#14161d" : "#ffffff",
      showVLineLabelBorder: "0",
      chartRightMargin: "8",
      plotToolText: "Day $label, $seriesName <b>$dataValue</b>",
      lineDashLen: "4",
      lineDashGap: "4",
    },
    categories: [{ category }],
    dataset: [
      { seriesname: "One way", color: SERIES.purple[mode], data: days.map((d) => point(d, 1)) },
      { seriesname: "Round trip", color: SERIES.teal[mode], data: days.map((d) => point(d, 2)) },
    ],
  };
}

const firstName = (name: string) => name.split(" ")[0];

/** Career dose for each crew member against the career limit. */
export function doseSource(ship: Ship, mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      showLegend: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: "650",
      numDivLines: narrow ? "2" : "4",
      numberSuffix: " mSv",
      decimals: "1",
      plotSpacePercent: "38",
      showPlotBorder: "1",
      plotBorderColor: mode === "dark" ? "#14161d" : "#ffffff",
      plotBorderThickness: "1",
      plotBorderAlpha: "100",
      animation: "0",
      plotToolText: "$label, $seriesName <b>$dataValue</b>",
      chartRightMargin: "10",
    },
    categories: [{ category: CREW.map((c) => ({ label: firstName(c.name) })) }],
    dataset: [
      { seriesname: "Before this mission", color: SERIES.quiet[mode], data: CREW.map((c) => ({ value: String(c.prior) })) },
      { seriesname: "This mission", color: SERIES.purple[mode], data: ship.crew.map((v) => ({ value: (v.mission - v.event).toFixed(1) })) },
      { seriesname: "Solar event", color: SERIES.pink[mode], data: ship.crew.map((v) => ({ value: v.event.toFixed(2) })) },
    ],
    trendlines: [{ line: [{ startvalue: String(CAREER_LIMIT), color: toneHex("bad", mode), displayvalue: " ", thickness: "1.5", dashed: "1" }] }],
  };
}

export interface Supply {
  name: string;
  days: number;
  tone: Tone;
}

/** Days of supply for each consumable at the current rate of use. */
export function supplySource(items: Supply[], daysLeft: number, mode: ChartMode) {
  const max = Math.max(320, ...items.map((s) => s.days + 20));
  return {
    chart: {
      ...chartSkin(mode),
      showLegend: "0",
      showValues: "1",
      valueFontColor: ink(mode),
      placeValuesInside: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: String(Math.ceil(max / 40) * 40),
      numDivLines: "3",
      numberSuffix: " d",
      decimals: "0",
      plotSpacePercent: "45",
      animation: "0",
      plotToolText: "$label <b>$dataValue</b> of supply",
      chartRightMargin: "14",
    },
    data: items.map((s) => ({ label: s.name, value: s.days.toFixed(0), color: toneHex(s.tone === "info" ? "ok" : s.tone, mode) })),
    trendlines: [
      {
        line: [
          { startvalue: daysLeft.toFixed(1), color: ink(mode), alpha: "55", displayvalue: " ", thickness: "1", dashed: "1" },
          { startvalue: (daysLeft + RESERVE_DAYS).toFixed(1), color: toneHex("warn", mode), displayvalue: " ", thickness: "1", dashed: "1" },
        ],
      },
    ],
  };
}

const METRIC_TEXT: Record<Metric, { name: string; unit: string; decimals: string }> = {
  air: { name: "Air", unit: " °C", decimals: "1" },
  pa: { name: "Pressure", unit: " Pa", decimals: "1" },
};

/** A replay step as the stream labels it: the sol and its Mars hour. */
function stepLabel(k: number) {
  const { sol, hour } = stepAt(k);
  // No commas: the real-time feed reads a comma as a second point. Midnight is just the sol, to keep axis labels short.
  return { label: hour === 0 ? `Sol ${solNumber(sol)}` : `Sol ${solNumber(sol)} ${hourLabel(hour)}`, showLabel: hour === 0 ? "1" : "0" };
}

const cell = (v: number | null) => (v === null ? "" : v.toFixed(1));

/** Perseverance's air temperature or pressure by Mars hour, the last three sols up to replay step `k`. */
export function jezeroSource(k: number, metric: Metric, mode: ChartMode) {
  const color = metric === "air" ? SERIES.pink[mode] : SERIES.blue[mode];
  const steps = Array.from({ length: WINDOW }, (_, i) => k - WINDOW + 1 + i);
  const [min, max] = RANGE[metric];
  const text = METRIC_TEXT[metric];
  return {
    chart: {
      ...stream(mode),
      refreshInterval: String((TICKS_PER_STEP * TICK_MS) / 1000),
      updateInterval: String((TICKS_PER_STEP * TICK_MS) / 1000),
      numDisplaySets: String(WINDOW),
      paletteColors: color,
      yAxisMinValue: String(min),
      yAxisMaxValue: String(max),
      numberSuffix: text.unit,
      decimals: text.decimals,
      plotToolText: `$label ${text.name.toLowerCase()} <b>$dataValue</b>`,
    },
    categories: [{ category: steps.map(stepLabel) }],
    dataset: [{ seriesname: text.name, data: steps.map((s) => ({ value: cell(valueAt(s, metric)) })) }],
  };
}

export function jezeroFeed(k: number, metric: Metric) {
  const { label, showLabel } = stepLabel(k);
  return `&label=${label}&showLabel=${showLabel}&value=${cell(valueAt(k, metric))}`;
}

/** Metres driven on each sol of the replay, with the odometer on the right axis. Sols after `sol` are faint. */
export function drivesSource(sol: number, mode: ChartMode, narrow: boolean) {
  const every = narrow ? 33 : 20;
  const category: object[] = [];
  SOL_DRIVE.forEach((_, i) => {
    if (solNumber(i) === MARATHON_SOL) {
      category.push({ vline: "true", label: "Marathon", linePosition: "1", color: toneHex("warn", mode), alpha: "80", thickness: "1", dashed: "1" });
    }
    category.push({ label: String(solNumber(i)), showLabel: i % every === 0 ? "1" : "0" });
  });
  return {
    chart: {
      ...chartSkin(mode),
      showLegend: "0",
      animation: "0",
      labelDisplay: "none",
      numDivLines: "3",
      yAxisMinValue: "0",
      yAxisMaxValue: "400",
      numberSuffix: " m",
      decimals: "0",
      sYAxisMinValue: "42",
      sYAxisMaxValue: "45.5",
      sNumberSuffix: " km",
      sDecimals: "1",
      sForceDecimals: "1",
      plotSpacePercent: "20",
      drawAnchors: "0",
      lineThickness: "2",
      lineDashLen: "4",
      lineDashGap: "4",
      showDivLineSecondaryValue: "0",
      vLineLabelBgColor: mode === "dark" ? "#14161d" : "#ffffff",
      showVLineLabelBorder: "0",
      chartRightMargin: "4",
      plotToolText: "Sol $label, $seriesName <b>$dataValue</b>",
    },
    categories: [{ category }],
    dataset: [
      {
        seriesname: "Drive",
        renderAs: "column",
        // Sols still to come stay faint, so the whole window reads at once and the replay fills it in.
        data: SOL_DRIVE.map((m, i) => ({ value: m.toFixed(1), color: i === sol ? SERIES.purple[mode] : i < sol ? SERIES.teal[mode] : SERIES.quiet[mode] })),
      },
      {
        seriesname: "Odometer",
        renderAs: "line",
        parentYAxis: "S",
        color: SERIES.blue[mode],
        data: SOL_ODOMETER.map((m, i) => ({ value: (m / 1000).toFixed(3), ...(i > sol ? { dashed: "1", alpha: "45" } : {}) })),
      },
    ],
  };
}
