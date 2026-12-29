import type { Attrs, DataTable } from "@/lib/builders/shared";
import type { Pack } from "@/lib/catalog";
import type { Source } from "@/lib/real-data/types";
import type { ChartMode } from "@/lib/skins";

/** What a chart is drawn for: the page's theme, and whether the screen is a phone's. */
export interface StoryView {
  mode: ChartMode;
  narrow: boolean;
}

/** FusionTime reads its rows from a table of their own, beside the source. */
interface StoryRows {
  schema: object[];
  data: () => unknown[][];
}

/** One step of a scene: what to notice, and the chart as it looks while you read it. */
export interface StoryStep {
  /** What the step shows, in plain words. */
  title: string;
  text: string;
  source: (view: StoryView) => Attrs;
  rows?: StoryRows;
}

/** One chart that stays in view and changes while its steps go past. */
export interface StoryScene {
  id: string;
  /** Names the chart for screen readers, such as "Global temperature and its causes since 1850". */
  name: string;
  /** What the chart measures, in a few words over it, such as "Degrees Celsius above the average of 1850 to 1900". */
  measure: string;
  type: string;
  packs: Pack[];
  map?: "usa" | "world";
  steps: readonly StoryStep[];
  table: DataTable;
  /** The demo page of this chart type, by its slug, for "Build this chart". */
  demo?: string;
}

/** One of the few numbers a story opens with. */
interface StoryFigure {
  value: string;
  label: string;
}

/** A whole data story: it opens with its question, walks through the evidence one step at a time, and says what it means. */
export interface StoryBody {
  /** The question the story answers, in two or three sentences. */
  lead: string;
  figures: readonly StoryFigure[];
  scenes: readonly StoryScene[];
  /** What to take away. */
  meaning: readonly string[];
  /** What the numbers are, how they were checked and where they stop. */
  about: readonly string[];
  sources: readonly Source[];
}

/** A data story as its tile, its search result and its address need it. The body loads on its own. */
export interface DataStory {
  slug: string;
  /** What the story is about, in plain words that also work as a search result. */
  title: string;
  /** One line, for the tile and the search result. */
  line: string;
  /** A sentence or two for search results. */
  description: string;
}
