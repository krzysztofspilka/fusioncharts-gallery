# Dashboard audit

**Status:** a historical work brief, not a to-do list. It records the dashboards as they stood on 23 December 2026, before they were reworked, so its line numbers and measurements describe that day's files. `tests/dashboards.spec.ts` holds the contract today.

A brief for each of the 30 dashboards, against [DESIGN.md](./DESIGN.md). Read the contract first. Measured on
23 December 2026 at 1440×900 in the dark theme, after the shared changes below.

## How to read an entry

- **Now** lists the blocks of the live screen top to bottom. A row of panels is written with slashes, such as
  `Traffic / Error budget`.
- **Primary** is the view the target applies to. Its panel title is in `PRIMARY_PANEL` in `tests/dashboards.spec.ts`.
- **Remove** names KPIs by their tile label.
- **Controls** gives file and line for local styles to replace with the kit. Line numbers are from today's files.
- **Top** is where the primary chart starts now, in page pixels, at 1440×900 then at 1280×800. The target is 520 or
  less.

When a dashboard passes, remove its slug from `LAYOUT_PENDING` in `tests/dashboards.spec.ts`.

## Shared changes already made

These apply to every dashboard. Don't redo them.

- **Page header.** Dashboards use a compact header: breadcrumbs with Prev and Next, then a 24 px title with the tagline
  beside it. The summary now opens the About section. The live screen starts at 182 px, down from about 300 px.
- **Category crumb.** It links to the gallery filtered to that category, such as `/demos/dashboards?category=finance`.
- **Controls.** `CONTROL` is now the `.dash-control` class in `src/styles/global.css`, in the components layer. A
  utility passed beside it wins, so primary overrides such as `border-brand bg-brand text-white` now show. Before, the
  kit's own colours beat them. Selects with `CONTROL` get a chevron.
- **Segmented.** The track has a 3:1 border. The chosen option gets a brand border and tint. Arrow keys move between
  options.
- **ScenarioButton.** Filled with the brand colour while idle.
- **Spacing.** `Panel` has `p-4 sm:p-5` and a 16 px header gap. `KpiTile` has a little more padding and hides its
  sparkline on phones.
- **New kit parts:**
  - `StatusBar`, the one-line status and controls bar.
  - `KpiGrid` with `oneRow` and a `count` of 4 to 6.
  - `KpiStrip` with a `count` of 4 to 6.

  Both keep one row whenever the dashboard is wide enough, measured on the grid itself.

## Before and after on six samples

The first chart's top at 1440×900, before and after the shared changes. The per-dashboard work below takes each one
under 520.

| Dashboard | Before | After shared changes |
| --- | --- | --- |
| hospital-capacity | 811 px | 693 px |
| ops-center | 646 px | 552 px |
| earthquake-watch | 622 px | 526 px |
| semiconductor-fab | 813 px | 723 px |
| taxi-fleet | 755 px | 665 px |
| payments-fraud | 603 px | 505 px |

## Patterns seen on most dashboards

Most of the 30 share one header shape, so most entries below repeat these fixes:

1. **Replace the status panel with `StatusBar`.** Today it is 87 to 210 px tall. Most carry a mono uppercase line about
   the fictional site. Put the clock in `meta` and move the rest to a footnote.
2. **Cut the KPI tiles to one row of 5** with `<KpiGrid count={5} oneRow>`. Sixteen dashboards wrap 7 or 8 tiles onto
   two rows. Most of the tiles to cut repeat a panel further down.
3. **Replace local select classes with `CONTROL`.**

That stack puts the primary chart at about 500 px on most dashboards.

## Charts that scroll inside their panel

DESIGN.md rules out FusionCharts' own scrollbars inside a panel. A probe found these on 23 December, by panel. The two
time-series charts marked as navigators use FusionTime's time navigator, which is part of the chart; keep those. Fix the
rest as the responsive rules in DESIGN.md say.

| Dashboard | At 1440 px | Only at 1024 px |
| --- | --- | --- |
| trading-desk | Daily chart, navigator | |
| f1-pit-wall | Race trace, navigator | Tyre strategy / Pace consistency |
| grid-control | Balancing cost build-up | |
| metro-control | Train graph / Headway regularity | |
| autonomous-mine | Cycle time bridge | |
| semiconductor-fab | Yield trend | |
| gpu-cluster | | Job queue |
| security-ops | | Active incident timeline |
| airline-occ | | Aircraft rotations |
| hospital-capacity | | Operating rooms |
| taxi-fleet | | Pickup ETA by district |
| offshore-wind | | Maintenance and vessels |
| engineering-productivity | | Review load |

---

## Finance

### trading-desk

