import { toneHex } from "@/components/dashboards/kit";
import { hoverFill, mapHover, rangeColor } from "@/lib/map-hover";
import { chartSkin, type ChartMode } from "@/lib/skins";
import { BRANDS, CITIES, COUNTRIES, EMOTIONS, PLATFORMS, SENTIMENTS, TOPICS, type Mix } from "@/components/dashboards/SocialMonitoring.data";
import { minuteOfDay, TICK_MS, type Marker } from "@/components/dashboards/SocialMonitoring.sim";

/** Platform colours, in PLATFORMS order. Checked as a categorical set in both themes. */
export const PLATFORM_COLORS: Record<ChartMode, string[]> = {
  dark: ["#9a7dff", "#1aa892", "#e07a3a", "#2b78d0", "#93a52a", "#d6558f"],
  light: ["#6d4bff", "#0fa38f", "#e0752d", "#2f87e0", "#7f8c1a", "#c2417f"],
};

/** Brand colours, in BRANDS order. Checked as a categorical set in both themes. */
export const BRAND_COLORS: Record<ChartMode, string[]> = {
  dark: ["#9a7dff", "#1aa892", "#e07a3a", "#2b78d0", "#d6558f"],
  light: ["#6d4bff", "#0fa38f", "#e0752d", "#2f87e0", "#c2417f"],
};

const NEUTRAL: Record<ChartMode, string> = { dark: "#5a6175", light: "#b4bac8" };

/** Sentiment colours in SENTIMENTS order: positive, neutral, negative. */
export const sentimentColors = (mode: ChartMode) => [toneHex("ok", mode), NEUTRAL[mode], toneHex("bad", mode)];

const surface = (mode: ChartMode) => (mode === "dark" ? "#14161d" : "#ffffff");
const ink = (mode: ChartMode) => (mode === "dark" ? "#e8ebf2" : "#14161d");
const muted = (mode: ChartMode) => (mode === "dark" ? "#9098aa" : "#5a6175");
const hex = (c: string) => c.replace("#", "");
const round = (n: number) => String(Math.round(n));

const cadence = { refreshInterval: String(TICK_MS / 1000), updateInterval: String(TICK_MS / 2000) };

const quiet = (mode: ChartMode) => ({ ...chartSkin(mode), animation: "0", showLegend: "0", drawCrossLine: "0" });

/* Mention stream. */

export interface StreamPoint {
  t: number;
  label: string;
  platforms: number[];
  lo: number;
  hi: number;
  marker: Marker | null;
}

const showLabel = (t: number, every: number) => (minuteOfDay(t) % every === 0 ? "1" : "0");

function vline(m: Marker, mode: ChartMode) {
  return {
    vline: "true",
    label: m.quiet ? "" : m.text,
    color: toneHex(m.tone, mode),
    alpha: m.quiet ? "70" : "90",
    dashed: "1",
    dashLen: "4",
    dashGap: "3",
    thickness: "1.5",
  };
}

function categories(points: StreamPoint[], mode: ChartMode, every: number) {
  return [{ category: points.flatMap((p) => [...(p.marker ? [vline(p.marker, mode)] : []), { label: p.label, showLabel: showLabel(p.t, every) }]) }];
}

const streamChart = (mode: ChartMode) => ({
  ...chartSkin(mode),
  animation: "0",
  showLegend: "0",
  labelDisplay: "none",
  numDivLines: "4",
  yAxisMinValue: "0",
  formatNumberScale: "1",
  decimals: "1",
  chartLeftMargin: "2",
  chartRightMargin: "6",
  chartTopMargin: "14",
  vLineLabelBgColor: surface(mode),
  showVLineLabelBorder: "0",
  plotFillAlpha: "88",
  showPlotBorder: "1",
  plotBorderColor: surface(mode),
  plotBorderThickness: "1",
  plotBorderAlpha: "100",
});

function band(lo: number, hi: number, mode: ChartMode) {
  return {
    line: [
      {
        isTrendZone: "1",
        startValue: round(lo),
        endValue: round(hi),
        color: muted(mode),
        alpha: mode === "dark" ? "22" : "18",
        displayValue: " ",
        toolText: `Expected range ${round(lo)} to ${round(hi)} a minute`,
      },
    ],
  };
}

