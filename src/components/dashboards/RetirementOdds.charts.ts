import { toneHex, type Tone } from "@/components/dashboards/kit";
import { chartSkin, type ChartMode } from "@/lib/skins";
import { histogram, money, PATHS, points, type Outcome, type ScenarioId, type Summary, type TornadoRow, type View } from "@/components/dashboards/RetirementOdds.sim";

const BRAND = "#6d4bff";

/** Success thresholds for the verdict and the gauge bands. */
const ON_TRACK = 0.85;
const BORDERLINE = 0.7;

export function verdict(success: number): { tone: Tone; text: string } {
  if (success >= ON_TRACK) return { tone: "ok", text: "On track" };
  if (success >= BORDERLINE) return { tone: "warn", text: "Borderline" };
  return { tone: "bad", text: "At risk" };
}

export function palette(mode: ChartMode) {
  const dark = mode === "dark";
  return {
    brand: BRAND,
    line: dark ? "#b9a6ff" : "#4a2fd6",
    teal: dark ? "#28d9c5" : "#0a8f82",
    ink: dark ? "#e8ebf2" : "#14161d",
    muted: dark ? "#9098aa" : "#5a6175",
    soft: dark ? "#4a5163" : "#c3c9d6",
    ok: toneHex("ok", mode),
    warn: toneHex("warn", mode),
    bad: toneHex("bad", mode),
    info: toneHex("info", mode),
  };
}

const MONEY_FORMAT = {
  numberPrefix: "$",
  formatNumberScale: "1",
  numberScaleValue: "1000,1000,1000",
  numberScaleUnit: "K,M,B",
  decimals: "1",
  forceDecimals: "0",
};

const pct = (share: number) => `${Math.round(share * 100)}%`;

function axisTop(max: number, divisions: number): number {
  const raw = max / divisions;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((s) => s * magnitude >= raw) ?? 10;
  return step * magnitude * divisions;
}

function scaleAt(o: Outcome, view: View, t: number): number {
  return view === "nominal" ? o.deflator[Math.min(t, o.deflator.length - 1)] : 1;
}

function vline(color: string, label: string, align: "left" | "right") {
  return {
    vline: "true",
    linePosition: "0",
    color,
    thickness: "1",
    dashed: "1",
    dashLen: "3",
    dashGap: "3",
    alpha: "70",
    label,
    labelPosition: "0",
    labelHAlign: align,
    labelVAlign: "top",
    labelColor: color,
    showLabelBackground: "0",
    showLabelBorder: "0",
  };
}

interface Mark {
  age: number;
  label: string;
  color: string;
}

/** Age categories with dashed markers. With two markers the first label sits left of its line so they never collide. */
function ageCategories(from: number, to: number, every: number, marks: Mark[]) {
  const sorted = [...marks].sort((x, y) => x.age - y.age);
  const category: object[] = [];
  for (let age = from; age <= to; age += 1) {
    category.push({ label: String(age), showLabel: age % every === 0 ? "1" : "0" });
    sorted.forEach((m, i) => {
      if (m.age === age) category.push(vline(m.color, m.label, sorted.length > 1 && i === 0 ? "right" : "left"));
    });
  }
  return [{ category }];
}

const BASE_CHART = (mode: ChartMode) => ({
  ...chartSkin(mode),
  showLegend: "0",
  chartLeftMargin: "4",
  chartRightMargin: "8",
  chartTopMargin: "18",
  chartBottomMargin: "6",
  animation: "1",
  animationDuration: "0.35",
});

