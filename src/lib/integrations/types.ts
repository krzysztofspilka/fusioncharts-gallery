import type { Pack } from "@/lib/catalog/types";
import type { Tint } from "@/lib/tint";

/** The Integrations catalog: FusionCharts used together with tools that frontend teams already have. */

export interface Integration {
  /** The page's address under /integrations, and the name of its demo or project folder. */
  slug: string;
  /** The tool, as its owner writes it. */
  name: string;
  /** What the pair gives a reader: at most 60 characters, sentence case, no full stop. */
  line: string;
  /** `live` runs on its page. `project` needs an app of its own, so its page shows the files of one that has been run. */
  kind: "live" | "project";
  /** The tool's own documentation. */
  docs: string;
  /** What to install, in one command. */
  install: string;
  /** The file under /data/integrations that a live demo loads, for readers to save. */
  data?: string;
  /** The FusionCharts packs a live demo draws with, loaded as its page opens. Most need only the common charts, so they leave it out. */
  packs?: Pack[];
  /** What to do with a live demo, in one or two short sentences. */
  try?: string;
  /** What a reader should know about the picture of an example project. */
  note?: string;
  /** How the two meet. Words between backticks are code. */
  steps: string[];
  /** The files a reader needs, in reading order, inside the integration's own folder. */
  files: string[];
}

export interface IntegrationGroup {
  /** The group's anchor on the page. */
  id: string;
  /** Heading, sentence case, no full stop. */
  title: string;
  /** The color of its tiles. */
  tint: Tint;
  items: Integration[];
}
