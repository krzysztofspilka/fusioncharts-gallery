import { toneHex } from "@/components/dashboards/kit";
import { mapHover } from "@/lib/map-hover";
import { chartSkin, type ChartMode } from "@/lib/skins";
import {
  baselineOf,
  budgetLeft,
  budgetPath,
  DEGRADED_BELOW,
  DOWN_BELOW,
  HEAT_COLS,
  HEAT_TICKS,
  MONTH_DAYS,
  P95_TARGET,
  QUEUE_BAD,
  QUEUE_WARN,
  REGIONS,
  SERVICES,
  showsLabel,
  slowBurn,
  TICK_MS,
  TODAY,
  WINDOW,
  WINDOW_SECONDS,
  type OpsState,
  type Sample,
  type Tone,
} from "@/components/dashboards/OpsCenter.sim";

export const SERIES = {
  rps: { dark: "#8a6cff", light: "#6d4bff" },
  p95: { dark: "#28d9c5", light: "#0fb5a4" },
  queue: { dark: "#5b8def", light: "#5b8def" },
  ideal: { dark: "#6a7186", light: "#8990a2" },
  actual: { dark: "#8a6cff", light: "#6d4bff" },
} as const;

export const TRAFFIC_MAX = { rps: 10000, p95: 2000 };
const ERRORS_FLOOR = 100;

export const tone = (mode: ChartMode, t: Tone) => toneHex(t, mode);

const surface = (mode: ChartMode) => (mode === "dark" ? "#14161d" : "#ffffff");
const tile = (mode: ChartMode) => (mode === "dark" ? "#1b1e27" : "#f1f3f8");
const ink = (mode: ChartMode) => (mode === "dark" ? "#e8ebf2" : "#14161d");
const hex = (color: string) => color.replace("#", "");
const ms = (v: number) => `${Math.round(v).toLocaleString("en-US")} ms`;

const cadence = {
  refreshInterval: String(TICK_MS / 1000),
  updateInterval: String(TICK_MS / 2000),
};

const showLabel = (s: Sample, narrow: boolean) => (showsLabel(s.time, narrow) ? "1" : "0");

function categories(samples: Sample[], mode: ChartMode, narrow: boolean) {
  return [
    {
      category: samples.flatMap((s) => [
        { label: s.label, showLabel: showLabel(s, narrow) },
        ...(s.marker ? [{ vline: "true", label: s.marker.text, color: tone(mode, s.marker.tone), dashed: "1", thickness: "1" }] : []),
      ]),
    },
  ];
}

function streamBase(mode: ChartMode, narrow: boolean) {
  return {
    ...chartSkin(mode),
    ...cadence,
    animation: "0",
    numDisplaySets: String(WINDOW),
    showRealTimeValue: "0",
    showLegend: "0",
    numDivLines: "3",
    labelDisplay: "none",
    showLabels: "1",
    xAxisName: narrow ? "" : `Last ${WINDOW_SECONDS} s`,
    xAxisNameFontSize: "11",
    yAxisNameFontSize: "11",
    chartLeftMargin: "2",
    chartRightMargin: "2",
    chartTopMargin: "10",
    vLineLabelBgColor: surface(mode),
    showVLineLabelBorder: "0",
    showToolTip: "0",
    formatNumberScale: "0",
    thousandSeparatorPosition: "3",
  };
}

function vline(marker: Sample["marker"], mode: ChartMode): string {
  if (!marker) return "";
  return `&vline=1&vLineLabel=${marker.text.replace(/[&=|]/g, " ")}&vLineColor=${hex(tone(mode, marker.tone))}&vLineDashed=1&vLineThickness=1`;
}