/** Live: a realtime stacked area by platform, the expected range as a trend zone and spike markers. */
export function liveSource(points: StreamPoint[], mode: ChartMode, narrow: boolean) {
  const last = points[points.length - 1];
  const colors = PLATFORM_COLORS[mode];
  return {
    chart: {
      ...streamChart(mode),
      ...cadence,
      chartBottomMargin: "30",
      chartLeftMargin: narrow ? "8" : "2",
      numDisplaySets: String(points.length),
      showRealTimeValue: "0",
      drawAnchors: "0",
      anchorRadius: "0",
      yAxisName: narrow ? "" : "Mentions per minute",
      yAxisNameFontSize: "11",
      xAxisName: narrow ? "" : "Last 30 minutes, simulated",
      xAxisNameFontSize: "11",
      plotToolText: "$label, $seriesName<br><b>$dataValue</b> a minute",
    },
    categories: categories(points, mode, narrow ? 10 : 5),
    dataset: PLATFORMS.map((name, i) => ({ seriesname: name, color: colors[i], data: points.map((p) => ({ value: round(p.platforms[i]) })) })),
    trendlines: [band(last.lo, last.hi, mode)],
  };
}

export function liveFeed(p: StreamPoint, mode: ChartMode, narrow: boolean): string {
  const v = p.marker ? `&vline=1${p.marker.quiet ? "" : `&vLineLabel=${p.marker.text}`}&vLineColor=${hex(toneHex(p.marker.tone, mode))}&vLineDashed=1&vLineThickness=1.5` : "";
  return `${v}&label=${p.label}&showLabel=${showLabel(p.t, narrow ? 10 : 5)}&value=${p.platforms.map(round).join("|")}`;
}

/** 1 h, 24 h and replay: stacked columns by platform with the expected range as two dashed lines. */
export function historySource(points: StreamPoint[], mode: ChartMode, narrow: boolean, every: number, axis: string) {
  const colors = PLATFORM_COLORS[mode];
  const line = (name: string, pick: (p: StreamPoint) => number) => ({
    seriesname: name,
    renderAs: "line",
    color: muted(mode),
    anchorAlpha: "0",
    lineThickness: "1.5",
    dashed: "1",
    dashLen: "4",
    dashGap: "3",
    data: points.map((p) => ({ value: round(pick(p)) })),
  });
  return {
    chart: {
      ...streamChart(mode),
      chartBottomMargin: "30",
      plotSpacePercent: "8",
      showPlotBorder: "0",
      drawAnchors: "0",
      yAxisName: narrow ? "" : "Mentions per minute",
      yAxisNameFontSize: "11",
      xAxisName: narrow ? "" : axis,
      xAxisNameFontSize: "11",
      plotToolText: "$label, $seriesName<br><b>$dataValue</b> a minute",
    },
    categories: categories(points, mode, every),
    dataset: [
      ...PLATFORMS.map((name, i) => ({ seriesname: name, color: colors[i], data: points.map((p) => ({ value: round(p.platforms[i]) })) })),
      line("Expected low", (p) => p.lo),
      line("Expected high", (p) => p.hi),
    ],
  };
}

/* Sentiment pulse. */

export function pulseSource(points: { t: number; label: string; sent: Mix }[], mode: ChartMode, narrow: boolean) {
  const colors = sentimentColors(mode);
  return {
    chart: {
      ...quiet(mode),
      ...cadence,
      chartBottomMargin: "30",
      numDisplaySets: String(points.length),
      showRealTimeValue: "0",
      labelDisplay: "none",
      numDivLines: "3",
      yAxisMinValue: "0",
      formatNumberScale: "1",
      decimals: "1",
      plotSpacePercent: "18",
      showPlotBorder: "0",
      chartLeftMargin: "10",
      chartRightMargin: "4",
      chartTopMargin: "8",
      plotToolText: "$label, $seriesName<br><b>$dataValue</b> a minute",
    },
    categories: [{ category: points.map((p) => ({ label: p.label, showLabel: showLabel(p.t, narrow ? 15 : 10) })) }],
    dataset: [2, 1, 0].map((k) => ({ seriesname: SENTIMENTS[k], color: colors[k], data: points.map((p) => ({ value: round(p.sent[k]) })) })),
  };
}