/** Percentile fan of the portfolio by age, with the median and worst 10% drawn as lines. */
export function fanSource(mode: ChartMode, o: Outcome, ref: Outcome | null, view: View, narrow: boolean, firstYear: number) {
  const c = palette(mode);
  const n = o.p50.length;
  const k = (t: number) => scaleAt(o, view, t);
  let peak = 1_000;
  for (let t = 0; t < n; t += 1) {
    peak = Math.max(peak, o.p90[t] * k(t));
    if (ref) peak = Math.max(peak, ref.p50[t] * scaleAt(ref, view, t));
  }
  const top = axisTop(peak * 1.04, 4);
  const hasPension = o.pension.some((v) => v > 0);
  const marks: Mark[] = [{ age: o.retireAge, label: "Retire", color: c.muted }];
  if (hasPension && o.pensionAge !== o.retireAge && o.pensionAge < o.endAge) marks.push({ age: o.pensionAge, label: "Pension", color: c.teal });
  const v = (arr: Float64Array, t: number) => Math.max(0, arr[t] * k(t));
  const head = (t: number) => `<b>Age ${o.age + t}</b>, ${firstYear + t}`;
  const band = (name: string, alpha: string, value: (t: number) => number, tip: (t: number) => string) => ({
    seriesName: name,
    color: BRAND,
    alpha,
    data: Array.from({ length: n }, (_, t) => ({ value: Math.max(0, value(t)), toolText: tip(t) })),
  });
  const line = (name: string, color: string, values: (t: number) => number, dashed: boolean, thickness: string, tip: (t: number) => string) => ({
    seriesName: name,
    renderAs: "line",
    parentYAxis: "S",
    color,
    lineThickness: thickness,
    dashed: dashed ? "1" : "0",
    dashLen: "5",
    dashGap: "4",
    drawAnchors: "1",
    anchorRadius: "4",
    anchorAlpha: "0",
    anchorHoverRadius: "5",
    anchorBgHoverColor: color,
    data: Array.from({ length: n }, (_, t) => ({ value: values(t), toolText: tip(t) })),
  });

  const dataset = [
    band("Lowest 10%", "0", (t) => v(o.p10, t), head),
    band("10th to 25th", mode === "dark" ? "22" : "16", (t) => v(o.p25, t) - v(o.p10, t), (t) => `25th: ${money(v(o.p25, t))}`),
    band("25th to 75th", mode === "dark" ? "46" : "34", (t) => v(o.p75, t) - v(o.p25, t), (t) => `75th: ${money(v(o.p75, t))}`),
    band("75th to 90th", mode === "dark" ? "22" : "16", (t) => v(o.p90, t) - v(o.p75, t), (t) => `90th: ${money(v(o.p90, t))}`),
    line("Median", c.line, (t) => v(o.p50, t), false, "2.5", (t) => `Median: ${money(v(o.p50, t))}`),
    line("Worst 10%", c.warn, (t) => v(o.p10, t), true, "2", (t) => `Worst 10%: ${money(v(o.p10, t))}`),
  ];
  if (ref) {
    const rv = (t: number) => Math.max(0, ref.p50[t] * scaleAt(ref, view, t));
    dataset.push(line("Base median", c.muted, rv, true, "1.5", (t) => `Base plan median: ${money(rv(t))}`));
  }

  return {
    chart: {
      ...BASE_CHART(mode),
      ...MONEY_FORMAT,
      drawCrossLine: "1",
      crossLineAlpha: mode === "dark" ? "14" : "10",
      showHoverEffect: "0",
      chartBottomMargin: "4",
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
      labelDisplay: "none",
      xAxisName: narrow ? "" : "Age",
    },
    categories: ageCategories(o.age, o.endAge, narrow ? 10 : 5, marks),
    dataset,
  };
}

/** Plan success, with the base plan as a faint second needle while a stress test is applied. */
export function gaugeSource(mode: ChartMode, value: number, ref: number | null) {
  const c = palette(mode);
  const dial = [{ value: String(value), bgColor: c.ink, borderAlpha: "0", baseWidth: "7", topWidth: "1", radius: "98", rearExtension: "0", showValue: "1" }];
  if (ref !== null) dial.push({ value: String(ref), bgColor: c.muted, borderAlpha: "0", baseWidth: "4", topWidth: "1", radius: "90", rearExtension: "0", showValue: "0" });
  return {
    chart: {
      ...chartSkin(mode),
      lowerLimit: "0",
      upperLimit: "100",
      numberSuffix: "%",
      showValue: "1",
      valueBelowPivot: "1",
      valueFontSize: "28",
      valueFontColor: c.ink,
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
      majorTMColor: c.muted,
      minorTMColor: c.muted,
      majorTMAlpha: "70",
      minorTMAlpha: "40",
      majorTMThickness: "1.5",
      tickValueDistance: "8",
      placeTicksInside: "0",
      placeValuesInside: "0",
      tickValueStep: "1",
      pivotRadius: "7",
      pivotFillColor: c.ink,
      pivotFillMix: "{light-0}",
      pivotBorderThickness: "0",
      showPivotBorder: "0",
      chartTopMargin: "4",
      chartBottomMargin: "20",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      showToolTip: "0",
      animation: "1",
    },
    colorRange: {
      color: [
        { minValue: "0", maxValue: String(BORDERLINE * 100), code: c.bad, alpha: "85" },
        { minValue: String(BORDERLINE * 100), maxValue: String(ON_TRACK * 100), code: c.warn, alpha: "85" },
        { minValue: String(ON_TRACK * 100), maxValue: "100", code: c.ok, alpha: "85" },
      ],
    },
    dials: { dial },
  };
}

