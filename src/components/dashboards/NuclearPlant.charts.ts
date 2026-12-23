import { chartSkin, type ChartMode } from "@/lib/skins";
import { BANKS, FRAME_MS, LIMITS, rodLimit, WINDOW, type Plant, type Priority, type Sample } from "@/components/dashboards/NuclearPlant.sim";
import { OUTAGES, POWER, POWER_FIRST } from "@/components/dashboards/NuclearPlant.real";

export type Tone = 0 | Priority;

export const PAL = {
  dark: {
    ink: "#e8ebf2",
    mid: "#a3abbd",
    soft: "#737b8f",
    faint: "#3a4050",
    track: "#262a36",
    blue: "#7f9fcf",
    surface: "#14161d",
    tile: "#1b1e27",
    1: "#ff5d6c",
    2: "#ff9a3c",
    3: "#f2c94c",
    ok: "#3dd68c",
  },
  light: {
    ink: "#14161d",
    mid: "#596075",
    soft: "#979eaf",
    faint: "#d4d9e3",
    track: "#e6e9f0",
    blue: "#3f6aa8",
    surface: "#ffffff",
    tile: "#f1f3f8",
    1: "#d42a3f",
    2: "#d4600a",
    3: "#b08600",
    ok: "#13804c",
  },
} as const;

export const toneColor = (mode: ChartMode, tone: Tone) => (tone ? PAL[mode][tone] : PAL[mode].ink);
const hex = (c: string) => c.replace("#", "");

interface SeriesMeta {
  name: string;
  unit: string;
  color: string;
  dashed?: boolean;
  width?: number;
  axis?: "P" | "S";
  digits: number;
  pick: (s: Sample) => number;
}

export interface TrendSpec {
  id: string;
  type: "realtimeline" | "realtimelinedy";
  every: number;
  series: SeriesMeta[];
  p: { min: number; max: number; divs: number; name: string; suffix: string };
  s?: { min: number; max: number; divs: number; name: string; suffix: string };
  lines?: { value: number; label: string; tone: Tone; axis?: "P" | "S" }[];
  zones?: { from: number; to: number; axis?: "P" | "S" }[];
}

export function trendSpecs(mode: ChartMode): Record<string, TrendSpec> {
  const c = PAL[mode];
  return {
    power: {
      id: "power",
      type: "realtimelinedy",
      every: 2,
      p: { min: 0, max: 120, divs: 5, name: "Power (%)", suffix: "%" },
      s: { min: 0, max: 1500, divs: 5, name: "Generator (MWe)", suffix: "" },
      series: [
        { name: "Reactor power", unit: "%", color: c.ink, width: 2, digits: 1, pick: (s) => s.power },
        { name: "Steam flow", unit: "%", color: c.mid, digits: 1, pick: (s) => s.steam },
        { name: "Load demand", unit: "%", color: c.soft, dashed: true, digits: 0, pick: (s) => s.demand },
        { name: "Generator", unit: "MWe", color: c.blue, axis: "S", digits: 0, pick: (s) => s.mwe },
      ],
      lines: [{ value: LIMITS.powerTrip, label: "Trip 109%", tone: 1 }],
    },
    primary: {
      id: "primary",
      type: "realtimeline",
      every: 4,
      p: { min: 285, max: 330, divs: 2, name: "Temperature (°C)", suffix: "" },
      series: [
        { name: "Hot leg", unit: "°C", color: c.ink, width: 2, digits: 1, pick: (s) => s.thot },
        { name: "Tavg", unit: "°C", color: c.mid, digits: 1, pick: (s) => s.tavg },
        { name: "Cold leg", unit: "°C", color: c.soft, digits: 1, pick: (s) => s.tcold },
        { name: "Tref", unit: "°C", color: c.soft, dashed: true, digits: 1, pick: (s) => s.tref },
      ],
    },
    pzr: {
      id: "pzr",
      type: "realtimelinedy",
      every: 4,
      p: { min: 5, max: 17, divs: 3, name: "Pressure (MPa)", suffix: "" },
      s: { min: 0, max: 100, divs: 3, name: "Level (%)", suffix: "%" },
      series: [
        { name: "Pressure", unit: "MPa", color: c.ink, width: 2, digits: 2, pick: (s) => s.pzrP },
        { name: "Level", unit: "%", color: c.blue, axis: "S", digits: 1, pick: (s) => s.pzrL },
        { name: "Level program", unit: "%", color: c.soft, dashed: true, axis: "S", digits: 1, pick: (s) => s.pzrProg },
      ],
      lines: [{ value: LIMITS.pzrPLowTrip, label: "Low trip 13.0", tone: 1 }],
    },
    sg: {
      id: "sg",
      type: "realtimeline",
      every: 4,
      p: { min: 0, max: 100, divs: 3, name: "Narrow range (%)", suffix: "%" },
      series: ["A", "B", "C", "D"].map((n, i) => ({
        name: `SG ${n}`,
        unit: "%",
        color: [c.ink, c.mid, c.blue, c.soft][i],
        dashed: i === 3,
        width: i === 0 ? 2 : undefined,
        digits: 1,
        pick: (s: Sample) => s.sg[i],
      })),
      zones: [{ from: 44, to: 56 }],
      lines: [
        { value: LIMITS.sgHighHigh, label: "High-high 78%", tone: 1 },
        { value: LIMITS.sgLowLow, label: "Low-low 17%", tone: 2 },
      ],
    },
  };
}