- **Now:**
  1. Desk status, 194 px:
     - a status badge with headline and detail;
     - a mono line, "Simulated session, ten times real speed", with a clock;
     - Pause feed and Play rate shock;
     - the command bar with six function chips.
  2. KPI row of 6 market tiles.
  3. Watchlist / Daily chart.
  4. Intraday / Selected range / Alerts.
  5. Order book / Market depth / Time and sales.
  6. Sector map / Market movers.
  7. World indices / News / Economic calendar.
  8. Yield curve / Option volatility / Currency matrix.
  9. Positions / Order ticket.
- **Primary:** Daily chart, with the watchlist beside it.
- **Move up:** Nothing. The primary row is already right under the KPIs, so shrink what sits above it.
- **Remove:**
  - The mono speed line. The clock goes to `StatusBar` `meta`.
  - The six function chips. Keep the command input in the status bar; the panels the chips open are all on the page.
  - KPI "EUR/USD", which the currency matrix shows. Five tiles stay.
  - Move the World indices row below Positions. It is lists, not charts.
- **Controls:**
  - Order ticket quantity buttons are `h-7` with 11 px text (`TradingDesk.desk.tsx:202`). Use `CONTROL`.
  - The KPI grid is `KpiGrid count={6} className="lg:grid-cols-6"` (`TradingDesk.head.tsx:277`). Use `oneRow` and drop
    the class.
- **Top:** 645 / 685.

### retirement-odds

- **Now:**
  1. Plan status, 92 px:
     - the headline and a detail line;
     - a "Show money in" `Segmented`;
     - Rerun markets and Auto rerun.
  2. KPI row of 6, in a local grid.
  3. Plan inputs / Portfolio over time.
  4. Plan success / Stress tests.
  5. Retirement income by source / What moves the odds.
  6. Plan A against plan B / Where 1,000 markets end.
  7. Disclaimer line.
- **Primary:** Portfolio over time.
- **Move up:** Nothing. `StatusBar` and a `KpiGrid` of 5 bring the fan chart under the line.
- **Remove:** KPI "Plan success". The status headline and the Plan success panel both show the 75%.
- **Controls:**
  - Cycle markets adds `border-brand` while cycling (`RetirementOdds.tsx:177`). That border now shows, which is right.
  - Range sliders in Plan inputs use the browser default. Give them `accent-brand` and a 32 px tall hit area.
- **Top:** 564 / 595.

### revenue-drilldown

- **Now:**
  1. Filters, 198 px:
     - a "Lumen Co. Revenue workspace" title with a mono scope line;
     - four labelled selects with Reset;
     - a "No filters" hint line.
  2. Six KPI cards in a local grid, each with two deltas.
  3. Revenue story chart / Top movers.
  4. Bars by region / product line / channel / segment.
  5. Drill-down / Whole tree.
  6. Profit and loss table.
  7. Footnote.
- **Primary:** Revenue against budget and forecast. Today it is not a `Panel`, so the spec can't find it. Make it a
  `Panel` with that title.
- **Move up:** Put the four selects and Reset on one line in a `StatusBar`. Its headline is "Revenue workspace" and its
  detail is the scope.
- **Remove:**
  - The workspace title block and the mono scope line, merged into the bar above.
  - The "No filters" hint line. Show the active-filter chips only while a filter is set.
  - KPI "Operating costs", which the P&L table shows.
  - KPI "Avg order value", which is revenue over orders. Four tiles stay.
- **Controls:**
  - The local `SELECT` has `outline-none` and only a border change on focus (`RevenueDrilldown.panels.tsx:24`), so
    keyboard focus is hard to see. Use `CONTROL`.
  - The channel and segment legend buttons are 24 px tall. Make them 32 px.
  - Active-filter chips at `RevenueDrilldown.panels.tsx:76` are under 32 px tall. Make them 32 px.
- **Top:** not found until the primary panel exists.

### hedge-fund

- **Now:**
  1. A market ticker strip, 36 px, above everything.
  2. Fund status, 130 px:
     - the fund name with a mono date;
     - "Simulated data. Not investment advice.";
     - stress-test chips with Pause;
     - a limits summary line.
  3. Net asset value, 419 px, holding 12 mini KPI tiles with sparklines.
  4. NAV vs benchmark / Risk limits.
  5. Stress tests.
  6. Intraday P&L / Return vs risk.
  7. Return attribution / Correlation.
  8. Positions table.
  9. Exposure / Exposure by region.
- **Primary:** NAV vs benchmark, the catalog's first element.
- **Move up:** NAV vs benchmark with Risk limits, straight under a KPI row.
- **Remove:**
  - The ticker strip. Move it below the KPI row or drop it.
  - The 12 mini tiles inside the NAV panel. Keep one `KpiGrid oneRow` of 5 or 6:
    - NAV;
    - YTD;
    - Sharpe;
    - Volatility;
    - Max drawdown;
    - MTD, if you want a sixth.

    Exposure and leverage belong to Risk limits, as does VaR.
  - The limits summary line, which Risk limits shows.
  - The NAV area panel, if the NAV tile and NAV vs benchmark cover it.
  - Move "Simulated data. Not investment advice." to the footnote.
