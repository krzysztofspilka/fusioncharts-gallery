---
name: gallery-tiles
description: Use when a gallery tile looks wrong, after changing any chart demo's data, colours or chart type, or when adding a demo. Each tile in the Charts and Stock galleries must look like a small version of its live chart.
---

# Gallery tiles that match their charts

Every tile on `/demos/charts` and `/demos/stock` is a 160×90 SVG drawn at build time from the demo's own config. It is served at `/thumbs/<light|dark>/<slug>.svg`. A tile that misleads, with the wrong shape, colours, axis or series, is a bug, even when the chart itself is right.

## How tiles are drawn

- `src/lib/thumbs/index.ts` builds each demo with seed 0, once per mode: the light tile from the light config, the dark tile from the dark config.
- It picks a drawer by slug first (`BY_SLUG`, for special cases like Renko or point-and-figure), then by FusionCharts type (`BY_TYPE`). Anything unlisted falls back to `cartesian`.
- Custom drawings, annotation shapes on a hidden chart, go to `drawing`.
- **The drawers:**
  - `cartesian.ts`: columns, bars, lines, areas, combinations, scroll, multi-axis, marimekko;
  - `time.ts`: candlesticks, FusionTime, waterfall, Gantt, kagi;
  - `widgets.ts`: gauges, bullets, LEDs, sparks;
  - `radial.ts`: pies, funnels, rings, radar, chord, radial bar;
  - `relation.ts`: heat maps, treemaps, Sankey, drag-node;
  - `xy.ts`: scatter, bubble, box and error;
  - `drawing.ts`: drawings.
- **Shared helpers:**
  - `read.ts`: `attr` reads attributes case-insensitively; `isHidden` and `inLegend` skip helper series with alpha 0 or `visible` 0;
  - `frame.ts`: `unitOf` and `fmt` handle prefixes, suffixes and number scaling; it also draws axes and legends;
  - `svg.ts`: the palette, monotone `smooth`, and `luminance`.
- Read the chart's own attributes: colours, `yAxisMinValue`/`yAxisMaxValue`, `numDivLines`, `formatNumberScale`, `decimals`, `showValues` and `logarithmic`. Never special-case a slug when an attribute can tell you.
- Text is tiny on purpose and tiles have no captions. A tile may be simpler than its chart, but never different in meaning.

## Workflow

1. **Save the "before" tiles** in both themes from the running dev server, into a scratch folder outside the repo:
   `curl -s http://localhost:4321/thumbs/light/<slug>.svg -o <scratch>/before-light-<slug>.svg`, and the same for dark.
2. **Compare each tile with its live chart** at `/demos/charts/<slug>`: shape, series count and order, colours, stacking, axis range and scale, labels and gaps.
3. **Fix the drawer** generically, then re-run every tile that drawer serves. Shared helper changes affect all 273 tiles.
4. **Make a contact sheet** with one row per changed tile: live chart screenshot, before tile, after tile. Light first, dark where colours changed. Render the SVGs with Playwright and look at the sheet yourself.
5. **Run the checks:**
   - `pnpm test:unit`, including `tests/unit/thumb*.test.ts`. Add a test when you fix a class of bug.
   - Every tile still returns 200 in both themes.
