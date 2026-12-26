import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import { chartPreload } from "./src/lib/chart-preload";
import { exampleFunctions } from "./src/lib/docs/functions-plugin";
import { netlifyBuild } from "./src/lib/edge/netlify-build";
import { liveDemoBase } from "./src/lib/integrations/live-base";

/**
 * A fully static site: `pnpm build` writes plain files to `dist/` that any static host, GitHub Pages included, can serve.
 *
 * Two environment variables place the site without code changes:
 * - `SITE_URL` is the public origin, such as https://www.example.com. Absolute links, like the Open Graph image, use it.
 *   On Netlify it falls back to `URL`, the site's main address, which Netlify sets during every build. Search engines
 *   are let in only with a real https `SITE_URL`: see src/lib/discovery/indexing.ts.
 * - `SITE_BASE` is the sub-path the site lives under, such as /fusion for a GitHub Pages project site. It defaults to the root.
 */
export default defineConfig({
  site: process.env.SITE_URL ?? process.env.URL ?? "http://127.0.0.1:4321",
  base: process.env.SITE_BASE ?? "/",
  output: "static",
  // Addresses have no trailing slash, as on the Next.js site: /demos/charts is written to dist/demos/charts.html.
  trailingSlash: "never",
  build: { format: "file" },
  // Pages load as the pointer rests on a link, so moving between demos feels as quick as a single-page app.
  prefetch: { prefetchAll: true, defaultStrategy: "hover" },
  // `netlifyBuild` adds Netlify's _redirects and hashes the inline scripts for the policy in _headers. `chartPreload`
  // gives each built chart page preload links for FusionCharts. `liveDemoBase` moves the example projects under `SITE_BASE`.
  integrations: [react(), netlifyBuild(), chartPreload(), liveDemoBase()],
  vite: {
    plugins: [tailwindcss(), exampleFunctions()],
    // Dev only: the pages load these FusionCharts modules lazily, so Vite would find them one by one on first visits,
    // stop to bundle each and reload the page. Listing them bundles them once when the dev server starts.
    optimizeDeps: {
      include: [
        "fusioncharts",
        "fusioncharts/core",
        "react-fusioncharts",
        "fusioncharts/fusioncharts.charts",
        "fusioncharts/fusioncharts.widgets",
        "fusioncharts/fusioncharts.powercharts",
        "fusioncharts/fusioncharts.timeseries",
        "fusioncharts/fusioncharts.maps",
        "fusioncharts/fusioncharts.gantt",
        "fusioncharts/fusioncharts.treemap",
        "fusioncharts/fusioncharts.zoomline",
        "fusioncharts/fusioncharts.zoomscatter",
        "fusioncharts/fusioncharts.overlappedcolumn2d",
        "fusioncharts/fusioncharts.overlappedbar2d",
        "fusioncharts/fusioncharts.msstackedcolumn2dsplinedy",
        "fusioncharts/fusioncharts.excelexport",
        "fusioncharts/maps/fusioncharts.world",
        "fusioncharts/maps/fusioncharts.usa",
        "fusioncharts/themes/fusioncharts.theme.nova-dark",
        "fusioncharts/themes/fusioncharts.theme.nova-light",
        "fusioncharts/themes/fusioncharts.theme.fusion",
        "fusioncharts/themes/fusioncharts.theme.candy",
        "lucide-react",
      ],
    },
  },
  devToolbar: { enabled: false },
});
