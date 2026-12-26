import { table } from "@/lib/builders/shared";
import { CHANGE, JOBS, JOBS_FROM } from "@/lib/data-stories/data/us-jobs";
import { linesSource, pickedSource, seriesTable, type Hue, type StoryLine, type StoryMark } from "@/lib/data-stories/draw";
import type { StoryBody, StoryStep } from "@/lib/data-stories/types";

type Sector = keyof typeof JOBS;
const SECTORS = Object.keys(JOBS) as Sector[];
const COLORS: Record<Sector, Hue> = { Care: "violet", Factories: "orange", Stores: "teal", "Hotels and restaurants": "pink" };
const QUARTERS = JOBS.Care.map((_, i) => `${["Feb", "May", "Aug", "Nov"][i % 4]} ${JOBS_FROM + Math.floor(i / 4)}`);

/** The four sectors as lines, the ones a step talks about in color and with their names. */
const sectors = (title: string, text: string, picked: readonly Sector[], marks: readonly StoryMark[] = []): StoryStep => {
  const lines = SECTORS.map((name): StoryLine => ({ name, values: JOBS[name], color: COLORS[name], quiet: !picked.includes(name), unnamed: !picked.includes(name) }));
  return {
    title,
    text,
    // The quiet lines go first, so the colored ones lie on top of them.
    source: (view) => linesSource(view, QUARTERS, lines.toSorted((a, b) => Number(b.quiet) - Number(a.quiet)), { range: [0, 25], letters: 22, marks, extra: { numberSuffix: "M", labelStep: view.narrow ? "48" : "24" } }),
  };
};

const signed = (thousands: number) => `${thousands < 0 ? "−" : "+"}${Math.abs(thousands).toLocaleString("en-US")},000`;
/** The same scale in every step, with room for the numbers on both sides of zero. A phone needs more of it. */
const scale = (narrow: boolean) => ({ yAxisMinValue: narrow ? "-1400" : "-600", yAxisMaxValue: narrow ? "2600" : "1600", showYAxisValues: "0", divLineAlpha: "0", showZeroPlane: "1", chartRightMargin: "12" });

const change = (title: string, text: string, period: "twoYears" | "oneYear", color: (sector: string, value: number) => Hue): StoryStep => ({
  title,
  text,
  source: (view) => pickedSource(view, CHANGE.map((row) => ({ label: row.sector, value: row[period], show: view.narrow ? signed(row[period]).replace(/,000$/, "K") : signed(row[period]), color: color(row.sector, row[period]) })), scale(view.narrow)),
});

