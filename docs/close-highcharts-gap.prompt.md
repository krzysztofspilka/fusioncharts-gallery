# Task: Close the Highcharts gap in the FusionCharts demo catalog

You are working in the FusionCharts demo catalog (a Next.js + react-fusioncharts app) that ships
43 live chart demos. Add **every demo listed below** to narrow the gap against the Highcharts
gallery. Each one is confirmed **easy and possible in FusionCharts**. If a chart type is not in
this list, do not build it.

## Where things live (read first)
- `src/lib/catalog.ts` — single source of truth. Each demo is a `ChartMeta` created with the
  `live({...})` helper inside a `ChartGroup` in `GROUPS`: `slug`, `title`, `type` (FusionCharts
  render alias, e.g. `column2d`), `packs`, `shape`, `blurb`, `description`, `tags`, `useCases`.
  Routes, tiles, sidebar, prev/next and SEO all derive from here.
- `src/lib/chart-build.ts` — `buildChart(slug, mode, seed)` switches on the FusionCharts `type`
  and returns `{ type, dataSource }`, themed via `merge(skin, {...})`. Sample data lives in `BASE`
  keyed by shape (single / multi / combo / xy / bubble / matrix / flow / hierarchy / gauge), with
  fixed datasets (e.g. `OHLC`, `WATERFALL`) for special cases. A parallel `dataSummary(slug, seed)`
  returns the accessible table.
- `src/lib/fusion.ts` — `PACK_LOADERS` maps each `Pack` to a FusionCharts module import.
- `tests/catalog.spec.ts` — a coverage loop renders each demo and asserts a FusionCharts `<svg>`.

## How to add one demo
1. Add a `live({...})` entry to the best-fitting `ChartGroup` in `catalog.ts`, in the same voice
   as existing entries.
2. Add `case "<type>":` to `buildChart` (reuse a `BASE` shape where possible; add a fixed dataset
   only if the shape differs). Theme with `merge(skin, {...})`; attributes are string-valued, use
   `str()` for numbers.
3. Add a matching `case` to `dataSummary`.
4. If the demo needs a pack not already in `PACK_LOADERS`, add the loader there and the `Pack`
   union member in `catalog.ts`.
5. Add the slug to the coverage loop in `tests/catalog.spec.ts`.
6. Verify a FusionCharts `<svg>` renders with no console errors in BOTH light and dark themes.

No new dependencies. Deterministic data. Match the existing code style.

## Build these — all easy and possible in FusionCharts

### A. Render code already exists — just add a catalog entry (trivial)
`buildChart` and `dataSummary` already handle these aliases; they only lack a `live({...})` entry:
- **3D Bar** — `bar3d` (`charts`)
- **3D Donut** — `doughnut3d` (`charts`)
- **Zoom Scatter** — `zoomscatter` (`zoomline`)

### B. New chart types, reuse existing data shapes
- **Dual axis (line + column)** — `mscombidy2d` (`charts`); reuse `combo`, line on the secondary
  axis with `parentYAxis: "S"`.
- **Stacked + grouped column** — `msstackedcolumn2d` (`charts`); reuse `multi` as two stacked
  datasets side by side.
- **Logarithmic line** — `logmsline` (`powercharts`); dataset spanning several orders of magnitude.
- **Error bar** — `errorbar2d` (`powercharts`); a small fixed dataset of value + error.

### C. Widgets FusionCharts ships
- **Bullet graph** — `hbullet` (`widgets`); reuse the `gauge` value with qualitative bands + target.
- **Sparklines** — `sparkline` / `sparkcolumn` / `sparkwinloss` (`widgets`); short fixed series.

### D. Feature-showcase variants (reuse an existing type, no new pack)
- **Column with negative values** — `column2d` with a dataset containing negatives.
- **Population pyramid (negative stack)** — `stackedbar2d` with one side negative.
- **Line with data labels** — `msline` + `showValues: "1"`.
- **Column with rotated labels** — `column2d` + `rotateValues` / `slantLabels`.
- **Trend zones / plot bands** — a cartesian type + `trendlines` / `vTrendlines`.
- **Pie styling** — `pie2d` / `doughnut2d` with gradient fill, monochrome palette, or a legend.

## Verify
- `npm run dev`, open each new `/c/<slug>` route, confirm a clean render in light and dark themes.
- `npx playwright test tests/catalog.spec.ts` — the coverage loop passes for every new slug.
