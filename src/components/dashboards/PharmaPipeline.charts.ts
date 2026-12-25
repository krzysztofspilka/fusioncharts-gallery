import { DASH_CHART_TEXT, statusHex } from "@/components/dashboards/kit";
import { APPROVALS, ODDS_EARLIER, ODDS_RECENT, TYPICAL } from "@/components/dashboards/PharmaPipeline.real";
import {
  AREAS,
  BY_ID,
  CANDIDATES,
  FIRST_YEAR,
  fullDate,
  ganttDate,
  GOAL,
  LAST_YEAR,
  monthOf,
  PHASES,
  RESULT_WORD,
  YEARS,
  type Area,
  type Candidate,
  type Enrollment,
  type Outlook,
  type Phase,
  type Snapshot,
  type Study,
} from "@/components/dashboards/PharmaPipeline.sim";
import { chartSkin, type ChartMode } from "@/lib/skins";
import { inkOn, mix } from "@/lib/thumbs/svg";

/** Pure data sources for the Pharma R&D Pipeline dashboard. An area keeps its color in every chart, and so does a phase. */

const SURFACE: Record<ChartMode, string> = { dark: "#14161d", light: "#ffffff" };
const RAISED: Record<ChartMode, string> = { dark: "#1b1e27", light: "#f3f4f8" };
const INK: Record<ChartMode, string> = { dark: "#e8ebf2", light: "#14161d" };
const MUTED: Record<ChartMode, string> = { dark: "#9aa3b5", light: "#5a6175" };

export const AREA_COLOR: Record<ChartMode, Record<Area, string>> = {
  dark: { metab: "#f5a623", onc: "#8a6cff", inf: "#28d9c5", cv: "#ff7a59", neuro: "#5b8def", imm: "#ff6b9d" },
  light: { metab: "#e0940f", onc: "#6d4bff", inf: "#0fa392", cv: "#f0603c", neuro: "#3b78e0", imm: "#e84a82" },
};
/** Preclinical to review, from yellow to violet: one ramp, so a later step always looks later. */
export const PHASE_COLOR: Record<ChartMode, string[]> = {
  dark: ["#dfe35c", "#86d46c", "#36b9a6", "#3f95d6", "#8472ec"],
  light: ["#c9c62a", "#62b84d", "#1b9e8c", "#2b7bbd", "#6152d6"],
};
export const markColor = (mode: ChartMode) => INK[mode];
export const quiet = (mode: ChartMode) => MUTED[mode];

const base = (mode: ChartMode) => ({
  ...chartSkin(mode),
  ...DASH_CHART_TEXT,
  baseFontColor: MUTED[mode],
  outCnvBaseFontColor: MUTED[mode],
  labelFontColor: MUTED[mode],
  xAxisNameFontColor: MUTED[mode],
  yAxisNameFontColor: MUTED[mode],
  showLegend: "0",
  animation: "0",
});

export const money = (m: number, digits = 1) => {
  const sign = m < 0 ? "−" : "";
  const v = Math.abs(m);
  return v >= 1000 ? `${sign}$${(v / 1000).toFixed(digits)}B` : `${sign}$${Math.round(v)}M`;
};
export const signedMoney = (m: number) => (m > 0 ? `+${money(m)}` : money(m));
export const percent = (share: number) => (share > 0 && share < 0.01 ? "<1%" : `${Math.round(share * 100)}%`);
const yearLabel = (i: number, narrow: boolean) => (narrow ? `’${String(FIRST_YEAR + i).slice(2)}` : String(FIRST_YEAR + i));

// ---------------------------------------------------------------- approvals by year

