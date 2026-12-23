---
name: dashboard-design
description: Use when building or changing any live dashboard under /demos/dashboards, its layout, its KPIs, its controls or its charts and maps, so it follows the dashboard design contract.
---

# Dashboard design

Dashboards show off charts, so charts come first. The full rules are in `docs/dashboards/DESIGN.md`, the contract; read it before any dashboard change. `docs/dashboards/AUDIT.md` records each dashboard's elements, its primary view and what was cut.

## The rules that matter most

- **The primary chart's top sits at 520 px or less at 1440×900 and 1280×800.** `tests/dashboards.spec.ts` measures it by panel title (`PRIMARY_PANEL`). A new dashboard must pass from the start.
- **Order by importance:**
  1. primary chart or map;
  2. key KPIs;
  3. controls;
  4. secondary charts;
  5. tables and lists;
  6. status text.

  Cut the least important instead of shrinking everything.
- **One KPI row** of 4 to 6 tiles (`KpiGrid oneRow count={n}`). No second row, no KPI that repeats a chart, no mono metadata lines.
- **One status and controls bar** (`StatusBar` in `kit/status.tsx`): the headline in `title`, one short line in `detail`, the clock in `meta`. Controls run left to right: view pickers, then `TimeControl`, other controls, and `ScenarioButton` last. One filled brand button per bar.
- **Spacing:** use the contract's classes: `gap-4 sm:gap-5` between rows, and `Panel` is `p-4 sm:p-5`. Layout splits use `xl:`, because a dashboard is only about 616 px wide at a 1024 px window.
- **Controls:** use kit controls only, built on `.dash-control`, `Segmented` and the native select with its chevron. Don't add local classes that undo them. Borders and selected states have 3:1 contrast, focus rings show, and hit targets are at least 32 px on desktop and 40 px on touch. `CONTROL` in `kit/ui.tsx` is the class name to use.

## Charts and maps inside panels

- **No FusionCharts auto-scroll.** Box plots, columns and similar charts start scrolling once each plot is narrower than about 40 px. Set `numVisiblePlot` to the number of plots: categories × series when there are several series. For a Gantt, size `ganttWidthPercent` from the measured chart width so the longest task label fits.
- **Gantt headers:** give every header cell its own `bgColor`. Otherwise FusionCharts paints it light grey in dark mode.
- **Map hover is never grey.**
  - Spread `mapHover(mode)` from `src/lib/map-hover.ts` into the map's attributes.
  - Set no chart-level hover fill.
  - Give each area `...hoverFill(color, mode)`, with `rangeColor` for colour ranges.
  - An area painted a neutral colour, such as plain land, takes `...areaHover(color, mode, neutrals)` from `src/components/map-demos/hover.ts`. It keeps its own fill under the outline, because a lighter grey reads as "no data".

  The reference is `src/components/map-demos/AirTraffic.charts.ts`.
- **Both site themes:** nothing drawn for one theme only.

## Check

Follow the `verify-ui` skill:
- 1440, 1280, 1024, 768 and 390 px, in both themes;
- real clicks on every control, and real hovers on maps;
- no sideways page scroll and no console errors;
- `PORT=4321 pnpm exec playwright test tests/dashboards.spec.ts tests/accessibility.spec.ts --project=chromium --project=mobile`;
- the Markdown twin at `http://localhost:4321/demos/dashboards/<slug>.md`, for AI agents. It is written from the catalog entry in `src/lib/dashboards.ts` and the chart types in the dashboard's own files, so keep the entry's copy current.
