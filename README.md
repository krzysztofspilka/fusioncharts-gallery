# FusionCharts Demo Catalog

A live, interactive catalog of FusionCharts, built with Next.js.

| Stack | Version |
| --- | --- |
| Next.js (App Router) | 16 |
| React | 19 |
| Tailwind CSS | 4 |
| FusionCharts | 4.2.3 |

| Area | Route | What it is |
| --- | --- | --- |
| Charts | `/` and `/c/<slug>` | 142 chart and map demos covering every chart type in the `fusioncharts` package |
| Advanced charts | `/advanced/<slug>` | Twelve dashboards and creative builds that combine charts, live data and interaction, listed first on the charts page |
| Maps | `/maps` | Browse all 2,154 FusionCharts maps by continent, with a short wiki per map |
| Builder | `/chart-builder` | Theme builder with styles, accessible palettes, data editing and theme export |

Every page is excluded from search engines (`robots.ts` and the root metadata).

## Quick start

Requirements: Node 20.19 or newer (`.nvmrc` pins 24) and pnpm 10.

```bash
pnpm install
pnpm dev
```

Open http://127.0.0.1:3000.

| Script | Purpose |
| --- | --- |
| `pnpm dev` | Development server on 127.0.0.1:3000 |
| `pnpm build` | Production build, statically generates every page |
| `pnpm start` | Serves the production build on 127.0.0.1:3000 |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | TypeScript, no emit |
| `pnpm test:e2e` | Playwright suite (see `tests/README.md`) |

Before pushing, make sure these pass:

- `pnpm lint`
- `pnpm typecheck`
- `pnpm test:e2e`

## Project structure

```
src/
  app/                      routes (App Router)
    page.tsx                demo gallery
    c/[slug]/page.tsx       one statically generated page per demo
    advanced/               one route per advanced demo, so a broken build never takes down the others
    maps/                   Maps page
    chart-builder/          Builder page
    not-found.tsx           404 page
  components/
    ChartFrame.tsx          the tabbed card around every demo
    FusionChart.tsx         renders a catalog demo
    FusionRender.tsx        renders any FusionCharts config (used by tools and builds)
    Snippet.tsx             code block with a per-file Copy button
    MapExplorer.tsx         map explorer with continent navigation
    SidePanel.tsx           side column on desktop; on mobile a drawer (map list) or bottom sheet (builder controls), so the chart comes first
    LabArt.tsx              animated previews for the advanced demo tiles
    lab/                    the twelve advanced demos, split into UI, simulation and chart-config files
    builder/                Builder UI
  lib/
    catalog/                demo metadata (groups/) and page copy (content/), split so the gallery bundle stays small
    builders/               turns a demo into a FusionCharts config and a data table
    data.ts                 seeded sample datasets
    chart-export.ts         code snippets and install steps for every framework
    react-snippet.ts        shared React snippet parts: default-import guard, type declarations, Next.js loader
    fusion.ts               lazy loading and registration of FusionCharts modules and maps
    builder/                presets, accessible palettes, colour-vision simulation and theme export for the builder
    lab.ts                  advanced demo titles and copy
    map-entities.ts         region ids for the featured maps (generated snapshot)
    map-catalog.json        names and parents of all 2,154 FusionMaps (generated snapshot)
    map-wiki/               one short description and fact per map, sharded by first letter and loaded on demand
tests/                      Playwright tests
```

## How a demo works

Each demo is an entry in `src/lib/catalog/groups/<group>.ts` with its FusionCharts type, modules and tags. Its page copy ("About this chart" and "Where it works best") lives under the same slug in `src/lib/catalog/content/<group>.ts`, which only the demo page imports.

A builder in `src/lib/builders/` turns the entry into a FusionCharts `dataSource` plus the table shown under "Data summary". Builders are looked up by FusionCharts type, or by `variant` for demos that reuse a type with different data. Sample data comes from `datasets(seed)` in `src/lib/data.ts`. Seed `0` is the canonical data used for static pages; the Shuffle button increments the seed, which jitters every dataset deterministically.

### Adding a demo

