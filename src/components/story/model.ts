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
 * columns on a scale of powers of ten for how long ago, a line for a count over time, a ring for a share of everyone,
 * and points on a line of years for milestones. Colours are part of the data, so the twin can name them.
 */
export type Figure =
  | { kind: "deeptime"; title: string; note: string; moments: { label: string; when: string; yearsAgo: number; color: string }[] }
  | { kind: "population"; title: string; years: number[]; billions: number[]; milestones: { year: number; label: string }[] }
  | { kind: "online"; title: string; year: number; share: number }
  | { kind: "milestones"; title: string; items: { year: number; label: string; color: string }[] };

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

const NO_CHART = { figure: null, alt: "", tables: [], demos: [] };

function earth(copy: ChapterCopy): ChapterModel {
  const set = STORY["story-earth"];
  return { ...copy, ...NO_CHART, tables: [{ caption: set.copy.caption, head: ["Measure", "Value"], rows: [["Age of the Earth", `${set.data.ageGyr} billion years, give or take ${set.data.marginGyr * 1000} million`]] }], sources: sourcesOf(set), notes: notesOf(set) };
}

function us(copy: ChapterCopy): ChapterModel {
  const set = STORY["story-deep-time"];
  const colors = [C.blue, C.amber, C.rose, C.violet, C.pale];
  return {
    ...copy,
    figure: { kind: "deeptime", title: "How long ago, in years", note: "Each line is 100 times further back than the one below it.", moments: set.data.map((m, i) => ({ ...m, color: colors[i] })) },
    alt: "A column chart of how long ago five moments were, on a scale of powers of ten. The Earth formed 4.54 billion years ago and our species appeared about 300,000 years ago. Writing began about 5,200 years ago. The first powered flight was 123 years ago, and the first steps on the Moon 57 years ago.",
    tables: [{ caption: `${set.copy.caption}, counted from 2026.`, head: ["Moment", "When", "Years ago"], rows: set.data.map((m) => [m.label, m.when, num(m.yearsAgo)]) }],
    demos: demo("log-column", "From the Earth's birth to the Moon, on one axis"),
    sources: sourcesOf(set),
    notes: notesOf(set),
  };
}

function reach(copy: ChapterCopy): ChapterModel {
  const moon = STORY["story-moon"];
  const route = STORY["story-voyager-route"];
  return {
    ...copy,
    ...NO_CHART,
    tables: [
      { caption: moon.copy.caption, head: ["Walked on the Moon", "Between"], rows: [[String(moon.data.walkers), `${moon.data.from} and ${moon.data.to}`]] },
      {
        caption: route.copy.caption,
        head: ["Event", "Date"],
        rows: [
          ["Flyby of Jupiter", String(route.data.jupiter)],
          ["Flyby of Saturn", String(route.data.saturn)],
          ["Crossed the heliopause", String(route.data.heliopause)],
          ["One light-day from Earth", String(route.data.lightDay)],
        ],
      },
    ],
    // The first flight's two sources live with the timeline of the previous chapter; they are named here too.
    sources: [...STORY["story-deep-time"].sources.filter((s) => /Wright Flyer|first flight/i.test(s.name)), ...sourcesOf(moon, route)],
    notes: notesOf(moon, route),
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

function online(copy: ChapterCopy): ChapterModel {
  const set = STORY["story-online"];
  const { first, values } = set.data;
  const year = first + values.length - 1;
  const share = values[values.length - 1];
  return {
    ...copy,
    figure: { kind: "online", title: `People using the internet, ${year}`, year, share },
    alt: `A ring round the globe: ${share}% of the world's people used the internet in ${year}, and ${Math.round((100 - share) * 10) / 10}% did not. In ${first} it was ${values[0]}%.`,
    tables: [{ caption: "Share of the world's people using the internet, from the World Bank.", head: ["Year", "Share"], rows: values.map((v, i) => [String(first + i), `${v}%`]) }],
    demos: demo("donut-chart", "Three in four people are online"),
    sources: sourcesOf(set),
    notes: notesOf(set),
  };
}

function minds(copy: ChapterCopy): ChapterModel {
  const set = STORY["story-ai"];
  const colors = [C.pale, C.violet, C.blue, C.teal, C.rose, C.amber];
  return {
    ...copy,
    figure: { kind: "milestones", title: "Milestones in machines that learn", items: set.data.map((m, i) => ({ ...m, color: colors[i] })) },
    alt: "A timeline of six milestones from 1950 to 2024, from Turing's question to the 2024 Nobel prizes for neural networks and protein structure prediction.",
    tables: [{ caption: set.copy.caption, head: ["Year", "Milestone"], rows: set.data.map((m) => [String(m.year), m.label]) }],
    demos: demo("serpentine-timeline", "A timeline, like the milestones of machines that learn"),
    sources: sourcesOf(set),
    notes: notesOf(set),
  };
}

const BUILD: Record<ChapterCopy["id"], (copy: ChapterCopy) => ChapterModel> = { earth, us, reach, many, online, minds };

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
