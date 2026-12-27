import { CITIES } from "@/lib/data-stories/data/cities";
import { COUNTRIES } from "@/lib/data-stories/data/gas";
import * as Summers from "@/lib/data-stories/data/summers";
import { DEBUTS, DEBUTS_FROM, LARGEST } from "@/lib/data-stories/data/tech-debuts";
import * as Deaths from "@/lib/data-stories/data/us-deaths";
import { ORIGINS, DECADES } from "@/lib/data-stories/data/us-immigration";
import { FIFTHS } from "@/lib/data-stories/data/us-incomes";
import { CHANGE } from "@/lib/data-stories/data/us-jobs";
import { FIRST_YEAR, RATE } from "@/lib/data-stories/data/us-unemployment";
import * as Warming from "@/lib/data-stories/data/warming";
import * as Water from "@/lib/data-stories/data/water";

/** The colors a small chart may use. Each is a CSS variable, --hue-green and so on, with its own value in the dark theme. */
type Hue = "green" | "blue" | "orange" | "red" | "violet" | "yellow" | "ink";

/** A small, still picture of a story's finding. It is drawn as SVG when the site is built, from the story's own data. */
export type Mini =
  | { kind: "line"; series: readonly { values: readonly number[]; hue: Hue; area?: boolean }[]; from: string; to: string; mark?: number }
  | { kind: "bars"; items: readonly { label: string; value: number; then?: number; hot?: boolean }[]; hue: Hue }
  | { kind: "stripes"; values: readonly number[]; from: string; to: string }
  | { kind: "dots"; total: number; filled: number; hue: Hue }
  | { kind: "ring"; share: number; hue: Hue };

/** A story on the overview: its field, the numbers it is known by, and a picture of its finding. */
export interface StoryCard {
  slug: string;
  /** The field, in one or two words, such as "Climate". */
  topic: string;
  /** How the card is composed: loose tiles, one chart with a badge, or a dark block with a number. */
  look: "tiles" | "chart" | "block";
  /** The number the story is known by, and what it counts in at most eight words. */
  number: { value: string; label: string };
  /** A second number, for a small tile. */
  extra: { value: string; label: string };
  chart: Mini;
  hue: Hue;
}

const sum = (list: readonly number[]) => list.reduce((total, value) => total + value, 0);
const last = <T>(list: readonly T[]): T => list[list.length - 1];

/** Every fifth year up to the last, each the average of the five years that end with it, so single years don't shake the line. */
const calm = (list: readonly number[]) => list.flatMap((_, index) => (index >= 4 && (list.length - 1 - index) % 5 === 0 ? [sum(list.slice(index - 4, index + 1)) / 5] : []));

const WITHOUT = Water.WORLD.Safe.map((_, year) => sum(Object.entries(Water.WORLD).map(([source, people]) => (source === "Safe" ? 0 : people[year]))));

const BOTH = CITIES.filter(([, , economy, emissions]) => economy > 0 && emissions < 0).length;
const STOCKHOLM = CITIES.find(([name]) => name === "Stockholm")!;

const minutes = (country: string) => Math.round(COUNTRIES.find((one) => one.country === country)!.minutes);
const SHORT: Record<string, string> = { "United States": "US", "United Kingdom": "UK" };

const LAST_COOL = Summers.FIRST + Summers.HEMISPHERE.findLastIndex((degrees) => degrees < 0);

const EUROPE = ORIGINS.NorthwestEurope.map((share, decade) => (share + ORIGINS.SouthEastEurope[decade]) / 100);
/** The seven decades from the 1840s to the 1900s. */
const EUROPE_THEN = sum(EUROPE.slice(DECADES.indexOf("1840s"), DECADES.indexOf("1910s"))) / 7;

const LIFE_1918 = 1918 - Deaths.FIRST;

/** Every month since 2000. One month has no number, since nobody was asked. */
const MONTHS = RATE.slice((2000 - FIRST_YEAR) * 12).filter((rate) => rate !== null);
const PEAK = MONTHS.indexOf(Math.max(...MONTHS));
const BEFORE = MONTHS[PEAK - 2];
const BACK = MONTHS.slice(PEAK).findIndex((rate) => rate <= BEFORE);

const CARE = CHANGE.find((one) => one.sector === "Care")!.twoYears;
const OTHERS = sum(CHANGE.map((one) => one.twoYears)) - CARE;

const LOWEST = FIFTHS[0];
const HIGHEST = FIFTHS[4];

const boom = (year: number) => year === 1999 || year === 2000;
const YEARLY = DEBUTS.map((value, index) => ({ label: String(DEBUTS_FROM + index), value, hot: boom(DEBUTS_FROM + index) }));