- **Controls:**
  - Stress chips are 25 px tall (`HedgeFund.ui.tsx:155`). The Stress tests panel repeats them. Keep one set, as a
    `Segmented` labelled "Stress test" in the status bar.
  - Period buttons from 1M to SI are 25 px tall. Use `Segmented`.
  - Strategy filter chips are 26 px tall (`HedgeFund.blotter.tsx:145` and `:155`). Make them 32 px.
- **Top:** 896 / 965.

### payments-fraud

- **Now:**
  1. Network status, 87 px:
     - a dot with "All systems normal";
     - a mono network name;
     - a Scenario `Segmented` with Pause.
  2. `KpiStrip` of 4 with bullet bars.
  3. Transactions and approval rate / Actions.
  4. Fraud score distribution / Block threshold.
  5. Declines by reason / Where payments are declined.
  6. Issuer and acquirer health / Alerts and actions.
- **Primary:** Transactions and approval rate. Already close.
- **Move up:** Nothing.
- **Remove:**
  - The mono network name. `StatusBar` also brings the bar down to about 70 px.
  - The two values in the primary panel's header. They repeat the first two KPI tiles right above.
- **Controls:**
  - Rule switches in Actions (`PaymentsFraud.parts.tsx:89`) use `bg-line` for the off track, under 3:1 in both themes.
    Give the off track a `border-control-line` border, and make each row's hit area 32 px tall.
  - Use `KpiStrip count={4}`.
- **Top:** 505 / 522. Passes at 1440, misses by 2 px at 1280.

### ecommerce-ops

- **Now:**
  1. Live status and controls, 186 px:
     - "Normal" with a headline and a GMV line;
     - a mono group line with a clock;
     - `TimeControl` and Play scenario;
     - a second line with Brand and Storefront selects and a Currency `Segmented`.
  2. `KpiGrid` of 8, two rows.
  3. Sales per minute by brand / Alerts.
  4. Live orders by storefront / GMV against today's target.
  5. Payments health / Conversion funnel / Site performance.
  6. Hero products / Stock risk.
  7. Marketing return / Fulfilment pipeline / Revenue bridge.
- **Primary:** Sales per minute by brand.
- **Move up:** Brand and Storefront selects into the `StatusBar` children, before `TimeControl`.
- **Remove:**
  - The GMV detail line. The GMV tile and the GMV panel both show it.
  - The mono group line.
  - The Currency toggle from the top bar. Move it to the Revenue bridge panel's `aside`.
  - These KPI tiles, which their panels show. Five tiles stay.
    - Payment success.
    - Conversion.
    - Out of stock.
- **Controls:** Local `SELECT` (`EcommerceOps.parts.tsx:10`, used at `:36`). Use `CONTROL`.
- **Top:** 767 / 834.

## Technology

### ops-center

- **Now:**
  1. Platform status, 150 px:
     - a dot with headline and detail;
     - a mono line with the tick rate;
     - Pause and Reset;
     - four failure buttons;
     - the hint "Inject a failure, then work the runbook below".
  2. `KpiStrip` of 6.
  3. Service map / Runbook.
  4. Traffic / Error budget.
  5. Latency by service / Regions.
  6. Failed requests / Fleet capacity / Incident.
- **Primary:** Service map.
- **Move up:** Nothing.
- **Remove:**
  - The mono line and the hint line.
  - KPI "Regions", which the Regions panel shows.
  - KPI "Run cost", which Fleet capacity shows. Four tiles stay.
- **Controls:**
  - Four failure buttons don't fit one line beside Pause and Reset. Put the failures in one select labelled "Failure"
    with a primary Inject button, or in a `Segmented`.
  - The `KpiStrip` className at `OpsCenter.tsx:347` hand-writes `nth-child` borders. Replace it with `count={4}`; the
    kit now draws the dividers.
- **Top:** 552 / 598.

### gpu-cluster

- **Now:**
  1. Cluster status, 115 px:
     - a badge with headline and detail;
     - a mono hall line with a clock;
     - `TimeControl` and Play scenario.
  2. `KpiGrid` of 8, two rows.
  3. Data hall floor.
  4. Alerts / Training job progress.
  5. Effective training time / Energy per run.
  6. Power / Cooling.
  7. Interruptions by cause / Network fabric / GPU errors.
  8. Node lifecycle / Job queue / Capacity by team.
  9. Footnote.
- **Primary:** Data hall floor.
- **Move up:** Nothing.
- **Remove:** these KPI tiles, which their panels show. Five tiles stay.
  - Interruptions.
  - PUE.
  - Jobs queued.
