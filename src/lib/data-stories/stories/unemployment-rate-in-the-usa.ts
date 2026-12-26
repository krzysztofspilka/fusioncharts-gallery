import { surface, table } from "@/lib/builders/shared";
import { FIRST_YEAR, GROUPS, GROUPS_FROM, RATE, RECESSIONS } from "@/lib/data-stories/data/us-unemployment";
import { linesSource, storySkin, years, type StoryLine } from "@/lib/data-stories/draw";
import type { StoryBody, StoryStep, StoryView } from "@/lib/data-stories/types";

const NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS = RATE.map((_, i) => `${NAMES[i % 12]} ${FIRST_YEAR + Math.floor(i / 12)}`);
const indexOf = (month: string) => (Number(month.slice(0, 4)) - FIRST_YEAR) * 12 + Number(month.slice(5)) - 1;

/** Each recession: where the rate stood, how high it went, and when it was back, if that was before the next one began. */
const SPANS = RECESSIONS.map((month, i) => {
  const start = indexOf(month);
  const next = i + 1 < RECESSIONS.length ? indexOf(RECESSIONS[i + 1]) : RATE.length;
  const before = RATE[start]!;
  const high = Math.max(...RATE.slice(start, next).map((rate) => rate ?? 0));
  const top = RATE.indexOf(high, start);
  const back = RATE.findIndex((rate, at) => at > top && rate !== null && rate <= before);
  return { start, top, high, before, back: back === -1 ? null : back, end: back === -1 || back > next ? next : back };
});
type Span = (typeof SPANS)[number];
/** The rate where one of the spans holds, and nothing elsewhere. */
const only = (spans: readonly Span[], from: "start" | "top", to: "top" | "end") => RATE.map((rate, i) => (spans.some((span) => i >= span[from] && i <= span[to]) ? rate : null));

const ALL: StoryLine = { name: "Unemployment", values: RATE, color: "ink" };
const QUIET: StoryLine = { ...ALL, quiet: true, unnamed: true };
const up = (spans: readonly Span[]): StoryLine => ({ name: "Going up", values: only(spans, "start", "top"), color: "red" });
const down = (spans: readonly Span[]): StoryLine => ({ name: "Coming down", values: only(spans, "top", "end"), color: "green" });
const [LONG, FAST] = SPANS.slice(-2);

const rate = (title: string, text: string, lines: StoryLine[]): StoryStep => ({
  title,
  text,
  source: (view) => linesSource(view, MONTHS, lines, { range: [0, 16], letters: 12, extra: { numberSuffix: "%", labelStep: view.narrow ? "312" : "156" } }),
});

const GROUP_NAMES = Object.keys(GROUPS) as (keyof typeof GROUPS)[];
const GROUP_YEARS = years(GROUPS_FROM, GROUPS_FROM + GROUPS.Black.length - 1);
const PHONE_NAMES: Partial<Record<keyof typeof GROUPS, string>> = { "No high school diploma": "No diploma", "High school only": "High school", "College degree": "College" };

/** From a low rate to a high one, away from the paper in both themes. */
const SCALE = { light: ["#fff3d6", "#ffb74d", "#e53935", "#5f0a18"], dark: ["#33263f", "#a8326a", "#ff7043", "#ffe9a8"] } as const;

/** One block for each group and year, stronger where the rate is higher. The groups a step talks about keep their color. */
const squares = ({ mode, narrow }: StoryView, picked: readonly (keyof typeof GROUPS)[] = GROUP_NAMES) => {
  const paper = surface(mode);
  const every = narrow ? 10 : 5;
  return {
    chart: { ...storySkin({ mode, narrow }), showValues: "0", showPlotBorder: "1", plotBorderColor: paper, plotBorderThickness: narrow ? "0.5" : "1", mapByPercent: "0", showLegend: "0", chartRightMargin: "14", chartBottomMargin: narrow ? "40" : "28", rotateXAxisLabels: narrow ? "1" : "0" },
    rows: { row: GROUP_NAMES.map((name) => ({ id: name, label: (narrow && PHONE_NAMES[name]) || name })) },
    columns: { column: GROUP_YEARS.map((year) => ({ id: year, label: Number(year) % every === 0 ? year : " " })) },
    dataset: [
      {
        data: GROUP_NAMES.flatMap((name) => GROUPS[name].map((value, i) => ({ rowid: name, columnid: GROUP_YEARS[i], value: String(value), alpha: picked.includes(name) ? "100" : "22", tooltext: `${name}, ${GROUP_YEARS[i]}: ${value}%` }))),
      },
    ],
    colorRange: {
      gradient: "1",
      minValue: "1.5",
      code: SCALE[mode][0],
      color: [
        { code: SCALE[mode][1], minValue: "1.5", maxValue: "6" },
        { code: SCALE[mode][2], minValue: "6", maxValue: "11" },
        { code: SCALE[mode][3], minValue: "11", maxValue: "16" },
      ],
    },
  };
};