export const STORY: StoryBody = {
  headline: "Take out care work, and America's job growth is gone",
  lead: "Every month a single number tells us how many jobs the United States gained or lost. It doesn't say where they are. Look inside it, and one kind of work has carried nearly all of the growth of the last two years.",
  figures: [
    { value: "1.18 million", label: "Jobs that care added in the two years to November 2026" },
    { value: "−55,000", label: "The change in all other jobs taken together, over the same two years" },
    { value: "15 in 100", label: "American jobs are in care today. In 1990 it was 8 in 100" },
  ],
  scenes: [
    {
      id: "sectors",
      name: "Jobs in four parts of the US economy, 1990 to 2026",
      measure: "Millions of jobs on US payrolls, four times a year",
      type: "msline",
      packs: ["charts"],
      demo: "multi-series-line",
      steps: [
        sectors("1990 belongs to the factories", "Almost 18 million Americans work in factories. Care has half as many jobs. The word covers hospitals and nursing homes, and also help at home and child care.", ["Care", "Factories"]),
        sectors("The lines cross in 2004", "Factories lose three million jobs between the middle of 2000 and the start of 2004. Care adds almost one and a half million at the same time. From then on, more people work in care.", ["Care", "Factories"], [{ at: "Feb 2004", text: "Care moves ahead", height: 0.06 }]),
        sectors("A recession leaves no mark", "From January 2008 to February 2010 the rest of the economy loses more than nine million jobs. Look for the dent in the care line. There isn't one, because care adds 738,000.", ["Care"], [{ at: "Feb 2008", text: "The recession", height: 0.06 }]),
        sectors("Only the pandemic does", "In two months of 2020, hotels and restaurants lose almost half of their jobs. Care loses one in nine. Care is back at its old level in October 2022, hotels and restaurants only in September 2025.", ["Care", "Hotels and restaurants"], [{ at: "Feb 2020", text: "The pandemic", height: 0.06 }]),
        sectors("Now it is the other way around", "In November 2026 care has 24 million jobs and factories have fewer than 13 million. It has also passed the stores, and the hotels and restaurants. No other line here has climbed so steadily.", SECTORS),
      ],
      table: seriesTable("Jobs in millions, in November of each year", "Year", JOBS.Care.flatMap((_, i) => (i % 4 === 3 ? [String(JOBS_FROM + (i - 3) / 4)] : [])), Object.fromEntries(SECTORS.map((name) => [name, JOBS[name].filter((_, i) => i % 4 === 3)])), (n) => n.toFixed(2)),
    },
    {
      id: "change",
      name: "Jobs gained and lost by sector, up to November 2026",
      measure: "Change in the number of jobs, up to November 2026",
      type: "bar2d",
      packs: ["charts"],
      demo: "bar-chart",
      steps: [
        change("Two years, one long bar", "Between November 2024 and November 2026 the country gains 1.13 million jobs. Care alone gains 1.18 million. So everything else together ends up a little lower than it began.", "twoYears", (sector) => (sector === "Care" ? "violet" : "quiet")),
        change("The rest cancels out", "Green shows the other sectors that grew and red the ones that shrank. The federal government lost the most, 339,000 jobs. Add up all eleven and the result is 55,000 below zero.", "twoYears", (sector, value) => (sector === "Care" ? "quiet" : value > 0 ? "green" : "red")),
        change("The last year looks broader", "Now only the twelve months to November 2026. Care still leads, with 470,000 new jobs. But the other sectors together add 289,000, and business services do best among them.", "oneYear", (sector, value) => (sector === "Care" ? "violet" : value > 0 ? "green" : "red")),
      ],
      table: table("Change in the number of jobs up to November 2026", ["Sector", "In two years", "In one year"], CHANGE.map((row) => [row.sector, signed(row.twoYears), signed(row.oneYear)])),
    },
  ],
  meaning: [
    "When the news says that jobs grew, it may say little about your own line of work. The Bureau of Labor Statistics expects care to keep growing for the next ten years, because the population is getting older and more people live with a lasting illness.",
    "A count of jobs can't tell you what they are like. It doesn't show the pay or the hours, and it doesn't show how hard it is to fill them. It only shows where the work is.",
  ],
  about: [
    "Care is the sector the Bureau of Labor Statistics calls health care and social assistance, in private companies and organizations. Hospitals run by a state or a city count as government. The numbers come from a monthly survey of employers and are adjusted for the seasons.",
    "Every number is a net change, new jobs minus lost ones. The last two months are preliminary, and the bureau corrects the whole count once a year. Its first estimate for March 2026 takes away 79,000 jobs, so the 55,000 is best read as no growth outside care, not as an exact loss.",
    "Hotels and restaurants stand for leisure and hospitality, which includes theaters and gyms. Stores are retail trade. States and cities are the workers of state and local governments. The second chart puts some smaller sectors together, such as private schools with other services.",
  ],
  sources: [
    { name: "Bureau of Labor Statistics: The Employment Situation, November 2026", url: "https://www.bls.gov/news.release/empsit.nr0.htm" },
    { name: "FRED: Jobs in health care and social assistance", url: "https://fred.stlouisfed.org/series/CES6562000001" },
    { name: "Federal Reserve Bank of Atlanta: Beyond health care, has labor market improvement broadened in 2026?", url: "https://www.atlantafed.org/research-and-data/publications/policy-hub-macroblog/2026/10/13/beyond-health-care-has-labor-market-improvement-broadened-in-2026" },
    { name: "Bureau of Labor Statistics: Employment projections, 2025 to 2035", url: "https://www.bls.gov/news.release/ecopro.nr0.htm" },
  ],
};
