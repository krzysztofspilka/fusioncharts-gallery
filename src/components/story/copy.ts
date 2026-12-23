import type { SceneKey } from "@/components/story/engine/scenes";
import type { Source } from "@/lib/real-data/types";

/*
 * Every word of the story on the home page, in reading order. The page and its Markdown twin both read from here; the
 * numbers come from the real-data modules that `model.ts` reads. Each screen carries one short line at most, and the
 * scene shows what the line names; silence between beats is part of the design. Copy rules: US English, plain words,
 * short sentences, sentence case, and never three or more items listed in one sentence.
 */

export const STORY_TITLE = "From stardust to thinking machines";
export const STORY_DESCRIPTION = "The human story, from the first light of the universe to machines that learn, told in live charts.";

/** The first screen: a quotation alone in the dark, the page's one heading in small type above it, and a cue to scroll. */
export const OPENING = {
  heading: "FusionCharts 4.3",
  quote: "rosling" as const,
  cue: "Scroll to begin",
};

/** A quotation, checked word for word against its source. */
export interface Quote {
  text: string;
  who: string;
  work: string;
  /** Where in the work, as precisely as the sources allow. */
  cite: string;
  sources: Source[];
}

export const QUOTES = {


  paleblue: {
    text: "That's here. That's home. That's us.",
    who: "Carl Sagan",
    work: "Pale Blue Dot, 1994",
    cite: "Chapter 1, on the photograph Voyager 1 took of Earth on 14 February 1990.",
    sources: [
      { name: "The Planetary Society: the Pale Blue Dot", url: "https://www.planetary.org/worlds/pale-blue-dot" },
      { name: "NASA: Voyager 1's Pale Blue Dot", url: "https://science.nasa.gov/resource/voyager-1s-pale-blue-dot/" },
    ],
  },
  rosling: {
    text: "The world cannot be understood without numbers. But the world cannot be understood with numbers alone.",
    who: "Hans Rosling",
    work: "Factfulness, 2018",
    cite: "Chapter 8, p. 192, written with Ola Rosling and Anna Rosling Rönnlund.",
    sources: [
      { name: "Gapminder: Factfulness, page corrections by chapter", url: "https://gapminder.org/factfulness-book/mistakes" },
      { name: "Café Hayek: quotation of the day, Factfulness p. 192", url: "https://cafehayek.com/2020/11/quotation-of-the-day-3348.html" },
    ],
  },


  turing: {
    text: "We can only see a short distance ahead, but we can see plenty there that needs to be done.",
    who: "Alan Turing",
    work: "Computing Machinery and Intelligence, 1950",
    cite: "The closing sentence. Mind 59 (236), p. 460.",
    sources: [
      { name: "Oxford Academic: Computing Machinery and Intelligence", url: "https://academic.oup.com/mind/article/LIX/236/433/986238" },
      { name: "Internet Archive: Mind, 1950, the paper scanned", url: "https://archive.org/details/MIND--COMPUTING-MACHINERY-AND-INTELLIGENCE" },
    ],
  },
} satisfies Record<string, Quote>;

export type QuoteKey = keyof typeof QUOTES;

/** One screen of a chapter: a single line, the chapter's chart, or a quote alone. */
export interface Screen {
  scene: SceneKey;
  line?: string;
  /** The chapter's chart is on screen. */
  chart?: boolean;
  /** Which of the chart's items this screen's line is about: the chart lights it and dims the rest. */
  focus?: number;
  quote?: QuoteKey;
}

export interface ChapterCopy {
  id: "earth" | "us" | "reach" | "many" | "online" | "minds";
  /** The opening number, as a poster, and its unit beneath it. */
  number: string;
  unit: string;
  headline: string;
  line: string;
  scene: SceneKey;
  screens: Screen[];
  /** The big number counts with the points of light on the globe, from 1960's population to today's. */
  counts?: boolean;
}

/**
 * Six chapters in the order they happened, each a plain dated statement with one image, and one chart at most. On each
 * screen a fact appears once: the big number, its unit and the headline carry it, and the line below adds something new.
 */