1. Add an entry to the right file in `src/lib/catalog/groups/`, with `packs` set to the module that registers the type (see the next section), and its copy to the matching file in `src/lib/catalog/content/`.
2. If no builder handles the type yet, add one to the matching file in `src/lib/builders/` and register it in that file's export.
3. Give it a glyph in `src/components/MiniGlyph.tsx` if none of the existing kinds fits.
4. Run the tests. The suite renders every catalog entry, so the new demo is covered automatically.

## FusionCharts notes

- **Modules.** Chart types live in separate render modules, listed as `Pack` in `src/lib/catalog/types.ts`. `src/lib/fusion.ts` loads and registers only the modules a page needs. The `fusioncharts` npm modules are factories, so outside React they are registered by calling them with the core, for example `Charts(FusionCharts)`. That is what `react-fusioncharts`' `fcRoot` does internally.
- **Excel export.** The export module is registered up front. Without it FusionCharts tries to fetch it at runtime from a path relative to the page, which fails.
- **Sizing.** Charts render at `height="100%"` inside a `.fc-canvas` wrapper (see `globals.css`). Without the wrapper FusionCharts resolves the height against the wrong element and draws a chart far taller than its box. The same rules also clear the white backdrop FusionCharts paints before the chart's own background.
- **Theme switching.** Charts remount when the site theme changes, because updating background colours in place can leave the old canvas colour behind.
- **Hidden tabs.** A chart is mounted only while its Preview tab is visible. FusionCharts lays out against its container, so updating a chart inside a hidden panel leaves it with zero width.
- **Maps.** The `world` and `usa` definitions ship in the `fusioncharts` package and are bundled. Every other map is loaded at runtime from the version-pinned FusionCharts CDN (`src/lib/cdn.ts`) and registered on the app's FusionCharts instance. Code snippets for those maps import them from the `fusionmaps` npm package instead.
- **Real-time charts.** Values stream in through `chart.feedData()` from `src/lib/realtime.ts`; the snippets show the same loop.
- **Types.** `react-fusioncharts` ships no type declarations; `src/react-fusioncharts.d.ts` covers it.
- **React snippets.** They import the modular ES entry points, for example `fusioncharts/core`. For a world map that is about 16% less JavaScript than the bundled files. Snippets for the other frameworks keep the bundled files their own docs use. The default-import guard follows FusionCharts' docs and avoids `fcRoot is not a function` under Vite. FusionCharts reads `document` when imported, so wherever React code is shown, a short note tells Next.js users to load the chart with `ssr: false`.
- **Map cleanup.** `react-fusioncharts` skips disposing any chart whose type contains "map" (treemaps included) the first time it unmounts. `FusionRender` disposes those itself, so switching maps does not leave detached charts redrawing in the background.
- **Strict Mode.** `react-fusioncharts` is not built for React Strict Mode's double mount in development. In `pnpm dev` some map and real-time pages can log SVG attribute warnings from the discarded first instance. Production builds mount once and stay clean, which is what the test suite checks.
- **Real-time crosslines.** FusionCharts 4.2.3 excludes real-time chart types from the crossline feature, so the Live Ops Center and Reactor Control Room advanced demos draw their own hover line over the chart.
- **Warm-up.** The gallery loads the FusionCharts core when the browser is idle, and a demo's own modules and map when its tile is hovered or focused, so the chart is ready by the time its page opens.
- **Old links.** `next.config.ts` redirects the former `/off-the-charts` URLs to the charts page and `/advanced/<slug>`.

## Builder accessibility

The Accessible tab offers ten palettes, each tuned for one condition. Every palette is checked in both light and dark mode for WCAG 1.4.11 non-text contrast (3:1 against the chart background) and for distinctness under that condition, simulated with the Machado 2009 matrices and measured as CIE76 ΔE of at least 12. The checks live in `src/lib/builder/a11y.ts` and run live in the Colours panel for any palette, including edited ones. The preview can simulate each condition with an SVG colour-matrix filter.

## Deployment

The Netlify site builds the `develop` branch with `pnpm build` on Netlify's Next.js runtime (`netlify.toml`), so pushing to `develop` deploys. Any host that runs Next.js 16 works. Charts show the FusionCharts trial watermark until a licensed build is configured.
