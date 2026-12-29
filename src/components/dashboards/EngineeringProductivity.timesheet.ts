import { DASH_CHART_TEXT } from "@/components/dashboards/kit";
import { chartSkin, type ChartMode } from "@/lib/skins";

/** One team's day: who works on what, from morning to evening. The people are made up, like the rest of the company. */
export const WORK = {
  build: { label: "Building", color: "#7c4dff", pale: "#ddd0ff" },
  review: { label: "Code review", color: "#2f8cff", pale: "#c7e0ff" },
  test: { label: "Testing", color: "#12b981", pale: "#b9efd9" },
  meet: { label: "Meetings", color: "#ffb81f", pale: "#ffe9b0" },
  help: { label: "Customer support", color: "#e0479e", pale: "#fbc8e2" },
} as const;

type Entry = [from: number, to: number, work: keyof typeof WORK, what: string];

const START = 8;
const END = 18;
/** Half past two. What comes after it is still a plan, in a paler color. */
const NOW = 14.5;

const TEAM: readonly { name: string; role: string; day: readonly Entry[] }[] = [
  { name: "Ana", role: "Backend", day: [[8.5, 10, "build", "Refunds"], [10, 10.5, "meet", "Standup"], [10.5, 12.5, "build", "Refunds"], [13.25, 14.5, "review", "Reviews"], [14.5, 17, "build", "Refunds"]] },
  { name: "Ben", role: "Frontend", day: [[9, 10, "review", "Reviews"], [10, 10.5, "meet", "Standup"], [10.5, 12.75, "build", "New checkout"], [13.5, 16, "build", "New checkout"], [16, 17.5, "test", "Testing"]] },
  { name: "Chloe", role: "Design", day: [[8.5, 10, "meet", "User interviews"], [10, 10.5, "meet", "Standup"], [10.5, 13, "build", "Checkout design"], [13.75, 15.5, "build", "Icons"], [15.5, 16.5, "meet", "Design review"]] },
  { name: "Dev", role: "Mobile", day: [[9, 10, "build", "Sign-in"], [10, 10.5, "meet", "Standup"], [10.5, 12, "build", "Sign-in"], [12.75, 14.5, "test", "Testing"], [14.5, 17.5, "build", "Sign-in"]] },
  { name: "Ella", role: "QA", day: [[8, 10, "test", "Release tests"], [10, 10.5, "meet", "Standup"], [10.5, 12.5, "test", "Release tests"], [13, 15.5, "test", "Payments"], [15.5, 16.5, "review", "Reviews"]] },
  { name: "Finn", role: "Support", day: [[8, 10, "help", "Tickets"], [10, 10.5, "meet", "Standup"], [10.5, 12, "help", "Tickets"], [13, 14.5, "build", "Bug fixes"], [14.5, 17, "help", "Tickets"]] },
  { name: "Grace", role: "Team lead", day: [[9, 10, "meet", "Planning"], [10, 10.5, "meet", "Standup"], [10.5, 12.5, "review", "Reviews"], [13.25, 15, "build", "Invoices"], [15, 16.5, "meet", "Customer call"]] },
];

/** A Gantt has no padding for its columns, so spaces that don't break keep a name off the edge. */
const inset = (text: string) => `\u00a0\u00a0${text}\u00a0\u00a0`;
const two = (n: number) => String(n).padStart(2, "0");
/** An hour of the day as a Gantt chart reads it. The date is any day, as the chart shows hours only. */
const at = (hour: number) => `2026-12-29 ${two(Math.floor(hour))}:${two(Math.round((hour % 1) * 60))}:00`;
const clock = (hour: number) => `${((Math.floor(hour) + 11) % 12) + 1}${hour % 1 ? `:${two(Math.round((hour % 1) * 60))}` : ""} ${hour < 12 ? "AM" : "PM"}`;
const hours = (day: readonly Entry[]) => day.reduce((sum, [from, to]) => sum + to - from, 0);

export function timesheetSource(mode: ChartMode, narrow: boolean) {
  const dark = mode === "dark";
  const ink = dark ? "#e7e9f2" : "#1e0f3c";
  const text = { fontColor: ink, fontSize: narrow ? "12" : "14", isBold: "0", bgAlpha: "0" };
  const head = { headerBgAlpha: "0", headerFontColor: ink, headerFontSize: "13", headerIsBold: "1", headerVAlign: "middle" };
  // A phone has room for every second hour.
  const step = narrow ? 2 : 1;
  const columns = Array.from({ length: (END - START) / step }, (_, i) => START + i * step);
  return {
    chart: {
      ...chartSkin(mode),
      ...DASH_CHART_TEXT,
      dateFormat: "yyyy-mm-dd",
      outputTimeFormat: "hh12:mn ampm",
      ganttWidthPercent: narrow ? "76" : "78",
      forceGanttWidthPercent: "1",
      useVerticalScrolling: "0",
      showTaskNames: "0",
      showLegend: "0",
      gridColor: dark ? "#2a2f3c" : "#ece6f8",
      gridResizeBarAlpha: "0",
      altHGridAlpha: "0",
      canvasBorderAlpha: "0",
      taskBarRoundRadius: "6",
      taskBarFillMix: "{light+0}",
      chartTopMargin: "0",
      chartRightMargin: "4",
      chartBottomMargin: "28",
    },
    categories: [{ ...text, fontSize: "13", category: columns.map((hour) => ({ label: clock(hour), start: at(hour), end: at(hour + step) })) }],
    processes: { ...text, ...head, headerText: inset("Who"), headerAlign: "left", align: "left", isBold: "1", process: TEAM.map(({ name }) => ({ id: name, label: inset(name) })) },
    ...(narrow ? {} : { datatable: { datacolumn: [{ ...text, ...head, headerText: "Hours", align: "center", text: TEAM.map(({ day }) => ({ label: String(hours(day)) })) }] } }),
    tasks: {
      task: TEAM.flatMap(({ name, role, day }) =>
        day.flatMap(([from, to, work, what], i) => {
          const { label, color, pale } = WORK[work];
          // An entry that runs past the present is done up to it, and a plan from there on.
          const parts = from < NOW && to > NOW ? [[from, NOW], [NOW, to]] : [[from, to]];
          return parts.map(([a, b], k) => {
            const done = b <= NOW;
            return {
              processid: name,
              id: `${name}-${i}-${k}`,
              label: what,
              toolText: `<b>${name}, ${role}</b><br/>${label}: ${what}<br/>${clock(from)} to ${clock(to)}`,
              start: at(a + 0.03),
              end: at(b - 0.03),
              color: done || dark ? color : pale,
              alpha: done || !dark ? "100" : "35",
              borderAlpha: "0",
              height: "64%",
              topPadding: "18%",
            };
          });
        }),
      ),
    },
    trendlines: [{ line: [{ start: at(NOW), displayValue: "Now", color: ink, thickness: "2", dashed: "1" }] }],
  };
}
