import { getChart, chartHref } from "@/lib/catalog";
import { STORY } from "@/lib/real-data/story";
import type { Real, Source } from "@/lib/real-data/types";
import { CHAPTERS, CODA, OPENING, QUOTES, type ChapterCopy } from "@/components/story/copy";

/*
 * The whole story as plain data, built at build time from the copy and the real-data modules, and handed to the page's
 * island as one prop. Only the home page and its Markdown twin import this module, so the client bundle never carries
 * the data modules it reads from.
 */

export interface Table {
  caption: string;
  head: string[];
  rows: string[][];
}

/**
 * The chart a chapter draws, told apart by `kind`. Every chart has a different form, each the one that suits its fact:
 * linear zooms of one day for how long ago, bars on one scale for how far we reached, a line for a count over time, and points on
 * a line of years for milestones. Colours are part of the data, so the twin can name them.
 */
export type Figure =
  | { kind: "day"; title: string; zooms: DayZoom[] }
  | { kind: "space"; title: string; bars: { label: string; km: number; text: string; color: string }[]; times: number }
  | { kind: "population"; title: string; years: number[]; billions: number[]; milestones: { year: number; label: string }[] }
  | { kind: "milestones"; title: string; items: { year: number; label: string; color: string }[] };

/** One zoom of the Earth's history as a day: a stretch of the clock, read up to midnight, and what happens in it. */
interface DayZoom {
  title: string;
  /** Hours from the day's start, or seconds before midnight. */
  unit: "h" | "s";
  max: number;
  marks: { label: string; value: number; text: string }[];
}

export interface ChapterModel extends ChapterCopy {
  /** The chapter's chart, if it has one. */
  figure: Figure | null;
  /** A text alternative for the chart as a whole. */
  alt: string;
  tables: Table[];
  /** Gallery demos that draw the same kind of chart, each with the fact it showed here. */
  demos: { slug: string; title: string; href: string; fact: string }[];
  sources: Source[];
  notes: string[];
}

export interface StoryModel {
  opening: typeof OPENING;
  chapters: ChapterModel[];
  coda: typeof CODA;
  quotes: typeof QUOTES;
  /** World population by year, for the year the points of light stand for. */
  population: [number, number][];
}

/** The story's palette: violet first, then blue, amber, rose and pale violet, all held back. */
const C = {
  violet: "#a58cff",
  blue: "#7d9bff",
  amber: "#e8b25a",
  rose: "#e07ab4",
  pale: "#d9d0ff",
  teal: "#62d3c6",
};

const num = (v: number) => v.toLocaleString("en-US");

/** A time before midnight in plain words: one decimal from a second up, otherwise its first significant figure. */
const secondsText = (v: number) => `${v >= 1 ? v.toFixed(1) : Number(v.toPrecision(1))} s`;
const years = (first: number, count: number) => Array.from({ length: count }, (_, i) => first + i);

/** Every source of the given datasets, each page once. */
function sourcesOf(...sets: Real[]): Source[] {
  const seen = new Set<string>();
  return sets.flatMap((s) => s.sources).filter((s) => !seen.has(s.url) && seen.add(s.url));
}

const notesOf = (...sets: Real[]) => sets.flatMap((s) => (s.note ? [s.note] : []));

function demo(slug: string, fact: string) {
  const meta = getChart(slug);
  return meta ? [{ slug, title: meta.title, href: chartHref(meta), fact }] : [];
}

function earth(copy: ChapterCopy): ChapterModel {
  const age = STORY["story-earth"];
  const set = STORY["story-deep-time"];
  const ageYears = age.data.ageGyr * 1e9;
  // The Earth's 4.54 billion years squeezed into one day of 86,400 seconds: how long before midnight each moment comes.
  const before = (label: string) => {
    const yearsAgo = set.data.find((x) => x.label === label)?.yearsAgo ?? 0;
    const value = (yearsAgo / ageYears) * 86_400;
    return { label, yearsAgo, value, text: secondsText(value) };
  };
  const moments = ["Our species", "Writing", "First steps on the Moon"].map(before);
  const species = moments[0];
  const zooms: DayZoom[] = [
    { title: "The Earth's history as one day", unit: "h", max: 24, marks: [{ label: "Everything human", value: 24, text: "midnight" }] },
    { title: "The last minute before midnight", unit: "s", max: 60, marks: [{ label: species.label, value: species.value, text: species.text }] },
  ];
  return {
    ...copy,
    figure: { kind: "day", title: zooms[0].title, zooms },
    alt: `The Earth's 4.54 billion years as one day. Everything human happens just before midnight: our species arrives ${species.text} before it.`,
    tables: [
      {
        caption: "The Earth's history as one day: how long before midnight each moment comes.",
        head: ["Moment", "Years ago", "Before midnight"],
        rows: moments.map((m) => [m.label, num(m.yearsAgo), `${m.value.toPrecision(3)} s`]),
      },
      { caption: age.copy.caption, head: ["Measure", "Value"], rows: [["Age of the Earth", `${age.data.ageGyr} billion years, give or take ${age.data.marginGyr * 1000} million`]] },
    ],
    demos: demo("linear-gauge", "The Earth's history as one day, then its last minute"),
    sources: sourcesOf(age, set),
    notes: notesOf(age, set),
  };
}