const cadence = { refreshInterval: String(FRAME_MS / 1000), updateInterval: String(FRAME_MS / 1000) };

const markerTone = (text: string): Tone => (/trip|rupture/i.test(text) ? 1 : /leak/i.test(text) ? 2 : 0);

const shows = (s: Sample, every: number) => s.label.endsWith(":00") && Number(s.label.slice(3, 5)) % every === 0;

function categories(history: Sample[], mode: ChartMode, every: number) {
  return [
    {
      category: history.flatMap((s) => [
        { label: s.label.slice(0, 5), showLabel: shows(s, every) ? "1" : "0" },
        ...(s.marker ? [{ vline: "true", label: s.marker, color: markerTone(s.marker) ? toneColor(mode, markerTone(s.marker)) : PAL[mode].soft, dashed: "1", thickness: "1" }] : []),
      ]),
    },
  ];
}

export function trendSource(spec: TrendSpec, history: Sample[], mode: ChartMode) {
  const c = PAL[mode];
  const dy = spec.type === "realtimelinedy";
  const axes = dy
    ? {
        pYAxisMinValue: String(spec.p.min),
        pYAxisMaxValue: String(spec.p.max),
        sYAxisMinValue: String(spec.s?.min ?? 0),
        sYAxisMaxValue: String(spec.s?.max ?? 100),
        sNumberSuffix: spec.s?.suffix ?? "",
        pNumberSuffix: spec.p.suffix,
        syncAxisLimits: "0",
      }
    : { yAxisMinValue: String(spec.p.min), yAxisMaxValue: String(spec.p.max), numberSuffix: spec.p.suffix };
  const pick = (axis: "P" | "S") => [
    ...(spec.zones ?? [])
      .filter((z) => (z.axis ?? "P") === axis)
      .map((z) => ({ startValue: String(z.from), endValue: String(z.to), isTrendZone: "1", color: c.ink, alpha: "6", displayValue: " " })),
    ...(spec.lines ?? [])
      .filter((l) => (l.axis ?? "P") === axis)
      .map((l) => ({
        startValue: String(l.value),
        color: toneColor(mode, l.tone),
        alpha: "55",
        dashed: "1",
        dashLen: "3",
        dashGap: "3",
        thickness: "1",
        displayValue: " ",
        valueOnRight: "1",
      })),
  ];
  return {
    chart: {
      ...chartSkin(mode),
      ...cadence,
      ...axes,
      animation: "0",
      numDisplaySets: String(WINDOW),
      showRealTimeValue: "0",
      drawAnchors: "0",
      lineThickness: "1.5",
      numDivLines: String(spec.p.divs),
      adjustDiv: "0",
      showToolTip: "0",
      labelDisplay: "none",
      showLabels: "1",
      showLegend: "0",
      chartTopMargin: "8",
      chartBottomMargin: "4",
      chartLeftMargin: "2",
      chartRightMargin: "2",
      vLineLabelBgColor: c.surface,
      showVLineLabelBorder: "0",
      trendValueFontSize: "10",
      formatNumberScale: "0",
      decimals: "1",
      forceDecimals: "0",
    },
    categories: categories(history, mode, spec.every),
    dataset: spec.series.map((s) => ({
      seriesname: s.name,
      color: s.color,
      ...(s.axis === "S" ? { parentYAxis: "S" } : {}),
      ...(s.dashed ? { dashed: "1", dashLen: "5", dashGap: "4" } : {}),
      ...(s.width ? { lineThickness: String(s.width) } : {}),
      data: history.map((h) => ({ value: s.pick(h).toFixed(3) })),
    })),
    trendlines: [{ line: dy ? [...pick("P"), ...pick("S").map((l) => ({ ...l, parentYAxis: "S" }))] : pick("P") }],
  };
}

