import { CAUSES, FIRST, LAST, LIFE } from "@/lib/data-stories/data/us-deaths";
import { hue, linesSource, seriesTable, storySkin, years, type Hue, type StoryLine, type StoryMark } from "@/lib/data-stories/draw";
import type { StoryBody, StoryStep, StoryView } from "@/lib/data-stories/types";
import { str, type Attrs } from "@/lib/builders/shared";

const YEARS = years(FIRST, LAST);

/** A stretch of years in one color. */
interface Stretch {
  from: number;
  to: number;
  color: Hue;
}

/** One column per year, with a stretch in color and one year named above it. */
const lifeSource = (view: StoryView, stretch: Stretch, year: number): Attrs => {
  const { mode, narrow } = view;
  const at = year - FIRST;
  // The words stand above the tallest column near them, so a dip never hides its own label between its neighbors.
  const first = year < FIRST + 10;
  const last = year > LAST - 10;
  const reach = first ? 32 : 16;
  const from = Math.max(0, at - reach);
  const near = LIFE.slice(from, at + reach + 1);
  const tallest = from + near.indexOf(Math.max(...near));
  return {
    chart: {
      ...storySkin(view),
      showValues: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: "100",
      numDivLines: "4",
      plotSpacePercent: "18",
      labelStep: narrow ? "50" : "25",
    },
    data: YEARS.map((label, i) => ({
      label,
      value: str(LIFE[i]),
      color: hue(mode, FIRST + i >= stretch.from && FIRST + i <= stretch.to ? stretch.color : "quiet"),
      toolText: `${label}: ${LIFE[i]} years`,
    })),
    annotations: {
      groups: [
        {
          id: "year",
          showBelow: "0",
          items: [
            {
              id: "words",
              type: "text",
              text: `${year}: ${LIFE[at]}`,
              fontSize: narrow ? "14" : "18",
              bold: "1",
              color: hue(mode, stretch.color),
              align: first ? "left" : last ? "right" : "center",
              x: first ? "$dataset.0.set.0.startX" : last ? `$dataset.0.set.${LIFE.length - 1}.endX` : `$dataset.0.set.${at}.centerX`,
              y: `$dataset.0.set.${tallest}.startY - 16`,
            },
          ],
        },
      ],
    },
  };
};
const life = (title: string, text: string, stretch: Stretch, year: number): StoryStep => ({ title, text, source: (view) => lifeSource(view, stretch, year) });

const FLU: StoryLine = { name: "Flu and pneumonia", values: CAUSES["Flu and pneumonia"], color: "teal" };
const HEART: StoryLine = { name: "Heart disease", values: CAUSES["Heart disease"], color: "red" };
const CANCER: StoryLine = { name: "Cancer", values: CAUSES.Cancer, color: "violet" };
const ACCIDENTS: StoryLine = { name: "Accidents", values: CAUSES.Accidents, color: "orange" };
const quiet = (one: StoryLine): StoryLine => ({ ...one, quiet: true });
const causeSource = (view: StoryView, lines: readonly StoryLine[], marks: readonly StoryMark[]): Attrs => {
  const source = linesSource(view, YEARS, lines, { range: [0, 800], marks, extra: { labelStep: view.narrow ? "50" : "25", numDivLines: "3" } });
  // The name of a line that ends near zero would pull the axis below it, so no name stands lower than zero.
  const dataset = (source.dataset as { data: { value?: string }[] }[]).map((series) => ({ ...series, data: series.data.map((point) => (Number(point.value) < 0 ? { ...point, value: "0" } : point)) }));
  return { ...source, dataset };
};
const cause = (title: string, text: string, lines: StoryLine[], marks: StoryMark[] = []): StoryStep => ({ title, text, source: (view) => causeSource(view, lines, marks) });
/** Every fifth year, for the tables. The charts draw them all. */
const fifths = (list: readonly number[]) => list.filter((_, i) => i % 5 === 0);