export const CHAPTERS: ChapterCopy[] = [
  {
    id: "earth",
    number: "4.54",
    unit: "billion years ago",
    headline: "The Earth formed",
    line: "Our story began.",
    scene: "earth",
    screens: [{ scene: "earth-dark", line: "For almost all of that time, no one was there to see it." }],
  },
  {
    id: "us",
    number: "300,000",
    unit: "years ago",
    headline: "Our species appeared",
    line: "The oldest known Homo sapiens fossils come from Jebel Irhoud, in Morocco.",
    scene: "us",
    // One line per column of the chart, in order: each lights its own column and dims the rest.
    screens: [
      { scene: "us-chart", chart: true, focus: 0, line: "This is how long ago the Earth formed." },
      { scene: "us-chart", chart: true, focus: 1, line: "Our species has been here for less than a ten-thousandth of that time." },
      { scene: "us-chart", chart: true, focus: 2, line: "Writing began over 5,000 years ago, to keep count of grain and animals." },
      { scene: "us-chart", chart: true, focus: 3, line: "Powered flight is just 123 years old." },
      { scene: "us-chart", chart: true, focus: 4, line: "The first steps on the Moon were 57 years ago." },
    ],
  },
  {
    id: "reach",
    number: "1903",
    unit: "the first powered flight",
    headline: "We took to the sky",
    line: "On 17 December, it flew 120 feet.",
    scene: "reach",
    screens: [
      { scene: "reach-moon", line: "66 years later, people walked on the Moon." },
      { scene: "reach-launch", line: "Voyager 1 left Earth in 1977, for Jupiter and Saturn." },
      { scene: "reach-far", line: "In November 2026 it was one light-day away." },
      { scene: "reach-dot", quote: "paleblue" },
    ],
  },
  {
    id: "many",
    number: "8.2",
    unit: "billion people",
    headline: "We populate the land",
    line: "Each point of light is three million people.",
    scene: "many",
    counts: true,
    screens: [{ scene: "many-chart", chart: true, line: "The World Bank's count, every year since 1960." }],
  },
  {
    id: "online",
    number: "74%",
    unit: "of people are online",
    headline: "We connect",
    line: "In 2005 it was 16%.",
    scene: "online",
    screens: [{ scene: "online-chart", chart: true, line: "That is about 6 billion people." }],
  },
  {
    id: "minds",
    number: "1950",
    unit: "Alan Turing's question",
    headline: "Machines learn",
    line: "Can machines think?",
    scene: "minds",
    screens: [{ scene: "minds-chart", chart: true, line: "From a question to Nobel prizes in 74 years." }],
  },
];

/** The ending: Turing's last sentence, then the folded sources, the footer, and the name, huge, cut by the page's edge. */
export const CODA = {
  id: "coda",
  label: "Closing words",
  closing: "turing" as QuoteKey,
  wordmark: "FusionCharts",
};

export const SOURCES_TITLE = "Sources";

/** One piece of software, type or data the story is built with, and the licence it comes under. */
export interface Credit {
  name: string;
  role: string;
  licence: string;
  url?: string;
}

/**
 * Everything the story is built with. Software licences are the `license` field of each package as installed, and the
 * font licences are the packages' own LICENSE files. Data licences are the publishers' own terms, read on 23 December
 * 2026. Keep this in step with the imports of `src/components/story/` and the publishers in `model.ts`.
 */
export const BUILT_WITH: { software: Credit[]; data: Credit[] } = {
  software: [
    { name: "FusionCharts", role: "The charts", licence: "Commercial licence; this site runs the trial, so its notice shows", url: "https://www.fusioncharts.com/buy" },
    { name: "react-fusioncharts", role: "FusionCharts in React", licence: "MIT", url: "https://github.com/fusioncharts/react-fusioncharts-component" },
    { name: "Astro", role: "The site", licence: "MIT", url: "https://astro.build" },
    { name: "React", role: "The story's interface", licence: "MIT", url: "https://react.dev" },
    { name: "Tailwind CSS", role: "The site's styles", licence: "MIT", url: "https://tailwindcss.com" },
    { name: "WebGL scene and shaders", role: "The globe, the stars and the light", licence: "Our own code, part of this site" },
    { name: "d3-geo", role: "Drawing the land onto the globe", licence: "ISC", url: "https://github.com/d3/d3-geo" },
    { name: "topojson-client", role: "Reading the land's outline", licence: "ISC", url: "https://github.com/topojson/topojson-client" },
    { name: "world-atlas", role: "The land's outline, from Natural Earth", licence: "ISC", url: "https://github.com/topojson/world-atlas" },
    { name: "Bricolage Grotesque", role: "Display type, through Fontsource", licence: "SIL Open Font License 1.1", url: "https://fontsource.org/fonts/bricolage-grotesque" },
    { name: "Instrument Serif", role: "Quotation type, through Fontsource", licence: "SIL Open Font License 1.1", url: "https://fontsource.org/fonts/instrument-serif" },
  ],
  data: [
    { name: "World Bank, World Development Indicators", role: "World population and internet use", licence: "CC BY 4.0", url: "https://datacatalog.worldbank.org/public-licenses" },
    { name: "Natural Earth", role: "The globe's land", licence: "Public domain", url: "https://www.naturalearthdata.com/about/terms-of-use/" },
    { name: "Dates and facts", role: "From museums, journals and space agencies", licence: "Facts, each cited to its sources above" },
    { name: "Quotations", role: "Three short quotations", licence: "Each cited to its source above" },
  ],
};
export const MADE_TITLE = "How this page is made";
export const MADE_TEXT = [
  "The scene is drawn live with WebGL. The charts are FusionCharts, fed by the same checked data as the chart gallery.",
  "Every number has two independent sources.",
];

/** The globe's control: its name, and how to use it. */
export const GLOBE_LABEL = "Turn the globe";
export const GLOBE_HINT = "Drag the globe, or focus it and use the arrow keys. Home turns it back.";