export function trendFeed(spec: TrendSpec, s: Sample, mode: ChartMode): string {
  const values = spec.series.map((m) => m.pick(s).toFixed(3)).join("|");
  const tone = s.marker ? markerTone(s.marker) : 0;
  const vline = s.marker
    ? `&vline=1&vLineLabel=${s.marker}&vLineColor=${hex(tone ? toneColor(mode, tone) : PAL[mode].soft)}&vLineDashed=1&vLineThickness=1`
    : "";
  return `&label=${s.label.slice(0, 5)}&showLabel=${shows(s, spec.every) ? 1 : 0}&value=${values}${vline}`;
}

const gaugeBase = (mode: ChartMode) => ({
  ...chartSkin(mode),
  ...cadence,
  showGaugeBorder: "0",
  gaugeFillMix: "{light-0}",
  gaugeFillRatio: "100",
  majorTMColor: PAL[mode].soft,
  minorTMColor: PAL[mode].soft,
  majorTMAlpha: "80",
  minorTMAlpha: "50",
  showValue: "0",
  // Pointers jump to each new reading: an animation on every update kept the page busy all the time.
  animation: "0",
  baseFontSize: "11",
});

export function powerGaugeSource(power: number, tone: Tone, mode: ChartMode) {
  const c = PAL[mode];
  return {
    chart: {
      ...gaugeBase(mode),
      lowerLimit: "0",
      upperLimit: "120",
      numberSuffix: "%",
      gaugeStartAngle: "210",
      gaugeEndAngle: "-30",
      gaugeOuterRadius: "96",
      gaugeInnerRadius: "84",
      majorTMNumber: "7",
      minorTMNumber: "3",
      majorTMHeight: "6",
      minorTMHeight: "3",
      tickValueDistance: "6",
      placeTicksInside: "0",
      pivotRadius: "5",
      pivotFillColor: c.ink,
      pivotFillAlpha: "100",
      showPivotBorder: "0",
      chartTopMargin: "16",
      chartBottomMargin: "16",
      chartLeftMargin: "4",
      chartRightMargin: "4",
      plotToolText: "Power range flux <b>$value%</b>",
    },
    colorRange: {
      color: [
        { minValue: "0", maxValue: "100", code: c.faint, alpha: "100" },
        { minValue: "100", maxValue: String(LIMITS.powerTrip), code: c[3], alpha: tone === 3 ? "90" : "35" },
        { minValue: String(LIMITS.powerTrip), maxValue: "120", code: c[1], alpha: tone === 1 ? "90" : "35" },
      ],
    },
    dials: { dial: [{ value: power.toFixed(2), bgColor: toneColor(mode, tone), borderAlpha: "0", baseWidth: "5", topWidth: "1", radius: "88%", rearExtension: "0" }] },
  };
}

interface Band {
  from: number;
  to: number;
  tone: Tone;
}

export interface IndicatorSpec {
  id: string;
  min: number;
  max: number;
  ticks: number;
  unit: string;
  bands: Band[];
  marks?: { value: number; label: string }[];
  second?: string;
  value: (p: Plant) => number[];
}