- **Controls:** The Rack select uses `CONTROL` with `pr-2` (`GpuCluster.parts.tsx:157`). Drop `pr-2`; the kit pads for
  the chevron.
- **Top:** 693 / 710.

### security-ops

- **Now:**
  1. Status, 115 px:
     - "Normal" with two lines;
     - a mono feed line, missing a space before its clock;
     - `TimeControl` and Play scenario.
  2. `KpiGrid` of 8, two rows.
  3. ATT&CK techniques / Alerts.
  4. Ingestion / Alerts by severity / Alert funnel.
  5. Incidents today / Active incident timeline / Lateral movement.
  6. Attack origins / Targeted assets / Detection coverage by tactic.
  7. Response times / Analyst load / Vulnerability exposure.
- **Primary:** ATT&CK techniques.
- **Move up:** Nothing.
- **Remove:**
  - The mono feed line. The clock goes to `meta`.
  - These KPI tiles. Five tiles stay.
    - Events / s ingested, shown by Ingestion.
    - Priority coverage, shown in the ATT&CK panel header.
    - False positive rate, shown by the alert funnel.
- **Controls:** `cn(CONTROL, "h-8")` at `SecurityOps.parts.tsx:322` and `:341`. Drop `h-8`.
- **Top:** 742 / 742.

### engineering-productivity

- **Now:**
  1. Engineering status, 180 px:
     - "Watch" with a headline and a two-sentence detail;
     - a mono line;
     - `TimeControl` and Play scenario;
     - the scope select.
  2. `KpiGrid` of 8, two rows.
  3. A caption line, "Rolling 7 days. Trend lines cover 30 days".
  4. DORA trends / Team DORA grid.
  5. Alerts / PR cycle time / Review load.
  6. Commit rhythm / AI adoption.
  7. AI share of code / AI against outcomes.
  8. Review safety net / Defects by component.
  9. CI health / Developer experience.
- **Primary:** DORA trends.
- **Move up:** Nothing.
- **Remove:**
  - The second sentence of the detail, and the mono line.
  - The caption line. Put "Rolling 7 days" in the DORA trends subtitle.
  - These KPI tiles. Keep the four DORA tiles and AI-assisted PRs.
    - Rework rate.
    - Active AI users.
    - Open critical vulns.
- **Controls:** The scope select uses `CONTROL` with `max-w-[15rem] pr-2` (`EngineeringProductivity.parts.tsx:145`).
  Drop `pr-2`.
- **Top:** 821 / 885.

## Transport

### airline-occ

- **Now:**
  1. Operations status, 177 px:
     - a critical icon with "3 issues need the duty director";
     - a flights line and a date line;
     - a mono line;
     - `TimeControl` and Play winter storm;
     - a row of nine hub chips with a hint sentence.
  2. `KpiGrid` of 8, two rows.
  3. Aircraft rotations, 944 px tall.
  4. Alerts / Network map.
  5. Hub on-time performance / Fleet status.
  6. Connections at risk / Crew legality.
  7. Delay causes / Hub capacity.
  8. Disruption / Customer recovery.
- **Primary:** Aircraft rotations.
- **Move up:** Nothing. Its chart is tall, so only its top needs to clear the line.
- **Remove:**
  - The flights line, which repeats the Flights operated tile.
  - The mono line.
  - The hub chip row and its hint. Use one Hub select in the status bar, since it filters every panel.
  - These KPI tiles. Five tiles stay.
    - Diversions.
    - Out of service, shown by Fleet status.
    - Crews at limit, shown by Crew legality.
- **Controls:**
  - Local `SELECT` (`AirlineOcc.parts.tsx:13`), used at `AirlineOcc.tsx:704` and `AirlineOcc.parts.tsx:440`. Use
    `CONTROL`.
  - Flow chips are `h-7` with 11 px text (`AirlineOcc.tsx:917`). Make them 32 px.
  - The primary button at `AirlineOcc.parts.tsx:457` now shows its brand fill. Check it is the only one in its panel.
- **Top:** 756 / 814.

### taxi-fleet

- **Now:**
  1. Fleet status, 87 px:
     - a headline;
     - a mono line with the clock and the city;
     - `TimeControl` and Play concert surge.
  2. `KpiGrid` of 8, two rows.
  3. New York supply and demand / Alerts above Utilization.
  4. Driver state mix / EV fleet.
  5. Demand against forecast / Pickup ETA by district.
  6. Driver quality / Corporate accounts.
  7. Safety telematics / Airport rank.
- **Primary:** New York supply and demand.
- **Move up:** Nothing.
- **Remove:** these KPI tiles, which their panels show. Five tiles stay.
  - Fleet utilization.
  - Average rating.
  - Safety events.
