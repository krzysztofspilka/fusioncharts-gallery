import { DECADES, FIRST, LAST, NET_2023, ORIGINS, PACE } from "@/lib/data-stories/data/us-immigration";
import { hue, linesSource, seriesTable, storySkin, years, type Hue, type StoryLine, type StoryMark } from "@/lib/data-stories/draw";
import type { StoryBody, StoryStep, StoryView } from "@/lib/data-stories/types";
import { surface, values, type Attrs } from "@/lib/builders/shared";

type Origin = keyof typeof ORIGINS;
interface Band {
  key: Origin;
  /** Its name in the legend of a phone and in the table. */
  name: string;
  color: Hue;
  /** Its name on the chart, and the column it stands on. Without a column it stands to the right of the last one. */
  short: string;
  on?: number;
}
const BANDS: readonly Band[] = [
  { key: "NorthwestEurope", name: "Northwest Europe", color: "blue", short: "Northwest{br}Europe", on: 3 },
  { key: "SouthEastEurope", name: "South and east Europe", color: "violet", short: "South and{br}east Europe", on: 8 },
  { key: "Americas", name: "The Americas", color: "green", short: "The Americas" },
  { key: "Asia", name: "Asia", color: "pink", short: "Asia" },
  { key: "AfricaOceania", name: "Africa and Oceania", color: "amber", short: "Africa and{br}Oceania" },
  { key: "NotRecorded", name: "Not recorded", color: "quiet", short: "" },
];

/** What each decade's shares add up to. Rounding leaves some a tenth above or below 100. */
const TOTALS = DECADES.map((_, i) => BANDS.reduce((sum, { key }) => sum + ORIGINS[key][i], 0));

/** The share of each decade by origin: the bands a step talks about in color, each with its name on or beside it. */
const origins = (view: StoryView, picked: readonly Origin[]): Attrs => {
  const { mode, narrow } = view;
  const words = { type: "text", fontSize: "15", bold: "1" };
  return {
    chart: {
      ...storySkin(view),
      showValues: "0",
      yAxisMinValue: "0",
      yAxisMaxValue: "100",
      numDivLines: "4",
      numberSuffix: "%",
      decimals: "1",
      plotSpacePercent: "8",
      showPlotBorder: "1",
      plotBorderColor: surface(mode),
      plotBorderThickness: "1",
      labelStep: narrow ? "5" : "4",
      showLegend: narrow ? "1" : "0",
      ...(narrow ? {} : { chartRightMargin: "118" }),
    },
    categories: [{ category: DECADES.map((label) => ({ label: label.replace("2020 to 24", "2020s"), toolText: label })) }],
    dataset: BANDS.map(({ key, name, color }) => ({
      seriesname: name,
      color: hue(mode, picked.includes(key) ? color : "quiet"),
      includeInLegend: picked.includes(key) ? "1" : "0",
      data: values(ORIGINS[key].map((share, i) => Math.floor((share / TOTALS[i]) * 10000) / 100)),
    })),
    ...(narrow
      ? {}
      : {
          annotations: {
            groups: [
              {
                id: "names",
                showBelow: "0",
                items: BANDS.flatMap(({ key, short, color, on }, i) => {
                  const lit = picked.includes(key);
                  if (!short || (on !== undefined && !lit)) return [];
                  const at = `$dataset.${i}.set.${on ?? DECADES.length - 1}`;
                  return [
                    on === undefined
                      ? { ...words, id: key, text: short, x: `${at}.endX + 10`, y: `${at}.centerY`, align: "left", color: hue(mode, lit ? color : "mark") }
                      : { ...words, id: key, text: short, x: `${at}.centerX`, y: `${at}.centerY`, color: surface(mode), bgColor: hue(mode, color) },
                  ];
                }),
              },
            ],
          },
        }),
  };
};
const origin = (title: string, text: string, ...picked: Origin[]): StoryStep => ({ title, text, source: (view) => origins(view, picked) });