export function trafficSource(s: OpsState, mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...streamBase(mode, narrow),
      paletteColors: `${SERIES.rps[mode]},${SERIES.p95[mode]}`,
      pYAxisName: narrow ? "" : "Successful requests / s",
      sYAxisName: narrow ? "" : "p95 latency (ms)",
      pYAxisNameFontColor: SERIES.rps[mode],
      sYAxisNameFontColor: SERIES.p95[mode],
      pYAxisNameFontSize: "11",
      sYAxisNameFontSize: "11",
      pYAxisMinValue: "0",
      pYAxisMaxValue: String(TRAFFIC_MAX.rps),
      sYAxisMinValue: "0",
      sYAxisMaxValue: String(TRAFFIC_MAX.p95),
      sNumberSuffix: " ms",
      lineThickness: "2",
      drawAnchors: "0",
    },
    categories: categories(s.samples, mode, narrow),
    dataset: [
      { seriesname: "Successful requests / s", color: SERIES.rps[mode], anchorBgColor: SERIES.rps[mode], data: s.samples.map((x) => ({ value: String(x.rps) })) },
      { seriesname: "p95 latency", parentYAxis: "S", color: SERIES.p95[mode], anchorBgColor: SERIES.p95[mode], data: s.samples.map((x) => ({ value: String(x.p95) })) },
    ],
    trendlines: [{ line: [{ startValue: String(P95_TARGET), parentYAxis: "S", color: tone(mode, "warn"), alpha: "50", dashed: "1", thickness: "1" }] }],
  };
}

export function trafficFeed(x: Sample, mode: ChartMode, narrow: boolean): string {
  return `&label=${x.label}&showLabel=${showLabel(x, narrow)}&value=${x.rps}|${x.p95}${vline(x.marker, mode)}`;
}

export const ERROR_SERIES: { key: "e5xx" | "timeouts" | "rejected"; name: string; tone: Tone }[] = [
  { key: "e5xx", name: "Server errors", tone: "bad" },
  { key: "timeouts", name: "Timeouts", tone: "warn" },
  { key: "rejected", name: "Shed by the edge", tone: "info" },
];

export function errorsSource(s: OpsState, mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...streamBase(mode, narrow),
      yAxisName: narrow ? "" : "Failed requests / s",
      yAxisMinValue: "0",
      yAxisMaxValue: String(ERRORS_FLOOR),
      plotSpacePercent: "20",
    },
    categories: categories(s.samples, mode, true),
    dataset: ERROR_SERIES.map((e) => ({ seriesname: e.name, color: tone(mode, e.tone), data: s.samples.map((x) => ({ value: String(x[e.key]) })) })),
  };
}

/** The failed-requests panel is always narrow, so its time labels are spaced like the phone layout. */
export function errorsFeed(x: Sample, mode: ChartMode): string {
  return `&label=${x.label}&showLabel=${showLabel(x, true)}&value=${x.e5xx}|${x.timeouts}|${x.rejected}${vline(x.marker, mode)}`;
}