- **Controls:**
  - The Zone select (`TaxiFleet.tsx:614`) and the Driver select (`TaxiFleet.tsx:804`) are local `h-8` selects. Use
    `CONTROL`.
  - Zone chips in the repositioning tool are 28 px tall. Make them 32 px.
- **Top:** 665 / 705.

### container-terminal

- **Now:**
  1. Terminal status, 116 px:
     - a headline;
     - a detail line with three facts;
     - a date line and a mono line;
     - `TimeControl` and Play late arrival.
  2. `KpiGrid` of 8, two rows.
  3. Berth plan, 1,038 px tall.
  4. Alerts / Crane productivity.
  5. Crane wind / Vessel progress.
  6. Yard occupancy.
  7. Approaching vessels / Reefer monitoring.
  8. Truck gate.
  9. Automated fleet / Modal split / Dwell time.
- **Primary:** Berth plan.
- **Move up:** Nothing.
- **Remove:**
  - The detail's yard figure, which repeats the Yard utilization tile.
  - The mono line.
  - These KPI tiles. Five tiles stay.
    - Truck turnaround, shown by Truck gate.
    - Gate transactions, shown by Truck gate.
    - Availability, shown by Automated fleet.
- **Controls:**
  - Local `SELECT` (`ContainerTerminal.parts.tsx:28`, used at `ContainerTerminal.tsx:922`). Use `CONTROL`.
  - Quay crane rows in Crane productivity are 20 px tall buttons. Make them 32 px.
  - The test button at `ContainerTerminal.parts.tsx:492` now shows its brand fill.
- **Top:** 699 / 740.

### metro-control

- **Now:**
  1. Network status, 103 px:
     - "Normal" with two lines;
     - a mono line;
     - `TimeControl` and Play tunnel smoke scenario.
  2. `KpiGrid` of 8, two rows.
  3. Line diagram / Alerts.
  4. Emergency tools.
  5. Tunnel environment.
  6. Incident timeline.
  7. Train graph / Headway regularity.
  8. Platform crowding / Station assets.
  9. Traction power / Gate flows.
- **Primary:** Line diagram.
- **Move up:** Nothing. Keep Emergency tools right under it; it is the catalog's second element.
- **Remove:**
  - The "184 trains running" detail, which repeats the Trains in service tile.
  - The mono line.
  - These KPI tiles, which their panels show. Five tiles stay.
    - Crowding alerts.
    - Escalators and lifts.
    - Traction power.
- **Controls:**
  - The Section select (`MetroControl.tsx:629`) is local. Use `CONTROL`.
  - Emergency buttons pass a height through `h` (`MetroControl.parts.tsx:91`), `h-8` for the small size. Drop it so
    the kit sets the height.
  - The danger tone adds `border-line-strong` (`MetroControl.parts.tsx:94`), which is under 3:1. Drop it, or use the
    red border the confirm step uses.
- **Top:** 681 / 681.

## Industry

### nuclear-plant

- **Now:**
  1. Unit status, 207 px:
     - "Power operation" with a mode line;
     - mono unit and simulator lines;
     - five buttons;
     - six readings inside the same card.
  2. Critical safety functions / Plant state polygon / Alarms.
  3. Reactor and turbine / Reactor core.
  4. Primary coolant / Pressuriser / Steam generators.
  5. Control rods / Analog indicators.
- **Primary:** Plant state polygon.
- **Move up:** Nothing. The first row is right.
- **Remove:**
  - The two mono lines. The simulator clock goes to `meta`.
  - Move the six readings out of the status card into `KpiStrip count={6}`.
- **Controls:**
  - Three of the five buttons are scenarios. Put them in one `Segmented` labelled "Scenario", then Reset and Pause.
  - Acknowledge all is 26 px tall (`NuclearPlant.tsx:387`). Use `CONTROL`.
- **Top:** 473 / 526.

### warehouse-flow

- **Now:**
  1. Site status, 210 px:
     - a headline with a detail and a mono line;
     - a large clock;
     - three buttons;
     - six local KPI cells.
  2. Goods flow / Outbound waves.
  3. Labour / Pick load.
  4. Live throughput / Dock doors.
  5. Shift vs plan.
- **Primary:** Goods flow.
- **Move up:** Nothing.
- **Remove:**
  - The mono line and the large clock. The clock goes to `meta`.
  - The local `Kpi` (`WarehouseFlow.tsx:702`). Use the kit's `KpiStrip count={5}` and drop "Space used".
- **Controls:**
  - "Inbound surge, 8 trailers" is the scenario. Use `ScenarioButton`, or give it the primary style.
  - The Labour steppers are 28 px tall. Make them 32 px.
- **Top:** 476 / 536.

### grid-control

