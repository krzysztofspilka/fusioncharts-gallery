# Dashboard design contract

The rules every live dashboard under `/demos/dashboards/<slug>` follows. A dashboard shows charts, so the first chart
belongs near the top of the screen. Per-dashboard notes, with what to move and what to cut, are in
[AUDIT.md](./AUDIT.md).

## The target

**The primary chart's top edge sits at most 620 px below the top of the page**, at 1440×900 and at 1280×800, with the
section sidebar open and a mouse. That leaves 280 px of it on screen at 1440×900 and 180 px at 1280×800, almost half
of a typical 400 px chart. The limit was 560 px before the row of demo sections came under the site bar.

The shared page header already ends at 254 px, so a dashboard has about 345 px of its own above the primary chart.
The usual stack fits:

| Block | Height | Running total |
| --- | --- | --- |
| Site bar and page header (shared, done) | 254 px | 254 px |
| Status bar (`StatusBar`) and gap | 77 + 19 px | 350 px |
| One KPI row (`KpiGrid oneRow`) and gap | 140 + 19 px | 509 px |
| Primary panel padding and header | 80 px | **about 589 px** |

`tests/dashboards.spec.ts` measures this. Remove your dashboard's slug from `LAYOUT_PENDING` there once it passes.

## Each dashboard's job

One line per dashboard: who it is for, and the view that answers their question. The spec measures the primary view by
its panel title, so keep that title, or update `PRIMARY_PANEL` in `tests/dashboards.spec.ts` when you rename it.

| Dashboard | Designed for | Primary view, by panel title |
| --- | --- | --- |
| trading-desk | Macro trader | Price chart, with the watchlist beside it |
| retirement-odds | Financial planner | Portfolio over time, with the plan inputs beside it |
| revenue-drilldown | Finance lead | Revenue against budget and forecast |
| hedge-fund | Portfolio manager | NAV vs benchmark |
| payments-fraud | Payments and fraud lead | Transactions and approval rate, with Actions beside it |
| ops-center | On-call engineer | Service map, with the runbook beside it |
| earthquake-watch | Emergency planner | Epicentre map, with the scenario builder beside it |
| mars-mission | Flight director | Crew vitals |
| nuclear-plant | Reactor operator | Plant state polygon, between the safety functions and the alarms |
| warehouse-flow | Shift manager | Goods flow |
| election-night | Newsroom data desk | Electoral map, under the race to 270 bar |
| match-day | Match analyst | Live player ratings, the pitch |
| rank-race | Political data desk | Bar chart race |
| chart-art | Designer | The artwork canvas, measured as the topmost chart |
| gpu-cluster | Cluster SRE | Data hall floor |
| security-ops | SOC analyst and CISO | ATT&CK techniques |
| f1-pit-wall | Race strategist | Race trace |
| social-monitoring | Brand and comms lead | Mention stream |
| airline-occ | OCC duty director | Aircraft rotations |
| grid-control | Grid control engineer | Network single-line diagram, with system frequency beside it |
| hospital-capacity | Capacity command lead | Bed census by unit, with unit beds beside it |
| ecommerce-ops | E-commerce director | Sales per minute by brand |
| taxi-fleet | Fleet operations manager | New York supply and demand, the hexagon map |
| offshore-wind | Wind farm control room operator | Farm layout |
| engineering-productivity | VP Engineering | DORA trends |
| ski-resort | Lift operations manager | Resort lift map, with the lift card beside it |
| container-terminal | Terminal control room | Berth plan |
| metro-control | Line controller | Line diagram |
| autonomous-mine | Remote operations supervisor | Pit map |
| semiconductor-fab | Fab yield engineer | SPC charts, with the wafer map beside it |
| crypto-trading | Individual trader | Bitcoin price, with the buy and sell ticket beside it |
| pharma-pipeline | Head of R&D | Approvals by year, with the deciding results beside it |
| ev-factory | Plant manager | Where the line loses cars, a map of every station and buffer |