export const STORY: StoryBody = {
  headline: "Jobs vanish in months. They come back over years.",
  lead: "Unemployment can double before most people notice. Getting back to where it was is another matter. Here is every month since 1948, and a look at who waits longest.",
  figures: [
    { value: "2 months", label: "That is how long it took the rate to go from 3.5% to 14.8% in 2020" },
    { value: "6 years", label: "The typical way back from the top to where the rate stood before a recession" },
    { value: "Every month", label: "Since 1972, the rate for Black Americans has never once been as low as the rate for white Americans" },
  ],
  scenes: [
    {
      id: "rate",
      name: "The US unemployment rate, every month from January 1948 to November 2026",
      measure: "People looking for work, as a share of everyone who has a job or wants one",
      type: "msline",
      packs: ["charts"],
      demo: "multi-series-line",
      steps: [
        rate("Almost 79 years in one line", "This is the unemployment rate, month by month. In 1953 it was 2.5%, the lowest on record. In April 2020 it was 14.8%, the highest. Most of the time it is on its way from one to the other.", [ALL]),
        rate("Up it goes, in a hurry", "Red marks the climbs that came with each recession. There have been twelve since 1948. From the month a recession begins, the rate usually needs little more than a year to reach its top.", [QUIET, up(SPANS)]),
        rate("Down it comes, slowly", "Green is the way back to where the rate stood before. It typically takes more than six years. Half of the time, the next recession came first, and the rate never got there.", [QUIET, up(SPANS), down(SPANS)]),
        rate("The long way back from 2009", "The recession that began at the end of 2007 doubled the rate, from 5% to 10%. That took 22 months. Getting back to 5% took almost six years more, until September 2015.", [QUIET, up([LONG]), down([LONG])]),
        rate("The steepest climb of all", "In February 2020 the rate was 3.5%. Two months later it was 14.8%. This time the way back was quicker too, and still it took 27 months, until July 2022.", [QUIET, up([FAST]), down([FAST])]),
      ],
      table: table(
        "The unemployment rate before, at the top of and after each recession since 1948",
        ["Recession began", "Rate that month", "Highest rate", "Months up", "Back to the first rate", "Months back"],
        SPANS.map(({ start, top, high, before, back }) => [MONTHS[start], `${before}%`, `${high}% in ${MONTHS[top]}`, String(top - start), back === null ? "Not yet" : MONTHS[back], back === null ? "" : String(back - top)]),
      ),
    },
    {
      id: "groups",
      name: "The US unemployment rate by group, each year from 2000 to 2026",
      measure: "Unemployment rate by group and year. The stronger the color, the higher the rate.",
      type: "heatmap",
      packs: ["powercharts"],
      demo: "heat-map",
      steps: [
        { title: "One number hides many", text: "Here each row is a group of people and each block is a year. The strong bands around 2010 and 2020 run through every row. A recession reaches everyone, but it doesn't reach everyone alike.", source: (view) => squares(view) },
        { title: "A gap that never closes", text: "In 2010 the rate was 16% for Black Americans and 8.7% for white Americans. The monthly numbers go back to 1972, and in each of those months the rate for Black Americans was higher.", source: (view) => squares(view, ["Black", "White"]) },
        { title: "What a degree does", text: "For people with a college degree, 2020 was the worst year on this chart, and their rate was 4.8%. People without a high school diploma didn't have a single year that good. Their best was 5.4%.", source: (view) => squares(view, ["No high school diploma", "College degree"]) },
      ],
      table: table("The average unemployment rate of each year, by group", ["Year", ...GROUP_NAMES], GROUP_YEARS.map((year, i) => [year, ...GROUP_NAMES.map((name) => `${GROUPS[name][i]}%`)])),
    },
  ],
  meaning: [
    "A recession is over when the economy starts to grow again. For people looking for work, it often isn't. After eight of the twelve, the rate was still climbing when the recession had officially ended.",
    "The rate also leaves people out. It counts only those who are looking for a job. Someone who has given up isn't in it, so the line can fall while that person still waits.",
  ],
  about: [
    "The rate comes from a survey of about 60,000 households a month, and it is adjusted for the seasons. October 2025 is missing, because the government was shut down and the survey didn't take place. The numbers of 2026 may still change a little.",
    "The way up runs from the month a recession began to the month with the highest rate. The way back runs from there to the first month with the old rate or a lower one. The typical length is the middle one of the twelve: 13.5 months up and 76 months back.",
    "The groups overlap, since everyone has both a race and an education. Hispanic Americans can be of any race. The rates by education count people aged 25 and over. The year 2026 runs to November.",
  ],
  sources: [
    { name: "Bureau of Labor Statistics: The Employment Situation, November 2026", url: "https://www.bls.gov/news.release/empsit.nr0.htm" },
    { name: "FRED: Unemployment rate, monthly since 1948", url: "https://fred.stlouisfed.org/series/UNRATE" },
    { name: "FRED: Unemployment rate, Black or African American", url: "https://fred.stlouisfed.org/series/LNS14000006" },
    { name: "National Bureau of Economic Research: Business cycle dates", url: "https://www.nber.org/research/data/us-business-cycle-expansions-and-contractions" },
  ],
};
