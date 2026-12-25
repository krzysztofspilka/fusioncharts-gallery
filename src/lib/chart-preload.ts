import { readdirSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";

/**
 * A preload link for FusionCharts on the pages that draw charts.
 *
 * FusionCharts is by far the largest file a chart page loads, and the page asks for it only once its script has run:
 * several requests deep, seconds in on a slow connection. A `<link rel="modulepreload">` in the HTML lets the browser
 * fetch it as the page opens. The link needs the file's built name, which carries a hash, so the build adds it: it
 * notes the name as the browser's bundle is written, then puts the link into every built page that carries the hint
 * `components/charts/ChartsOnPage.astro` leaves. The link asks for a low priority, so the stylesheet and fonts the
 * first paint waits for go first. The packs are small beside it, and that component's script fetches them a moment
 * later: preloading them too paid for nothing and held the first paint back.
 *
 * A page without the hint, or a build where the file can't be found, is left as it is and loads as it would have.
 */

/** The hint in a chart page's HTML. */
const HINT = "<span hidden data-warm-charts=";

/** FusionCharts itself among the bundle's modules, wherever the package manager keeps it. */
const CORE = /node_modules\/fusioncharts\/fusioncharts\.js$/;

/**
 * `html` with a preload link for FusionCharts at the end of its head, when it is a chart page. `file` is the built
 * file, as the bundle names it, and `base` the site's base path, which ends in a slash.
 */
export function withChartPreload(html: string, file: string, base: string): string {
  if (!html.includes(HINT)) return html;
  return html.replace("</head>", `<link rel="modulepreload" fetchpriority="low" href="${base}${file}"></head>`);
}

/** Adds the preload link to a build. It does nothing in `astro dev`, where files have no built names. */
export function chartPreload(): AstroIntegration {
  let file: string | null = null;
  let base = "/";
  return {
    name: "chart-preload",
    hooks: {
      "astro:config:done": ({ config }) => {
        base = config.base.endsWith("/") ? config.base : `${config.base}/`;
      },
      "astro:build:setup": ({ updateConfig }) => {
        updateConfig({
          plugins: [
            {
              name: "chart-preload:chunk",
              // One Vite build writes the server's bundles and the browser's. Only the browser's files are served.
              generateBundle(_options, bundle) {
                if (this.environment.name !== "client") return;
                for (const chunk of Object.values(bundle)) {
                  if (chunk.type === "chunk" && chunk.moduleIds.some((id) => CORE.test(id.replaceAll("\\", "/")))) file = chunk.fileName;
                }
              },
            },
          ],
        });
      },
      "astro:build:done": async ({ dir, logger }) => {
        if (!file) return logger.warn("FusionCharts was not found in the browser's bundle, so chart pages got no preload link.");
        const root = fileURLToPath(dir);
        let pages = 0;
        for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
          if (!entry.isFile() || !entry.name.endsWith(".html")) continue;
          const path = join(entry.parentPath, entry.name);
          const html = await readFile(path, "utf8");
          const next = withChartPreload(html, file, base);
          if (next === html) continue;
          await writeFile(path, next);
          pages++;
        }
        logger.info(`${pages} chart pages preload ${file}.`);
      },
    },
  };
}
