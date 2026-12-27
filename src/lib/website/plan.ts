import { MATERIAL } from "@/lib/builders/recolor";
import { PROJECT } from "@/lib/real-data/project";
import type { LiveDemo } from "@/lib/website/types";

/**
 * Home's project plan: the critical path demo in five steps rather than nine, in larger type. The two fuel tests and the
 * new seals between them are one step here, as each began on the day the last one ended.
 */
const { tasks } = PROJECT["gantt-with-critical-path"].data;
const [mint, violet, orange, blue, pink] = MATERIAL.palette;
const day = (id: string, side: "start" | "end") => tasks.find((task) => task.id === id)![side];

const STEPS = [
  { label: "Rollout", from: "a1", to: "a1", color: blue },
  { label: "Fuel tests", from: "a2", to: "a4", color: orange },
  { label: "Helium repair", from: "a5", to: "a5", color: violet },
  { label: "Countdown", from: "a6", to: "a6", color: mint },
  { label: "Around the Moon", from: "a7", to: "a7", color: pink },
].map((step) => ({ ...step, start: day(step.from, "start"), end: day(step.to, "end") }));

const MONTHS = [
  ["January", "2026-01-12", "2026-02-01"],
  ["February", "2026-02-01", "2026-03-01"],
  ["March", "2026-03-01", "2026-04-01"],
  ["April", "2026-04-01", "2026-04-19"],
];
const INK = "#1e0f3c";
const text = { fontColor: INK, fontSize: "18", isBold: "0" };

export const PLAN: LiveDemo = {
  slug: "gantt-with-critical-path",
  label: "Project plan",
  title: "Artemis II in 2026, from the pad to the Moon",
  changes: {
    chart: { ganttWidthPercent: "70", showLegend: "0", taskBarRoundRadius: "7", gridColor: "#ece6f8", altHGridAlpha: "0" },
    categories: [{ ...text, bgAlpha: "0", category: MONTHS.map(([label, start, end]) => ({ label, start, end })) }],
    processes: { ...text, headerText: "", bgAlpha: "0", headerBgAlpha: "0", align: "left", process: STEPS.map(({ label }, i) => ({ id: `${i + 1}`, label })) },
    tasks: { task: STEPS.map(({ label, start, end, color }, i) => ({ processid: `${i + 1}`, id: `p${i}`, label, start, end, color, borderAlpha: "0", height: "46%", topPadding: "27%" })) },
    connectors: [{ connector: STEPS.slice(1).map((_, i) => ({ fromtaskid: `p${i}`, totaskid: `p${i + 1}`, color: "#a79fc4", thickness: "2" })) }],
    milestones: {},
    legend: {},
  },
};
