# Highcharts toolbars: the full feature list, and where Lens stands

Compiled 2026-12-03 from the eleven Orbit screenshots the owner supplied and from Highcharts' own sources:

- Orbit's machine-readable reference, https://orbit.highcharts.com/llms.txt and https://orbit.highcharts.com/llms-full.txt (the complete option and tool reference Highsoft publishes for coding assistants)
- Highcharts blog: "Highcharts Orbit: One toolbar. A complete analytical workflow.", "Introducing Highcharts Orbit", "Getting started with Highcharts Orbit", "Highcharts Orbit Admin"
- Highcharts docs: Export module, Stock Tools, Dashboards edit mode
- Highcharts source on GitHub: `ExportingDefaults.ts`, `ExportDataDefaults.ts`, `StockToolsDefaults.ts`

"Screenshot" marks what was seen in the owner's screenshots. Everything else is from the documentation.

---

## 1. Highcharts Orbit: the chart toolbar

### Layout and behaviour
- One strip above the chart: **View ▾ · Analyze ▾ · Annotate ▾ · Transform ▾ · Layers (count badge) · Share · Export** (screenshot). The docs add an **AI ▾** menu (Insights, Narrator, AI Assistant); it was not visible in the screenshots, which matches AI being switched off on that deployment.
- Menus are two levels deep. Every item has an icon, a name and a one-line description ("Trend Line: Fit a line to existing data"), and submenus open as flyouts (screenshot).
- Count badges sit on menu items (Anomaly Detection **73**) and on the strip (Layers **2**) (screenshot).
- When a tool panel opens, the strip collapses to icons only. The panel docks on the **left**, the chart re-renders narrower on the right, and a back arrow on the far right returns (screenshot).
- Each panel has a title, a **pop-out** icon (it detaches into a movable, resizable window and docks back on close) and a **"How does this work?"** explainer at the bottom (screenshot).
- Keyboard and screen-reader support comes through the Highcharts accessibility module.

### View
| Item | What it does |
|---|---|
| Chart | The chart alone. |
| Data Grid | The chart's data as an interactive table (needs Highcharts Grid). |
| Fullscreen | Expand to fill the screen. |
| Representations ▸ Summary | Statistics table per series: min, max, mean, median, std dev, range, total, point count, headline % change, trend direction. |
| Representations ▸ Distribution | Histogram of the values. |
| Representations ▸ KPIs | The series as KPI tiles; on a grid, total plus latest value per numeric column. |
| Contribution view | Ranked Pareto share of total, with running cumulative %. |
| Alt. Visualization | AI suggests alternative chart types, each with a note on what it would reveal. |
| Present | Builds a slide deck from the chart: KPIs, key takeaways, anomaly flags, correlations (launch post). |

### Analyze
| Group ▸ Item | What it does |
|---|---|
| Relationships ▸ Correlations | Pearson coefficient for every pair of visible series, labelled by strength and sign. Needs 2+ series. |
| Relationships ▸ Contribution | Share of total (Pareto). |
| Trends ▸ Trend Line | Least-squares line per series, showing R² and the change over the range. It is temporary until kept. |
| Trends ▸ Forecast | Linear regression when R² > 0.3, otherwise a moving average. It draws a widening confidence band and shows a fit score per series. It is temporary. |
| Trends ▸ Indicators | Highcharts Stock technical indicators: SMA, EMA, Bollinger Bands, RSI, MACD, Pivot Points, Linear Regression and more. |
| Quality ▸ Anomaly Detection | Flags points by z-score, IQR and rate of change, with a count badge. The panel lists each one as a "Drop" or "Spike" chip with "12.2× the average change" (screenshot). |
| Quality ▸ Control Limits | ±2σ warning and ±3σ action bands; points beyond 3σ are flagged as violations. |
| Summary Stats | See View ▸ Summary. |
| Plugin items | Deployments can register more tools, e.g. "Stock comparison analysis". |

### Annotate
- **Draw**: shapes, lines and callouts on the chart. On maps they are anchored to lon/lat and follow pan and zoom.

### Transform
- **Filter & Focus**: out-of-range values Dim | Hide; an x-axis range slider; per series, a visibility toggle, a value-range slider and a focus button; Reset all (screenshot).
- **Derived Series**: new series computed from existing ones: % change, rolling average, cumulative total, total, ratio.

### Layers (history)
- Lists every addition (trend line, anomaly markers, forecast band, filters). Each row has a checkbox and its source tool, and there is "Reset all layers" (screenshot). It works as undo and is always present.

