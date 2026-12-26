import { readFileSync } from "node:fs";
import { join } from "node:path";

/** The files of the FusionCharts package that the running demos share, by the name each is served under. */
const FILES: Record<string, string> = {
  fusioncharts: "fusioncharts.js",
  charts: "fusioncharts.charts.js",
  powercharts: "fusioncharts.powercharts.js",
  widgets: "fusioncharts.widgets.js",
  timeseries: "fusioncharts.timeseries.js",
  treemap: "fusioncharts.treemap.js",
  theme: "themes/fusioncharts.theme.fusion.js",
};

export const LIBRARY_NAMES: readonly string[] = Object.keys(FILES);

/** One file of the package this site installs. `scripts/integration-demos.mjs` imports this too, to test the demos. */
export function libraryCode(name: string): string {
  return (
    readFileSync(join(process.cwd(), "node_modules/fusioncharts", FILES[name]), "utf8")
      // The package names source maps on its makers' own machine.
      .replace(/\n\/\/# sourceMappingURL=.*$/, "")
      // The theme's own typeface comes from Google, which the site's security policy blocks. The demos use the system's.
      .replace(/, url\(https:\/\/fonts\.gstatic\.com[^)]*\) format\('woff2'\)/g, "")
  );
}
