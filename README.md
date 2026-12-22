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
| Charts | `/` and `/c/<slug>` | 120 chart demos covering every chart type in the `fusioncharts` package. Maps have their own page |
| Dashboards | `/dashboards` and `/dashboards/<slug>` | Thirty complete screens that combine charts, live simulated data and interaction, filtered by category |
| Lens | `/lens` | FusionLens, the FusionCharts add-on for analysis and chat, running live on example decisions from `lens/examples` |
| Maps | `/maps` and `/maps/examples/<slug>` | Browse all 2,154 FusionCharts maps by continent, with a short wiki per map, plus twelve live map examples linked from the bottom of the sidebar. `/maps?map=<alias>` opens one map, and the address follows the map you pick |
| Theme Editor | `/theme-editor` | Theme editor with styles, accessible palettes, data editing and theme export |
| Solutions | `/solutions` | Twelve industries and how they use charts, as browse tiles with links to fitting dashboards |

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
    dashboards/             gallery and one statically generated page per dashboard
    maps/                   Maps page, and one statically generated page per map example
    theme-editor/           Theme Editor page
    solutions/              Solutions page (industry tiles)
    lens/                   FusionLens page, and lens.css, which maps the site's colours onto Lens's --fusionlens-* properties
    not-found.tsx           404 page
  components/
    ChartFrame.tsx          the tabbed card around every demo
    FusionChart.tsx         renders a catalog demo
    FusionRender.tsx        renders any FusionCharts config (used by tools and builds)
    Snippet.tsx             code block with a per-file Copy button
    MapExplorer.tsx         map explorer with continent navigation
    SidePanel.tsx           side column on desktop; on mobile a drawer (map list) or bottom sheet (builder controls), so the chart comes first
    showcase/               shared by dashboards and map examples: page layout, tile, lazy registry
    dashboards/             the dashboards, each split into UI, simulation and chart-config files
      kit/                 shared engine for dashboards and map examples: one clock, live-visibility pause,
                           LiveChart, TimeSeriesChart, map helpers and redraw pusher (maps.ts), panels, KPIs, transport bar
      registry.tsx         lazy-loads one chunk per dashboard and prefetches on tile hover
      DashboardArt.tsx     tile art, still until hovered (larger pieces in art/)
    map-demos/              the map examples, split the same way, on the same kit
      registry.tsx         lazy-loads one chunk per map example
      MapDemoArt.tsx       tile art for the map examples (in art/)
    solutions/              Solutions tiles
    lens/                   FusionLens page: the live stage, the limits, the examples browser and install snippets
      library.ts           index of the example decisions, with one lazy import() per example file
      sdk.ts               loads the Lens SDK and FusionCharts on demand, draws an example and attaches Lens
    builder/                Theme Editor UI
  lib/
    catalog/                demo metadata (groups/) and page copy (content/), split so the gallery bundle stays small
    builders/               turns a demo into a FusionCharts config and a data table
    thumbs/                 gallery thumbnails: each demo's builder data drawn as SVG markup on the server
    data.ts                 seeded sample datasets
    chart-export.ts         code snippets and install steps for every framework
    react-snippet.ts        shared React snippet parts: default-import guard, type declarations, Next.js loader
    fusion.ts               lazy loading and registration of FusionCharts modules and maps
    builder/                presets, accessible palettes, colour-vision simulation and theme export for the builder
    dashboards.ts           dashboard catalog: category, audience, page copy and packs
    map-demos.ts            map example catalog: page copy and packs
    solutions.ts            the twelve industries and the dashboards each links to
    map-entities.ts         state ids of the bundled usa map, used by Election Night
    map-catalog.json        names and parents of all 2,154 FusionMaps (generated snapshot)
    map-wiki/               one short description and fact per map, sharded by first letter and loaded on demand