export function approvalsSource(snap: Snapshot, plan: Snapshot, mode: ChartMode, narrow: boolean) {
  const tip = (area: Area, y: number) => {
    const names = snap.outlooks.filter((o) => BY_ID[o.id].area === area && o.years[y] >= 0.005).sort((a, b) => b.years[y] - a.years[y]);
    return `<b>${AREAS.find((a) => a.id === area)?.name}, ${FIRST_YEAR + y}</b>{br}${names
      .slice(0, 4)
      .map((o) => `${BY_ID[o.id].name}: ${percent(o.years[y])}`)
      .join("{br}")}`;
  };
  return {
    chart: {
      ...base(mode),
      yAxisMinValue: "0",
      yAxisMaxValue: "2",
      numDivLines: "3",
      decimals: "1",
      forceDecimals: "1",
      plotSpacePercent: narrow ? "28" : "36",
      showPlotBorder: "1",
      plotBorderColor: SURFACE[mode],
      plotBorderThickness: "1",
      valueFontColor: INK[mode],
      valueFontBold: "1",
      drawCrossLine: "0",
      yAxisName: narrow ? "" : "Expected approvals",
      labelDisplay: "none",
      chartTopMargin: "8",
      chartBottomMargin: "30",
    },
    // The first year in full and the rest in short, so ten of them fit half the page.
    categories: [{ category: snap.byYear.map((_, y) => ({ label: yearLabel(y, narrow || y > 0) })) }],
    dataset: [
      ...AREAS.map((a) => ({
        seriesname: a.name,
        color: AREA_COLOR[mode][a.id],
        data: snap.byArea[a.id].map((v, y) => (v < 0.005 ? { value: "0", showToolTip: "0" } : { value: v.toFixed(3), toolText: tip(a.id, y) })),
      })),
      {
        seriesname: "Plan on January 1",
        renderAs: "line",
        color: INK[mode],
        lineThickness: "0",
        lineAlpha: "0",
        alpha: "0",
        showValues: "0",
        drawAnchors: "1",
        anchorAlpha: "100",
        anchorBgAlpha: "100",
        anchorSides: "4",
        anchorRadius: narrow ? "4" : "5",
        anchorBgColor: SURFACE[mode],
        anchorBorderColor: INK[mode],
        anchorBorderThickness: "2",
        data: plan.byYear.map((v, y) => ({ value: v.toFixed(3), toolText: `<b>Plan on January 1, ${FIRST_YEAR + y}</b>{br}${v.toFixed(1)} approvals` })),
      },
      {
        // Each year's total, over whichever is higher: the column or the plan's mark.
        seriesname: "Total",
        renderAs: "line",
        lineThickness: "0",
        lineAlpha: "0",
        alpha: "0",
        drawAnchors: "0",
        showValues: "1",
        valuePosition: "ABOVE",
        data: snap.byYear.map((v, y) => ({ value: (Math.max(v, plan.byYear[y]) + 0.03).toFixed(3), displayValue: v.toFixed(1), showToolTip: "0" })),
      },
    ],
  };
}

// ---------------------------------------------------------------- the trials that decide it

export type SwingBy = "value" | "approvals";

const stepLabel = (phase: Phase) => (phase === 0 ? "pre" : phase === 4 ? "review" : `P${phase}`);

/** A stacked bar chart around zero: how far a candidate's next result would move the portfolio, each way. */
export function decidersSource(list: Outlook[], by: SwingBy, mode: ChartMode, narrow: boolean) {
  const bars = list.map((o) => {
    // Measured from the published odds, so a called result keeps its place and shows which way it went.
    const [good, bad] = by === "value" ? [o.valueIfGood, o.valueIfBad] : [o.byEndIfGood, 0];
    const middle = o.published * good + (1 - o.published) * bad;
    return { o, up: good - middle, down: bad - middle };
  });
  const reach = Math.max(by === "value" ? 500 : 0.2, ...bars.map((b) => Math.max(b.up, -b.down)));
  // Each side keeps room past its longest bar for the label.
  const edge = reach * 1.75;
  const text = (v: number) => (by === "value" ? signedMoney(v) : `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(2)}`);
  const side = (good: boolean) =>
    bars.map(({ o, up, down }) => {
      const c = BY_ID[o.id];
      const v = good ? up : down;
      const chosen = o.called && o.result === good;
      const [yes, no] = RESULT_WORD[c.phase];
      return {
        value: v.toFixed(by === "value" ? 1 : 4),
        color: AREA_COLOR[mode][c.area],
        alpha: o.called ? (chosen ? "100" : "14") : good ? "95" : "48",
        toolText: `<b>${c.name} ${good ? yes : no}</b>{br}${text(v)}${by === "value" ? " in value" : " approvals"}{br}Chance ${percent(good ? o.published : 1 - o.published)}, due ${monthOf(o.readout)}{br}${chosen ? "Click to take the call back" : "Click to call it"}`,
      };
    });
  // A stacked bar only prints values inside it, and drops those that don't fit. So the labels are annotations at its ends.
  const labels = (good: boolean) =>
    bars.map(({ o, up, down }, i) => ({
      type: "text",
      text: o.called ? (o.result === good ? "Called" : "") : text(good ? up : down),
      x: good ? `$dataset.1.set.${i}.endX + 6` : `$dataset.0.set.${i}.startX - 6`,
      y: `$dataset.1.set.${i}.centerY`,
      align: good ? "left" : "right",
      fontSize: "13",
      color: INK[mode],
    }));
  return {
    chart: {
      ...base(mode),
      yAxisMinValue: String(-edge),
      yAxisMaxValue: String(edge),
      numDivLines: "3",
      adjustDiv: "0",
      showYAxisValues: "0",
      plotSpacePercent: "34",
      zeroPlaneColor: MUTED[mode],
      zeroPlaneAlpha: "90",
      zeroPlaneThickness: "1",
      drawCrossLine: "0",
      maxLabelWidthPercent: narrow ? "30" : "32",
      chartTopMargin: "0",
      chartBottomMargin: "30",
      chartRightMargin: "8",
    },
    categories: [{ category: list.map((o) => ({ label: narrow ? BY_ID[o.id].name : `${BY_ID[o.id].name}, ${stepLabel(BY_ID[o.id].phase)}` })) }],
    dataset: [
      { seriesname: "If it fails", data: side(false) },
      { seriesname: "If it succeeds", data: side(true) },
    ],
    annotations: { groups: [{ id: "swings", items: [...labels(false), ...labels(true)] }] },
  };
}

