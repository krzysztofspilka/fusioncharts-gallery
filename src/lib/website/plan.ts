import { MATERIAL } from "@/lib/builders/recolor";
import { inset } from "@/lib/builders/time";
import { PROJECT } from "@/lib/real-data/project";
import type { LiveDemo } from "@/lib/website/types";

/**
 * Home's project plan: the critical path demo as it stood on one day, week by week. Its steps stand under two phases.
 * Every row has the days it really began and ended, which are empty while they are still to come. The full color of a bar
 * is the share of its days that had passed, and the pale one is the rest.
 */
const { from, to, tasks } = PROJECT["gantt-with-critical-path"].data;
const [mint, violet, orange, blue, , pink, magenta] = MATERIAL.palette;
const INK = "#1e0f3c";
const TODAY = Date.parse("2026-03-10");
const DAY = 86_400_000;
const WEEK = 7 * DAY;
/** Weeks in view. The rest are a scroll away. */
const VIEW = 9;

const PHASES = [
  {
    label: "Pad tests",
    steps: [
      { id: "a1", label: "Rollout", color: blue, pale: "#bcd4ff" },
      { id: "a2", label: "First fuel test", color: orange, pale: "#ffdcb0" },
      { id: "a3", label: "New seals", color: mint, pale: "#aeeadf" },
      { id: "a4", label: "Second fuel test", color: orange, pale: "#ffdcb0" },
    ],
  },
  {
    label: "Repair and flight",
    steps: [
      { id: "a5", label: "Helium repair", color: violet, pale: "#d8c9ff" },
      { id: "a6", label: "Countdown", color: magenta, pale: "#f3b8fc" },
      { id: "a7", label: "Around the Moon", color: pink, pale: "#ffc0d4" },
    ],
  },
];

/** The rows from top to bottom, each phase over its steps. An end is the start of the day after the last one. */
const ROWS = PHASES.flatMap(({ label, steps }, i) => {
  const kids = steps.map((step) => {
    const task = tasks.find(({ id }) => id === step.id)!;
    return { ...step, phase: false, start: Date.parse(task.start), end: Date.parse(task.end) };
  });
  return [{ id: `phase${i}`, label, color: INK, pale: "#b9b2cf", phase: true, start: kids[0].start, end: kids.at(-1)!.end }, ...kids];
}).map((row) => ({ ...row, done: Math.round(100 * Math.min(1, Math.max(0, (TODAY - row.start) / (row.end - row.start)))) }));

/** The scroll bar lies over the bottom of the last row, so that one is empty. */
const SCROLL_ROW = { id: "scroll", label: " " };
const STEPS = ROWS.filter(({ phase }) => !phase);

const short = (time: number) => new Date(time).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10);
/** The day, once it has come. */
const known = (time: number) => (time <= TODAY ? short(time) : "–");
/** The table between the names and the bars. */
const COLUMNS = [
  { headerText: "Actual<br/>start", cells: ROWS.map(({ start }) => known(start)) },
  { headerText: "Actual<br/>end", cells: ROWS.map(({ end }) => known(end - DAY)) },
];
const WEEKS = Array.from({ length: (Date.parse(to) - Date.parse(from)) / WEEK }, (_, i) => Date.parse(from) + i * WEEK);

const text = { fontColor: INK, fontSize: "15", isBold: "0" };
const column = { ...text, bgAlpha: "0", headerBgAlpha: "0", headerFontColor: INK, headerFontSize: "14", headerIsBold: "1", headerVAlign: "middle" };
const band = { ...text, fontSize: "14", bgAlpha: "0" };
const bold = (phase: boolean) => ({ isBold: phase ? "1" : "0" });

export const PLAN: LiveDemo = {
  slug: "gantt-with-critical-path",
  label: "Project plan",
  tone: "mint",
  title: "Artemis II on March 10, 2026, three weeks before launch",
  changes: {
    chart: {
      ganttWidthPercent: "50",
      forceGanttWidthPercent: "1",
      ganttPaneDuration: `${VIEW * 7}`,
      ganttPaneDurationUnit: "d",
      scrollThumbColor: "#b08cff",
      scrollTrackColor: "#f1eafe",
      scrollHeight: "14",
      showLegend: "0",
      chartTopMargin: "0",
      taskBarRoundRadius: "5",
      gridColor: "#ece6f8",
      altHGridAlpha: "0",
    },
    categories: [
      { ...band, isBold: "1", category: [{ label: "Week", start: from, end: to }] },
      { ...band, category: WEEKS.map((start, i) => ({ label: `${i + 1}`, start: isoDay(start), end: isoDay(start + WEEK) })) },
    ],
    processes: { ...column, headerText: inset("Step"), width: "174", headerAlign: "left", align: "left", process: [...ROWS.map(({ id, label, phase }) => ({ id, label: inset(label, phase ? 0 : 1), ...bold(phase) })), SCROLL_ROW] },
    datatable: {
      datacolumn: COLUMNS.map(({ headerText, cells }) => ({ ...column, headerText, width: "76", align: "center", text: [...cells.map((label, i) => ({ label, ...bold(ROWS[i].phase) })), { label: " " }] })),
    },
    // A bar stops a little before the next one starts. Where the two touch, the line between them goes around in a loop.
    tasks: {
      task: ROWS.map(({ id, label, start, end, color, pale, phase, done }) => ({
        processid: id,
        id: `bar-${id}`,
        label,
        toolText: `<b>${label}</b><br/>${done}% done on ${short(TODAY)}`,
        start: isoDay(start),
        end: `${isoDay(end - DAY)} 18:00:00`,
        color,
        percentComplete: `${done}`,
        slackFillColor: pale,
        slackHoverFillColor: pale,
        borderAlpha: "0",
        ...(phase ? { height: "26%", topPadding: "37%" } : { height: "50%", topPadding: "25%" }),
      })),
    },
    connectors: [{ connector: STEPS.slice(1).map(({ id }, i) => ({ fromtaskid: `bar-${STEPS[i].id}`, totaskid: `bar-${id}`, color: "#a79fc4", thickness: "2" })) }],
    trendlines: [{ line: [{ start: isoDay(TODAY), displayValue: short(TODAY), color: INK, thickness: "2", dashed: "1" }] }],
    milestones: {},
    legend: {},
  },
};
