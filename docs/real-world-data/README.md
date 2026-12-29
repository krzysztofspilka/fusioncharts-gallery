# Real data in the Charts and Stock demos

Every demo in the Charts section shows real, positive data, confirmed in at least two independent sources. Each chart carries a title and a source line, the way Highcharts' demos read "Source: Wikipedia.org".

The Stock page follows the same rule wherever open data exists. All 10 Market & Economy demos draw real open data. The Stock & Trading demos draw real open prices where a source publishes them. A short list stays simulated, because no open source publishes what they need, such as trading volume or an order book. Those demos print "Simulated data: …" in place of a source line. The Bubble Map draws the United Nations' populations of the 82 cities above 5 million people, and the other map charts keep their simulated data. 18 dashboards replay real open data, and `dashboards.md` covers them.

Only open sources are used: data that is free to reuse, or plain facts. Never crypto-exchange data, whose terms forbid republishing it. Never the levels of an index provider, such as the S&P 500 or the VIX. Never a single company.

This folder holds the research, one Markdown file per group, and this file explains how the data reaches the charts. Read it before you move a group onto real data. Column & Bar is the worked example: read `src/lib/real-data/column-bar.ts` and the builders it feeds.

On 29 December 2026 the bar and column charts with three or four bars got more. [`more-bars.md`](more-bars.md) has those numbers and their sources, and wins over the older tables.

| Group | Research | Data module | State |
| --- | --- | --- | --- |
| Column & Bar | `column-bar.md` | `src/lib/real-data/column-bar.ts` | Done |
| Custom | `custom.md` | `src/lib/real-data/custom-*.ts`, one per builder family | Done |
| Line & Area, Combination | `line-combination.md` | `line-area.ts`, `line-area-creative.ts` for the creative family, `combination.ts` | Done |
| Scrollable, Pie & Donut, XY | `scroll-pie-xy.md` | `scroll.ts`, `pie-donut.ts` and `xy.ts`, with `pie-donut-creative.ts` and `xy-creative.ts` for the creative family | Done |
| Relationship, Gauges & KPI, Interactive | `relationship-gauges-interactive.md`, and the appendix of `custom.md` for Advanced Heat Map | `relationship.ts`, `gauges.ts`, `interactive.ts`, `gauges-creative.ts` for the clock and compass, `relationship-heatmaps.ts` for Advanced Heat Map | Done |
| Real-time, Time & Finance, Project | `realtime-time-project.md` | `realtime.ts`, `time-finance.ts` and `project.ts`, and a `-creative.ts` module for each group's creative demos. Two long series load from `public/data`, built by `scripts/real-data-files.sh` | Done |
| Market & Economy, on the Stock page | `market.md` | `market-breadth.ts` and `market-economy.ts`, loaded with the `market` family. `pnpm gen:market-data` writes their data blocks from the sources | Done |
| Stock & Trading, on the Stock page | `stock.md` | `stock.ts` for the captions and sources, and `markets-shared.ts` for the prices, which `pnpm gen:stock-data` writes. The demos in `SIMULATED` in `tests/unit/catalog-data.test.ts` stay simulated | Done |
| Bubble Map, on the Maps page | The sources are in `maps-shared.ts` | `maps.ts` | Done |
| Dashboards with real data | `dashboards.md` | Each dashboard's `X.real.ts` exports `SOURCES`, and a script in `scripts/` writes its data. `docs/data-refresh.md` lists the scripts | Done |

## The parts

| File | What it holds |
| --- | --- |
| `src/lib/real-data/types.ts` | The types: `Real`, `RealCopy`, `Copy`, `Source` and the shared data shapes |
| `src/lib/real-data/<group>.ts` | One group's datasets, keyed by slug |
| `src/lib/real-data/index.ts` | The registry of eager groups, and the helpers builders call |
| `src/lib/builders/*.ts` | The builders, which turn a dataset into a FusionCharts config, a data summary and a list of sources |
| `src/components/charts/ChartDemoPage.astro` | The demo page. It lists the sources under the chart |
| `tests/unit/catalog-data.test.ts` | Checks real demos ignore the seed and cite sources, and generated demos still change with it |
| `tests/unit/real-data.test.ts` | Checks every data module: captions, source names, URLs and series lengths. Each dataset's sources must sit on two different sites |
| `tests/unit/dashboard-sources.test.ts` | Checks every real-data dashboard names two sources or more, on two different sites |
| `tests/unit/map-examples.test.ts` | Checks a map example on real facts names sources on two different sites, and every other one says it is simulated |