/** Error budget left over the 30-day window: the ideal straight line, the actual path and a projection at the 1 h burn rate. */
export function burnSource(s: OpsState, mode: ChartMode, narrow: boolean) {
  const path = budgetPath();
  const left = Math.max(0, budgetLeft(s));
  const slope = (slowBurn(s) * 100) / MONTH_DAYS;
  const days = Array.from({ length: MONTH_DAYS + 1 }, (_, d) => d);
  const projTone: Tone = left - slope * (MONTH_DAYS - TODAY) <= 0 ? "bad" : slope > 100 / MONTH_DAYS ? "warn" : "ok";
  const every = narrow ? 10 : 5;
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: "100",
      numDivLines: "3",
      numberSuffix: "%",
      decimals: "1",
      lineThickness: "2",
      drawAnchors: "1",
      anchorRadius: "4",
      anchorAlpha: "0",
      anchorBgAlpha: "0",
      xAxisName: narrow ? "" : "Day of the 30-day SLO window",
      xAxisNameFontSize: "11",
      chartTopMargin: "12",
      chartLeftMargin: "2",
      chartRightMargin: "8",
      labelDisplay: "none",
      plotToolText: "$seriesName{br}Day $label, <b>$dataValue</b> of budget left",
      vLineLabelBgColor: surface(mode),
      showVLineLabelBorder: "0",
    },
    categories: [
      {
        category: days.flatMap((d) => [
          { label: String(d), showLabel: d % every === 0 ? "1" : "0" },
          ...(d === TODAY ? [{ vline: "true", label: "Today", color: ink(mode), alpha: "35", dashed: "1", thickness: "1" }] : []),
        ]),
      },
    ],
    dataset: [
      {
        seriesname: "Ideal burn",
        color: SERIES.ideal[mode],
        dashed: "1",
        lineThickness: "1",
        data: days.map((d) => ({ value: (100 * (1 - d / MONTH_DAYS)).toFixed(2) })),
      },
      {
        seriesname: "Budget left",
        color: SERIES.actual[mode],
        data: days.map((d) =>
          d < TODAY
            ? { value: path[d].toFixed(2) }
            : d === TODAY
              ? { value: left.toFixed(2), anchorAlpha: "100", anchorBgAlpha: "100", anchorBgColor: SERIES.actual[mode], anchorBorderColor: surface(mode) }
              : { value: "" },
        ),
      },
      {
        seriesname: "Projected at the 1 h burn rate",
        color: tone(mode, projTone),
        dashed: "1",
        data: days.map((d) => (d < TODAY ? { value: "" } : { value: Math.max(0, left - slope * (d - TODAY)).toFixed(2) })),
      },
    ],
  };
}

export const HEAT_BANDS: { key: string; label: string; min: number; max: number }[] = [
  { key: "normal", label: "Normal", min: 0, max: 1.6 },
  { key: "slow", label: "1.6× slower", min: 1.6, max: 3 },
  { key: "slower", label: "3× slower", min: 3, max: 6 },
  { key: "worst", label: "6× or worse", min: 6, max: 1000 },
];

const HEAT_COLORS: Record<ChartMode, string[]> = {
  dark: ["#1f3a39", "#8a6418", "#c9621f", "#ff5d6c"],
  light: ["#d6efe9", "#f8cf7c", "#f2934a", "#e5384c"],
};

export const heatColor = (mode: ChartMode, i: number) => HEAT_COLORS[mode][i];

function heatLabel(i: number): string {
  const ago = (HEAT_COLS - 1 - i) * ((HEAT_TICKS * TICK_MS) / 1000);
  if (ago === 0) return "Now";
  return ago % 30 === 0 ? `−${ago} s` : "";
}

/** Latency of each service against its own normal, in 5 s columns. Rows run from the edge down to the database. */
export function heatSource(s: OpsState, mode: ChartMode, narrow: boolean) {
  const cols = Array.from({ length: HEAT_COLS }, (_, i) => i);
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showValues: "0",
      showLegend: "0",
      showPlotBorder: "1",
      plotBorderColor: surface(mode),
      plotBorderThickness: narrow ? "1" : "2",
      plotBorderAlpha: "100",
      plotFillAlpha: "100",
      chartTopMargin: "4",
      chartLeftMargin: "0",
      chartRightMargin: "4",
      chartBottomMargin: "22",
      labelFontSize: narrow ? "10" : "11",
      showXAxisLabels: "0",
      showHoverEffect: "1",
      plotFillHoverAlpha: "85",
    },
    rows: { row: SERVICES.map((sv) => ({ id: sv.id, label: sv.name })) },
    columns: { column: cols.map((i) => ({ id: `c${i}`, label: heatLabel(i) || " " })) },
    dataset: [
      {
        data: SERVICES.flatMap((sv, r) =>
          cols.map((i) => {
            const ratio = i < HEAT_COLS - 1 ? s.heat[r][i] : Math.max(s.heatAcc[r], s.m.services[r].ratio);
            const ago = (HEAT_COLS - 1 - i) * 5;
            return {
              rowid: sv.id,
              columnid: `c${i}`,
              value: ratio.toFixed(2),
              toolText: `<b>${sv.name}</b>{br}${ago ? `${ago} s ago` : "Now"}{br}p95 ${ms(ratio * baselineOf(sv.id))}, ${ratio.toFixed(1)}× normal`,
            };
          }),
        ),
      },
    ],
    colorRange: {
      gradient: "0",
      minValue: "0",
      color: HEAT_BANDS.map((b, i) => ({ code: HEAT_COLORS[mode][i], minValue: String(b.min), maxValue: String(b.max), label: b.label })),
    },
  };
}