### AI (optional; sends the chart's data to the Orbit backend)
- **Insights**: a summary plus "directions worth exploring".
- **Narrator**: copy-ready summaries in several tones, from an executive brief to a Slack-style recap.
- **AI Assistant**: chat with the chart. It answers questions and can modify the chart by prompt, and replies in the interface language.
- Page context can come from `llmContext.htmlNodes`, `llmContext.text`, or `data-orbit-context` on any element. Each AI tool switches on or off independently.

### Share and Export
- **Share**: a link that reapplies every change. It carries the intent of each change, never the data; names travel as keyed hashes with the key in the `#` fragment. An organization admin can switch sharing off.
- **Export**: PNG, JPEG, SVG, PDF, print, and data.

### Configuration (per chart, the `orbit` object)
| Option | Meaning |
|---|---|
| `enabled` | Opt the chart in. |
| `id` | Stable content id. |
| `tools` | Allow-list of 22 tool ids: summary, correlations, distribution, kpi, contribution, anomaly, control-limits, forecast, trendline, indicators, insights, narrate, ai, filter, derived, altviz, fullscreen, history, share, grid, export, annotate (plugins add more). |
| `initialTool` | Open a tool on load. |
| `menuVisibility` | `always` / `auto` (on hover or keyboard focus) / `compact` (a small sparkle button until clicked). |
| `allowToolPopout` | Detachable panels. |
| `allowPinning` | Pin to the page's Pinned panel. |
| `toolbarTarget` | Render the toolbar inside a host element, such as the app header. |
| `toolPaneTarget` | Render panels inside a host element, such as an inspector column. |
| `llmContext` | Extra context for the AI tools. |
| `relationships` | Declared links for Page Mode. |

Global: `Highcharts.orbit.configure({ applyToAll, tools, llmContext, lang: { locale, strings } })`, `attachToChart`/`attachToGrid` → `handle.destroy()`, `getToolIds()`, `context.getAll()`.

Languages: en, nb, de, fr and zh-Hans. Orbit follows `<html lang>` live, and every string can be overridden.

Content kinds:
- **Charts:** line, spline, area, stacked and percent column, bar, pie, scatter, polar, candlestick, OHLC.
- **Maps:** a subset of tools.
- **Highcharts Grid:** stats tools plus AI.

### Page Mode (`Highcharts.orbitPage()`)
- Modes: `augment` keeps the page; `rebuild` swaps in Orbit's own dashboard grid, with a layout template.
- Page toolbar tools: page-relationships, page-layout, page-share, page-data, page-pinned, page-filter, page-compare, page-context. The Dashboard AI plugin adds dashboard-insights and dashboard-chat.
- **Click-to-filter** across charts, grids and maps. **Compare** puts two values side by side.
- Relationships are auto-detected from identical category strings or a datetime axis within a tolerance, or declared as links. A runtime API inspects and edits them. URL state is supported.

### Orbit Admin (portal)
- **Installations:** each gets its own embed URL, allowed sites, an on/off switch, usage limits, rate limits and credits.
- **Tools Access:** per installation, separately for AI, analysis and supporting tools.
- **Branding templates:** colours, typography, axes, legends, backgrounds and tooltips, edited visually or as JSON, and applied before render.
- **Organization:** a usage dashboard, a team with roles, key rotation, and an organization-wide switch to turn sharing off.

---

## 2. Highcharts core: the exporting context menu

- **Button:** a hamburger at the top right.
  - Symbols: `menu`, `menuball`, `circle`, `square`, `diamond`, `triangle`, or an image URL.
  - `navigation.buttonOptions`: `align`, `verticalAlign`, `x`, `y`, `width`, `height`, `buttonSpacing`, `symbolSize/X/Y`, `symbolFill/Stroke/StrokeWidth`, `theme` (fill, stroke, padding, hover and select states), `text`, `titleKey`, `className`, `menuClassName`, `enabled`, `onclick`.
- **Default menu:** View in full screen · Print chart · — · Download PNG · Download JPEG · Download SVG. Download PDF is defined and can be added.
- **export-data module adds:** Download CSV · Download XLS · View data table / Hide data table.
- **Customisation:**
  - `exporting.buttons` can hold any number of buttons, each with its own menu.
  - The order of `menuItems` is the order on screen, with `separator` entries between groups.
  - `menuItemDefinitions` renames, overrides or adds items, each with its own `onclick`.
- **Styling:** `navigation.menuStyle`, `menuItemStyle`, `menuItemHoverStyle`; CSS classes in styled mode.
- **Output options:**
  - `filename`, `type`, `scale` (2×), `sourceWidth/Height`, `chartOptions` (a separate look for the exported image), `allowHTML`, `local` (client-side, the default since v12.3), `pdfFont`, `printMaxWidth`, `showExportInProgress`, `fallbackToExportServer`, web fonts.