// ---------------------------------------------------------------- the timeline

const FROM_YEAR = FIRST_YEAR - 1;
const ganttRow = (narrow: boolean) => (narrow ? 26 : 24);
export const ganttHeight = (narrow: boolean) => CANDIDATES.length * ganttRow(narrow) + 34 + 26;
const BAR_TEXT = ["Pre", "P1", "P2", "P3", "Review"];

/** The width of a chart's label column, in px, from its longest label. */
const columnFor = (labels: string[]) => Math.max(...labels.map((l) => l.length)) * 7.4 + 26;

export function pipelineSource(snap: Snapshot, selected: string, mode: ChartMode, narrow: boolean, width: number) {
  const from = Date.UTC(FROM_YEAR, 0, 1);
  const clampDay = (day: number) => Math.max(-365, Math.min(YEARS * 365.25 - 1, day));
  const label = (c: Candidate) => (narrow ? c.name : `${c.name}, ${c.target.charAt(0).toLowerCase()}${c.target.slice(1)}`.replace("alzheimer's", "Alzheimer's").replace("crohn's", "Crohn's").replace("parkinson's", "Parkinson's"));
  const column = columnFor(CANDIDATES.map(label));
  const pane = width - column;
  const pxPerDay = pane / ((YEARS + 1) * 365.25);
  const every = pane / (YEARS + 1) < 40 ? 2 : 1;
  const tint = mode === "dark" ? "#262b3b" : "#e9e6ff";
  const years = Array.from({ length: Math.ceil((YEARS + 1) / every) }, (_, i) => FROM_YEAR + i * every);
  const tasks: object[] = [];
  const milestones: object[] = [];
  for (const o of snap.outlooks) {
    const c = BY_ID[o.id];
    const color = AREA_COLOR[mode][c.area];
    for (const s of o.steps) {
      const over = o.result === false && s.phase > c.phase;
      if (over || s.start >= YEARS * 365.25 - 2 || s.end <= -365) continue;
      const [a, b] = [clampDay(s.start), clampDay(s.end)];
      const chance = s.phase === c.phase ? 1 : s.reach;
      const text = BAR_TEXT[s.phase];
      const alpha = o.result === false ? 34 : Math.round(20 + 76 * chance);
      tasks.push({
        processId: c.id,
        id: `${c.id}-${s.phase}`,
        start: ganttDate(a),
        end: ganttDate(b),
        color,
        alpha: String(alpha),
        height: "62%",
        topPadding: "19%",
        showBorder: "1",
        borderColor: SURFACE[mode],
        borderThickness: "1",
        borderAlpha: "100",
        label: (b - a) * pxPerDay > text.length * 7.5 + 8 ? text : "",
        fontColor: inkOn(mix(SURFACE[mode], color, alpha / 100)),
        fontSize: "12",
        toolText: `<b>${c.name}, ${PHASES[s.phase].toLowerCase()}</b>{br}${monthOf(s.start)} to ${monthOf(s.end)}{br}${s.phase === c.phase ? `Chance to pass ${percent(o.next)}` : `Chance to get here ${percent(s.reach)}`}`,
      });
    }
    const dot = { taskId: `${c.id}-${c.phase}`, borderColor: SURFACE[mode], borderThickness: "1" };
    if (o.result !== null) {
      milestones.push({ ...dot, date: ganttDate(o.readout), shape: o.result ? "polygon" : "star", numSides: o.result ? "4" : "4", radius: "6", color: statusHex(o.result ? "normal" : "critical", mode), toolText: `<b>${c.name} ${RESULT_WORD[c.phase][o.result ? 0 : 1]}</b>{br}${o.called ? "Called by you, due" : ""} ${fullDate(o.readout)}` });
    }
  }
  return {
    chart: {
      ...base(mode),
      dateFormat: "mm/dd/yyyy",
      outputDateFormat: "mnl yyyy",
      ganttWidthPercent: String(Math.max(40, Math.floor((pane / Math.max(1, width)) * 100))),
      ganttPaneDuration: String(YEARS + 1),
      ganttPaneDurationUnit: "y",
      canvasBorderAlpha: "0",
      showTaskLabels: "1",
      showTaskStartDate: "0",
      showTaskEndDate: "0",
      taskBarRoundRadius: "2",
      // Labels sit under a bar by default; this lifts them onto it.
      taskLabelsPadding: String(-Math.round(ganttRow(narrow) / 2 + 4)),
      taskBarFillMix: "{light+0}",
      ganttLineColor: MUTED[mode],
      ganttLineAlpha: "12",
      gridBorderColor: MUTED[mode],
      gridBorderAlpha: "12",
      gridResizeBarAlpha: "0",
      categoryBgColor: RAISED[mode],
      showPlotBorder: "0",
      hoverBandAlpha: "10",
      chartTopMargin: "0",
      chartBottomMargin: "30",
      chartLeftMargin: "0",
      chartRightMargin: "0",
    },
    categories: [
      {
        bgColor: RAISED[mode],
        category: years.map((y) => ({
          start: ganttDate((Date.UTC(y, 0, 1) - from) / 86_400_000 - 365),
          end: ganttDate(Math.min(YEARS * 365.25 - 1, (Date.UTC(y + every, 0, 1) - from) / 86_400_000 - 366)),
          label: narrow || (Math.min(every, LAST_YEAR + 1 - y) * pane) / (YEARS + 1) < 44 ? `’${String(y).slice(2)}` : String(y),
          bgColor: RAISED[mode],
          fontColor: MUTED[mode],
          fontSize: "13",
        })),
      },
    ],
    processes: {
      headerText: "Candidate",
      headerAlign: "left",
      headerFontSize: "13",
      headerFontColor: MUTED[mode],
      headerBgColor: RAISED[mode],
      align: "left",
      fontSize: "13",
      isBold: "0",
      fontColor: INK[mode],
      bgColor: SURFACE[mode],
      process: CANDIDATES.map((c) => ({ id: c.id, label: label(c), bgColor: c.id === selected ? tint : SURFACE[mode], bgAlpha: "100", fontColor: snap.outlooks[CANDIDATES.indexOf(c)].result === false ? MUTED[mode] : INK[mode] })),
    },
    tasks: { task: tasks },
    milestones: { milestone: milestones },
    trendlines: [{ line: [{ start: ganttDate(snap.day), displayValue: "Today", color: INK[mode], thickness: "2", alpha: "85" }] }],
  };
}