## Priority

Rank every element on the screen in this order, most important first. Cut from the bottom of the list.

1. The primary chart or map.
2. Key KPIs, in one row.
3. Controls that change what the charts show.
4. Secondary charts.
5. Tables and lists.
6. Status text and metadata.

Top to bottom, the screen reads in the same order, with two exceptions. The controls sit in the status bar at the very
top, and the KPI row comes before the primary row. One footnote line closes the dashboard.

## Simple and readable

Less on screen, in bigger type.

- **One idea per panel.** A panel answers one question. A second chart or a second story becomes its own panel, or goes.
- **At most one subtitle line.** Say what the chart shows. For made-up data, use `<Panel simulated>` and its small
  Simulated tag, never a sentence.
- **Legends of one line,** or labels on the lines and bars themselves.
- **At most four KPI tiles.**
- **One row of controls,** labelled with verbs, such as "Play storm" or "Show alerts".
- **One provenance footnote line** at the bottom of the dashboard, with the data's source and what is simulated.
- **Type minimums.**

  | Text | Size |
  | --- | --- |
  | Body and table text | 14 px, `text-sm` |
  | Secondary text: subtitles, notes, KPI labels, alert details | 13 px, `text-[13px]` |
  | Tiny axis-like labels, the absolute minimum | 12 px, `text-xs` |
  | Panel titles | 15 px semibold, built into `Panel` |
  | KPI values | 28 to 30 px, built into `KpiTile` and `Kpi` |
  | Controls: `CONTROL`, `Segmented` | 14 px, built in |
  | Status bar title | 16 px, built into `StatusBar` |
  | Chart text | 13 px: spread `DASH_CHART_TEXT` into every chart's options |

  No all-caps or letter-spaced labels, no mono for labels, no gradients, and no pulsing dots unless something needs
  action now. Text keeps 4.5:1 contrast in both themes: use `text-ink` and `text-muted` for text, never `text-dim`.

## Room to breathe

Space does the work of lines and boxes, so keep it.

- **Between panels:** `gap-4 sm:gap-6`. Between KPI tiles: `gap-5`.
- **Inside a panel:** the padding built into `Panel`, `KpiTile` and `StatusBar`. Don't tighten it to fit more in.
- **Between the dashboard and the text around it:** the page sets it. A dashboard adds no margin of its own.
- **When it doesn't fit, take something out.** Smaller gaps and smaller type are never the answer.

## What to remove

- **A second row of KPI tiles.** Keep at most four tiles. Drop the ones the charts below don't explain first.
- **KPIs that restate a chart.** If a panel's header value or the chart right below shows the same number, the tile goes.
  For example a Frequency tile above a frequency chart, or an Active alarms tile above an alarm list.
- **Duplicate KPIs.** Two tiles for the same measure, such as flights operated and departures, become one.
- **Decorative status lines.** Uppercase mono lines that name the fictional site or the tick rate move to the one
  footnote at the bottom of the dashboard, or go.
- **Second status paragraphs.** The status bar holds one headline and one short detail line. Feed health and "streaming"
  notes go.
- **Hint sentences.** Keep at most one short hint per panel, such as "Click a row to see its beds", in the panel's
  `aside`. The About section explains the rest.
- **Panels the main question doesn't need**, when they sit above the primary row. Move them down, or remove
  them if they repeat another panel.
- **Ticker strips and banners above the status bar.** A market tape or a prompt moves below the KPI row, or into the
  status bar's detail line.

Never remove the element the catalog entry in `src/lib/dashboards.ts` names first under `elements`. If you remove
something the About text or "The charts behind it" mentions, tell the coordinator, since that copy lives in the catalog.

## Kit components

Every rule maps to a component in `src/components/dashboards/kit`. Use these rather than local look-alikes.