const YEARS = years(FIRST, LAST);
/** Only the years from `from` to `to`, to color that stretch of the line. */
const stretch = (from: number, to: number) => PACE.map((value, i) => (FIRST + i >= from && FIRST + i <= to ? value : null));
const line = (color: Hue, quiet = false): StoryLine => ({ name: "New residents", values: PACE, color, quiet });
/** A year with its number above it, on the line that has this place in the list. */
interface Tag {
  year: number;
  text: string;
  on: number;
}
const paceSource = (view: StoryView, lines: readonly StoryLine[], tags: readonly Tag[], marks: readonly StoryMark[]): Attrs => {
  const source = linesSource(view, YEARS, lines, { range: [0, 18], marks, extra: { labelStep: view.narrow ? "50" : "25", decimals: "1", connectNullData: "0" } });
  const dataset = (source.dataset as { data: Attrs[] }[]).map((series, on) => ({
    ...series,
    data: series.data.map((point, i) => {
      const tag = tags.find((one) => one.on === on && one.year === FIRST + i);
      return tag ? { ...point, showValue: "1", displayValue: tag.text, valuePosition: "above", valueFontColor: hue(view.mode, lines[on].color) } : point;
    }),
  }));
  const [{ category }] = source.categories as { category: Attrs[] }[];
  return {
    ...source,
    categories: [
      {
        category: [
          // The words of a mark stand to the right of its line, where the chart is empty after 1914.
          ...category.map((one) => (one.vline && one.label !== "1914" ? { ...one, labelHAlign: "left" } : one)),
          // A phone has no names beside the lines, so it needs some room for the words over the last years.
          ...(view.narrow ? Array.from({ length: 22 }, () => ({ label: " ", showLabel: "0" })) : []),
        ],
      },
    ],
    dataset,
  };
};
const pace = (title: string, text: string, lines: StoryLine[], tags: Tag[], marks: StoryMark[] = []): StoryStep => ({ title, text, source: (view) => paceSource(view, lines, tags, marks) });
const fives = (list: readonly (number | null)[]) => list.filter((_, i) => i % 5 === 0 && i < 205);