// ---------------------------------------------------------------- one candidate

/** Out of 100 candidates like this one, how many reach each step that is left. */
export function funnelStages(c: Candidate, odds: number[]): { label: string; count: number; phase: number }[] {
  const stages = [{ label: c.phase === 0 ? "Preclinical" : c.phase === 4 ? "In review" : `In phase ${c.phase}`, count: 100, phase: c.phase as number }];
  let count = 100;
  for (let j = c.phase; j < 5; j++) {
    count *= odds[j];
    stages.push({ label: j === 4 ? "Approved" : j === 3 ? "Filed" : `Reach phase ${j + 1}`, count, phase: j + 1 });
  }
  return stages;
}
/** The approved end of the funnel takes the green of a good result. */
export const stageColor = (phase: number, mode: ChartMode) => (phase === 5 ? statusHex("normal", mode) : PHASE_COLOR[mode][phase]);

export function funnelSource(c: Candidate, odds: number[], mode: ChartMode) {
  return {
    chart: {
      ...base(mode),
      streamlinedData: "0",
      isHollow: "0",
      showLabels: "0",
      showValues: "0",
      showPercentValues: "0",
      funnelYScale: "0",
      showPlotBorder: "1",
      plotBorderColor: SURFACE[mode],
      plotBorderThickness: "2",
      plotFillAlpha: "100",
      chartTopMargin: "4",
      chartBottomMargin: "30",
      chartLeftMargin: "0",
      chartRightMargin: "0",
    },
    data: funnelStages(c, odds).map((s) => ({ label: s.label, value: s.count.toFixed(2), color: stageColor(s.phase, mode), toolText: `<b>${s.label}</b>{br}${s.count < 10 ? s.count.toFixed(1) : Math.round(s.count)} of 100` })),
  };
}