/** Column positions on a phone, where four columns of nodes share about 310 px. */
const NARROW_X: Record<number, number> = { 8: 11.5, 30: 37, 56: 62.5, 86: 88 };

const NODE_FILL: Record<ChartMode, Record<Tone, string>> = {
  dark: { ok: "#232837", warn: "#4a3714", bad: "#4e1c25", info: "#1f2a4d" },
  light: { ok: "#f1f3f8", warn: "#fdebc8", bad: "#fbd5da", info: "#dfe6fd" },
};

/** Which way impact flows: a call edge takes the colour of the service it depends on. */
export function serviceMapSource(s: OpsState, mode: ChartMode, selected: string | null, narrow: boolean) {
  const stats = s.m.services;
  const byId = Object.fromEntries(SERVICES.map((sv, i) => [sv.id, stats[i]]));
  const edges = SERVICES.flatMap((sv) => sv.deps.map((d) => [sv.id, d] as const));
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
      chartTopMargin: "4",
      chartBottomMargin: "4",
      chartLeftMargin: "4",
      chartRightMargin: "4",
      canvasPadding: "0",
    },
    dataset: [
      {
        data: SERVICES.map((sv) => {
          const st = byId[sv.id];
          const color = st.tone === "ok" ? (mode === "dark" ? "#3a4152" : "#c3c9d6") : tone(mode, st.tone);
          const picked = selected === sv.id;
          return {
            id: sv.id,
            label: `${narrow ? sv.short : sv.name}{br}${ms(st.p95)}`,
            x: String(narrow ? NARROW_X[sv.x] ?? sv.x : sv.x),
            y: String(sv.y),
            shape: "rect",
            width: narrow ? "66" : "104",
            height: narrow ? "34" : "40",
            radius: narrow ? "46" : "56",
            color: NODE_FILL[mode][st.tone],
            alpha: "100",
            borderColor: picked ? ink(mode) : color,
            labelFontColor: ink(mode),
            labelFontBold: picked ? "1" : "0",
            toolText: `<b>${sv.name}</b>{br}${sv.role}{br}${st.status}, p95 ${ms(st.p95)}{br}Errors ${(st.err * 100).toFixed(2)}%`,
          };
        }),
      },
    ],
    connectors: [
      {
        stdThickness: "2",
        connector: edges.map(([from, to]) => {
          const t = byId[to].tone;
          const hot = t === "bad" || t === "warn";
          return {
            from,
            to,
            color: hot ? tone(mode, t) : mode === "dark" ? "#4a5163" : "#b3bac8",
            alpha: hot ? "95" : "80",
            strength: hot ? "1.4" : "0.8",
            arrowAtStart: "0",
            arrowAtEnd: "1",
            dashed: t === "info" ? "1" : "0",
            toolText: `${SERVICES.find((x) => x.id === from)?.name} calls ${SERVICES.find((x) => x.id === to)?.name}`,
          };
        }),
      },
    ],
  };
}

export function regionTone(s: OpsState, i: number): Tone {
  if (s.drained[i]) return s.fault[i] > 0.5 ? "bad" : "info";
  const h = s.m.regions[i].health;
  return h < DOWN_BELOW ? "bad" : h < DEGRADED_BELOW ? "warn" : "ok";
}

const LABEL_POS = ["right", "left", "top", "bottom"];