## A dataset

Each group module exports one object keyed by slug. Every entry has the same parts:

```ts
import type { Real, RealData } from "@/lib/real-data/types";

export const COLUMN_BAR = {
  "column-chart": {
    copy: { caption: "Highest peak on every continent", source: ["USGS", "Explorersweb"], xAxis: "Continent", yAxis: "Height above sea level", suffix: " m" },
    data: {
      kind: "categorical",
      categories: ["Asia", "South America", …],
      series: [{ name: "Height", values: [8849, 6961, …] }],
      detail: { head: "Peak", values: ["Everest", "Aconcagua", …] },
    },
    note: "Oceania counts Puncak Jaya in New Guinea. Australia's highest peak, Kosciuszko, is 2,228 m.",
    sources: [
      { name: "USGS: Denali's new elevation", url: "https://www.usgs.gov/…" },
      { name: "Explorersweb: The Seven Summits", url: "https://explorersweb.com/…" },
    ],
  },
} satisfies Record<string, Real<RealData>>;
```

| Part | What it holds |
| --- | --- |
| `copy.caption` | The chart's title: what the data shows, in sentence case, 60 characters or fewer, no full stop |
| `copy.source` | One or two short publisher names. The chart prints "Source: USGS and Explorersweb". Never three: the page lists the rest |
| `copy.xAxis`, `copy.yAxis` | Axis names. Leave the unit out when `suffix` prints it on every tick |
| `copy.prefix`, `copy.suffix` | The unit around every value, such as `" m"`, `" °C"` or `"%"` |
| `copy.scale` | `true` shortens large values on the axis to K, M and B. Off by default, so "8,849 m" stays whole |
| `copy.range` | Fixed axis limits where the data has natural ones, such as `{ min: 0, max: 24, steps: 4 }` for hours of daylight |
| `copy.category` | The data summary's first column heading, where `xAxis` says something else |
| `data` | The values, in a shared shape or one of the builder's own, see below |
| `note` | Optional. One or two sentences a reader needs, such as how a value was measured. It shows above the sources |
| `sources` | Every page that confirms the data. A `name` such as "NASA: Planetary fact sheet", and its `url`. At least two |

Use `satisfies Record<string, Real<RealData>>` when every entry has a shared shape, so the compiler checks the data. A module with shapes of its own uses `satisfies Record<string, Real>` and types each shape next to the data.

### Shared shapes

Builders that serve many demos read one of the shapes in `types.ts`, told apart by `kind`:

| Kind | Shape | Read by |
| --- | --- | --- |
| `categorical` | `categories`, and `series` of `{ name, values }`, one value per category. A missing value is `null`. Optional: `detail` (a second label per category, for tooltips and the table), `target` (one reference line) and `widths` (column widths in percent) | Column, bar, line, area, pie, radar, marimekko and most combination builders |
| `stack-groups` | `categories`, and `groups` of `{ name, stacks }`, each stack a series. `colourBy` picks whether groups or stacks get their own hue, and `hues` gives palette positions | Stacked grouped column and bar |

A builder that draws one demo, such as a word cloud, a risk matrix or a drill-down, reads a shape of its own. Type it in the data module, with no `kind`, and read the entry by its literal slug: `CUSTOM_SHAPES["word-cloud"]`. Structure the builder used to hard-code, such as a grid's rows, a scatter's groups or a drill-down's child labels, moves into that shape. Add a shared shape to `types.ts` only when a second builder needs it.

### Where a module is registered

`src/lib/real-data/index.ts` merges, into `REAL`, the modules whose builders load with every demo page. Those builders look data up by slug, so two demos of one builder, such as the radar and the marimekko that both read `d.multi` today, each get their own entry.

A builder family that loads lazily, such as `creative`, `globe` or `heatmaps` (see `family` in the catalog), must not pull its data into every page. Give it its own module, named `<group>-<family>.ts`, such as `custom-globe.ts`, import it only from that family's builders, and leave it out of `REAL`. The gallery never loads builders, so no real data reaches its bundle.

## In a builder

The helpers live in `@/lib/real-data`:

| Helper | What it does |
| --- | --- |
| `needReal(slug, kind)` | The demo's dataset, typed by its kind. Throws when the demo has none, or has another kind |
| `realData(slug, kind)` | The same, but `undefined` for a demo without real data. Only for a builder that also serves demos still on generated data |
| `sample(copy, data)` | Wraps generated values in the real shape, so a builder with both kinds of demo keeps one code path |
| `copyAttrs(copy, units?)` | The copy as chart attributes: caption, the subtitle "Source: A and B", axis names, prefix, suffix, number scaling and the axis range. Pass `false` to leave the unit off, for charts that print shares |
| `unitText(copy)` | Formats a value as the table prints it, such as "8,849 m". `null` prints as "–" |
| `points(set, extra?)` | Data points of a single-series categorical dataset, with a tooltip naming the detail. `extra` adds a builder's own attributes, such as a colour |
| `categoricalTable(set, fmt?)` | The data summary of a categorical dataset, with units |
| `cited(set)` | `{ sources, note }` for the demo. The page reads them from the built demo, at build time |

A builder that draws only real data:

```ts
const channelBars: Builder = (ctx) => {
  const set = needReal(ctx.meta.slug, "categorical");
  return {
    config: {
      type: ctx.meta.type,
      dataSource: {
        chart: chart(ctx, { ...copyAttrs(set.copy), ...depth(ctx.meta.type) }),
        data: points(set),
      },
    },
    table: categoricalTable(set),
    ...cited(set),
  };
};
```

A builder that serves real demos and demos still on generated data, such as `regionSeries` in `cartesian.ts`:

```ts
const real = realData(meta.slug, "categorical");
const set = real ?? sample({ xAxis: "Quarter", yAxis: "Revenue", prefix: "$", scale: true }, { kind: "categorical", categories: d.multi.categories, series: … });
// … draw `set` …
table: real ? categoricalTable(real) : multiTable(…),
...cited(set),
```

A builder with a shape of its own reads its entry directly and still uses the copy helpers:

```ts
import { CUSTOM_SHAPES } from "@/lib/real-data/custom-shapes";

const wordCloud: Builder = (ctx) => {
  const set = CUSTOM_SHAPES["word-cloud"];
  return { config: { …, dataSource: { chart: chart(ctx, { ...blankAxes, ...copyAttrs(set.copy) }), … } }, table, alt, ...cited(set) };
};
```

### Drawings

Custom drawings are annotation shapes on a hidden scatter chart. `copyAttrs` works there too: the caption and source line sit above the drawing. The Custom group shows how:

- Leave `xAxis` and `yAxis` out of the copy.
- Leave `CAPTION_ROOM`, 56 units of the 740 by 460 drawing, free at the top. It is exported from `shapes-shared.ts` and `globe-shared.ts`. Move titles the drawing printed itself into the caption.
- Write annotation keys in lowercase, such as `fillcolor` and `tox`. The gallery tile reads only those.
- Rewrite the `alt` text for the real data.
- On a phone the caption wraps and takes about a fifth of the height. Check the drawing at 390 px wide.

### Code tab

The Code tab prints the real data. A builder with `code` steps prints the real arrays and works out the rest. The steps must produce exactly the config the chart draws, which `tests/unit/code-tab.test.ts` checks. The snippet stays valid JavaScript and strict TypeScript, with no comments: an arrow function's parameter needs a type the compiler can infer, so inline small helpers instead of declaring `(i) => …`.

## Seeds

Every page shows seed 0, and the Shuffle button is gone. Real data ignores the seed: a builder that draws real data never reads `ctx.d`, `nudge`, `vary` or `seeded`. Don't build a second real dataset to shuffle to. The Stock demos that stay simulated keep their generated data, and the tests build them with other seeds to prove it is generated.

## Tests

`tests/unit/catalog-data.test.ts` has three tests for this:

- **Real demos** render the same data for any seed. Each has "Source:" in its chart and in its JavaScript snippet, and at least two sources. Every Charts demo is checked, and every Stock demo outside `SIMULATED`, so a Market & Economy demo that cites nothing fails.
- **Simulated Stock demos** print "Simulated data:" in the chart, and cite nothing.
- **Generated demos** change with the seed. That covers the simulated Stock demos.

Two lists in that file say which demos are not on real data:

- `GENERATED` lists the Charts groups still on generated data. It is empty now: every Charts group is done. A group that ever moves back over demo by demo goes in it until its last demo lands.
- `SIMULATED` lists the Stock & Trading demos with no open source behind them. Remove a slug when its demo moves onto real data.

`tests/unit/real-data.test.ts` finds every module in `src/lib/real-data/` by itself and checks:

- each caption has 60 characters or fewer, and each source line one or two names;
- each dataset has at least two sources, with no URL twice;
- each series has one value per category, and widths add up to 100.

## Rules every chart follows

- **The data summary shows real values with units,** formatted by `unitText`. Every value in the chart appears in the table, unless there are hundreds. Then summarise them, as Advanced Heat Map does with three years of its 1,000 cells.
- **Thumbnails follow by themselves.** `src/lib/thumbs` draws each tile from the builder's seed 0 data. Look at the tile at `/demos/charts` after a change.
- **Charts stay colourful.** Never draw a whole chart in one colour. A single series gets the full palette, or colours that carry meaning: warm and cold for temperatures, medal colours for medals, one colour for a peak.
- **Axes fit the data.** Columns and bars start at zero. Drop limits that only fitted the sample data, such as a fixed 0 to 100. Keep number scaling off unless values reach millions.
- **Keep each chart's look.** Only the data and the words change, plus fixes the data needs.
- **Labels fit.** Long category names collide, so:
  - shorten them and keep the full text in `detail`, which the tooltip and the table show;
  - slant them when ten or more columns share an axis;
  - stagger them under narrow columns.
- **Small values stay readable.** Hide a value label that is wider than its column or segment, as the 100% stacked charts do below 5%. The tooltip still gives it.

### Copy

- Plain English, short sentences, sentence case.
- Never list three or more items in one sentence, in captions, notes, tooltips or page copy.
- No "·" separators.
- Captions of 60 characters or fewer, taglines of 40 or fewer.
- No companies or brands as subjects. A publisher can be a source.
- Positive or neutral topics.

### Copy to retire

These phrases describe generated data. Remove them as each group moves over:

- "Sample data" printed in a chart, and "sample" in alt text, axis names and tables.
- "Invented values", "invented country", "invented regions" and similar, in data tables and in page copy under `src/lib/catalog/content/`.
- Business words that no longer fit, such as "Revenue", "Channel", "Quarter", "leads" or a "$" prefix, in axis names, tooltips and the About text.
- Shuffle wording, such as "Shuffle shows them again". The button is gone.

Only the simulated Stock demos keep "invented" or "simulated" in their copy, because their data is still generated.

## Moving a group onto real data

1. Read `docs/real-world-data/<group>.md`. If a topic names a company or a brand, or its data may not be copied, choose another and note why in that file.
2. Create `src/lib/real-data/<group>.ts`, or one `<group>-<family>.ts` per lazy family. Copy the JSON blocks across. Give every source a short name and its URL.
3. Register an eager module in `REAL` in `src/lib/real-data/index.ts`. Import a lazy one from its family's builders only.
4. Change each builder. Read the data with `needReal`, `realData` or the module's own entry. Spread `copyAttrs(set.copy)` into the chart before the builder's own attributes. Build the table with `unitText`. Return `...cited(set)`. Remove every seed nudge from the demo. Fix the problems the research notes list, such as fixed axis limits.
5. Delete generated datasets in `src/lib/data.ts` that no demo reads any more. `pnpm knip` doesn't find unused object keys, so search for each name.
6. Update the copy that describes the old data:
   - the page copy in `src/lib/catalog/content/`. Search the whole folder for the slug, because a few demos keep their copy in another group's file, as the pictogram does in `gauges.ts`;
   - the `blurb` and `tags` in `src/lib/catalog/groups/<group>.ts`, where they name the old data rather than the chart type.
7. Remove the group's id from `GENERATED` in `tests/unit/catalog-data.test.ts` when the whole group is done.
8. Run the checks:

   ```bash
   pnpm typecheck && pnpm lint && pnpm knip && pnpm test:unit
   PORT=4321 pnpm exec playwright test tests/react-snippets.spec.ts --project=chromium
   PORT=4321 pnpm exec playwright test tests/demos.spec.ts --project=chromium --grep "<slug>|<slug> renders"
   ```

9. Open every changed demo on the dev server in light and dark. Check the console is clean, the caption fits, labels don't collide, the axes suit the data and the tile in the gallery reads well.