/** Success under each stress test, with the base plan as a reference line. */
export function stressSource(mode: ChartMode, rows: Summary[], labels: Record<ScenarioId, string>, active: ScenarioId) {
  const c = palette(mode);
  const base = rows.find((r) => r.scenario === "base")?.success ?? 0;
  return {
    chart: {
      ...BASE_CHART(mode),
      numberSuffix: "%",
      decimals: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: "100",
      adjustDiv: "0",
      numDivLines: "3",
      showValues: "1",
      placeValuesInside: "0",
      valueFontColor: c.ink,
      valueFontSize: "12",
      plotSpacePercent: "38",
      showHoverEffect: "1",
      chartRightMargin: "18",
      chartTopMargin: "8",
      chartBottomMargin: "4",
    },
    data: rows.map((r) => {
      const tone = verdict(r.success).tone;
      return {
        label: labels[r.scenario],
        value: (r.success * 100).toFixed(1),
        color: c[tone],
        alpha: r.scenario === active ? "100" : "55",
        toolText: `<b>${labels[r.scenario]}</b>{br}Success ${pct(r.success)}${r.scenario === "base" ? "" : `, ${points(r.success - base)}`}`,
      };
    }),
    trendlines: [
      {
        line: [
          {
            startValue: String(base * 100),
            color: c.muted,
            thickness: "1.5",
            dashed: "1",
            dashLen: "4",
            dashGap: "3",
            alpha: "90",
            displayValue: "Base",
            valueOnTop: "1",
          },
        ],
      },
    ],
  };
}

/** Change in success when each input moves one step lower or higher. Longest bars first. */
export function tornadoSource(mode: ChartMode, rows: TornadoRow[], base: number, narrow: boolean) {
  const c = palette(mode);
  const reach = Math.max(3, rows.reduce((m, r) => Math.max(m, Math.abs(r.low - base), Math.abs(r.high - base)), 0) * 100);
  const raw = reach / 3;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 5, 10].find((x) => x * magnitude >= raw) ?? 10) * magnitude;
  const limit = Math.ceil(reach / step) * step;
  const bar = (r: TornadoRow, value: number, text: string) => ({
    value: ((value - base) * 100).toFixed(1),
    toolText: `<b>${text}</b>{br}Success ${pct(value)}, ${points(value - base)}`,
  });
  return {
    chart: {
      ...BASE_CHART(mode),
      decimals: "0",
      forceDecimals: "0",
      yAxisMinValue: String(-limit),
      yAxisMaxValue: String(limit),
      adjustDiv: "0",
      numDivLines: String(Math.round((2 * limit) / step) - 1),
      showZeroPlane: "1",
      zeroPlaneColor: c.muted,
      zeroPlaneAlpha: "60",
      zeroPlaneThickness: "1",
      plotSpacePercent: "28",
      showHoverEffect: "1",
      chartTopMargin: "4",
      chartBottomMargin: "4",
      labelFontSize: narrow ? "10" : "11",
    },
    categories: [{ category: rows.map((r) => ({ label: narrow ? r.short : r.label })) }],
    dataset: [
      { seriesName: "Lower setting", color: c.info, data: rows.map((r) => bar(r, r.low, r.lowText)) },
      { seriesName: "Higher setting", color: BRAND, data: rows.map((r) => bar(r, r.high, r.highText)) },
    ],
  };
}