lens/                       the FusionLens SDK project, self-contained (own package.json, TypeScript and Vitest)
tests/                      Playwright tests
```

## How the Lens page works

`lens/` holds the FusionLens SDK and its example decisions. The root TypeScript, ESLint and knip skip it; the site imports its browser source through the `@lens/*` alias.

- **Loaded on demand.** The SDK (about 790 kB minified) and FusionCharts load with `import()` after the page mounts, and only on `/lens`. Each example's JSON is its own chunk, fetched when it is opened. `library.ts` is the small index of titles; `tests/lens.spec.ts` checks it against `lens/examples`.
- **One installation per live area.** The stage and the limits each call `FusionLens.init` with `attach: "manual"` and their own `scope`. A chart example is drawn with the site's FusionCharts and handed to `lens.attach`; a rows example goes to `lens.explore`. Switching examples destroys the view, then the installation, then the chart.
- **Theme.** Lens follows the root `color-scheme`, which the site sets from `data-theme`. `src/app/lens/lens.css` maps the site's colours and fonts onto Lens's `--fusionlens-*` properties. The stage chart is restyled in place, so the chat survives a theme switch.
- **The chat.** No AI endpoint is configured, so the chat answers locally. It renders into an element of the page (`ui.chat.target`) beside the chart.
- **Adding an example.** Add the JSON under `lens/examples/<function>/` and an entry to `src/components/lens/library.ts`.

## How a demo works

Each demo is an entry in `src/lib/catalog/groups/<group>.ts` with its FusionCharts type, modules and tags. Its page copy ("About this chart" and "Where it works best") lives under the same slug in `src/lib/catalog/content/<group>.ts`, which only the demo page imports.

A builder in `src/lib/builders/` turns the entry into a FusionCharts `dataSource` plus the table shown under "Data summary". Builders are looked up by FusionCharts type, or by `variant` for demos that reuse a type with different data. Sample data comes from `datasets(seed)` in `src/lib/data.ts`. Seed `0` is the canonical data used for static pages; the Shuffle button increments the seed, which jitters every dataset deterministically.

### Adding a demo

1. Add an entry to the right file in `src/lib/catalog/groups/`, with `packs` set to the module that registers the type (see the next section), and its copy to the matching file in `src/lib/catalog/content/`.
2. If no builder handles the type yet, add one to the matching file in `src/lib/builders/` and register it in that file's export.
3. Give it a glyph in `src/components/MiniGlyph.tsx` if none of the existing kinds fits.
4. Run the tests. The suite renders every catalog entry, so the new demo is covered automatically.

## How a dashboard works

Each dashboard is a client component in `src/components/dashboards/` with a pure simulation module (`X.sim.ts`), pure chart-config builders (`X.charts.ts`) and the UI. They all run on the shared engine in `kit/`:

- **One clock.** `useSimulation` and `useTick` subscribe to a single scheduler in `kit/clock.ts`. It wakes once for every subscriber that is due, so React batches all panel updates into one render. It stops while the tab is hidden and resumes without replaying missed ticks.
- **Pause off screen.** `LiveProvider` wraps every dashboard. Its simulations stop when the dashboard is scrolled out of view.
- **Charts update in place.** `LiveChart` renders a chart once and hands back the instance. Ticks push data with `feedData` or `setJSONData`, so React never diffs a large `dataSource`. `TimeSeriesChart` does the same for FusionTime, whose data table is built asynchronously, and holds new data until the last draw has finished.
- **Shared code and modules.** FusionCharts and its modules load once through `src/lib/fusion.ts` and are shared by every page. Each dashboard is its own chunk, loaded by `registry.tsx` only when it is shown, and prefetched with its chart modules when a reader points at its tile.
- **Tiles.** Tile art stays still until a reader hovers or focuses the tile, then loops slowly. Pure CSS, no JavaScript.

### Adding a dashboard

1. Add an entry to `src/lib/dashboards.ts` with its category, audience, copy and `packs`.
2. Create `src/components/dashboards/<Name>.tsx` with a default export and register it in `registry.tsx`.
3. Add tile art in `src/components/dashboards/art/` and a case in `DashboardArt.tsx`.
4. Run the tests. `tests/dashboards.spec.ts` renders every catalog entry.

Dashboards are laid out for the site's content width of about 1,200 px. Small panels sit two or three to a row. Only wide content such as time series, Gantt charts, heat maps and maps spans the full width.

## How a map example works

Map examples follow the dashboard pattern and use the same kit. Each opens with the map at full width, with its key figures and linked charts below it.

- **Maps stay mounted.** A map is drawn once at a pixel height and then fed new frames with `setJSONData`. A drill-down mounts the child map in the same box and keeps the parent mounted but hidden, so going back is instant.
- **Redraw budget.** A full map redraw repaints every shape. `usePusher` in `kit/maps.ts` sends one frame at a time, keeps only the newest waiting frame, and waits at least `MAP_REDRAW_GAP` (800 ms) between redraws. The reader's own clicks skip the wait. Anything that moves faster, such as aircraft or a satellite, is updated in place with `annotations.update` or `updateMarker`, or drawn in an SVG layer over the map.
- **Latitude and longitude.** FusionMaps has no projection API, so each example fits one to its map definition (`worldwithcountries` is Miller, `usa` is Mercator). `scaleOf` reads the map's current scale after each draw, and annotations are placed in chart pixels with it.

### Adding a map example

1. Add an entry to `src/lib/map-demos.ts` with its copy and `packs`.
2. Create `src/components/map-demos/<Name>.tsx` with a default export and register it in `registry.tsx`.
3. Add tile art in `src/components/map-demos/art/` and a case in `MapDemoArt.tsx`.
4. The sidebar on `/maps` lists every entry automatically.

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
- **Real-time crosslines.** FusionCharts 4.2.3 excludes real-time chart types from the crossline feature, so the Live Ops Center and Reactor Control Room dashboards draw their own hover line over the chart.
- **Warm-up.** The gallery loads the FusionCharts core when the browser is idle, and a demo's own modules and map when its tile is hovered or focused, so the chart is ready by the time its page opens.
- **Live data.** Push data only after the chart's `renderComplete` (`LiveChart`'s `onReady`). `setJSONData` closes an open tooltip, so examples hold redraws while the pointer rests on the chart.
- **First data source.** `react-fusioncharts` re-applies the first `dataSource` whenever its component re-renders. A chart fed through `setJSONData` must not re-render with new props, so wrappers memoise it.
- **Small charts.** A chart under about 40 px tall logs watermark errors, and the trial watermark covers most of a very small gauge. Small readouts are plain HTML or SVG instead.
- **Gantt.** `setJSONData` on a Gantt never completes, so it is redrawn from scratch with a new key. A percentage width leaks a resize listener, so the catalog measures a pixel width and passes it as a string.
- **Treemap.** Remounting a treemap in place can throw `kdTreePartioning`; give it a new key instead.
- **Map markers.** `updateMarker` moves shape markers but not image markers or marker labels. Image markers are drawn at raw map units until their image loads, and are scaled with the map. Connectors are straight lines in a flat `markers.connectors` list.
- **Annotations.** Use `showBelow: "0"` to draw above the map. A group keeps its first translation. Path annotations stroke with `fillColor` and ignore `borderColor`, and a path must write `Z M`, never `ZM`.
- **Colour ranges.** A value above the last colour range draws white, so ranges are clamped.
- **Old links.** `next.config.ts` redirects the former `/off-the-charts`, `/advanced` and `/chart-builder` URLs, the two renamed dashboards, and the former map demos (`/c/asia-map` and the like) to their map on `/maps`.

## Theme Editor accessibility

The Accessible tab offers ten palettes, each tuned for one condition. Every palette is checked in both light and dark mode for WCAG 1.4.11 non-text contrast (3:1 against the chart background) and for distinctness under that condition, simulated with the Machado 2009 matrices and measured as CIE76 ΔE of at least 12. The checks live in `src/lib/builder/a11y.ts` and run live in the Colours panel for any palette, including edited ones. The preview can simulate each condition with an SVG colour-matrix filter.

## Deployment

The Netlify site builds the `develop` branch with `pnpm build` on Netlify's Next.js runtime (`netlify.toml`), so pushing to `develop` deploys. Any host that runs Next.js 16 works. Charts show the FusionCharts trial watermark until a licensed build is configured.