export function pulseFeed(p: { t: number; label: string; sent: Mix }, narrow: boolean): string {
  return `&label=${p.label}&showLabel=${showLabel(p.t, narrow ? 15 : 10)}&value=${round(p.sent[2])}|${round(p.sent[1])}|${round(p.sent[0])}`;
}

export function dialSource(value: number, mode: ChartMode) {
  const tick = mode === "dark" ? "#6a7186" : "#8990a2";
  return {
    chart: {
      ...chartSkin(mode),
      ...cadence,
      lowerLimit: "-100",
      upperLimit: "100",
      showValue: "0",
      showGaugeBorder: "0",
      gaugeFillMix: "{light-0}",
      gaugeFillRatio: "100",
      gaugeInnerRadius: "76%",
      majorTMNumber: "5",
      minorTMNumber: "4",
      majorTMHeight: "6",
      minorTMHeight: "3",
      majorTMColor: tick,
      minorTMColor: tick,
      tickValueDistance: "5",
      pivotRadius: "5",
      pivotFillColor: ink(mode),
      pivotFillAlpha: "100",
      showPivotBorder: "0",
      chartTopMargin: "2",
      chartBottomMargin: "30",
      animation: "1",
      animationDuration: "0.35",
      plotToolText: "Net sentiment <b>$value</b>",
    },
    colorRange: {
      color: [
        { minValue: "-100", maxValue: "-30", code: toneHex("bad", mode), alpha: "90" },
        { minValue: "-30", maxValue: "0", code: toneHex("warn", mode), alpha: "90" },
        { minValue: "0", maxValue: "100", code: toneHex("ok", mode), alpha: "85" },
      ],
    },
    dials: { dial: [{ value: round(value), bgColor: ink(mode), borderAlpha: "0", baseWidth: "6", topWidth: "1", rearExtension: "0" }] },
  };
}

/* Share of voice. */

export function marimekkoSource(byPlatform: number[][], mode: ChartMode, narrow: boolean) {
  const colors = BRAND_COLORS[mode];
  return {
    chart: {
      ...quiet(mode),
      chartBottomMargin: "30",
      showValues: "0",
      showSum: "0",
      showPercentValues: "0",
      usePercentDistribution: "1",
      showXAxisPercentValues: "0",
      showPlotBorder: "1",
      plotBorderColor: surface(mode),
      plotBorderThickness: "1.5",
      plotBorderAlpha: "100",
      numDivLines: "4",
      numberSuffix: "",
      yAxisMaxValue: "100",
      labelDisplay: "rotate",
      slantLabels: "1",
      labelFontSize: narrow ? "10" : "11",
      chartTopMargin: "6",
      chartLeftMargin: "2",
      chartRightMargin: "4",
      plotToolText: "$label, $seriesName<br><b>$percentValue</b> of the platform<br>$dataValue mentions in the last hour",
    },
    categories: [{ category: PLATFORMS.map((label) => ({ label })) }],
    dataset: BRANDS.map((b, i) => ({ seriesname: b.name, color: colors[i], data: byPlatform.map((row) => ({ value: round(row[i]) })) })),
  };
}

/* Trending topics. */

export interface TopicTile {
  topic: number;
  count: number;
  change: number;
  net: number;
  isNew: boolean;
}

