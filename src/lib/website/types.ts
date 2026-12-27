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
  changes?: Record<string, Record<string, unknown> | readonly unknown[]>;
  /** A time chart that plays its history: a window of so many `weeks`, which starts with its end on one Monday, moves a week at a time to another, and starts again. */
  replay?: { weeks: number; from: string; to: string };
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

/** An industry, and the dashboard that shows what we can draw for it. */
export interface Industry {
  name: string;
  /** The industry's sign. Its drawing is in `Industries.tsx`. */
  icon: "finance" | "energy" | "health" | "transport" | "manufacturing" | "software";
  /** The dashboard it shows a part of. */
  dashboard: string;
  /** What the button to it says. */
  see: string;
  /** How the title of the panel it shows starts: the dashboard's main chart. */
  panel: string;
}

/** A question to FusionDev AI, what it answers and the demo with the chart it draws. */
export interface Ask {
  ask: string;
  answer: string;
  slug: string;
  /** What the chart does differently in the small window, by the part of its dataSource. */
  changes?: { chart: Record<string, string> };
}

/** What stands beside a statement: a chart from the catalog, maybe with the words someone asked for it with, a shape, or the papers we publish. */
type Picture = { chart: string; ask?: string } | { shape: Shape } | { papers: readonly string[] };

export type Part =
  /** The page's own sections, side by side under the opening, each with a line of its color. */
  | { kind: "map"; id: string; items: readonly { title: string; text: string; href: string }[] }
  /** Where data goes, from one place to the next. Nothing leads to the last place, as it gets nothing. */
  | { kind: "path"; id: string; heading: string; text: string; carries: string; steps: readonly { name: string; does: string; picture: "server" | "browser" | "zero" }[]; links: readonly Action[]; tone?: Tone }
  /** Events in the order they happened, on one line. */
  | { kind: "timeline"; id: string; heading: string; text: string; items: readonly { title: string; date: string; text: string }[]; links: readonly Action[]; tone?: Tone }
  /** A few numbers in the largest type of the page, with the marks of companies under them. */
  | { kind: "numbers"; id: string; heading: string; text: string; items: readonly { value: string; label: string }[]; brands: readonly string[]; links: readonly Action[] }
  /** One statement beside one picture, on a sheet of its own color. */
  | { kind: "feature"; id: string; heading: string; text: string; link?: Action; picture: Picture; tone?: Tone }
  /** Seven charts from the catalog, by slug, each on a tile of its own color. */
  | { kind: "mosaic"; id: string; heading: string; text: string; charts: readonly string[]; link: Action }
  /** Industries in a list, and beside it the live charts of the one that is picked. */
  | { kind: "industries"; id: string; heading: string; items: readonly Industry[]; link: Action }
  /** What the library does for a developer, each with a live chart to change and the code that changes it. The abilities are in `workbench.ts`. */
  | { kind: "workbench"; id: string; heading: string; text: string }
  /** Questions someone asks FusionDev AI, each with the chart it draws and the chart's code. The page to ask your own is `action`. */
  | { kind: "assistant"; id: string; heading: string; text: string; asks: readonly Ask[]; action: Action; link: Action }
  /** What a large company asks for, in one screen: the years we have been around on a dark tile, and an answer on each of the others. */
  | { kind: "answers"; id: string; heading: string; text: string; since: number; years: Point; items: readonly (Point & { sign: "security" | "support" | "accessibility" | "license"; href: string })[]; links: readonly Action[] }
  /** Data stories, each on a card with its first number and small chart, which `lib/data-stories/cards.ts` has under its `story`. */
  | { kind: "cards"; id: string; heading: string; text: string; items: readonly { title: string; text: string; href: string; story: string }[]; link: Action }
  /** What comes with something, each under a colored sign. The signs are drawn in `Signs.astro`. */
  | { kind: "signs"; id: string; heading: string; items: readonly { title: string; text: string; sign: "charts" | "maps" | "stock" | "gauges" | "export" | "help" }[] }
  | { kind: "points"; id: string; heading: string; text?: string; items: readonly Point[]; link?: Action }
  /** A few paragraphs under a heading, to read from top to bottom. */
  | { kind: "text"; id: string; heading: string; paragraphs: readonly string[]; link?: Action }
  | { kind: "table"; id: string; heading: string; text?: string; head: readonly string[]; rows: readonly (readonly string[])[]; link?: Action }
  /** Code to copy, one tab for each tool. */
  | { kind: "code"; id: string; heading: string; text?: string; samples: readonly { label: string; lead: string; code: string; lang: string }[]; link?: Action }
  | { kind: "quote"; id: string; text: string; name: string; from: string; link?: Action }
  /** What two customers say, side by side. */
  | { kind: "quotes"; id: string; heading: string; items: readonly { text: string; name: string; from: string }[] }
  /** A live chart from the catalog. */
  | { kind: "live"; id: string; heading: string; text: string; slug: string; link: Action }
  /** The live FusionGrid. `data` says what it shows, for its Markdown twin. */
  | { kind: "grid"; id: string; heading: string; text: string; data: string }
  /** The live chart to move through with the keyboard. `data` says what it shows, for its Markdown twin. */
  | { kind: "keyboard"; id: string; heading: string; text: string; data: string; link?: Action; tone?: Tone }
  /** Documents to open, and those to ask for. */
  | { kind: "papers"; id: string; heading: string; text?: string; items: readonly { title: string; text: string; href?: string }[]; link?: Action }
  /** Company marks that drift past, or stand `still` on white. Each name has a file in components/website/logos. */
  | { kind: "brands"; id: string; heading: string; names: readonly string[]; still?: true }
  | { kind: "names"; id: string; heading: string; text?: string; names: readonly string[]; link?: Action }
  | { kind: "questions"; id: string; items: readonly { q: string; a: string }[]; tone?: Tone };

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
    /** The logos under the demos, each with its page. */
    frameworks?: readonly { label: string; logo: string; href: string }[];
    /** One quiet line under all of it: who builds with FusionCharts. */
    brands?: { line: string; names: readonly string[] };
  };
  parts: readonly Part[];
  closing: { heading: Heading; line: string; action: Action };
}
