import type { Pack } from "@/lib/catalog/types";

/** The running demos of FusionCharts with other tools. Each sits on the tool's page in the docs, where ` ```integration <slug> ` places it. */

export interface Integration {
  /** The name of its demo or project folder, and of its page in the docs unless a page on the framework has it. */
  slug: string;
  /** The tool, as its owner writes it. */
  name: string;
  /** What the pair gives a reader: at most 60 characters, sentence case, no full stop. */
  line: string;
  /** `live` is part of its page. `project` is an app of its own from `starters/`, which its page runs in a frame. */
  kind: "live" | "project";
  /** The tool's own documentation. */
  docs: string;
  /** What to install, in one command. */
  install: string;
  /** The file under /data/integrations that a live demo loads, for readers to save. */
  data?: string;
  /** The FusionCharts packs a live demo draws with, loaded as its page opens. Most need only the common charts, so they leave it out. */
  packs?: Pack[];
  /** What else a reader should know about the demo, after how it works. */
  note?: string;
  /** How the two meet. Words between backticks are code. */
  steps: string[];
  /** The files a reader needs, in reading order, inside the integration's own folder. */
  files: string[];
}