- **Now:**
  1. Grid status, 115 px:
     - "System normal" with a frequency detail;
     - a mono line;
     - `TimeControl` and Play scenario.
  2. `KpiGrid` of 8, two rows.
  3. Network single-line diagram / System frequency above Alarms and events.
  4. Top 10 loaded circuits / Circuit detail / Transformer thermal.
  5. Generation mix / Interconnector flows / Demand vs forecast.
  6. Fault level / Response holding / Balancing cost build-up.
- **Primary:** Network single-line diagram.
- **Move up:** Nothing.
- **Remove:**
  - The frequency in the status detail; the Frequency tile and the chart carry it.
  - The mono line.
  - These KPI tiles, which their panels show. Five tiles stay.
    - Over 90%.
    - Active alarms.
    - Balancing cost.
- **Controls:** The Transformer select (`GridControl.tsx:764`) is local. Use `CONTROL`.
- **Top:** 693 / 760.

### offshore-wind

- **Now:**
  1. Farm status, 131 px:
     - "Normal" with a headline;
     - a detail repeating output and turbine counts;
     - a long mono line;
     - `TimeControl` and Play storm scenario.
  2. `KpiGrid` of 8, two rows.
  3. Farm layout.
  4. Alerts / Output against forecast.
  5. Power curve / Grid export / Wake losses by row.
  6. Metocean.
  7. Maintenance and vessels / Alarms by turbine.
  8. Footnote.
- **Primary:** Farm layout.
- **Move up:** Nothing.
- **Remove:**
  - The detail's output and turbine counts. Keep the wind.
  - The mono line.
  - These KPI tiles. Five tiles stay.
    - Turbines running, shown in the layout header.
    - Curtailment.
    - Active alarms, shown by the alarm panels.
- **Controls:** Local `SELECT` (`OffshoreWind.parts.tsx:10`, used at `OffshoreWind.tsx:725`). Use `CONTROL`.
- **Top:** 710 / 710.

### autonomous-mine

- **Now:**
  1. Operations status, 119 px:
     - "Normal" with two lines;
     - a mono line;
     - a Site select with `TimeControl`;
     - Play rain scenario.
  2. `KpiGrid` of 8, two rows.
  3. Pit map / Alerts.
  4. Tonnes against plan / Fleet state.
  5. Crusher throughput / Haul cycle breakdown.
  6. Cycle time bridge / Payload distribution.
  7. Rail network / Port stockpiles.
  8. Equipment health / Ore grade.
- **Primary:** Pit map.
- **Move up:** Nothing.
- **Remove:** these KPI tiles, which the rail and port panels show. Five tiles stay.
  - Trains in transit.
  - Railed today.
  - Port stockpile.
- **Controls:** The Site select uses `CONTROL` with `pr-2` (`AutonomousMine.parts.tsx:117`). Drop `pr-2`.
- **Top:** 720 / 720.

### semiconductor-fab

- **Now:**
  1. Fab status, 115 px:
     - a headline with a detail;
     - a mono line;
     - `TimeControl` and Play chamber drift;
     - a second line with a clock and two notes about the feeds.
  2. `KpiGrid` of 8, two rows, 298 px.
  3. SPC charts / Wafer map.
  4. Tool health / Alerts.
  5. Yield trend / Commonality analysis.
  6. Equipment states / OEE loss bridge / WIP by layer.
  7. Cycle time / Defect Pareto / Cleanroom.
- **Primary:** SPC charts.
- **Move up:** Nothing.
- **Remove:**
  - The mono line and the second line. The clock goes to `meta`.
  - These KPI tiles, which their panels show. Five tiles stay.
    - WIP.
    - Average cycle time.
    - Tools down.
- **Controls:**
  - Four local `h-8` selects in `SemiconductorFab.tsx`, at lines 595 to 805. Use `CONTROL`.
  - The wafer picker is a local radio group of 25 buttons (`SemiconductorFab.parts.tsx:208`). Give it arrow keys as in
    `Segmented`, and 32 px cells.
- **Top:** 723 / 786.

## Science and health

### earthquake-watch

- **Now:**
  1. Network status, 126 px:
     - a dot with "Felt earthquake, M4.3" and a detail;
     - badges for the alert level and "Simulated";
     - a clock with a "Local time" label;
     - a "Major quake on" `Segmented`;
     - Simulate M7.0 quake, then Reset and Pause.
  2. `KpiStrip` of 4.
  3. Epicentre map / Events.
  4. Critical sites / Duty log.
  5. Live seismograph.
  6. Aftershock forecast / Magnitude and frequency.
- **Primary:** Epicentre map.
- **Move up:** Nothing. `StatusBar` alone should bring it under 520.
- **Remove:**
  - The "Simulated" badge and the "Local time" label. Keep the alert level in the detail line and the clock in `meta`.
  - Optionally KPI "Latest event", which the first row of Events repeats.
- **Controls:** Simulate M7.0 quake is the one primary action, already brand filled. Use `KpiStrip count={4}`.
- **Top:** 526 / 542.