export function treemapSource(tiles: TopicTile[], selected: number | null, mode: ChartMode) {
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      drawCrossLine: "0",
      algorithm: "squarified",
      hideTitle: "1",
      showParent: "0",
      showNavigationBar: "0",
      showChildLabels: "1",
      labelFontSize: "12",
      labelFontColor: mode === "dark" ? "#ffffff" : "#14161d",
      labelFontBold: "0",
      labelGlow: "0",
      showLegend: "1",
      legendPosition: "bottom",
      legendCaption: "Net sentiment change in the last hour",
      legendCaptionFontSize: "11",
      legendCaptionFontColor: muted(mode),
      legendScaleLineThickness: "0",
      legendPointerColor: ink(mode),
      legendPointerBorderColor: surface(mode),
      plotBorderThickness: "1.5",
      plotBorderColor: surface(mode),
      chartTopMargin: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
      chartBottomMargin: "30",
      plotToolText: "<b>$label</b><br>$dataValue mentions in 15 min<br>Sentiment change $sValue points",
    },
    colorRange: {
      mapByCategory: "0",
      gradient: "1",
      minValue: "-40",
      code: toneHex("bad", mode),
      startLabel: "Worse",
      endLabel: "Better",
      color: [
        { code: NEUTRAL[mode], maxValue: "0", label: "No change" },
        { code: toneHex("ok", mode), maxValue: "40" },
      ],
    },
    data: [
      {
        label: "Topics",
        fillColor: surface(mode),
        value: round(tiles.reduce((a, x) => a + x.count, 0)),
        data: tiles.map((x) => ({
          label: x.isNew ? `${TOPICS[x.topic].label} (new)` : TOPICS[x.topic].label,
          value: round(x.count),
          svalue: String(Math.max(-40, Math.min(40, x.change))),
          ...(selected === x.topic ? { borderColor: ink(mode), borderThickness: "3" } : {}),
        })),
      },
    ],
  };
}

/* Conversation flow. */

export interface FlowData {
  platforms: number[];
  topics: number[];
  other: boolean;
  platformTopic: number[][];
  topicSent: number[][];
}

export function sankeySource(d: FlowData, mode: ChartMode, narrow: boolean) {
  const colors = PLATFORM_COLORS[mode];
  const sent = sentimentColors(mode);
  const topicLabel = (i: number) => (i < 0 ? "Other topics" : TOPICS[i].label);
  const topicNodes = [...d.topics, ...(d.other ? [-1] : [])];
  return {
    chart: {
      ...quiet(mode),
      orientation: "horizontal",
      linkColor: "source",
      linkAlpha: mode === "dark" ? "38" : "32",
      linkHoverAlpha: "75",
      nodeWidth: "10",
      nodePadding: narrow ? "4" : "8",
      nodeLabelPosition: "outside",
      nodeLabelFontSize: narrow ? "11" : "12",
      nodeLabelFontColor: ink(mode),
      nodeLabelFontBold: "0",
      textOutline: "0",
      nodeAlpha: "100",
      enableDrag: "0",
      chartLeftMargin: "4",
      chartRightMargin: narrow ? "56" : "70",
      chartTopMargin: "8",
      chartBottomMargin: "30",
      plotToolText: "$fromNodeLabel to $toNodeLabel<br><b>$value</b> mentions in 15 min",
    },
    nodes: [
      ...PLATFORMS.map((label, i) => ({ label, color: colors[i] })),
      ...topicNodes.map((i) => ({ label: topicLabel(i), color: muted(mode) })),
      ...SENTIMENTS.map((label, k) => ({ label, color: sent[k] })),
    ],
    links: [
      ...PLATFORMS.flatMap((p, pi) => topicNodes.map((ti, j) => ({ from: p, to: topicLabel(ti), value: round(d.platformTopic[pi][j]) }))).filter((l) => Number(l.value) > 0),
      ...topicNodes.flatMap((ti, j) => SENTIMENTS.map((s, k) => ({ from: topicLabel(ti), to: s, value: round(d.topicSent[j][k]), color: sent[k] }))).filter((l) => Number(l.value) > 0),
    ],
  };
}

/* Emotion profile. */

