import type { Shape } from "@/components/website/strips.shaders";
import type { Tone } from "@/lib/website/tones";

/*
 * The shape of a website page: an opening with one picture, then parts, then a closing. The page and its Markdown twin
 * are both drawn from it.
 *
 * Copy rules: US English, plain words, short sentences, sentence case, and never three or more items listed in one
 * sentence. Buttons say what happens. Every fact is in docs/website-claims.md with its source.
 */
export interface Action {
  label: string;
  href: string;
}

/** One of the live demos in Home's opening: a demo, its short name on the tab and what it shows. */
export interface LiveDemo {
  slug: string;
  label: string;
  /** The space station's map, which moves on its own, rather than a chart. */
  orbit?: true;
  title: string;
  /** What the demo does differently in the low card, by the part of its dataSource. */
  changes?: Record<string, Record<string, unknown>>;
  /** Words for the chart's flags, by the letter on each. They take the flags' place where there is room. */
  notes?: Readonly<Record<string, string>>;
}

/** A heading in two lines. Only the closing has one. */
export interface Heading {
  first: string;
  second: string;
}

/** A row of an opening that is itself a menu. Pointing at one turns the picture into its shape. */
interface Row {
  title: string;
  text: string;
  href: string;
  shape: Shape;
}

export interface Point {
  title: string;
  /** A quiet line under the title, such as a date. */
  note?: string;
  text: string;
  link?: Action;
  /** Makes the whole block a link, for an overview of pages. */
  href?: string;
}

/** What stands beside a statement: a chart from the catalog, maybe with the words someone asked for it with, a shape, or the papers we publish. */
type Picture = { chart: string; ask?: string } | { shape: Shape } | { papers: readonly string[] };

export type Part =
  /** One statement beside one picture, on a sheet of its own color. */
  | { kind: "feature"; id: string; heading: string; text: string; link?: Action; picture: Picture; tone?: Tone }
  /** Seven charts from the catalog, by slug, each on a tile of its own color. */
  | { kind: "mosaic"; id: string; heading: string; text: string; charts: readonly string[]; link: Action }
  /** The frameworks FusionCharts works in, each with its logo. */
  | { kind: "logos"; id: string; heading: string; text: string; items: readonly { label: string; logo: string; href: string }[]; link: Action }
  /** Things to read, each on a card with a pattern of its own. */
  | { kind: "cards"; id: string; heading: string; text: string; items: readonly { title: string; text: string; href: string }[]; link: Action }
  | { kind: "points"; id: string; heading: string; text?: string; items: readonly Point[]; link?: Action }
  /** A few paragraphs under a heading, to read from top to bottom. */
  | { kind: "text"; id: string; heading: string; paragraphs: readonly string[]; link?: Action }
  | { kind: "table"; id: string; heading: string; text?: string; head: readonly string[]; rows: readonly (readonly string[])[]; link?: Action }
  /** Code to copy, one tab for each tool. */
  | { kind: "code"; id: string; heading: string; text?: string; samples: readonly { label: string; lead: string; code: string; lang: string }[]; link?: Action }
  /** What a model returns, and the chart FusionCharts draws from it. */
  | { kind: "answer"; id: string; heading: string; text: string; json: string }
  | { kind: "quote"; id: string; text: string; name: string; from: string; link?: Action }
  /** A live chart from the catalog. */
  | { kind: "live"; id: string; heading: string; text: string; slug: string; link: Action }
  /** The live FusionGrid. `data` says what it shows, for its Markdown twin. */
  | { kind: "grid"; id: string; heading: string; text: string; data: string }
  /** The live chart to move through with the keyboard. `data` says what it shows, for its Markdown twin. */
  | { kind: "keyboard"; id: string; heading: string; text: string; data: string }
  /** A picture of a product at work. */
  | { kind: "picture"; id: string; heading: string; text: string; image: { src: string; alt: string; width: number; height: number }; link?: Action }
  /** Documents to open, and those to ask for. */
  | { kind: "papers"; id: string; heading: string; text?: string; items: readonly { title: string; text: string; href?: string }[]; link?: Action }
  /** Company marks that drift past. Each name has a file in components/website/logos. */
  | { kind: "brands"; id: string; heading: string; names: readonly string[] }
  | { kind: "names"; id: string; heading: string; text?: string; names: readonly string[]; link?: Action }
  | { kind: "questions"; id: string; items: readonly { q: string; a: string }[] };

export interface WebsitePage {
  path: string;
  /** The page's name, in its browser tab and in links to it. */
  title: string;
  /** For search results: what the page holds, in a sentence. */
  description: string;
  hero: {
    heading: string;
    line: string;
    shape: Shape;
    actions?: readonly Action[];
    rows?: readonly Row[];
    /** Home's: the words stand in the middle with the shape under them, and the numbers of `proof.ts` below. */
    center?: boolean;
    /** Live demos beside the words, one at a time. */
    demos?: readonly LiveDemo[];
    /** One quiet line under all of it: who builds with FusionCharts. */
    brands?: { line: string; names: readonly string[] };
  };
  parts: readonly Part[];
  closing: { heading: Heading; line: string; actions: readonly Action[] };
}