### mars-mission

- **Now:**
  1. Mission status, 139 px:
     - a headline with a detail;
     - a mono ship line;
     - two large clocks, for Earth time and telemetry;
     - four buttons.
  2. `KpiStrip` of 4.
  3. Crew vitals, eight crew cards with small charts.
  4. Comms with Earth / Light time to Earth.
  5. Life support / Power.
  6. Radiation / Crew dose against limits.
  7. Consumables / Mission timeline.
- **Primary:** Crew vitals.
- **Move up:** Nothing.
- **Remove:**
  - The mono line. Fold the two clocks into one `meta` stamp, such as "Earth 09:02, telemetry 10:59 old".
  - KPI "Light time", which the Light time panel shows.
- **Controls:** Solar particle event and CO2 scrubber fault are scenarios. Keep them side by side. The running one's
  `ACTIVE` style now shows over the kit border.
- **Top:** 596 / 642, at the panel's first chart.

### hospital-capacity

- **Now:**
  1. Hospital status, 115 px:
     - an icon with "Beds flowing normally" and a forecast detail;
     - a mono hospital line;
     - a View `Segmented` with `TimeControl`;
     - Play Monday surge;
     - a second line with a clock and two notes about the feeds.
  2. A replay bar and a surge prompt, only when active.
  3. `KpiGrid` of 8, two rows.
  4. Bed census by unit / Unit beds above Alerts.
  5. Occupancy forecast / Discharge pipeline.
  6. Incoming patients / ED status.
  7. Operating rooms / Staffing.
  8. Patient flow / Bed turnaround.
  9. Deterioration and sepsis alerts / Transfers.
- **Primary:** Bed census by unit, or by hospital in the health-system view.
- **Move up:** Nothing.
- **Remove:**
  - The mono line and the whole second line. The clock goes to `meta`.
  - These KPI tiles, which their panels show. Five tiles stay.
    - ED patients waiting, shown by ED status.
    - Discharges before noon, shown by Discharge pipeline.
    - Transfer requests pending, shown by Transfers.
- **Controls:** The Unit select (`HospitalCapacity.tsx:565`) and the path select (`HospitalCapacity.tsx:805`) are local
  `h-8` selects. Use `CONTROL`.
- **At 1024 px:**
  - Operating rooms squeezes its Gantt into about 120 px beside the utilization gauge, so the hours can't be read.
    Below about 1,280 px, stack the gauge above the Gantt, or give the Gantt the full panel width.
  - The arrivals Gantt in Incoming patients cuts its time ticks to "09:…". Give it a wider pane, or fewer and shorter
    ticks.
- **Already done in `HospitalCapacity.charts.ts`, don't redo:**
  - Light-theme Gantt headers: each header cell gets `bgColor: head`, as on other dashboards.
  - Both box plots no longer scroll: `numVisiblePlot` is set to the group count.
  - The operating rooms Gantt no longer has a fixed `ganttWidthPercent`, which made the room column scroll.
- **Top:** 693 / 765.

## Sport and media

### election-night

- **Now:**
  1. Replay controls, 74 px:
     - a brand Pause;
     - speed buttons;
     - the time with an hour scrubber;
     - New election.
  2. Race to 270, 226 px: party totals, the 270 bar, then two status lines.
  3. Electoral map / Chance of winning above Latest calls.
  4. Battleground / Paths to 270.
- **Primary:** Electoral map, under the race bar.
- **Move up:** Compress Race to 270 to about 140 px. Put the party totals on the same line as the bar's ends.
- **Remove:**
  - The "No projection yet" line. Put the projection in the race bar's caption.
  - The "Simulated" badge on the map.
- **Controls:** Speed buttons are 24 px tall (`ElectionNight.tsx:434`). Use `Segmented` labelled "Speed".
- **Top:** 581 / 581.

### match-day

- **Now:**
  1. Scoreboard, 252 px:
     - both teams with their formations, around the score and minute;
     - a brand Pause with speed buttons and a scrubber;
     - New match;
     - a game-plan line with two plan buttons.
  2. Live player ratings on the pitch / Player spotlight.
  3. Team shape with the passing network.
  4. Shot map / Top stats.
  5. Further panels.
- **Primary:** Live player ratings. Today it is not a `Panel`; make it one with that title so the spec can find it.
- **Move up:** Compress the scoreboard to about 120 px. Put the transport controls on the score's line, and move the
  game plan into the ratings panel's `aside`.
- **Remove:** The game-plan sentence. The `Segmented` label says enough.
- **Controls:** Local segmented buttons are 24 px tall (`MatchDay.tsx:46`). So are the speed and team toggles. Use the kit
  `Segmented`.
- **Top:** not found until the primary panel exists.

### rank-race