// ---------------------------------------------------------------- enrollment

export function enrollmentSource(c: Candidate, e: Enrollment, mode: ChartMode, narrow: boolean) {
  const color = AREA_COLOR[mode][c.area];
  const total = c.trial?.patients ?? 0;
  const labelEvery = Math.max(1, Math.ceil(e.points.length / (narrow ? 4 : 5)));
  const text = (day: number) => (narrow ? monthOf(day).replace(" 20", " ’") : monthOf(day));
  return {
    chart: {
      ...base(mode),
      yAxisMinValue: "0",
      yAxisMaxValue: String(total),
      numDivLines: "3",
      adjustDiv: "0",
      labelDisplay: "none",
      drawAnchors: "0",
      drawCrossLine: "1",
      crossLineAlpha: "40",
      yAxisName: narrow ? "" : "Patients",
      plotToolText: "<b>$seriesName</b>{br}$dataValue patients",
      // Without an axis name the numbers would start left of the chart.
      ...(narrow ? { chartLeftMargin: "8" } : {}),
      chartTopMargin: "10",
      chartBottomMargin: "30",
      chartRightMargin: "14",
      formatNumberScale: "0",
    },
    categories: [{ category: e.points.map((p, i) => ({ label: i % labelEvery === Math.floor(labelEvery / 2) ? text(p.day) : "", toolText: fullDate(p.day) })) }],
    dataset: [
      { seriesname: "Enrolled", renderAs: "area", color, alpha: "42", plotFillAlpha: "42", showPlotBorder: "0", data: e.points.map((p) => (p.actual === null ? {} : { value: String(p.actual) })) },
      { seriesname: "Enrolled", renderAs: "line", color, lineThickness: "3", data: e.points.map((p) => (p.actual === null ? {} : { value: String(p.actual), showToolTip: "0" })) },
      { seriesname: "Plan", renderAs: "line", color: MUTED[mode], lineThickness: "2", data: e.points.map((p) => ({ value: p.plan.toFixed(0) })) },
      { seriesname: "Forecast", renderAs: "line", color, lineThickness: "3", dashed: "1", lineDashLen: "5", lineDashGap: "4", data: e.points.map((p) => (p.forecast === null ? {} : { value: p.forecast.toFixed(0) })) },
    ],
  };
}

// ---------------------------------------------------------------- how many approvals

export const countColors = (mode: ChartMode) => ({ under: mode === "dark" ? "#ff7a59" : "#f0603c", met: mode === "dark" ? "#3dd68c" : "#1fae6a" });