export function indicatorSource(spec: IndicatorSpec, values: number[], tone: Tone, mode: ChartMode) {
  const c = PAL[mode];
  return {
    chart: {
      ...gaugeBase(mode),
      lowerLimit: String(spec.min),
      upperLimit: String(spec.max),
      numberSuffix: spec.unit === "%" ? "%" : "",
      pointerRadius: "6",
      pointerBgColor: toneColor(mode, tone),
      pointerBorderAlpha: "0",
      gaugeRoundRadius: "3",
      ticksBelowGauge: "1",
      majorTMNumber: String(spec.ticks),
      minorTMNumber: "1",
      majorTMHeight: "4",
      minorTMHeight: "2",
      tickValueDistance: "3",
      chartTopMargin: "2",
      chartBottomMargin: "16",
      chartLeftMargin: "8",
      chartRightMargin: "12",
      trendValueFontSize: "10",
      plotToolText: `$value ${spec.unit}`,
    },
    colorRange: {
      color: spec.bands.map((b) => ({
        minValue: String(b.from),
        maxValue: String(b.to),
        code: b.tone ? c[b.tone] : c.faint,
        alpha: b.tone ? (b.tone === tone ? "90" : mode === "dark" ? "16" : "22") : "100",
      })),
    },
    pointers: {
      pointer: values.map((v, i) =>
        i === 0
          ? { value: v.toFixed(3) }
          : { value: v.toFixed(3), bgColor: c.soft, radius: "4", sides: "4", toolText: `${spec.second ?? ""} $value ${spec.unit}` },
      ),
    },
    trendPoints: {
      point: (spec.marks ?? []).map((m) => ({ startValue: String(m.value), displayValue: m.label, color: c.soft, thickness: "1", dashed: "1", useMarker: "0" })),
    },
  };
}

export function rodSource(p: Plant, mode: ChartMode) {
  const c = PAL[mode];
  const limit = p.tripped ? null : Math.round(rodLimit(p.power));
  return {
    chart: {
      ...chartSkin(mode),
      animation: "1",
      animationDuration: "0.3",
      yAxisMinValue: "0",
      yAxisMaxValue: "228",
      numDivLines: "3",
      adjustDiv: "0",
      showValues: "0",
      labelDisplay: "none",
      plotSpacePercent: "38",
      showLegend: "0",
      yAxisName: "Steps withdrawn",
      yAxisNameFontSize: "11",
      chartTopMargin: "14",
      chartLeftMargin: "2",
      chartRightMargin: "4",
      drawCrossLine: "0",
      plotToolText: "Bank $label <b>$value steps</b>",
    },
    data: BANKS.map((label, i) => ({
      label,
      value: String(p.rods[i]),
      color: i < 4 ? c.soft : i === 7 ? c.ink : c.mid,
    })),
    trendlines: limit
      ? [{ line: [{ startValue: String(limit), color: c[2], alpha: "60", dashed: "1", dashLen: "3", dashGap: "3", thickness: "1", displayValue: "Insertion limit", valueOnRight: "1" }] }]
      : [],
  };
}

export interface Spoke {
  label: string;
  radius: number;
  text: string;
}

const spoke = (v: number, low: number, normal: number, high: number) =>
  Math.min(100, Math.max(0, v <= normal ? 55 - (40 * (normal - v)) / (normal - low) : 55 + (37 * (v - normal)) / (high - normal)));

function spokes(p: Plant): Spoke[] {
  const sgNormal = p.tripped ? 38 : 50;
  const sgFar = p.sg.reduce((a, b) => (Math.abs(b - sgNormal) > Math.abs(a - sgNormal) ? b : a), p.sg[0]);
  const steamNormal = 7.6 - (0.7 * p.load) / 100;
  const radR = p.rad <= 0.12 ? 55 : Math.min(100, 55 + (37 * Math.log10(p.rad / 0.12)) / Math.log10(LIMITS.radHigh / 0.12));
  const dTemp = p.tavg - p.tref;
  return [
    { label: "Pzr pressure", radius: spoke(p.pzrP, LIMITS.pzrPLowTrip, 15.51, LIMITS.pzrPHighTrip), text: `${p.pzrP.toFixed(2)} MPa` },
    { label: "Pzr level", radius: spoke(p.pzrL, LIMITS.letdownIso, p.pzrProg, LIMITS.pzrLHighTrip), text: `${p.pzrL.toFixed(1)}%` },
    { label: "Tavg − Tref", radius: spoke(dTemp, -5, 0, 5), text: `${dTemp >= 0 ? "+" : ""}${dTemp.toFixed(1)} °C` },
    { label: "Subcooling", radius: spoke(p.subcool, 0, 21, 60), text: `${p.subcool.toFixed(1)} °C` },
    { label: "SG level", radius: spoke(sgFar, LIMITS.sgLowLow, sgNormal, LIMITS.sgHighHigh), text: `${sgFar.toFixed(1)}%` },
    { label: "Steam pressure", radius: spoke(p.steamP, 5.5, steamNormal, 8.0), text: `${p.steamP.toFixed(2)} MPa` },
    { label: "Containment", radius: spoke(p.contP, -3, 0.8, LIMITS.contHi1), text: `${p.contP.toFixed(1)} kPa(g)` },
    { label: "Secondary rad", radius: radR, text: `${p.rad.toFixed(2)} µSv/h` },
  ];
}