- **Now:**
  1. Market summary, a local strip of 4 tiles.
  2. Bar chart race / Market share treemap.
  3. Share history / Key moments.
  4. Frame rate footnote.
- **Primary:** Bar chart race. Passes today, and the spec guards it.
- **Move up:** Nothing.
- **Remove:** KPI "Year", which the race chart's watermark shows. Three tiles are fine here.
- **Controls:** The Units and Share toggle and the speed buttons are local 24 px segmented buttons (`RankRace.tsx:348`).
  Use the kit `Segmented`.
- **Top:** 367 / 367.

### chart-art

- **Now:** The artwork canvas / Artwork controls.
- **Primary:** The artwork canvas. Passes today, and the spec guards it.
- **Move up:** Nothing.
- **Remove:** Nothing.
- **Controls:**
  - The pattern picker and the palette picker are radio groups without an accessible name. Use `Segmented` labelled
    "Pattern", and label the palette group "Palette".
  - Palette swatches need a selected ring at 3:1 and a 32 px hit area.
- **Top:** 199 / 199.

### f1-pit-wall

- **Now:**
  1. Race status, 124 px:
     - "Lap 22 of 57, green flag" with a badge;
     - the race name with a clock and "Simulated";
     - a Driver `Segmented` with `TimeControl`;
     - Play safety car.
  2. `KpiGrid` of 8, two rows.
  3. Race trace / Alerts.
  4. Live telemetry / Track position above Pit rejoin.
  5. Tyre strategy / Sector times.
  6. Tyres and brakes / Energy per lap / Weather.
  7. Pace consistency.
- **Primary:** Race trace.
- **Move up:** Pit rejoin is the catalog's second element. Bring it into the primary row's side rail with Alerts.
- **Remove:**
  - The "Simulated" label.
  - These KPI tiles. Five tiles stay.
    - Track status, shown in the status headline.
    - Laps remaining, shown in the status headline.
    - Battery, shown by Energy per lap.
- **Controls:** The Rival select (`F1PitWall.tsx:618`) is local and 32 px tall. Use `CONTROL`.
- **Top:** 705 / 705.

### social-monitoring

- **Now:**
  1. Board status, 103 px:
     - "Normal" with two lines;
     - a mono line;
     - `TimeControl` and Play rumour scenario.
  2. `KpiGrid` of 7, two rows.
  3. A "Filter the board" select on its own line.
  4. Mention stream / Alerts.
  5. Crisis response / Sentiment pulse / Share of voice.
  6. Trending topics / Conversation flow.
  7. Geography / Influential authors.
  8. Emotion profile / Owned content funnel / Care response SLA.
- **Primary:** Mention stream.
- **Move up:** The filter select into the `StatusBar` children, before `TimeControl`.
- **Remove:**
  - The detail's mentions-a-minute figure, which repeats the Mentions tile.
  - The mono line.
  - KPI "Share of voice", which its panel shows.
  - KPI "First response", which Care response SLA shows. Five tiles stay.
- **Controls:**
  - The filter select (`SocialMonitoring.parts.tsx:139`) is a local `h-8` select. Use `CONTROL`.
  - The Brand A and Brand B selects (`SocialMonitoring.parts.tsx:379`) are local too. Use `CONTROL`.
  - Crisis buttons add `cursor-not-allowed` without `disabled` (`SocialMonitoring.parts.tsx:275` to `:287`). Use the
    `disabled` attribute so the kit dims them.
- **Top:** 800 / 818.

### ski-resort

- **Now:**
  1. Resort status, 115 px:
     - a headline with a wind detail;
     - a mono line;
     - `TimeControl` and Play föhn scenario.
  2. `KpiGrid` of 8, two rows.
  3. Resort lift map / Lift card.
  4. Wind per lift / Drive data / Alerts.
  5. Queue waits / Lift throughput.
  6. Snow and weather / Wind rose / Skier distribution.
  7. Snowmaking / Energy.
  8. Maintenance.
  9. Footnote.
- **Primary:** Resort lift map.
- **Move up:** Nothing.
- **Remove:** these KPI tiles. Five tiles stay.
  - Gate scans/hour, shown by Lift throughput.
  - Summit snow depth, shown by Snow and weather.
  - Active alarms, shown by Alerts.
- **Controls:** The lift select (`SkiResort.tsx:583`) is local. Use `CONTROL`.
- **Top:** 693 / 760.

## Checks run on the shared changes

- All 30 dashboards render with no console errors at 1440×900 and 390×844, in both site themes. No page scrolls
  sideways at 390 px.
- The 17 map examples, which share the kit, render cleanly at the same sizes in both themes.
- A real mouse click on the category crumb opens the gallery filtered to that category. Clicking the chosen chip again
  clears the filter and the address.
- Keyboard focus shows the two-ring outline on segments and on the filled scenario button, in both themes.