export const STORY: StoryBody = {
  headline: "Americans have never lived this long",
  lead: "A baby born in the United States in 2025 can expect to live 79.3 years. That is the longest on record, and 32 years more than in 1900. The way there was not a straight line. Here is what took years away, and what gave them back.",
  figures: [
    { value: "79.3 years", label: "Life expectancy in 2025, the highest ever recorded in the country" },
    { value: "11.8 years", label: "How much of it was lost in a single year, 1918" },
    { value: "74%", label: "How far the death rate from heart disease has fallen since 1950" },
  ],
  scenes: [
    {
      id: "life",
      name: "Life expectancy at birth in the United States, each year from 1900 to 2025",
      measure: "Life expectancy at birth, in years",
      type: "column2d",
      packs: ["charts"],
      demo: "column-chart",
      steps: [
        life("In 1900, a life was 47 years", "Many people lived much longer. The average was this low because so many children died. A child between 1 and 4 was about 80 times as likely to die that year as a child of that age is now.", { from: 1900, to: 1900, color: "blue" }, 1900),
        life("One year took almost twelve", "Then came the flu of 1918. Life expectancy fell from 50.9 years to 39.1 between one year and the next. No other year on record comes close. In 1919 it was back above 54.", { from: 1918, to: 1918, color: "red" }, 1918),
        life("Then the long climb", "In 1900, a few infections caused a third of all deaths. Cleaner cities and new medicines beat them back, and fewer people died young. By 1950, life expectancy had passed 68 years.", { from: 1919, to: 1950, color: "green" }, 1950),
        life("The climb stops", "In 2014 the line reached 78.9 years, and then it slipped. At the same time, more and more people died of drug overdoses. In 2017 there were about 70,000 such deaths.", { from: 2014, to: 2019, color: "orange" }, 2014),
        life("COVID-19 takes 2.4 years", "In two years, life expectancy dropped to 76.4 years, the lowest since 1996. The virus was the main cause. Next to 1918 the dent looks small, but it undid a quarter of a century.", { from: 2020, to: 2021, color: "red" }, 2021),
        life("And now a record", "By 2024 the loss was made up. In 2025 the line reached 79.3 years, higher than ever before. Fewer people died of COVID-19, and overdose deaths fell from 79,384 to 69,391 within a year.", { from: 2022, to: 2025, color: "green" }, 2025),
      ],
      table: seriesTable("Life expectancy at birth in the United States, every fifth year", "Year", years(FIRST, LAST, 5), { Years: fifths(LIFE) }),
    },
    {
      id: "causes",
      name: "Death rates from four causes in the United States, each year from 1900 to 2025",
      measure: "Deaths a year for every 100,000 people, adjusted for age",
      type: "msline",
      packs: ["charts"],
      demo: "multi-series-line",
      steps: [
        cause("The old killer fades", "In 1900, flu and pneumonia killed more Americans than anything else. The spike is 1918. Since then the line has sunk almost to the floor. The rate is 96% lower than it was in 1900.", [FLU], [{ at: "1918", text: "1918" }]),
        cause("The heart takes its place", "Heart disease became the great danger, and its rate peaked in 1950. Since then it has dropped by three quarters. For 1980 to 2000, one large study credits better treatment and lower risks, such as less smoking, about equally.", [quiet(FLU), HEART], [{ at: "1950", text: "1950" }]),
        cause("Cancer turns later", "The rate for cancer rose for most of the century. The turn came in 1990, and it has fallen by 38% since. Heart disease and cancer are still the two most common causes of death.", [quiet(FLU), quiet(HEART), CANCER], [{ at: "1990", text: "1990" }]),
        cause("One line bends the wrong way", "Accidents had become rarer for decades. From 1992 to 2021 their rate almost doubled, for the most part through drug overdoses. It has fallen by a quarter since, and it is still higher than in 1992.", [quiet(FLU), quiet(HEART), quiet(CANCER), ACCIDENTS], [{ at: "1992", text: "1992" }]),
      ],
      table: seriesTable("Deaths for every 100,000 people, adjusted for age, every fifth year", "Year", years(FIRST, LAST, 5), Object.fromEntries(Object.entries(CAUSES).map(([name, list]) => [name, fifths(list)]))),
    },
  ],
  meaning: [
    "Most of these extra years weren't won in one great moment. They came from ordinary things that added up, such as clean water and people who stopped smoking. The setbacks were sudden, and the gains were slow.",
    "An average also hides people. How long someone can expect to live still depends on where they live and who they are, and one number for the whole country can't show that.",
  ],
  about: [
    "Life expectancy at birth is the average age a newborn would reach if every year of their life were as safe as the year they were born in. It describes a year, and doesn't predict one person's life. The death rates are adjusted for age, so an older population doesn't look like a sicker one.",
    "Until 1933 the numbers come only from the states that kept full records of deaths. Another reconstruction, used by Our World in Data, puts 1918 at 47.2 years and the fall at about 7. The rules for naming a cause of death also changed several times. In 1999 that alone moved some deaths from pneumonia to other causes.",
  ],
  sources: [
    { name: "National Center for Health Statistics: Mortality in the United States, 2025", url: "https://www.cdc.gov/nchs/products/databriefs/db581.htm" },
    { name: "National Center for Health Statistics: life expectancy since 1900", url: "https://data.cdc.gov/d/w9j2-ggv5" },
    { name: "National Center for Health Statistics: major causes of death since 1900", url: "https://data.cdc.gov/d/6rkc-nb2q" },
    { name: "JAMA: Leading Causes of Death in the US, 2019 to 2023", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11874302/" },
    { name: "National Center for Health Statistics: drug overdose deaths, 2024 to 2025", url: "https://www.cdc.gov/nchs/products/databriefs/db580.htm" },
    { name: "CDC: Control of Infectious Diseases, 1900 to 1999", url: "https://www.cdc.gov/mmwr/preview/mmwrhtml/mm4829a1.htm" },
    { name: "New England Journal of Medicine: why deaths from coronary disease fell", url: "https://experts.umn.edu/en/publications/explaining-the-decrease-in-us-deaths-from-coronary-disease-1980-2/" },
    { name: "Our World in Data: life expectancy", url: "https://ourworldindata.org/grapher/life-expectancy?country=~USA" },
  ],
};
