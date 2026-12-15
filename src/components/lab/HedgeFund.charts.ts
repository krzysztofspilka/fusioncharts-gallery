import { chartSkin, type ChartMode } from "@/lib/skins";
import { REGIONS, STRATEGIES, type StrategyId } from "@/components/lab/HedgeFund.book";
import {
  clock,
  dayLabel,
  SCENARIOS,
  TICK_MS,
  type Expo,
  type Limit,
  type RangeView,
  type Sample,
  type ScenarioId,
  type Status,
} from "@/components/lab/HedgeFund.sim";

type Tones = Record<ChartMode, string>;

export const C = {
  ink: { dark: "#e8ebf2", light: "#14161d" },
  muted: { dark: "#9098aa", light: "#5a6175" },
  dim: { dark: "#6a7186", light: "#8990a2" },
  surface: { dark: "#14161d", light: "#ffffff" },
  track: { dark: "#232733", light: "#eceef4" },
  up: { dark: "#3dd68c", light: "#12915a" },
  down: { dark: "#ff5d6c", light: "#d92d43" },
  warn: { dark: "#f5a623", light: "#c27c00" },
  fund: { dark: "#8a6cff", light: "#6d4bff" },
  bench: { dark: "#7d8599", light: "#9aa1b2" },
  long: { dark: "#8a6cff", light: "#6d4bff" },
  short: { dark: "#28d9c5", light: "#0f9f90" },
} satisfies Record<string, Tones>;

const STRAT: Record<ChartMode, string[]> = {
  dark: ["#8a6cff", "#28d9c5", "#5b8def", "#f2c94c", "#ff6b9d", "#c39bff"],
  light: ["#6d4bff", "#0f9f90", "#3f74e0", "#c9971a", "#e0457b", "#9a63f0"],
};