export function polygonSource(p: Plant, tone: Tone, mode: ChartMode) {
  const c = PAL[mode];
  const s = spokes(p);
  const color = tone ? c[tone] : c.mid;
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: "100",
      numDivLines: "3",
      adjustDiv: "0",
      showYAxisValues: "0",
      showLimits: "0",
      showDivLineValues: "0",
      radarFillColor: c.surface,
      radarFillAlpha: "100",
      radarBorderColor: c.track,
      radarBorderAlpha: "100",
      radarSpikeColor: c.track,
      radarSpikeAlpha: "100",
      radarSpikeThickness: "1",
      divLineColor: c.track,
      divLineAlpha: "100",
      labelFontSize: "11",
      labelFontColor: c.mid,
      plotFillAlpha: "18",
      plotBorderAlpha: "100",
      plotBorderThickness: "1.5",
      showPlotBorder: "1",
      drawAnchors: "1",
      anchorRadius: "2.5",
      anchorBorderThickness: "0",
      chartTopMargin: "10",
      chartBottomMargin: "10",
      chartLeftMargin: "10",
      chartRightMargin: "10",
      drawCrossLine: "0",
    },
    categories: [{ category: s.map((x) => ({ label: x.label })) }],
    dataset: [
      {
        seriesname: "Normal",
        color: c.soft,
        alpha: "0",
        plotBorderColor: c.soft,
        plotBorderAlpha: "70",
        plotBorderThickness: "1",
        plotBorderDashed: "1",
        drawAnchors: "0",
        data: s.map(() => ({ value: "55", toolText: "Normal" })),
      },
      {
        seriesname: "Plant",
        color,
        plotBorderColor: color,
        anchorBgColor: color,
        data: s.map((x) => ({ value: x.radius.toFixed(1), toolText: `${x.label}{br}<b>${x.text}</b>` })),
      },
    ],
  };
}

/* Unit history ----------------------------------------------------------------------------------- */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dayOf = (i: number) => new Date(Date.parse(`${POWER_FIRST}T00:00:00Z`) + i * 86_400_000);
const dateText = (d: Date) => `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;

/** Real daily power of McGuire 1 from NRC reports, with each refuelling outage shaded behind it. */
export function historySource(mode: ChartMode, narrow: boolean) {
  const c = PAL[mode];
  const inOutage = (i: number) => {
    const t = dayOf(i).getTime();
    return OUTAGES.some((o) => t >= Date.parse(`${o.from}T00:00:00Z`) && t < Date.parse(`${o.full}T00:00:00Z`));
  };
  // A label on the first of each quarter, or each half year on a phone.
  const every = narrow ? 6 : 3;
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      showLegend: "0",
      drawAnchors: "0",
      showValues: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: "100",
      numDivLines: "3",
      adjustDiv: "0",
      numberSuffix: "%",
      plotFillAlpha: "100",
      showPlotBorder: "1",
      plotBorderThickness: "1.5",
      chartTopMargin: "10",
      chartLeftMargin: "2",
      chartRightMargin: "8",
      labelDisplay: "none",
      plotToolText: "$label{br}Power <b>$dataValue</b>",
    },
    categories: [
      {
        category: POWER.map((_, i) => {
          const d = dayOf(i);
          const show = d.getUTCDate() === 1 && d.getUTCMonth() % every === 0;
          return { label: show ? `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}` : dateText(d), showLabel: show ? "1" : "0" };
        }),
      },
    ],
    dataset: [
      {
        seriesname: "refuelling outage",
        color: c.blue,
        alpha: "45",
        plotBorderAlpha: "0",
        data: POWER.map((_, i) => (inOutage(i) ? { value: "100", toolText: `${dateText(dayOf(i))}{br}Refuelling outage` } : { value: "" })),
      },
      {
        seriesname: "power",
        color: c.soft,
        alpha: "35",
        plotBorderColor: c.ink,
        data: POWER.map((v) => ({ value: String(v) })),
      },
    ],
  };
}