export const STORY: StoryBody = {
  headline: "Nine in ten came from Europe. Now nine in ten don't.",
  lead: "For two centuries, people have moved to the United States to stay, and the government has counted them since 1820. Where did they come from? And is today's wave really the biggest one? Watch the colors change first, then the pace.",
  figures: [
    { value: "9 in 10", label: "Newcomers who came from Europe between 1840 and 1909" },
    { value: "1 in 14", label: "Newcomers who came from Europe between 2020 and 2024" },
    { value: "4 times", label: "How much faster people came in 1854 than in 2024, for the size of the country" },
  ],
  scenes: [
    {
      id: "origins",
      name: "Where new permanent residents of the United States came from, by decade since the 1820s",
      measure: "Share of each decade's newcomers, by where they came from",
      type: "stackedcolumn2d",
      packs: ["charts"],
      demo: "stacked-column",
      steps: [
        origin("First came northwest Europe", "In the 1840s, more than nine in ten newcomers were from this corner of the world. Nearly half of all of them came from Ireland, in the years of its great famine. Another quarter came from Germany.", "NorthwestEurope"),
        origin("Then the south and the east", "Two generations later, the ships came from other ports. In the 1900s, seven in ten newcomers were from the south and east of Europe. Nearly one in four of all arrivals was Italian.", "SouthEastEurope"),
        origin("A law with a gap in it", "In the 1920s, Congress set quotas that favored the northwest of Europe and shut out Asia. Neighbors in the Americas had no quota. Their share grew from a sixth in the 1910s to half in the 1960s.", "Americas"),
        origin("The door opens to Asia", "A law of 1965 ended the quotas by origin. In the 1950s, about one newcomer in twenty came from Asia. In the 1970s it was one in three, and it still is. India and China now send the most.", "Asia"),
        origin("Now look at Europe again", "Both parts of Europe together filled the chart for seventy years. Since 2020 they make up 7%. Mexico alone has sent twice as many people as all of Europe.", "NorthwestEurope", "SouthEastEurope"),
      ],
      table: seriesTable("Share of the newcomers of each decade, by where they came from", "Decade", DECADES, Object.fromEntries(BANDS.map(({ key, name }) => [name, ORIGINS[key]])), (n) => `${n}%`),
    },
    {
      id: "pace",
      name: "New permanent residents of the United States per 1,000 people, each year since 1820",
      measure: "New permanent residents each year, for every 1,000 people in the country",
      type: "msline",
      packs: ["charts"],
      demo: "multi-series-line",
      steps: [
        pace("Is today's wave the biggest?", "In plain numbers, 2024 beats 1907: 1.36 million people against 1.29 million. But the country was four times smaller then. Count newcomers for every 1,000 people, and 1907 wins by almost four to one.", [line("ink")], [{ year: 1854, text: "1854: 16", on: 0 }, { year: 1907, text: "1907: 15", on: 0 }, { year: 2024, text: "2024: 4", on: 0 }]),
        pace("Then the line drops", "The First World War stopped most of the ships, and the quotas of the 1920s kept the numbers low. In 1933, in the middle of the Depression, only 23,070 people came. That is one for every 5,400 people in the country.", [line("ink", true), { name: "1914 to 1945", values: stretch(1914, 1945), color: "orange", unnamed: true }], [], [{ at: "1914", text: "1914" }, { at: "1933", text: "1933: 0.2", height: 0.12 }]),
        pace("A slow climb and one odd peak", "Since 1965 the line has climbed to about 4. The peak of 1991 was no rush to the border. Six in ten of those people already lived in the country, and a law of 1986 let them stay for good.", [line("ink", true), { name: "Since 1965", values: stretch(1965, 2024), color: "green", unnamed: true }], [{ year: 1991, text: "1991: 7", on: 1 }]),
        pace("What this line can't see", "It leaves out people on short visas and people without papers. Congress's budget office estimates everyone who came minus everyone who left. That was more than 10 per 1,000 in 2023, and about 1 in 2025.", [line("ink", true), { name: "Everyone", values: [...Array<null>(YEARS.length - NET_2023.length).fill(null), ...NET_2023], color: "red" }], [{ year: 2023, text: "2023: 10", on: 1 }]),
      ],
      table: seriesTable("New permanent residents for every 1,000 people in the country, every fifth year", "Year", years(FIRST, 2020, 5), { "Per 1,000 people": fives(PACE) }),
    },
  ],
  meaning: [
    "Laws shape these charts as much as people's wishes do. When a door closed to one part of the world, the share of another part grew. Who comes is always also a question of who may.",
    "The numbers don't tell every story. They start in 1820, so they leave out the Africans who had been brought here by force before that. And they can't say why people left home, or how they fared.",
  ],
  about: [
    "The charts count people who got the right to live in the country for good. The early years count arrivals by ship, and land borders were only fully counted from 1908. Some borders in Europe moved, so a country's name doesn't always mean the same place.",
    "The columns go by the country where people last lived. The last one covers 2020 to 2024 and goes by country of birth, because the last home is missing for a third of the people of 2024. Census records studied by Pew Research Center show the same turn away from Europe.",
    "The red line is an estimate, and it is uncertain. The Census Bureau and Social Security each arrive at other numbers for the same years.",
  ],
  sources: [
    { name: "Office of Homeland Security Statistics: yearly numbers since 1820", url: "https://ohss.dhs.gov/topics/immigration/yearbook/2024/table1" },
    { name: "Office of Homeland Security Statistics: origins by decade", url: "https://ohss.dhs.gov/topics/immigration/yearbook/2022/table2" },
    { name: "Census Bureau: national population estimates", url: "https://www2.census.gov/programs-surveys/popest/tables/1900-1980/national/totals/popclockest.txt" },
    { name: "Congressional Budget Office: The Demographic Outlook, 2026 to 2056", url: "https://www.cbo.gov/publication/61994" },
    { name: "Homeland Security: people who got papers through the law of 1986", url: "https://www.dhs.gov/xlibrary/assets/statistics/publications/irca0114int.pdf" },
    { name: "Pew Research Center: a history of US immigration laws", url: "https://www.pewresearch.org/race-and-ethnicity/2015/09/28/chapter-1-the-nations-immigration-laws-1920-to-today/" },
    { name: "Pew Research Center: origins of immigrants since 1850", url: "https://www.pewresearch.org/short-reads/2024/07/22/how-the-origins-of-americas-immigrants-have-changed-since-1850/" },
  ],
};