/** One card for each story, in the order of the overview. */
export const STORY_CARDS: readonly StoryCard[] = [
  {
    slug: "what-is-really-warming-the-world",
    topic: "Climate",
    look: "tiles",
    number: { value: `${last(Warming.WARMING.Measured)}°C`, label: "warmer in 2025 than in the late 1800s" },
    extra: { value: `${last(Warming.WARMING.Sun)}°C`, label: "of the warming came from the sun" },
    chart: {
      kind: "line",
      series: [
        { values: calm(Warming.WARMING.Measured), hue: "red", area: true },
        { values: calm(Warming.WARMING.Sun), hue: "yellow" },
      ],
      from: String(Warming.FIRST),
      to: String(Warming.LAST),
      mark: calm(Warming.WARMING.Measured).length - 1,
    },
    hue: "red",
  },
  {
    slug: "clean-water-access-around-the-world",
    topic: "Water",
    look: "chart",
    number: { value: `${(last(Water.WORLD.Safe) - Water.WORLD.Safe[0]).toFixed(1)} billion`, label: "more people have safe water than in 2000" },
    extra: { value: `${last(WITHOUT).toFixed(1)} billion`, label: "people still go without safe water" },
    chart: {
      kind: "line",
      series: [
        { values: Water.WORLD.Safe, hue: "blue", area: true },
        { values: WITHOUT, hue: "orange" },
      ],
      from: String(Water.FIRST),
      to: String(Water.LAST),
      mark: Water.WORLD.Safe.length - 1,
    },
    hue: "blue",
  },
  {
    slug: "worlds-top-cities-for-people-and-planet",
    topic: "Cities",
    look: "block",
    number: { value: `${BOTH} of ${CITIES.length}`, label: "big cities grew while their emissions fell" },
    extra: { value: `${String(STOCKHOLM[3]).replace("-", "−")}%`, label: "Stockholm's emissions since 2001" },
    chart: { kind: "dots", total: CITIES.length, filled: BOTH, hue: "green" },
    hue: "green",
  },
  {
    slug: "gasoline-prices-around-the-world",
    topic: "Fuel",
    look: "chart",
    number: { value: `${minutes("United States")} minutes`, label: "of work buy a gallon in the US" },
    extra: { value: `${Math.floor(minutes("India") / 60)} h ${minutes("India") % 60} min`, label: "of work buy a gallon in India" },
    chart: {
      kind: "bars",
      // Without Indonesia, whose number is a year older.
      items: COUNTRIES.filter(({ country }) => country !== "Indonesia").map(({ country, minutes: value }) => ({ label: SHORT[country] ?? country, value, hot: country === "United States" || country === "India" })),
      hue: "orange",
    },
    hue: "orange",
  },
  {
    slug: "summers-are-getting-hotter",
    topic: "Heat",
    look: "tiles",
    number: { value: `+${last(Summers.HEMISPHERE).toFixed(1)}°C`, label: "above average in the northern summer of 2026" },
    extra: { value: String(LAST_COOL), label: "the last northern summer below average" },
    chart: { kind: "stripes", values: Summers.HEMISPHERE, from: String(Summers.FIRST), to: String(Summers.LAST) },
    hue: "red",
  },
  {
    slug: "immigration-to-us",
    topic: "People",
    look: "chart",
    number: { value: `${Math.round(EUROPE_THEN * 10)} in 10`, label: "newcomers came from Europe, 1840 to 1909" },
    extra: { value: `1 in ${Math.round(1 / last(EUROPE))}`, label: "newcomers came from Europe, 2020 to 2024" },
    chart: { kind: "ring", share: EUROPE_THEN, hue: "violet" },
    hue: "violet",
  },
  {
    slug: "how-americans-die",
    topic: "Health",
    look: "tiles",
    number: { value: `${last(Deaths.LIFE)} years`, label: "of life expected at birth in 2025" },
    extra: { value: `${(Deaths.LIFE[LIFE_1918 - 1] - Deaths.LIFE[LIFE_1918]).toFixed(1)} years`, label: "of life expectancy lost in 1918 alone" },
    chart: { kind: "line", series: [{ values: Deaths.LIFE, hue: "blue" }], from: String(Deaths.FIRST), to: String(Deaths.LAST), mark: LIFE_1918 },
    hue: "blue",
  },
  {
    slug: "unemployment-rate-in-the-usa",
    topic: "Work",
    look: "block",
    number: { value: `${MONTHS[PEAK]}%`, label: "of workers were unemployed in April 2020" },
    extra: { value: `${BACK} months`, label: `until the rate was back at ${BEFORE}%` },
    chart: { kind: "line", series: [{ values: MONTHS, hue: "orange", area: true }], from: "2000", to: "2026", mark: PEAK },
    hue: "orange",
  },
  {
    slug: "jobs-gain-and-loss",
    topic: "Jobs",
    look: "tiles",
    // Rounded down, as in the story: the count behind it is a little under 1,185,000.
    number: { value: `${Math.floor(CARE / 10) / 100} million`, label: "jobs added by care in two years" },
    extra: { value: `−${Math.abs(OTHERS)},000`, label: "the change in all other jobs together" },
    chart: { kind: "bars", items: CHANGE.map(({ sector, twoYears }) => ({ label: sector, value: twoYears, hot: sector === "Care" })), hue: "green" },
    hue: "green",
  },
  {
    slug: "ratios-of-inequity",
    topic: "Income",
    look: "block",
    number: { value: `${Math.round(HIGHEST.now / LOWEST.now)} to 1`, label: "income of the highest fifth against the lowest" },
    extra: { value: `${Math.round(HIGHEST.then / LOWEST.then)} to 1`, label: "the same comparison in 1967" },
    chart: { kind: "bars", items: FIFTHS.map(({ fifth, then, now }) => ({ label: fifth.replace(" fifth", ""), value: now, then, hot: fifth === HIGHEST.fifth })), hue: "yellow" },
    hue: "yellow",
  },
  {
    slug: "performance-of-tech-ipos",
    topic: "Markets",
    look: "chart",
    number: { value: String(sum(YEARLY.filter((year) => year.hot).map((year) => year.value))), label: "tech companies went public in 1999 and 2000" },
    extra: { value: `$${Math.round(LARGEST.SpaceX + LARGEST.Anthropic)} billion`, label: "raised by just two companies in 2026" },
    chart: { kind: "bars", items: YEARLY, hue: "violet" },
    hue: "violet",
  },
];
export const storyCard = (slug: string): StoryCard => STORY_CARDS.find((one) => one.slug === slug)!;