| Need | Component | Notes |
| --- | --- | --- |
| Status and controls bar | `StatusBar` | Icon and headline with one detail line. Controls go in as children, a clock in `meta` |
| KPI row | `KpiGrid` with `oneRow` and `count` 4, 5 or 6 | One row from about 800 px of dashboard width, measured on the grid itself |
| KPI tile | `KpiTile` | Its `spark` is a FusionCharts `sparkline`, shown from `sm`. Keep notes to a few words |
| KPI strip in one card | `KpiStrip` with `count`, and `Kpi` | Same one-row behaviour. Drop any hand-written `nth-child` border classes |
| Panel | `Panel` | Title and one subtitle line. `simulated`, a header value and an `aside` are optional |
| Button or native select | `CONTROL` | One class for both. A select gets the chevron and right padding |
| Two to six short options | `Segmented` | Longer lists become a select |
| Time range | `TimeControl` | Live and replay ranges |
| The one primary action | `ScenarioButton` | Filled with the brand colour. Only one filled button per bar |
| Play and pause | `PlayPause` | Secondary style |
| Map transport | `TransportBar` | Map examples only |
| Alerts | `AlertRail` | Newest first |

## Status and controls bar

- Use `StatusBar`. One headline of at most about 40 characters and one detail line of at most about 60.
- Put a clock or simulated time in `meta`, not in a separate line.
- Order the controls as people use them, left to right:
  1. View pickers.
  2. `TimeControl`.
  3. Other buttons and selects.
  4. `ScenarioButton`, always last.
- At most two `Segmented` groups and one select in the bar. Panel-level choices live in that panel's `aside`.
- No mono uppercase line, no third line, no inline paragraphs. The bar is about 70 px tall on a wide screen.
- Replay bars and surge prompts that appear on demand sit right below the status bar, and only while active.

## KPI row

- One row of at most four tiles: `<KpiGrid count={4} oneRow>`. A short summary strip of 3 is fine.
- Order tiles by importance, left to right. The first tile is the number the audience checks first.
- A tile shows a value with its unit and delta. Its note is a few words, never a sentence.
- Use a tile's `status` for Watch and Critical states. Colour never carries the state alone: the kit adds the icon and
  the word.
- On phones the row wraps to two tiles a line. Keep the most important tiles first so they land on the first line.

## Spacing

All spacing is on the 4 px scale. Use these exact classes.

| Where | Classes |
| --- | --- |
| Dashboard root | `flex flex-col gap-4 sm:gap-6` |
| A row of panels | `grid gap-4 sm:gap-6`, plus column classes |
| Panel padding and header gap | Built into `Panel`: `p-4 sm:p-5 xl:p-6`, header `mb-4`. Don't override |
| KPI grid gap | Built into `KpiGrid`: `gap-3`, `gap-4` from 960 px of width |
| Status bar | Built into `StatusBar`: `px-4 py-3 sm:px-6 sm:py-4`, `gap-x-6 gap-y-3` |
| Controls side by side | `flex flex-wrap items-center gap-2` |
| Rows inside a panel | `space-y-3`, or `gap-3` in a grid |
| Label above a control | `mb-1.5 text-[13px] text-muted` |
| Footnote line | `text-[13px] text-muted`, the last child of the root |

Chart heights come from the same scale, in steps of 40 px from 240 px to 440 px. Don't use odd values such as 13 px,
and don't nest a `Panel` inside a `Panel`.

## Controls

The kit's controls meet these rules in both site themes. Keep them that way.

- **Contrast.** Control borders and the selected state are at least 3:1 against what is next to them (WCAG 1.4.11).
  The `--control-*` tokens in `src/styles/global.css` hold the colours for both themes.
- **Selected state.** A selected segment gets a brand border and a tint, and its text turns from muted to ink.
- **Focus.** Every control shows the site's two-ring focus outline on keyboard focus. Utilities that set a shadow or an
  outline on a control hide it, so don't add them.
