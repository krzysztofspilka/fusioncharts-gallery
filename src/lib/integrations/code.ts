import { readdirSync, readFileSync } from "node:fs";
import { join, posix } from "node:path";
import type { CodeFile } from "@/lib/chart-export";
import { REALTIME_CREATIVE } from "@/lib/real-data/realtime-creative";
import { TIME_FINANCE } from "@/lib/real-data/time-finance";
import type { Source } from "@/lib/real-data/types";
import type { Integration } from "@/lib/integrations/types";

/**
 * The code each integration page shows, read when the site is built from the files that run. A live integration's files are the
 * ones its page runs, and a project's files are the ones that were built and opened in a browser. The exceptions are
 * in `READER`: here a chart goes through the site's own loader and colors, so readers get files that stand alone.
 */
const DEMOS = "src/components/integrations/demos";
const READER: Record<string, string> = {
  "tokens.css": "src/components/integrations/reader/tokens.css",
  "chart/Chart.tsx": "starters/vite/src/chart/Chart.tsx",
  "data/url.ts": "src/components/integrations/reader/url.ts",
};
/** The files every live demo can build on, in reading order: the chart, its sample data and the controls beside it. */
const SHARED_FILES = ["tokens.css", "chart/Chart.tsx", "chart/chart-theme.ts", "chart/draw-chart.ts", "data/solar.ts", "data/sources.ts", "data/url.ts", "ui/controls.tsx", "ui/Tiles.tsx", "ui/usePageDark.ts"];

const pathOf = ({ kind, slug }: Integration, file: string): string => (kind === "project" ? `starters/${slug}/${file}` : `${DEMOS}/${slug}/${file}`);

const read = (path: string): string => readFileSync(join(process.cwd(), path), "utf8").trimEnd();

export function integrationCode(integration: Integration): CodeFile[] {
  return integration.files.map((name) => ({ name, code: read(pathOf(integration, name)) }));
}

/** The shared files, as a project names its own copies, and the one hook that asks a project's server. */
const COPIES = /(^|\/)(Chart\.(tsx|vue|svelte)|chart-theme\.ts|draw-chart\.ts|solar\.ts|tokens\.css|use-api\.ts)$/;

/**
 * What an integration's own files build on, so a page holds everything a reader needs to run it. A live demo gets the
 * shared files that it imports, and a project has its copies of them.
 */
export function sharedCode(integration: Integration): CodeFile[] {
  if (integration.kind === "project") {
    const root = `starters/${integration.slug}`;
    return readdirSync(join(process.cwd(), root), { recursive: true, encoding: "utf8" })
      .map((name) => name.replaceAll("\\", "/"))
      .filter((name) => COPIES.test(name) && !name.includes("node_modules/") && !integration.files.includes(name))
      .sort()
      .map((name) => ({ name, code: read(`${root}/${name}`) }));
  }
  const found = new Map<string, string>();
  const follow = (from: string, code: string) => {
    for (const [, path] of code.matchAll(/ from "(\.[^"]+)"/g)) {
      const file = `${posix.join(posix.dirname(from), path)}`;
      const name = SHARED_FILES.find((shared) => shared.replace(/\.\w+$/, "") === file);
      if (!name || found.has(name)) continue;
      const text = read(READER[name] ?? `${DEMOS}/${name}`);
      found.set(name, text);
      follow(name, text);
    }
  };
  const own = integrationCode(integration);
  for (const { name, code } of own) follow(`${integration.slug}/${name}`, code);
  // A shadcn/ui project has the color names already, and the MUI integration sets them itself.
  if (!own.some(({ code }) => /components\/ui\/|"--card":/.test(code))) found.set("tokens.css", read(READER["tokens.css"]));
  return SHARED_FILES.filter((name) => found.has(name)).map((name) => ({ name, code: found.get(name)! }));
}

/** Who the figures come from, each name with its page. DuckDB reads the length of every day, the savings form works out its own numbers, and the rest use the solar figures. */
export function dataSources(integration: Integration): Source[] {
  if (integration.slug === "react-hook-form") return [];
  const { copy, sources } = integration.slug === "duckdb" ? TIME_FINANCE["large-time-series"] : REALTIME_CREATIVE["bar-chart-race"];
  return copy.source.map((name) => ({ name, url: (sources.find((source) => source.name.startsWith(name)) ?? sources.find((source) => source.name.includes(name)))!.url }));
}