export function radarSource(a: { name: string; values: number[]; color: string }, b: { name: string; values: number[]; color: string }, mode: ChartMode) {
  return {
    chart: {
      ...quiet(mode),
      numberSuffix: "%",
      yAxisMinValue: "0",
      yAxisMaxValue: "50",
      numDivLines: "4",
      radarFillColor: mode === "dark" ? "#1b1e27" : "#f6f7fa",
      radarBorderColor: mode === "dark" ? "#353b4a" : "#d8dce5",
      radarSpikeColor: mode === "dark" ? "#353b4a" : "#d8dce5",
      plotFillAlpha: "22",
      showPlotBorder: "1",
      plotBorderThickness: "2",
      plotBorderAlpha: "100",
      anchorRadius: "3",
      drawAnchors: "1",
      chartTopMargin: "4",
      chartBottomMargin: "30",
      plotToolText: "$seriesName, $label<br><b>$dataValue</b> of emotional mentions",
    },
    categories: [{ category: EMOTIONS.map((label) => ({ label })) }],
    dataset: [a, b].map((x) => ({
      seriesname: x.name,
      color: x.color,
      plotBorderColor: x.color,
      anchorBgColor: x.color,
      anchorBorderColor: x.color,
      data: x.values.map((v) => ({ value: v.toFixed(1) })),
    })),
  };
}

/* Influential authors. */

export interface AuthorDot {
  handle: string;
  platform: number;
  followers: number;
  engagement: number;
  mentions: number;
  net: number;
}

const FOLLOWER_TICKS: [number, string][] = [
  [3, "1K"],
  [4, "10K"],
  [5, "100K"],
  [6, "1M"],
];

export function bubbleSource(dots: AuthorDot[], mode: ChartMode, narrow: boolean) {
  const color = (net: number) => (net <= -20 ? toneHex("bad", mode) : net >= 20 ? toneHex("ok", mode) : NEUTRAL[mode]);
  const groups: { name: string; test: (d: AuthorDot) => boolean; color: string }[] = [
    { name: "Mostly negative", test: (d) => d.net <= -20, color: color(-50) },
    { name: "Mixed", test: (d) => d.net > -20 && d.net < 20, color: color(0) },
    { name: "Mostly positive", test: (d) => d.net >= 20, color: color(50) },
  ];
  return {
    chart: {
      ...quiet(mode),
      chartBottomMargin: "30",
      xAxisMinValue: "2.8",
      xAxisMaxValue: "6.4",
      yAxisMinValue: "0",
      yAxisMaxValue: "12",
      numberSuffix: "%",
      xAxisName: narrow ? "" : "Followers",
      yAxisName: narrow ? "" : "Engagement rate",
      xAxisNameFontSize: "11",
      yAxisNameFontSize: "11",
      numDivLines: "3",
      plotFillAlpha: "70",
      showPlotBorder: "1",
      plotBorderColor: surface(mode),
      plotBorderThickness: "1",
      bubbleScale: narrow ? "0.7" : "0.9",
      drawQuadrant: "1",
      quadrantXVal: "4.7",
      quadrantYVal: "4",
      quadrantLineColor: muted(mode),
      quadrantLineAlpha: "50",
      quadrantLineThickness: "1",
      quadrantLineIsDashed: "1",
      quadrantLabelTL: "Engaged niche",
      quadrantLabelTR: "Big voices",
      quadrantLabelBL: "Background",
      quadrantLabelBR: "Wide reach",
      quadrantLabelFontColor: muted(mode),
      quadrantLabelFontSize: "10",
      chartTopMargin: "8",
      chartRightMargin: "10",
      plotToolText: "<b>$name</b><br>$seriesName<br>$zValue mentions in the last hour<br>Engagement $yValue",
    },
    categories: [{ category: FOLLOWER_TICKS.map(([x, label]) => ({ label, x: String(x), showVerticalLine: "0" })) }],
    dataset: groups.map((g) => ({
      seriesname: g.name,
      color: g.color,
      data: dots.filter(g.test).map((d) => ({
        x: Math.log10(d.followers).toFixed(2),
        y: d.engagement.toFixed(1),
        z: round(Math.max(1, d.mentions)),
        name: `${d.handle}, ${PLATFORMS[d.platform]}, ${d.followers >= 1e6 ? `${(d.followers / 1e6).toFixed(1)}M` : `${Math.round(d.followers / 1000)}K`} followers`,
      })),
    })),
  };
}

/* Geography. */

export interface HotCity {
  city: number;
  count: number;
  excess: number;
  negative: number;
}