- **Size.** Hit targets are at least 32 px tall on desktop and 40 px on touch screens. `CONTROL` is 38 px (46 px on
  touch) and segments are 32 px (40 px on touch). Don't pass a height class below `h-9` to a control.
- **Selects.** Native selects use `CONTROL`, which adds the chevron. Give each one a visible label or an `aria-label`.
- **Local styles.** Replace local select and button classes, such as `h-8 rounded-lg border border-line bg-surface px-2
  text-xs`, with `CONTROL`. Only these additions are allowed:

  | Addition | Classes |
  | --- | --- |
  | Width | `w-full`, `max-w-*`, `min-w-0`, `shrink-0` |
  | Alignment | `justify-center` |
  | One primary action that isn't a scenario | `border-brand bg-brand text-white` |

- **Keyboard.** `Segmented` follows the WAI-ARIA radio group pattern: Tab reaches the chosen option and arrow keys
  choose. Local radio groups and toggles get the same behaviour, or become a `Segmented`.
- **Small inline buttons.** Chips and steppers that act as controls are at least 32 px tall. So are list rows that
  open something.

## Responsive rules

With the sidebar open the dashboard is narrower than the window. Plan for these widths.

| Window | Dashboard width | Layout |
| --- | --- | --- |
| 1440 | about 1,030 px | Status bar on one line. One KPI row. Primary row split 8 and 4 of 12, or full width |
| 1280 | about 870 px | As at 1440. KPI labels may wrap to two lines |
| 1024 | about 620 px | Like a tablet: panels stack, or two equal columns at most |
| 768 | about 720 px, no sidebar | Two columns for small panels. KPIs three a row |
| 390 | about 358 px | One column. Status bar wraps, controls under the headline. KPIs two a row |

- Use `xl:` for every split with more than two equal columns, and for side rails: `xl:grid-cols-12` with
  `xl:col-span-8` and `xl:col-span-4`. At `lg` the dashboard is only about 620 px wide.
- Use `sm:` or `md:` for two equal columns of small panels.
- On phones the primary chart is at least 280 px tall. Tables scroll inside their panel with `overflow-x-auto`; the page
  never scrolls sideways.
- **No FusionCharts scrollbars inside a dashboard panel.** Any chart with `hasScroll`, box plots included, starts
  scrolling once a plot is narrower than about 40 px. Set `numVisiblePlot` to the number of plots: the category
  count for one series, and categories × series for a box plot or column chart with several series. Or show fewer
  categories. For a Gantt, size `ganttWidthPercent` from the chart's measured width so the longest task label fits:
  a fixed share and an unset one both let the label grid scroll on narrow panels.
- Check axis labels at 1024 px, the narrowest desktop width. A Gantt or time axis squeezed beside a gauge truncates
  its ticks; stack the side element or give the chart the full panel width.
- Check every size in the table above, in both site themes.

## Patterns to reject

- A second row of KPI tiles, or a KPI that repeats the chart under it.
- Status panels taller than about 70 px, or with mono uppercase metadata lines.
- Controls styled by hand, with faint borders.
- Chip buttons under 32 px tall.
- More than one filled brand button in a bar. Brand colour marks the primary action and the selected segment border only.
- Ticker tapes or banners above the status bar.
- Panels inside panels.
- Shadows on panels, or rounding beyond the kit's `rounded-2xl` cards and `rounded-lg` controls.
- Sentences of instructions in panel headers.
- Fixed pixel widths that overflow a 358 px phone screen.
- Scrollbars inside a chart, from FusionCharts' own scroll mode.
- Equal-weight grids of same-size cards that ignore the priority order.

## Checking your work

- No console errors at 1440×900 and 390×844, in both themes.
- The primary chart's top is at most 620 px at 1440×900 and 1280×800. The spec measures the first chart inside
  the primary panel.
- Click every control with a real mouse, not `element.click()`, and Tab through the status bar.
- These stay clean:
  - `pnpm typecheck`
  - `pnpm lint`
  - `pnpm knip`