export function countsSource(snap: Snapshot, mode: ChartMode) {
  const { under, met } = countColors(mode);
  const top = Math.max(0.3, ...snap.counts);
  return {
    chart: {
      ...base(mode),
      numberSuffix: "%",
      yAxisMinValue: "0",
      yAxisMaxValue: String(Math.ceil(top * 11.5) * 10),
      numDivLines: "2",
      adjustDiv: "0",
      showYAxisValues: "0",
      showValues: "1",
      decimals: "0",
      valueFontColor: INK[mode],
      plotSpacePercent: "18",
      drawCrossLine: "0",
      labelDisplay: "none",
      rotateLabels: "0",
      xAxisName: `Approvals by ${LAST_YEAR}`,
      chartTopMargin: "8",
      chartBottomMargin: "30",
    },
    data: Array.from({ length: 10 }, (_, n) => {
      const share = n < 9 ? (snap.counts[n] ?? 0) : snap.counts.slice(9).reduce((s, v) => s + v, 0);
      return { label: n < 9 ? String(n) : "9+", value: (share * 100).toFixed(2), displayValue: share < 0.005 ? " " : percent(share), color: n >= GOAL ? met : under, toolText: `<b>${n < 9 ? n : "9 or more"} approval${n === 1 ? "" : "s"}</b>{br}Chance ${percent(share)}` };
    }),
  };
}

// ---------------------------------------------------------------- spending

export function spendSource(snap: Snapshot, mode: ChartMode, narrow: boolean) {
  return {
    chart: {
      ...base(mode),
      numberPrefix: "$",
      numberSuffix: "M",
      formatNumberScale: "0",
      decimals: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: "400",
      numDivLines: "3",
      plotFillAlpha: "88",
      showPlotBorder: "1",
      plotBorderColor: SURFACE[mode],
      plotBorderThickness: "1",
      drawAnchors: "0",
      drawCrossLine: "1",
      labelDisplay: "none",
      chartTopMargin: "8",
      chartBottomMargin: "30",
      chartLeftMargin: "4",
      chartRightMargin: "18",
    },
    categories: [{ category: Array.from({ length: YEARS }, (_, y) => ({ label: yearLabel(y, narrow) })) }],
    // The latest steps sit at the bottom, where the eye measures best and most of the money goes.
    dataset: [3, 2, 1, 0, 4].map((k) => ({ seriesname: PHASES[k], color: PHASE_COLOR[mode][k], data: snap.spend[k].map((v) => ({ value: v.toFixed(1) })) })),
  };
}

// ---------------------------------------------------------------- real: success rates and trial sizes

/** Percent that moved on from phase 1, 2 or 3 in each study. After phase 3 both count to approval. */
function realOdds(area: Area, phase: 1 | 2 | 3, study: Study): number {
  if (study === "earlier") return ODDS_EARLIER[area][phase - 1];
  const rates = ODDS_RECENT[area];
  return phase === 3 ? (rates[2] * rates[3]) / 100 : rates[phase - 1];
}

const SHORT: Record<Area, string> = { metab: "Metabolic", onc: "Oncology", inf: "Infectious", cv: "Cardio", neuro: "Neuro", imm: "Immune" };
const TINY: Record<Area, string> = { metab: "Metab.", onc: "Onco.", inf: "Infect.", cv: "Cardio", neuro: "Neuro", imm: "Imm." };

export function oddsSource(phase: 1 | 2 | 3, study: Study, mode: ChartMode, narrow: boolean) {
  const series = (of: Study, name: string) => ({
    seriesname: name,
    // Two values side by side don't fit a phone, so there only the study in use prints them.
    showValues: narrow && of !== study ? "0" : "1",
    data: AREAS.map((a) => {
      const v = realOdds(a.id, phase, of);
      return { value: v.toFixed(1), color: AREA_COLOR[mode][a.id], alpha: of === study ? "96" : "38", toolText: `<b>${a.name}, ${name}</b>{br}${v.toFixed(0)}% ${phase === 3 ? "went from phase 3 to approval" : `moved on from phase ${phase}`}` };
    }),
  });
  return {
    chart: {
      ...base(mode),
      numberSuffix: "%",
      decimals: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: "90",
      numDivLines: "2",
      adjustDiv: "0",
      showValues: "1",
      valueFontColor: INK[mode],
      plotSpacePercent: "20",
      drawCrossLine: "0",
      labelDisplay: "none",
      chartTopMargin: "8",
      chartBottomMargin: "30",
    },
    categories: [{ category: AREAS.map((a) => ({ label: (narrow ? TINY : SHORT)[a.id] })) }],
    dataset: [series("earlier", "2005–2015"), series("recent", "2011–2020")],
  };
}