function reach(copy: ChapterCopy): ChapterModel {
  const space = STORY["story-space"];
  const { moonKm, lightKmPerSecond } = space.data;
  // One light-day: the distance light covers in 86,400 seconds at its exact speed.
  const lightDayKm = lightKmPerSecond * 86_400;
  const times = lightDayKm / moonKm;
  return {
    ...copy,
    figure: {
      kind: "space",
      title: "How far, in billions of kilometers",
      bars: [
        { label: "The Moon, 1969", km: moonKm, text: `${num(moonKm)} km`, color: C.blue },
        { label: "Voyager 1, 2026", km: lightDayKm, text: `${(lightDayKm / 1e9).toFixed(1)} billion km`, color: C.violet },
      ],
      times,
    },
    alt: `Two bars on one honest scale. The Moon, reached in 1969, is ${num(moonKm)} km away, too short to see here. Voyager 1, one light-day from Earth in November 2026, is ${(lightDayKm / 1e9).toFixed(1)} billion km away: about ${num(Math.round(times / 1000) * 1000)} times as far.`,
    tables: [
      { caption: space.copy.caption, head: ["Journey", "Distance"], rows: [["To the Moon, 1969", `${num(moonKm)} km`], ["Voyager 1, one light-day, November 2026", `${num(Math.round(lightDayKm))} km`], ["How many times as far", num(Math.round(times))]] },
    ],
    demos: demo("bar-chart", "The Moon against Voyager 1, on one scale"),
    sources: sourcesOf(space, STORY["story-pale-blue-dot"]),
    notes: notesOf(space, STORY["story-pale-blue-dot"]),
  };
}

function many(copy: ChapterCopy): ChapterModel {
  const set = STORY["story-population"];
  const ys = years(set.data.first, set.data.values.length);
  const billions = set.data.values.map((v) => Math.round(v / 1e7) / 100);
  // The years the count first passed 3, 6 and 8 billion, from the same series. The line marks the first two; its last
  // point, 8.2 billion in 2025, carries the third.
  const passed = (b: number) => ys[set.data.values.findIndex((v) => v >= b * 1e9)];
  const milestones = [3, 6].map((b) => ({ year: passed(b), label: `${b} billion, ${passed(b)}` }));
  return {
    ...copy,
    figure: { kind: "population", title: "World population, billions", years: ys, billions, milestones },
    alt: `A line chart of world population from 1960 to 2025, rising from ${billions[0]} billion to ${billions[billions.length - 1]} billion. It passed 6 billion in ${passed(6)} and 8 billion in ${passed(8)}.`,
    tables: [{ caption: "World population, every fifth year, from the World Bank.", head: ["Year", "Population"], rows: ys.flatMap((y, i) => (y % 5 === 0 || i === ys.length - 1 ? [[String(y), num(set.data.values[i])]] : [])) }],
    demos: demo("line-chart", "World population, 1960 to 2025"),
    sources: sourcesOf(set),
    notes: [...notesOf(set), "Each point of light on the globe stands for three million people, placed at random on land."],
  };
}

function minds(copy: ChapterCopy): ChapterModel {
  const set = STORY["story-ai"];
  const colors = [C.pale, C.violet, C.blue, C.teal, C.rose, C.amber];
  return {
    ...copy,
    figure: { kind: "milestones", title: "Milestones in machines that learn", items: set.data.map((m, i) => ({ ...m, color: colors[i] })) },
    alt: "A timeline of five milestones from 1950 to 2024, from Turing's question to the 2024 Nobel Prize in Physics for neural networks.",
    tables: [{ caption: set.copy.caption, head: ["Year", "Milestone"], rows: set.data.map((m) => [String(m.year), m.label]) }],
    demos: demo("serpentine-timeline", "A timeline, like the milestones of machines that learn"),
    sources: sourcesOf(set),
    notes: notesOf(set),
  };
}

const BUILD: Record<ChapterCopy["id"], (copy: ChapterCopy) => ChapterModel> = { earth, reach, many, minds };

export function storyModel(): StoryModel {
  const pop = STORY["story-population"].data;
  return {
    opening: OPENING,
    chapters: CHAPTERS.map((copy) => BUILD[copy.id](copy)),
    coda: CODA,
    quotes: QUOTES,
    population: pop.values.map((v, i) => [pop.first + i, v]),
  };
}