/** The four regions on a world map. Dashed connectors show traffic that was moved away from a drained region. */
export function mapSource(s: OpsState, mode: ChartMode) {
  const moved = REGIONS.map((reg, i) => Math.max(0, s.routing[i] - reg.share));
  const sources = REGIONS.map((_, i) => i).filter((i) => s.drained[i]);
  const connectors = sources.flatMap((from) =>
    REGIONS.map((_, to) => to)
      .filter((to) => moved[to] > 0.01)
      .map((to) => ({
        from: REGIONS[from].id,
        to: REGIONS[to].id,
        color: tone(mode, "info"),
        alpha: "80",
        thickness: String(Math.min(5, 1.5 + moved[to] * 15).toFixed(1)),
        dashed: "1",
        dashLen: "4",
        dashGap: "3",
        tooltext: `${Math.round(moved[to] * 100)}% of all traffic moved to ${REGIONS[to].id}`,
      })),
  );
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLabels: "0",
      showLegend: "0",
      entityFillColor: mode === "dark" ? "#262b38" : "#e3e7ef",
      // No area carries data, so with the shared hover nothing reacts and no grey hover fill appears.
      ...mapHover(mode),
      showEntityToolTip: "0",
      entityBorderColor: surface(mode),
      entityBorderThickness: "0.6",
      showMarkerLabels: "0",
      markerFontColor: ink(mode),
      markerLabelWrapWidth: "90",
      markerLabelWrapHeight: "20",
      markerRadius: "7",
      markerFillAlpha: "100",
      markerBorderColor: surface(mode),
      markerBorderThickness: "2",
      chartTopMargin: "0",
      chartBottomMargin: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
    },
    data: [],
    markers: {
      items: REGIONS.map((reg, i) => {
        const t = regionTone(s, i);
        const word = s.drained[i] ? "Drained" : t === "bad" ? "Down" : t === "warn" ? "Degraded" : "Healthy";
        return {
          id: reg.id,
          shapeid: "circle",
          x: String(reg.x),
          y: String(reg.y),
          label: reg.id,
          labelpos: LABEL_POS[i],
          fillcolor: tone(mode, t),
          tooltext: `<b>${reg.id}</b>, ${reg.city}{br}${word}, ${Math.round(s.routing[i] * 100)}% of traffic`,
        };
      }),
      connectors,
    },
  };
}

export function mapKey(s: OpsState): string {
  return REGIONS.map((_, i) => `${regionTone(s, i)}${Math.round(s.routing[i] * 20)}`).join("|");
}

export function bulbSource(health: number, region: string, mode: ChartMode) {
  return {
    chart: {
      ...chartSkin(mode),
      ...cadence,
      bgColor: tile(mode),
      canvasBgColor: tile(mode),
      lowerLimit: "0",
      upperLimit: "100",
      is3D: "0",
      showValue: "0",
      useColorNameAsValue: "1",
      showGaugeBorder: "0",
      gaugeFillAlpha: "100",
      chartTopMargin: "2",
      chartBottomMargin: "2",
      chartLeftMargin: "2",
      chartRightMargin: "2",
      plotToolText: `<b>${region}</b>{br}$value% health`,
      animation: "1",
      animationDuration: "0.35",
    },
    colorRange: {
      color: [
        { minValue: "0", maxValue: String(DOWN_BELOW), code: tone(mode, "bad"), label: "Down" },
        { minValue: String(DOWN_BELOW), maxValue: String(DEGRADED_BELOW), code: tone(mode, "warn"), label: "Degraded" },
        { minValue: String(DEGRADED_BELOW), maxValue: "100", code: tone(mode, "ok"), label: "Healthy" },
      ],
    },
    value: String(health),
  };
}