/** Median yearly spending split into pension and portfolio, with the gap to the target and the worst 10%. */
export function incomeSource(mode: ChartMode, o: Outcome, view: View, narrow: boolean) {
  const c = palette(mode);
  const retireAt = o.retireAge - o.age;
  const n = o.spendMid.length;
  const k = (r: number) => scaleAt(o, view, retireAt + r);
  const rows = Array.from({ length: n }, (_, r) => {
    const pension = o.pension[r] * k(r);
    const mid = o.spendMid[r] * k(r);
    const target = o.spending * k(r);
    return { age: o.retireAge + r, pension, portfolio: Math.max(0, mid - pension), gap: Math.max(0, target - mid), target, low: o.spendLow[r] * k(r) };
  });
  let peak = 1_000;
  for (const row of rows) peak = Math.max(peak, row.pension + row.portfolio + row.gap, row.target);
  const top = axisTop(peak * 1.08, 4);
  const head = (age: number) => `<b>Age ${age}</b>`;
  return {
    chart: {
      ...BASE_CHART(mode),
      ...MONEY_FORMAT,
      drawCrossLine: "1",
      crossLineAlpha: mode === "dark" ? "14" : "10",
      yAxisMinValue: "0",
      yAxisMaxValue: String(top),
      adjustDiv: "0",
      numDivLines: "3",
      plotSpacePercent: narrow ? "20" : "28",
      showHoverEffect: "0",
      labelDisplay: "none",
      chartBottomMargin: "4",
      xAxisName: narrow ? "" : "Age",
    },
    categories: ageCategories(o.retireAge, o.retireAge + n - 1, narrow ? 10 : 5, []),
    dataset: [
      { seriesName: "Pension", color: c.teal, data: rows.map((r) => ({ value: r.pension, toolText: `${head(r.age)}{br}Pension: ${money(r.pension)}` })) },
      { seriesName: "Portfolio", color: BRAND, data: rows.map((r) => ({ value: r.portfolio, toolText: `Portfolio: ${money(r.portfolio)}` })) },
      { seriesName: "Shortfall", color: c.bad, alpha: "45", data: rows.map((r) => ({ value: r.gap, toolText: `Below target: ${money(r.gap)}` })) },
      {
        seriesName: "Target",
        renderAs: "line",
        color: c.ink,
        lineThickness: "1.5",
        dashed: "1",
        dashLen: "5",
        dashGap: "4",
        drawAnchors: "0",
        data: rows.map((r) => ({ value: r.target, toolText: `Target: ${money(r.target)}` })),
      },
      {
        seriesName: "Worst 10%",
        renderAs: "line",
        color: c.warn,
        lineThickness: "2",
        drawAnchors: "0",
        data: rows.map((r) => ({ value: r.low, toolText: `Worst 10%: ${money(r.low)}` })),
      },
    ],
  };
}

/** Median and worst 10% portfolio paths for two plans on the same markets. */
export function compareSource(mode: ChartMode, a: Outcome, b: Outcome, view: View, narrow: boolean) {
  const c = palette(mode);
  const n = Math.min(a.p50.length, b.p50.length);
  const at = (o: Outcome, arr: Float64Array, t: number) => Math.max(0, arr[t] * scaleAt(o, view, t));
  let peak = 1_000;
  for (let t = 0; t < n; t += 1) peak = Math.max(peak, at(a, a.p50, t), at(b, b.p50, t));
  const top = axisTop(peak * 1.06, 4);
  const markA: Mark = { age: a.retireAge, label: "A retires", color: c.line };
  const markB: Mark = { age: b.retireAge, label: "B retires", color: c.teal };
  const marks: Mark[] =
    a.retireAge === b.retireAge ? [{ age: a.retireAge, label: "Both retire", color: c.muted }] : a.retireAge < b.retireAge ? [markA, markB] : [markB, markA];
  const series = (name: string, o: Outcome, arr: Float64Array, color: string, dashed: boolean, first = false) => ({
    seriesName: name,
    color,
    lineThickness: dashed ? "1.5" : "2.5",
    dashed: dashed ? "1" : "0",
    dashLen: "5",
    dashGap: "4",
    alpha: dashed ? "80" : "100",
    data: Array.from({ length: n }, (_, t) => ({ value: at(o, arr, t), toolText: `${first ? `<b>Age ${a.age + t}</b>{br}` : ""}${name}: ${money(at(o, arr, t))}` })),
  });
  return {
    chart: {
      ...BASE_CHART(mode),
      ...MONEY_FORMAT,
      drawCrossLine: "1",
      crossLineAlpha: mode === "dark" ? "14" : "10",
      drawAnchors: "1",
      anchorAlpha: "0",
      anchorRadius: "4",
      anchorHoverRadius: "5",
      yAxisMinValue: "0",
      yAxisMaxValue: String(top),
      adjustDiv: "0",
      numDivLines: "3",
      labelDisplay: "none",
      chartBottomMargin: "4",
      xAxisName: narrow ? "" : "Age",
    },
    categories: ageCategories(a.age, a.age + n - 1, narrow ? 10 : 5, marks),
    dataset: [
      series("Plan A median", a, a.p50, c.line, false, true),
      series("Plan A worst 10%", a, a.p10, c.line, true),
      series("Plan B median", b, b.p50, c.teal, false),
      series("Plan B worst 10%", b, b.p10, c.teal, true),
    ],
  };
}

