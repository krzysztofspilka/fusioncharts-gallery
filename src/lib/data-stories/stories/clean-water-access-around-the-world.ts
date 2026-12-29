import { FIRST, LAST, REGIONS, WORLD } from "@/lib/data-stories/data/water";
import { hue, linesSource, seriesTable, storySkin, years, type Hue, type StoryLine } from "@/lib/data-stories/draw";
import type { StoryBody, StoryStep, StoryView } from "@/lib/data-stories/types";
import { num, str } from "@/lib/builders/shared";

const YEARS = years(FIRST, LAST);
/** Empty places after the last column, where the names of the bands stand. */
const ROOM = 9;

interface Band {
  name: string;
  values: readonly number[];
  color: Hue;
  /** The years in color; the others are quiet. */
  lit: (year: string) => boolean;
  /** How high its name stands, in billions. */
  at: number;
  /** Its name keeps the color even if the last column is quiet. */
  bright?: boolean;
}
const always = () => true;
const never = () => false;
const without = YEARS.map((_, i) => Number((WORLD.Nearby[i] + WORLD.Far[i] + WORLD.Unprotected[i] + WORLD.Surface[i]).toFixed(3)));
const safe = (lit: Band["lit"], name = "Safe water: 6.0"): Band => ({ name, values: WORLD.Safe, color: "blue", lit, at: 2.8 });
const lacking = (lit: Band["lit"], name = "Without it: 2.1"): Band => ({ name, values: without, color: "orange", lit, at: 6.85 });

/** One column a year, and the bands' names beside the last one. A phone has no room there and gets a legend. */
const bandsSource = (view: StoryView, bands: readonly Band[]) => {
  const { mode, narrow } = view;
  const spot = YEARS.length + Math.floor(ROOM / 2);
  const named = narrow ? [] : bands.filter(({ name }) => name);
  return {
    chart: { ...storySkin(view), yAxisMinValue: "0", yAxisMaxValue: "9", numDivLines: "2", plotSpacePercent: "18", showPlotBorder: "0", labelStep: narrow ? "8" : "4", showLegend: narrow ? "1" : "0", showSum: "0" },
    categories: [{ category: [...YEARS.map((label) => ({ label })), ...(narrow ? [] : Array.from({ length: ROOM }, () => ({ label: " ", showLabel: "0" })))] }],
    dataset: [
      ...bands.map(({ name, values, color, lit }) => ({
        seriesname: name.replace(/:.*/, ""),
        color: hue(mode, color),
        data: values.map((value, i) => ({
          value: str(value),
          color: hue(mode, lit(YEARS[i]) ? color : "quiet"),
          toolText: `<b>${YEARS[i]}</b><br/>${name.replace(/:.*/, "")}: ${value.toFixed(value < 1 ? 2 : 1)} billion`,
        })),
      })),
      ...named.map(({ name, at, color, lit, bright }) => ({
        seriesname: "",
        renderAs: "line",
        alpha: "0",
        includeInLegend: "0",
        data: Array.from({ length: YEARS.length + ROOM }, (_, i) =>
          i === spot ? { value: str(at), displayValue: name, showValue: "1", valuePosition: "above", valueFontColor: hue(mode, bright || lit("2024") ? color : "ink"), toolText: " " } : {},
        ),
      })),
    ],
  };
};

const ASIA: StoryLine = { name: "Asia, without: 494", values: REGIONS["Central and Southern Asia, without"], color: "green" };
const AFRICA: StoryLine = { name: "Africa, without: 847", values: REGIONS["Sub-Saharan Africa, without"], color: "orange" };
const AFRICA_WITH: StoryLine = { name: "Africa, with: 394", values: REGIONS["Sub-Saharan Africa, with"], color: "blue" };
const regions = (title: string, text: string, lines: StoryLine[]): StoryStep => ({
  title,
  text,
  source: (view) => linesSource(view, YEARS, lines, { range: [0, 1000], extra: { numDivLines: "3", labelStep: view.narrow ? "8" : "4", formatNumberScale: "0" } }),
});