export const strategyColor = (mode: ChartMode, i: number) => STRAT[mode][i];
export const statusColor = (mode: ChartMode, s: Status) => (s === "breach" ? C.down[mode] : s === "warn" ? C.warn[mode] : C.ink[mode]);
const signed = (v: number, digits = 2, suffix = "%") => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(digits)}${suffix}`;

const shortDate = (date: string) => {
  const [d, m, y] = dayLabel(date).split(" ");
  return `${d} ${m} ${y.slice(2)}`;
};

function ticks(count: number, target: number): (i: number) => boolean {
  const every = Math.max(1, Math.ceil(count / target));
  return (i) => (count - 1 - i) % every === 0 && i > 0;
}

const ALIGN = { canvasLeftMargin: "50", canvasRightMargin: "14" };
const MARK = { chartBottomMargin: "18" };

function niceAxis(values: number[], target = 4) {
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const raw = Math.max((hi - lo) / target, 0.5);
  const step = [1, 2, 2.5, 5, 10, 20, 25, 50, 100].find((s) => s >= raw) ?? 100;
  const min = Math.floor(lo / step) * step;
  const max = Math.ceil(hi / step) * step;
  return { min, max, divs: Math.max(1, Math.round((max - min) / step) - 1) };
}

export function navSource(view: RangeView, mode: ChartMode) {
  const axis = niceAxis([100, ...view.points.flatMap((p) => [p.fund, p.bench])]);
  return {
    chart: {
      ...chartSkin(mode),
      ...MARK,
      ...ALIGN,
      showLabels: "0",
      showLegend: "0",
      drawAnchors: "0",
      lineThickness: "2",
      yAxisMinValue: String(axis.min),
      yAxisMaxValue: String(axis.max),
      numDivLines: String(axis.divs),
      adjustDiv: "0",
      decimals: "2",
      yAxisValueDecimals: "0",
      chartTopMargin: "10",
      plotToolText: "$seriesName <b>$dataValue</b>",
    },
    categories: [{ category: view.points.map((p) => ({ label: shortDate(p.date) })) }],
    dataset: [
      {
        seriesname: "Fund",
        color: C.fund[mode],
        data: view.points.map((p) => ({ value: p.fund.toFixed(2), toolText: `<b>${dayLabel(p.date)}</b>{br}Fund <b>${p.fund.toFixed(2)}</b>` })),
      },
      {
        seriesname: "Benchmark",
        color: C.bench[mode],
        dashed: "1",
        lineThickness: "1.5",
        dashLen: "4",
        dashGap: "3",
        data: view.points.map((p) => ({ value: p.bench.toFixed(2), toolText: `Benchmark <b>${p.bench.toFixed(2)}</b>{br}Gap <b>${signed(p.fund - p.bench, 2, " pts")}</b>` })),
      },
    ],
    trendlines: [{ line: [{ startValue: "100", color: C.dim[mode], alpha: "50", thickness: "1", displayValue: " " }] }],
  };
}

export function ddSource(view: RangeView, mode: ChartMode, narrow: boolean) {
  const show = ticks(view.points.length, narrow ? 3 : 6);
  const low = Math.min(...view.points.map((p) => p.dd * 100));
  return {
    chart: {
      ...chartSkin(mode),
      ...MARK,
      ...ALIGN,
      showLegend: "0",
      labelDisplay: "none",
      numDivLines: "2",
      yAxisMaxValue: "0",
      yAxisMinValue: String(Math.min(-8, Math.floor(low - 0.5))),
      numberSuffix: "%",
      decimals: "2",
      yAxisValueDecimals: "0",
      plotFillColor: C.down[mode],
      plotFillAlpha: "24",
      showPlotBorder: "1",
      plotBorderColor: C.down[mode],
      plotBorderThickness: "1.5",
      plotBorderAlpha: "90",
      drawAnchors: "0",
      chartTopMargin: "10",
      plotToolText: "$label, drawdown <b>$dataValue</b>",
    },
    data: view.points.map((p, i) => ({ label: shortDate(p.date), value: (p.dd * 100).toFixed(2), showLabel: show(i) ? "1" : "0" })),
    trendlines: [
      {
        line: [
          { startValue: "-5", color: C.warn[mode], thickness: "1", dashed: "1", dashLen: "3", dashGap: "3", displayValue: " " },
          { startValue: "-7.5", color: C.down[mode], thickness: "1", dashed: "1", dashLen: "3", dashGap: "3", displayValue: " " },
        ],
      },
    ],
  };
}

export const intradayRange = (varUsd: number) => Math.max(20, Math.ceil((varUsd * 1.35) / 10) * 10);

const intradayLabel = (s: Sample) => ({ label: clock(s.minute), showLabel: s.minute % 30 === 0 ? "1" : "0" });

export function intradaySource(samples: Sample[], varUsd: number, range: number, mode: ChartMode) {
  return {
    chart: {
      ...chartSkin(mode),
      ...MARK,
      refreshInterval: String(TICK_MS / 1000),
      updateInterval: String(TICK_MS / 2000),
      animation: "0",
      numDisplaySets: String(WINDOW),
      showRealTimeValue: "0",
      showLegend: "0",
      drawAnchors: "0",
      lineThickness: "2",
      labelDisplay: "none",
      numberSuffix: "m",
      decimals: "1",
      yAxisValueDecimals: "0",
      yAxisMinValue: String(-range),
      yAxisMaxValue: String(range),
      numDivLines: "3",
      chartRightMargin: "10",
      plotToolText: "$seriesName <b>$dataValue</b>, $label",
    },
    categories: [{ category: samples.slice(-WINDOW).map(intradayLabel) }],
    dataset: [
      { seriesname: "Fund P&L", color: C.fund[mode], data: samples.slice(-WINDOW).map((s) => ({ value: s.pnl.toFixed(2) })) },
      { seriesname: "Market beta", color: C.bench[mode], dashed: "1", lineThickness: "1.5", data: samples.slice(-WINDOW).map((s) => ({ value: s.beta.toFixed(2) })) },
    ],
    trendlines: [
      {
        line: [
          { startValue: String(-varUsd), color: C.down[mode], thickness: "1", dashed: "1", dashLen: "4", dashGap: "3", displayValue: " " },
          { startValue: "0", color: C.dim[mode], alpha: "60", thickness: "1", displayValue: " " },
        ],
      },
    ],
  };
}

export function intradayFeed(s: Sample): string {
  const { label, showLabel } = intradayLabel(s);
  return `&label=${label}&showLabel=${showLabel}&value=${s.pnl.toFixed(2)}|${s.beta.toFixed(2)}`;
}

export function gaugeSource(l: Limit, mode: ChartMode) {
  const upper = l.limit * 1.5;
  return {
    chart: {
      ...chartSkin(mode),
      lowerLimit: "0",
      upperLimit: String(upper),
      numberSuffix: l.unit,
      decimals: String(l.digits),
      showTickValues: "0",
      showValue: "0",
      showGaugeBorder: "0",
      gaugeFillMix: "{light-0}",
      gaugeFillRatio: "100",
      gaugeInnerRadius: "78%",
      majorTMNumber: "7",
      minorTMNumber: "1",
      majorTMHeight: "6",
      minorTMHeight: "3",
      majorTMColor: C.dim[mode],
      minorTMColor: C.dim[mode],
      majorTMAlpha: "70",
      minorTMAlpha: "40",
      tickValueDistance: "5",
      pivotRadius: "5",
      pivotFillColor: C.ink[mode],
      pivotFillAlpha: "100",
      showPivotBorder: "0",
      chartTopMargin: "6",
      chartBottomMargin: "14",
      chartLeftMargin: "6",
      chartRightMargin: "6",
      animation: "1",
      animationDuration: "0.3",
      plotToolText: `${l.label} <b>$value${l.unit}</b>`,
    },
    colorRange: {
      color: [
        { minValue: "0", maxValue: String(l.warn), code: C.track[mode] },
        { minValue: String(l.warn), maxValue: String(l.limit), code: C.warn[mode], alpha: "85" },
        { minValue: String(l.limit), maxValue: String(upper), code: C.down[mode], alpha: "90" },
      ],
    },
    dials: { dial: [{ value: l.value.toFixed(3), bgColor: statusColor(mode, l.status), borderAlpha: "0", baseWidth: "6", topWidth: "1", radius: "88%", rearExtension: "0" }] },
  };
}

export const WINDOW = 150;

export function utilSource(lims: Limit[], mode: ChartMode) {
  const top = Math.max(125, Math.ceil(Math.max(...lims.map((l) => l.util * 100)) / 25) * 25);
  return {
    chart: {
      ...chartSkin(mode),
      ...MARK,
      numberSuffix: "%",
      decimals: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: String(top),
      numDivLines: String(top / 25 - 1),
      yAxisValueDecimals: "0",
      showValues: "1",
      valueFontSize: "10",
      valueFontColor: C.muted[mode],
      plotSpacePercent: "42",
      showLegend: "0",
      labelFontSize: "11",
      chartTopMargin: "2",
      chartRightMargin: "16",
      animationDuration: "0.35",
    },
    data: lims.map((l) => ({
      label: l.label,
      value: (l.util * 100).toFixed(0),
      color: l.status === "ok" ? C.bench[mode] : statusColor(mode, l.status),
      toolText: `<b>${l.label}</b>{br}${l.note}{br}${l.value.toFixed(l.digits)}${l.unit} of ${l.limit}${l.unit} limit{br}Utilisation <b>${(l.util * 100).toFixed(0)}%</b>`,
    })),
    trendlines: [
      {
        line: [
          { startValue: "80", color: C.warn[mode], thickness: "1", dashed: "1", dashLen: "3", dashGap: "3", displayValue: " " },
          { startValue: "100", color: C.down[mode], thickness: "1.5", displayValue: " " },
        ],
      },
    ],
  };
}

export function waterfallSource(view: RangeView, mode: ChartMode, selected: StrategyId | null, stress: { label: string; value: number } | null, narrow: boolean) {
  const steps = STRATEGIES.map((s, i) => {
    const v = view.contrib[i] * 100;
    return {
      label: s.short,
      value: v.toFixed(2),
      color: v >= 0 ? C.up[mode] : C.down[mode],
      alpha: selected && selected !== s.id ? "30" : "95",
      toolText: `${s.name}{br}Contribution <b>${signed(v)}</b> of NAV{br}Click to open positions`,
    };
  });
  return {
    chart: {
      ...chartSkin(mode),
      ...MARK,
      valueFontSize: "10",
      numberSuffix: "%",
      decimals: "2",
      yAxisValueDecimals: "1",
      showSumAtEnd: "0",
      connectorColor: C.dim[mode],
      connectorAlpha: "60",
      connectorDashed: "1",
      plotSpacePercent: "30",
      labelDisplay: narrow ? "rotate" : "wrap",
      slantLabel: "1",
      showValues: narrow ? "0" : "1",
      numVisiblePlot: String(STRATEGIES.length + (stress ? 3 : 2)),
      showLegend: "0",
      chartTopMargin: "14",
    },
    data: [
      ...steps,
      { label: "Fees", value: (-view.fee * 100).toFixed(2), color: C.dim[mode], toolText: `Fees and costs <b>${signed(-view.fee * 100)}</b>` },
      ...(stress ? [{ label: "Stress", value: (stress.value * 100).toFixed(2), color: stress.value < 0 ? C.down[mode] : C.up[mode], alpha: "60", toolText: `${stress.label} shock <b>${signed(stress.value * 100)}</b>` }] : []),
      { label: stress ? "Stressed" : "Net", isSum: "1", color: C.fund[mode], toolText: `Net return <b>$value</b>` },
    ],
  };
}

export function exposureSource(rows: Expo[], labels: string[], mode: ChartMode, narrow: boolean) {
  const pct = (v: number) => (v * 100).toFixed(1);
  return {
    chart: {
      ...chartSkin(mode),
      ...MARK,
      numberSuffix: "%",
      decimals: "1",
      yAxisValueDecimals: "0",
      showLegend: "0",
      labelDisplay: narrow ? "rotate" : "wrap",
      slantLabel: "1",
      plotSpacePercent: "45",
      drawAnchors: "1",
      chartTopMargin: "10",
      plotToolText: "$label, $seriesName <b>$dataValue</b>",
    },
    categories: [{ category: labels.map((label) => ({ label })) }],
    dataset: [
      { seriesname: "Long", color: C.long[mode], data: rows.map((r) => ({ value: pct(r.long) })) },
      { seriesname: "Short", color: C.short[mode], data: rows.map((r) => ({ value: pct(r.short) })) },
      {
        seriesname: "Net",
        renderAs: "line",
        color: C.ink[mode],
        lineThickness: "1",
        alpha: "0",
        drawAnchors: "1",
        anchorRadius: "5",
        anchorAlpha: "100",
        anchorBgAlpha: "100",
        anchorBgColor: C.ink[mode],
        anchorBorderColor: C.surface[mode],
        anchorBorderThickness: "2",
        data: rows.map((r) => ({ value: pct(r.net) })),
      },
    ],
  };
}

export const mapTop = (rows: Expo[]) => Math.ceil(Math.max(5, ...rows.map((r) => Math.abs(r.net) * 100)) / 5) * 5;

export function mapSource(rows: Expo[], mode: ChartMode) {
  const top = mapTop(rows);
  return {
    chart: {
      ...chartSkin(mode),
      showLabels: "0",
      showLegend: "0",
      entityBorderColor: C.surface[mode],
      entityBorderThickness: "1",
      entityFillHoverColor: C.warn[mode],
      entityFillHoverAlpha: "60",
      nullEntityColor: C.track[mode],
      nullEntityAlpha: "100",
      showEntityHoverEffect: "1",
      numberSuffix: "%",
      decimals: "1",
      chartTopMargin: "2",
      chartBottomMargin: "2",
      chartLeftMargin: "2",
      chartRightMargin: "2",
    },
    colorRange: {
      gradient: "1",
      minValue: String(-top),
      code: C.short[mode],
      color: [
        { maxValue: "0", code: C.track[mode] },
        { maxValue: String(top), code: C.long[mode] },
      ],
    },
    data: REGIONS.map((g, i) => {
      const r = rows[i];
      const empty = Math.abs(r.long) + Math.abs(r.short) < 1e-6;
      return empty
        ? { id: g.id, toolText: `${g.name}{br}No exposure` }
        : {
            id: g.id,
            value: (r.net * 100).toFixed(1),
            toolText: `<b>${g.name}</b>{br}Long ${signed(r.long * 100, 1)}{br}Short ${signed(r.short * 100, 1)}{br}Net <b>${signed(r.net * 100, 1)}</b>`,
          };
    }),
  };
}

export function heatmapSource(corr: number[][], labels: string[], short: string[], mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...chartSkin(mode),
      ...MARK,
      showValues: "1",
      valueFontSize: narrow ? "9" : "10",
      valueFontColor: C.ink[mode],
      decimals: "2",
      showLegend: "0",
      showPlotBorder: "1",
      plotBorderColor: C.surface[mode],
      plotBorderThickness: "2",
      plotBorderAlpha: "100",
      placeXAxisLabelsOnTop: "1",
      labelDisplay: "wrap",
      chartTopMargin: "4",
      plotToolText: "$rowLabel vs $columnLabel <b>$value</b>",
    },
    rows: { row: labels.map((label, i) => ({ id: `r${i}`, label })) },
    columns: { column: (narrow ? short : labels).map((label, i) => ({ id: `c${i}`, label })) },
    dataset: [
      {
        data: corr.flatMap((row, i) =>
          row.map((v, j) => ({ rowid: `r${i}`, columnid: `c${j}`, value: v.toFixed(2), displayValue: i === j ? " " : v.toFixed(2) })),
        ),
      },
    ],
    colorRange: {
      gradient: "1",
      minValue: "-1",
      code: C.short[mode],
      color: [
        { code: C.track[mode], maxValue: "0" },
        { code: C.long[mode], maxValue: "1" },
      ],
    },
  };
}

export function bubbleSource(view: RangeView, mode: ChartMode, selected: StrategyId | null, capital: number[], fund: { vol: number; ret: number; nav: number }) {
  const pts = [...view.strat.map((s) => ({ x: s.vol * 100, y: s.ret * 100 })), { x: fund.vol * 100, y: fund.ret * 100 }];
  const xStep = Math.max(...pts.map((p) => p.x)) > 25 ? 10 : 5;
  const xMax = Math.ceil(Math.max(...pts.map((p) => p.x)) / xStep) * xStep + xStep;
  const span = Math.max(...pts.map((p) => p.y)) - Math.min(0, ...pts.map((p) => p.y));
  const yStep = span > 40 ? 20 : span > 16 ? 10 : span > 6 ? 5 : 2;
  const yMin = Math.floor(Math.min(0, ...pts.map((p) => p.y)) / yStep) * yStep - yStep;
  const yMax = Math.ceil(Math.max(0, ...pts.map((p) => p.y)) / yStep) * yStep + yStep;
  return {
    chart: {
      ...chartSkin(mode),
      ...MARK,
      xAxisName: "Volatility, annualised",
      yAxisName: "Return on capital",
      xAxisMinValue: "0",
      xAxisMaxValue: String(xMax),
      yAxisMinValue: String(yMin),
      yAxisMaxValue: String(yMax),
      numDivLines: String((yMax - yMin) / yStep - 1),
      adjustDiv: "0",
      numberSuffix: "%",
      xNumberSuffix: "%",
      decimals: "1",
      yAxisValueDecimals: "0",
      showLegend: "0",
      showValues: "1",
      valueFontSize: "10",
      valueFontColor: C.ink[mode],
      plotFillAlpha: "65",
      showPlotBorder: "1",
      plotBorderThickness: "1.5",
      use3DLighting: "0",
      bubbleScale: "1.1",
      clipBubbles: "0",
      chartTopMargin: "10",
      chartRightMargin: "14",
    },
    categories: [
      {
        category: Array.from({ length: xMax / xStep + 1 }, (_, i) => ({ label: `${i * xStep}%`, x: String(i * xStep), showVerticalLine: "0" })),
      },
    ],
    dataset: [
      ...STRATEGIES.map((s, i) => ({
        seriesname: s.short,
        color: strategyColor(mode, i),
        plotBorderColor: strategyColor(mode, i),
        alpha: selected && selected !== s.id ? "25" : "70",
        data: [
          {
            x: pts[i].x.toFixed(2),
            y: pts[i].y.toFixed(2),
            z: capital[i].toFixed(0),
            displayValue: s.short,
            toolText: `<b>${s.name}</b>{br}Return ${signed(pts[i].y, 1)}{br}Volatility ${pts[i].x.toFixed(1)}%{br}Capital $${capital[i].toFixed(0)}m`,
          },
        ],
      })),
      {
        seriesname: "Fund",
        color: C.ink[mode],
        alpha: "12",
        plotBorderColor: C.ink[mode],
        plotBorderDashed: "1",
        data: [
          {
            x: pts[6].x.toFixed(2),
            y: pts[6].y.toFixed(2),
            z: fund.nav.toFixed(0),
            displayValue: "Fund",
            toolText: `<b>Whole fund</b>{br}Return ${signed(pts[6].y, 1)}{br}Volatility ${pts[6].x.toFixed(1)}%{br}NAV $${fund.nav.toFixed(0)}m`,
          },
        ],
      },
    ],
    trendlines: [{ line: [{ startValue: "0", color: C.dim[mode], alpha: "60", thickness: "1", displayValue: " " }] }],
  };
}

export function stressSource(matrix: number[][], mode: ChartMode, active: ScenarioId) {
  return {
    chart: {
      ...chartSkin(mode),
      ...MARK,
      numberPrefix: "$",
      numberSuffix: "m",
      decimals: "1",
      yAxisValueDecimals: "0",
      showLegend: "0",
      plotSpacePercent: "40",
      chartTopMargin: "6",
      plotToolText: "$label, $seriesName <b>$dataValue</b>",
    },
    categories: [{ category: SCENARIOS.map((s) => ({ label: s.label })) }],
    dataset: STRATEGIES.map((s, i) => ({
      seriesname: s.short,
      color: strategyColor(mode, i),
      data: SCENARIOS.map((sc, j) => ({ value: matrix[j][i].toFixed(1), alpha: active !== "live" && active !== sc.id ? "25" : "95" })),
    })),
    trendlines: [{ line: [{ startValue: "0", color: C.dim[mode], thickness: "1", displayValue: " " }] }],
  };
}

export function sparkSource(values: number[], color: string, mode: ChartMode, suffix: string, digits: number) {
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
      chartRightMargin: "3",
      chartTopMargin: "3",
      chartBottomMargin: "17",
      periodLength: "0",
      animation: "0",
      numberSuffix: suffix,
      decimals: String(digits),
      plotToolText: "$dataValue",
    },
    dataset: [{ data: values.map((v) => ({ value: v.toFixed(4) })) }],
  };
}

export function heroSource(nav: { date: string; nav: number }[], mode: ChartMode) {
  const data = nav.map((d) => ({ value: d.nav.toFixed(1) }));
  return {
    chart: {
      ...chartSkin(mode),
      bgAlpha: "0",
      canvasBgAlpha: "0",
      showLabels: "0",
      showYAxisValues: "0",
      numDivLines: "0",
      divLineAlpha: "0",
      showLegend: "0",
      setAdaptiveYMin: "1",
      usePlotGradientColor: "1",
      plotGradientColor: C.surface[mode],
      plotFillAngle: "90",
      plotFillRatio: "0,100",
      showPlotBorder: "0",
      drawAnchors: "0",
      lineThickness: "2",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      chartTopMargin: "6",
      chartBottomMargin: "16",
      numberPrefix: "$",
      numberSuffix: "m",
      decimals: "0",
      plotToolText: "$label, NAV <b>$dataValue</b>",
    },
    categories: [{ category: nav.map((d) => ({ label: shortDate(d.date) })) }],
    dataset: [
      { seriesname: "NAV area", renderAs: "area", color: C.fund[mode], alpha: "32", showToolTip: "0", data },
      { seriesname: "NAV", renderAs: "line", color: C.fund[mode], data },
    ],
  };
}

export const feedValue = (v: number) => `&value=${v.toFixed(3)}`;