const gaugeBase = (mode: ChartMode) => ({
  ...chartSkin(mode),
  ...cadence,
  lowerLimit: "0",
  upperLimit: "100",
  numberSuffix: "%",
  showGaugeBorder: "0",
  gaugeFillMix: "{light-0}",
  gaugeFillRatio: "100",
  majorTMColor: mode === "dark" ? "#6a7186" : "#8990a2",
  minorTMColor: mode === "dark" ? "#6a7186" : "#8990a2",
  majorTMAlpha: "70",
  minorTMAlpha: "45",
  animation: "1",
  animationDuration: "0.35",
});

export function cpuSource(s: OpsState, mode: ChartMode) {
  return {
    chart: {
      ...gaugeBase(mode),
      showValue: "0",
      gaugeInnerRadius: "80%",
      majorTMNumber: "6",
      minorTMNumber: "3",
      majorTMHeight: "7",
      minorTMHeight: "4",
      tickValueDistance: "6",
      placeTicksInside: "0",
      pivotRadius: "6",
      pivotFillColor: ink(mode),
      pivotFillAlpha: "100",
      showPivotBorder: "0",
      chartTopMargin: "0",
      chartBottomMargin: "0",
      plotToolText: "Fleet CPU <b>$value%</b>",
    },
    colorRange: {
      color: [
        { minValue: "0", maxValue: "70", code: tone(mode, "ok"), alpha: "85" },
        { minValue: "70", maxValue: "85", code: tone(mode, "warn"), alpha: "90" },
        { minValue: "85", maxValue: "100", code: tone(mode, "bad"), alpha: "95" },
      ],
    },
    dials: { dial: [{ value: String(s.m.cpu), bgColor: ink(mode), borderAlpha: "0", baseWidth: "7", topWidth: "1", rearExtension: "0" }] },
  };
}

export function memorySource(s: OpsState, mode: ChartMode) {
  return {
    chart: {
      ...gaugeBase(mode),
      showValue: "0",
      pointerRadius: "7",
      pointerBgColor: ink(mode),
      pointerBorderAlpha: "0",
      gaugeRoundRadius: "4",
      ticksBelowGauge: "1",
      majorTMNumber: "5",
      minorTMNumber: "1",
      majorTMHeight: "5",
      minorTMHeight: "3",
      tickValueDistance: "4",
      chartTopMargin: "14",
      chartBottomMargin: "2",
      chartLeftMargin: "10",
      chartRightMargin: "14",
      plotToolText: "Memory <b>$value%</b>",
    },
    colorRange: {
      color: [
        { minValue: "0", maxValue: "75", code: tone(mode, "ok"), alpha: "70" },
        { minValue: "75", maxValue: "90", code: tone(mode, "warn"), alpha: "80" },
        { minValue: "90", maxValue: "100", code: tone(mode, "bad"), alpha: "90" },
      ],
    },
    pointers: { pointer: [{ value: String(s.m.memory) }] },
  };
}

export function queueSource(s: OpsState, mode: ChartMode) {
  return {
    chart: {
      ...gaugeBase(mode),
      upperLimit: "10000",
      numberSuffix: "",
      showValue: "0",
      cylFillColor: SERIES.queue[mode],
      cylGlassColor: mode === "dark" ? "#2a2f3d" : "#e9edf5",
      cylRadius: "26",
      cylYScale: "18",
      showTickMarks: "1",
      showTickValues: "1",
      majorTMNumber: "5",
      minorTMNumber: "1",
      tickValueDistance: "4",
      formatNumberScale: "1",
      chartTopMargin: "14",
      chartBottomMargin: "10",
      chartLeftMargin: "6",
      chartRightMargin: "6",
      plotToolText: "Queue <b>$value</b> jobs",
    },
    value: String(s.m.queue),
    trendpoints: {
      point: [
        { startValue: String(QUEUE_WARN), color: tone(mode, "warn"), thickness: "1", alpha: "70", dashed: "1" },
        { startValue: String(QUEUE_BAD), color: tone(mode, "bad"), thickness: "1", alpha: "70", dashed: "1" },
      ],
    },
  };
}

export const valueFeed = (v: number) => `&value=${v}`;
