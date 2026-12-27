import builds from "@/lib/integrations/live.json";

/**
 * The example projects, which all run on their own pages. `scripts/integration-demos.mjs` builds each one from `starters/`
 * into `public/integrations/live/<slug>/` and writes `live.json`, with a hash of the sources it built.
 */
export interface LiveBuild {
  /** A hash of the project's files, so a test can tell when a build is older than its sources. */
  sources: string;
  /** The page to open, in a demo that has several. */
  start?: string;
  /** The height of the demo on a phone and on a wide page, which the page keeps free while it loads. */
  heights: { phone: number; wide: number };
}

const LIVE: Record<string, LiveBuild> = builds;

export const liveBuild = (slug: string): LiveBuild | undefined => LIVE[slug];

/** What a reader should know about a demo whose project has a server, which a static site can't run. */
export const SAVED_ANSWERS = "The answers in this demo were saved from the project's own server.";
export const SAVED_PAGES = "The pages in this demo were saved from the project's own server.";

/** The address of a project's running demo. */
export const liveHref = (slug: string): string => `/integrations/live/${slug}/${LIVE[slug]?.start ?? "index.html"}`;