- **Data options:**
  - `csv` (`dateFormat`, `decimalPoint`, `itemDelimiter`, `lineDelimiter`, `columnHeaderFormatter`, annotations join), `showTable`, `tableCaption`, `useMultiLevelHeaders`, `useRowspanHeaders`, `allowTableSorting`.
  - `includeInDataExport` per series, and the `chart.events.exportData` hook.
- **API:** `exportChart()`, `print()`, `getSVG()`, `getCSV()`, `downloadCSV()`, `downloadXLS()`, `getTable()`, `toggleDataTable()`, `fullscreen.toggle()`.
- **Language and accessibility:** every label is in `lang`, and the menu is in the keyboard-navigation order.

## 3. Highcharts Stock Tools (GUI)

- A **vertical toolbar to the left** of the chart. It can be collapsed and shows scroll arrows when it does not fit. A submenu button remembers the last item chosen.
- **Default order:**
  - indicators
  - | simpleShapes · lines · crookedLines · measure · advanced · toggleAnnotations
  - | verticalLabels · flags
  - | zoomChange · fullScreen · typeChange
  - | currentPriceIndicator · saveChart
- **Submenus:**
  - simpleShapes: label, circle, ellipse, rectangle
  - lines: segment, arrow segment, ray, arrow ray, line, arrow line, horizontal line, vertical line
  - crookedLines: Elliott 3, Elliott 5, crooked 3, crooked 5
  - measure: XY, X, Y
  - advanced: Fibonacci, Fibonacci time zones, pitchfork, parallel channel, time cycles
  - verticalLabels: counter, label, arrow
  - flags: circle, diamond, square, simple pin
  - zoomChange: X, Y, XY
  - typeChange: OHLC, line, candlestick, hollow candlestick, HLC, Heikin Ashi
- **Popups:**
  - **Indicators:** a searchable list of about 50 overlays and oscillators, with a parameter form; add, edit, remove.
  - **Annotations:** edit the style fields; edit, remove.
- **saveChart:** keeps annotations and indicators in localStorage.
- **Configuration:**
  - `stockTools.gui.enabled`, `buttons` (order and inclusion), `definitions` (per button: its symbol and the order of its items), `className`, `toolbarClassName`, `iconsURL`, `visible`.
  - `navigation.bindings` binds **any HTML element** to any action, for a fully custom UI.
  - Events: `selectButton`, `deselectButton`, `showPopup`, `closePopup`, `init`, `start`, `steps`, `end`.
  - Strings: `lang.stockTools.gui`.
- **Range selector:**
  - Preset buttons (1m, 3m, 6m, YTD, 1y, All), each with a configurable type, count, text and data grouping.
  - Date inputs.
  - `dropdown`: responsive, always or never.
  - Button position and theme, and floating.
- Navigator and scrollbar.

## 4. Highcharts Dashboards: edit mode

- A burger context menu with an **Edit mode** toggle and custom items (toggle or button, each with a click event).
- **Add component:** a sidebar of component types (HTML, Highcharts, Grid, KPI, custom), dragged into place onto a drop marker. The list order can be configured.
- **Hover toolbars** on each cell and row: drag to move, settings (gear), delete. Cells have resize handles.
- **Settings sidebar** per component:
  - Built-in settings: connector, title, caption and chart options.
  - `editableOptions` sets which fields appear: input, textarea, toggle, select or nested. Changes are accepted or discarded.
- **Events:** `componentChanged`, `componentChangesDiscarded`, `layoutChanged` (newLayout, newComponent, rowDestroyed, cellDestroyed, cellDragEnd, rowDragEnd).
- **Data connectors:** CSV, JSON, Google Sheets, HTML table.

## 5. Other built-in chart controls in Highcharts core

- Zoom: `zooming.type` x/y/xy, mouse wheel, pinch, panning with a pan key, and the reset-zoom button (position, theme).
- Drilldown breadcrumbs.
- Legend click to toggle series, with legend paging.
- Accessibility module:
  - keyboard order across series, zoom, range selector, navigator, legend and chart menu;
  - a screen-reader section;
  - **sonification** (play the chart as sound).
- Data module: inline CSV, `csvURL`, Google Sheets, HTML `table`, `rows` / `columns`, `rowsURL` / `columnsURL`, and polling with `enablePolling` and `dataRefreshRate`.

---

## 6. Lens against this list

"Has" means built and tested. "Partial" means a narrower version exists. "By design" means Lens deliberately does it differently, and the row says how.