export function mapSource(counts: number[], cities: HotCity[], selected: number | null, mode: ChartMode) {
  const max = Math.max(1, ...counts);
  const land = mode === "dark" ? "#262b38" : "#e3e7ef";
  const brand = BRAND_COLORS[mode][0];
  // Lower-case keys, as `rangeColor` reads them; FusionCharts takes either case.
  const range = {
    gradient: "1",
    minvalue: "0",
    code: mode === "dark" ? "#2e2a52" : "#e5defe",
    startLabel: "Few",
    endLabel: "Most",
    color: [{ maxvalue: round(max), code: brand }],
  };
  return {
    chart: {
      ...chartSkin(mode),
      animation: "0",
      drawCrossLine: "0",
      showLabels: "0",
      showLegend: "0",
      legendPosition: "bottom",
      legendCaption: "Mentions in the last 15 min",
      legendCaptionFontSize: "11",
      legendCaptionFontColor: muted(mode),
      legendScaleLineThickness: "0",
      nullEntityColor: land,
      nullEntityAlpha: "100",
      entityBorderColor: surface(mode),
      entityBorderThickness: "0.5",
      ...mapHover(mode),
      showMarkerLabels: "0",
      showMarkerToolTip: "1",
      markerBorderColor: surface(mode),
      markerBorderThickness: "1.5",
      markerFillAlpha: "85",
      chartTopMargin: "0",
      chartBottomMargin: "0",
      chartLeftMargin: "0",
      chartRightMargin: "0",
    },
    colorRange: range,
    data: COUNTRIES.map((c, i) => ({
      id: c.id,
      value: round(counts[i]),
      ...hoverFill(rangeColor(round(counts[i]), range), mode),
      toolText: `<b>${c.name}</b>{br}${Math.round(counts[i]).toLocaleString("en-US")} mentions in 15 min`,
      ...(selected === i ? { borderColor: ink(mode), borderThickness: "2" } : {}),
    })),
    // An empty marker list breaks the map's hover search, so leave it out when no city is hot.
    ...(cities.length === 0 ? {} : { markers: {
      items: cities.map((h) => {
        const c = CITIES[h.city];
        const hot = h.negative >= 0.4;
        return {
          id: `city${h.city}`,
          shapeid: "circle",
          x: c.x.toFixed(1),
          y: c.y.toFixed(1),
          radius: (4 + Math.min(14, Math.sqrt(h.excess) / 6)).toFixed(1),
          fillcolor: hot ? toneHex("bad", mode) : toneHex("warn", mode),
          tooltext: `<b>${c.name}</b>{br}${Math.round(h.count).toLocaleString("en-US")} mentions in 15 min{br}${Math.round(h.negative * 100)}% negative`,
        };
      }),
    } }),
  };
}

/* Owned content funnel. */

export const FUNNEL_STAGES = ["Impressions", "Engagements", "Link clicks", "Conversions"];

/** Slice widths use a log scale so every stage stays readable. The labels carry the real numbers. */
export function funnelSource(totals: number[], mode: ChartMode) {
  const colors = BRAND_COLORS[mode];
  const fmt = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}K` : String(Math.round(n)));
  return {
    chart: {
      ...quiet(mode),
      is2D: "1",
      streamlinedData: "1",
      useSameSlantAngle: "1",
      showPercentValues: "0",
      showValues: "1",
      showLabels: "1",
      labelDistance: "8",
      valueFontColor: ink(mode),
      labelFontColor: muted(mode),
      plotFillAlpha: "90",
      showPlotBorder: "1",
      plotBorderColor: surface(mode),
      plotBorderThickness: "2",
      chartTopMargin: "4",
      chartBottomMargin: "30",
    },
    data: FUNNEL_STAGES.map((label, i) => ({
      label,
      value: Math.log10(Math.max(10, totals[i])).toFixed(3),
      displayValue: `${label} ${fmt(totals[i])}`,
      toolText: `${label}<br><b>${fmt(totals[i])}</b> today${i ? `<br>${((totals[i] / Math.max(1, totals[i - 1])) * 100).toFixed(1)}% of ${FUNNEL_STAGES[i - 1].toLowerCase()}` : ""}`,
      color: colors[0],
      alpha: String(100 - i * 18),
    })),
  };
}

/* Care response SLA. */