/** Where every market ends: the portfolio left at the end age, with the markets that ran out first. */
export function histogramSource(mode: ChartMode, o: Outcome, view: View, narrow: boolean) {
  const c = palette(mode);
  const scale = view === "nominal" ? o.deflator[o.deflator.length - 1] : 1;
  const { empty, bins } = histogram(o.finals, scale);
  const every = Math.max(1, Math.round(bins.length / (narrow ? 3 : 5)));
  const last = bins.length - 1;
  const share = (count: number) => ((count / PATHS) * 100).toFixed(1);
  const data: object[] = [
    {
      label: "Ran out",
      value: share(empty),
      color: c.bad,
      alpha: "85",
      toolText: `<b>Ran out before ${o.endAge}</b>{br}${empty} of ${PATHS.toLocaleString("en-US")} markets`,
    },
  ];
  bins.forEach((bin, i) => {
    const range = i === last ? `${money(bin.from)} or more` : `${money(bin.from)} to ${money(bin.to)}`;
    data.push({
      label: money(bin.from),
      showLabel: i > 0 && i % every === 0 ? "1" : "0",
      value: share(bin.count),
      color: BRAND,
      alpha: "88",
      toolText: `<b>${range}</b>{br}${bin.count} of ${PATHS.toLocaleString("en-US")} markets`,
    });
  });
  return {
    chart: {
      ...BASE_CHART(mode),
      numberSuffix: "%",
      decimals: "1",
      yAxisValueDecimals: "0",
      drawCrossLine: "0",
      plotSpacePercent: "14",
      numDivLines: "3",
      labelDisplay: "none",
      rotateLabels: "0",
      chartBottomMargin: "4",
    },
    data,
  };
}

/** Share of markets still on track at each age of retirement, with the base plan while a stress test is applied. */
export function trackSource(mode: ChartMode, o: Outcome, ref: Outcome | null) {
  const c = palette(mode);
  const from = o.retireAge - o.age;
  const color = c[verdict(o.success).tone];
  const values = (out: Outcome) => Array.from({ length: o.onTrack.length - from }, (_, i) => out.onTrack[Math.min(from + i, out.onTrack.length - 1)] * 100);
  const mine = values(o);
  const dataset: object[] = [
    {
      seriesName: "On track",
      renderAs: "area",
      color,
      alpha: mode === "dark" ? "30" : "22",
      showPlotBorder: "1",
      plotBorderColor: color,
      plotBorderThickness: "2",
      plotBorderAlpha: "100",
      data: mine.map((v, i) => ({ value: v.toFixed(1), toolText: `<b>Age ${o.retireAge + i}</b>{br}On track: ${Math.round(v)}%` })),
    },
  ];
  if (ref) {
    dataset.push({
      seriesName: "Base plan",
      renderAs: "line",
      color: c.muted,
      lineThickness: "1.5",
      dashed: "1",
      dashLen: "4",
      dashGap: "3",
      drawAnchors: "0",
      data: values(ref).map((v) => ({ value: v.toFixed(1), toolText: `Base plan: ${Math.round(v)}%` })),
    });
  }
  return {
    chart: {
      ...BASE_CHART(mode),
      numberSuffix: "%",
      decimals: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: "100",
      adjustDiv: "0",
      numDivLines: "1",
      drawAnchors: "0",
      drawCrossLine: "1",
      crossLineAlpha: mode === "dark" ? "14" : "10",
      showHoverEffect: "0",
      labelDisplay: "none",
      chartTopMargin: "8",
      chartBottomMargin: "2",
    },
    categories: ageCategories(o.retireAge, o.endAge, 10, []),
    dataset,
  };
}