| Capability | Highcharts / Orbit | Lens today |
|---|---|---|
| Toolbar on every chart | Orbit strip; Stock Tools vertical bar | Has: Lens · Check · Ask · Chart/Table/Figures · Evidence · Export · Review · More |
| Position | Above the chart; external target; Stock Tools on the left | Partial: above only |
| Visibility | always / hover / compact | Has: `ui.entry` toolbar / hover / button / api |
| Which items show | `tools` allow-list | Partial: `tools` covers the four checks, not toolbar items |
| Order, separators, groups | `menuItems` order, `stockTools.gui.buttons` order | Missing |
| Custom buttons and items | `menuItemDefinitions`, `exporting.buttons`, `navigation.bindings` | Missing |
| Appearance | button theme, menu styles, CSS classes, symbols | Partial: design tokens, light/dark, density by width |
| Presets ("sets") | Admin tool-access per installation | Missing |
| Strings / languages | `lang`, five Orbit languages | Missing (number and date locale only) |
| Initial tool | `initialTool` | Missing |
| Panel placement | Docked beside the chart, pop-out, `toolPaneTarget` | Partial: drawer, modal, workspace |
| Data table | Data Grid, View data table | Has: sortable source values |
| KPI tiles | KPIs | Has: Figures (up to four verified key figures) |
| Summary statistics | min, max, mean, median, std dev | Partial: count, range, total. Averages are declined by design. |
| Distribution | Histogram | Missing |
| Contribution | Pareto share | Has, stronger: change reconciled to net, by group |
| Ranking, change | (implicit) | Has: exact, with ties and ranking by change |
| Correlations | Pearson | Missing |
| Trend line, forecast, indicators | Yes | By design: forecasts are declined. Could come back as clearly labelled estimates, kept apart from verified figures. |
| Anomalies, control limits | Yes | Missing |
| Filter & Focus | Series toggle, ranges, dim/hide | Partial: "Change selection" (slices, dates) |
| Derived series | % change, rolling, cumulative, ratio | Missing |
| Layers / undo | Yes | Missing |
| Draw / annotate | Orbit Draw; Stock Tools' full drawing set | Missing |
| AI chat | Assistant (backend) | Missing. Ask is a deterministic parser. |
| AI summaries | Insights, Narrator | Partial: Copy brief (deterministic) |
| Share link | Yes | Missing |
| Image export, print | PNG, JPEG, SVG, PDF, print | Missing (brief, CSV and field mapping only) |
| Fullscreen | Yes | Missing |
| Cross-chart filter, compare | Page Mode | Partial: workspace review of up to three sources, with coverage notes; no cross-filter |
| Inputs | Chart, Grid, map; CSV/URL/Sheets/HTML via the data module | Partial: FusionCharts chart, HTML table, rows array |
| Exactness and provenance | — | **Lens only:** exact decimal arithmetic, the source values and working behind every sentence, answers that expire when data changes |
| Declarations | — | **Lens only:** additive, balance, complete periods, partitions, versions (Budget/Actual) |
| Says what it cannot establish | — | **Lens only:** refusals with reasons, no substituted questions |
| Data residency | AI tools send data to Highsoft | **Lens only:** nothing leaves the page. With AI on, data goes only to the host's own endpoint. |

## 7. The configuration Lens needs to match it

This is what the next build implements, in the house style of Orbit's `orbit` object and Highcharts' `exporting` / `stockTools.gui`.

- **`ui.toolbar.preset`:** named sets, for example `full`, `analyst`, `viewer`, `compact`, `minimal`.
- **`ui.toolbar.items`:** order, inclusion, separators and groups, plus custom items with their own handler.
- **`ui.toolbar.hide`:** take items out of a preset without restating it.
- **`ui.toolbar.position`:** top, bottom, left or right of the subject, or `target` (a host element, such as the app header).
- **`ui.toolbar.visibility`:** always, hover or compact.
- **`ui.toolbar.labels`:** auto, icons, text or both.
- **`ui.toolbar.density`** and **`ui.toolbar.appearance`:** variant and tokens, exposed as CSS custom properties and `::part`s.
- **`ui.toolbar.initial`:** the tool that opens on load.
- **`ui.lang`:** string overrides for every label.
- **`ui.chat`:** the AI chat docked **beside the chart** (left or right, width, open on load) or in a host `target`.
- **Data inputs** beyond charts, tables and rows: columnar JSON, SQL-style `{ columns, rows }`, CSV/TSV, JSON/NDJSON, files (CSV, JSON, XLSX), URLs and host endpoints with refresh.