export function trialsSource(phase: 1 | 2 | 3, selected: Candidate, mode: ChartMode, narrow: boolean) {
  const own = selected.phase === phase && selected.trial ? selected.trial : null;
  const months = own ? (own.lastPatient + own.follow - own.start) / 30.4375 : 0;
  const top = phase === 3 ? 1000 : phase === 2 ? 200 : 80;
  const right = 48;
  return {
    chart: {
      ...base(mode),
      xAxisMinValue: "0",
      xAxisMaxValue: String(right),
      yAxisMinValue: "0",
      yAxisMaxValue: String(top),
      numDivLines: "3",
      adjustDiv: "0",
      numVDivLines: "3",
      xAxisName: "Months to main results",
      yAxisName: narrow ? "" : "Patients",
      ...(narrow ? { chartLeftMargin: "8" } : {}),
      bubbleScale: narrow ? "0.75" : "1",
      plotFillAlpha: "80",
      showPlotBorder: "1",
      plotBorderColor: SURFACE[mode],
      plotBorderThickness: "1",
      showValues: "1",
      valueFontColor: INK[mode],
      drawCrossLine: "0",
      drawQuadrant: "0",
      formatNumberScale: "0",
      chartTopMargin: "10",
      chartBottomMargin: "30",
      chartRightMargin: "14",
    },
    categories: [{ category: [0, 12, 24, 36, 48].map((x) => ({ label: String(x), x: String(x), showVerticalLine: "0" })) }],
    dataset: [
      ...AREAS.map((a) => {
        const t = TYPICAL[a.id][phase - 1];
        return {
          seriesname: a.name,
          color: AREA_COLOR[mode][a.id],
          data: [{ x: String(t.months[1]), y: String(t.patients[1]), z: String(t.trials), displayValue: " ", toolText: `<b>${a.name}, phase ${phase}</b>{br}${t.patients[1]} patients, ${Math.round(t.months[1])} months{br}Median of ${t.trials} trials{br}Middle half: ${t.patients[0]} to ${t.patients[2]} patients` }],
        };
      }),
      ...(own
        ? [
            {
              seriesname: selected.name,
              color: SURFACE[mode],
              plotBorderColor: AREA_COLOR[mode][selected.area],
              plotBorderThickness: "3",
              data: [{ x: months.toFixed(1), y: String(own.patients), z: "36", displayValue: " ", toolText: `<b>${selected.name}, simulated</b>{br}${own.patients} patients, ${Math.round(months)} months` }],
            },
          ]
        : []),
    ],
  };
}

// ---------------------------------------------------------------- real: approvals in the United States

export const KIND_COLOR: Record<ChartMode, { small: string; biologic: string }> = { dark: { small: "#5b8def", biologic: "#ff9f5a" }, light: { small: "#3b78e0", biologic: "#f08a36" } };

export function nationSource(mode: ChartMode, narrow: boolean) {
  const last = APPROVALS.length - 1;
  const { small, biologic } = KIND_COLOR[mode];
  const tip = (r: (typeof APPROVALS)[number], i: number) => `<b>${r[0]}${i === last ? ", to December 21" : ""}</b>{br}${r[1]} small molecules{br}${r[2]} biologics`;
  return {
    chart: {
      ...base(mode),
      yAxisMinValue: "0",
      yAxisMaxValue: "80",
      numDivLines: "3",
      adjustDiv: "0",
      showYAxisValues: "0",
      showSum: "1",
      valueFontColor: INK[mode],
      plotSpacePercent: narrow ? "22" : "34",
      showPlotBorder: "1",
      plotBorderColor: SURFACE[mode],
      plotBorderThickness: "1",
      drawCrossLine: "0",
      labelDisplay: "none",
      labelStep: narrow ? "4" : "1",
      chartTopMargin: "8",
      chartBottomMargin: "30",
    },
    categories: [{ category: APPROVALS.map((r) => ({ label: narrow ? `’${String(r[0]).slice(2)}` : String(r[0]) })) }],
    dataset: [
      { seriesname: "Small molecules", color: small, data: APPROVALS.map((r, i) => ({ value: String(r[1]), toolText: tip(r, i) })) },
      { seriesname: "Biologics", color: biologic, data: APPROVALS.map((r, i) => ({ value: String(r[2]), toolText: tip(r, i) })) },
    ],
  };
}