export const STORY: StoryBody = {
  lead: "Safe water at home is easy to forget about once you have it. Since 2000, more people have got it than live in China and Europe together. And yet the number who go without has hardly moved. Here is how both can be true.",
  figures: [
    { value: "2.2 billion", label: "More people have safe water at home than in 2000" },
    { value: "250,000", label: "People who got it on an average day since then" },
    { value: "2.1 billion", label: "People who still go without" },
  ],
  scenes: [
    {
      id: "world",
      name: "People with and without safe drinking water at home, 2000 to 2024",
      measure: "With and without safe drinking water at home, in billions of people",
      type: "stackedcolumn2dline",
      packs: ["charts"],
      demo: "stacked-column-line",
      steps: [
        {
          title: "Access to safe water in 2000",
          text: "The world had 6.2 billion people. For 3.8 billion of them there was safe water at home, clean and there when they needed it. The other 2.4 billion had to do without.",
          source: (view) => bandsSource(view, [{ ...safe((year) => year === "2000", "Safe in 2000: 3.8"), bright: true }, { ...lacking((year) => year === "2000", "Without in 2000: 2.4"), bright: true }]),
        },
        {
          title: "People who gained safe water since 2000",
          text: "The blue part grows in every single year. By 2024 it had reached 6 billion people. That is a quarter of a million more on an average day, for 24 years.",
          source: (view) => bandsSource(view, [safe(always), lacking(never)]),
        },
        {
          title: "People still without safe water",
          text: "The world also gained 2 billion people in those years, and every one of them needs water too. So the number who go without fell only from 2.4 to 2.1 billion.",
          source: (view) => bandsSource(view, [safe(never), lacking(always)]),
        },
        {
          title: "Water sources of people without safe water",
          text: "Most of them have a protected source close by. But it falls short in some way: it may be outside the home, or not always clean. And 106 million people drink straight from a river or a pond.",
          source: (view) =>
            bandsSource(view, [
              safe(never),
              { name: "Close by: 1.4", values: WORLD.Nearby, color: "amber", lit: always, at: 6.45 },
              { name: "Far away: 0.3", values: WORLD.Far, color: "orange", lit: always, at: 7.15 },
              { name: "Open well: 0.3", values: WORLD.Unprotected, color: "pink", lit: always, at: 7.6 },
              { name: "River, pond: 0.1", values: WORLD.Surface, color: "red", lit: always, at: 8.05 },
            ]),
        },
      ],
      table: seriesTable("Billions of people, by their best source of drinking water", "Year", YEARS, {
        "Safe, at home": WORLD.Safe,
        "Protected, close by": WORLD.Nearby,
        "Protected, over 30 minutes away": WORLD.Far,
        "Open well or spring": WORLD.Unprotected,
        "River, lake or pond": WORLD.Surface,
      }, (n) => n.toFixed(2)),
    },
    {
      id: "regions",
      name: "People without safe drinking water in two regions, 2000 to 2024",
      measure: "Millions of people in Central and Southern Asia, and in Africa south of the Sahara",
      type: "msline",
      packs: ["charts"],
      demo: "multi-series-line",
      steps: [
        regions("Central and Southern Asia since 2000", "In 2000, Central and Southern Asia had 800 million people without safe water. Now it is under 500 million, although the region has grown. In India alone, 700 million more people have it.", [ASIA]),
        regions("Sub-Saharan Africa since 2000", "South of the Sahara the line climbs. In 2000 it stood at 540 million people, and in 2024 at almost 850 million. The two lines crossed in 2013.", [ASIA, AFRICA]),
        regions("Safe water and population growth in Africa", "More than three times as many people there have safe water as in 2000. But the population almost doubled in the same years, and the new supply couldn't keep up.", [{ ...ASIA, quiet: true }, AFRICA, AFRICA_WITH]),
      ],
      table: seriesTable("Millions of people with and without safe drinking water", "Year", YEARS, REGIONS, num),
    },
  ],
  meaning: [
    "Both things are true. This is one of the great quiet successes of our time, and it is far from finished. A growing world has to run just to stay in place.",
    "The countries of the world agreed on safe water for everyone by 2030. The UN's own experts now say that goal is slipping out of reach. Where the need is greatest, the pace would have to pick up the most.",
  ],
  about: [
    "The numbers come from the program of the World Health Organization and UNICEF that follows this for the UN. It calls water safely managed when people have it at home whenever they need it, free from germs and harmful chemicals. They are estimates, built from surveys and from the records of water suppliers. Nobody else measures this for the whole world, so there is no second count to hold them against.",
    "The regions are the UN's. We multiplied each region's share by its population. Eastern and South-Eastern Asia isn't shown on its own, because its numbers jump in 2015 and again in 2024. The world's total also grows faster than usual in 2024.",
  ],
  sources: [
    { name: "WHO and UNICEF: Joint Monitoring Programme", url: "https://washdata.org/" },
    { name: "WHO: 1 in 4 people globally still lack access to safe drinking water", url: "https://www.who.int/news/item/26-08-2025-1-in-4-people-globally-still-lack-access-to-safe-drinking-water---who--unicef" },
    { name: "Our World in Data: Drinking water services, CC BY 4.0", url: "https://ourworldindata.org/grapher/drinking-water-service-coverage" },
    { name: "United Nations: SDG indicators database", url: "https://unstats.un.org/sdgs/dataportal" },
    { name: "World Bank: Population, CC BY 4.0", url: "https://data.worldbank.org/indicator/SP.POP.TOTL" },
  ],
};
