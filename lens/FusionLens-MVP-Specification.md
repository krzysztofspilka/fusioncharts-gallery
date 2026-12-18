# FusionLens

**MVP product and engineering specification**  
Decision draft v0.2 · 2 December 2026 · FusionCharts portfolio

## The pilot decision

Build an embeddable analyst that **helps a dashboard viewer explain a change and check the arithmetic before sharing it.** Start with software vendors that already ship FusionCharts. The economic buyer is the VP Product or Engineering who owns customer reporting. The day-to-day user is the account or operations manager preparing a review.

> **The first saleable demo.** An account manager opens the revenue chart before a customer call. Between February and March, revenue fell from $120,000 to $105,000. West fell $20,000 and East grew $5,000. In one click she can see the four source values, the period boundaries and how the movements reconcile. If the chart contains only total revenue, she still gets the $15,000 decline and learns exactly which breakdown is missing.

| Product decision | Paid-pilot commitment |
| --- | --- |
| Entry through an existing chart | A local script adds an **Explore** button to eligible FusionCharts charts. A scoped install or explicit attachment lets the host choose the surface. |
| Entry through data | Pass an element and an array of authorized rows. Lens recognizes fields, proposes one appropriate view, and asks for a mapping when there are competing interpretations. |
| First useful answer | Suggested questions run locally. Four supported question families cover summary, rank, comparison and additive contribution. Paid partners may also enable free-form English phrasing through one managed intent service. |
| Trust | Each answer names the metric, slice and operation. **Show work** opens source values and arithmetic. Copying produces a short brief with scope, comparison dates and units. |
| Commercial unit | One application, one paid pilot, one allowance for managed questions. Use actual integrations and repeat usage to decide whether to fund expansion. |

**Investment assumption.** Three engineers with shared product, design and QA support can target a staging pilot in eight weeks. Allow six more weeks to evaluate paid use. Confirm the estimate against partner charts in week 2. Package names, options, prices and dates in this document are proposals.

**Position in the portfolio.** FusionCharts renders the customer’s chart. FusionLens explains its current data to the app’s user. FusionDev AI already turns developer prompts and datasets into editable interactive charts. Give it an “Add FusionLens” code example as a distribution channel. Keep dashboard authoring as a later purchase decision. [FusionDev AI product announcement](https://www.fusioncharts.com/blog/fusiondev-ai-chart-generator)

[Installation and defaults](#minimum-installation-and-production-defaults) · [Configuration examples](#configuration-by-deployment-and-dataset) · [Column recognition](#how-drop-in-column-recognition-works) · [Acceptance fixture](#calculation-contract-and-worked-acceptance-case) · [Build plan](#eight-week-build-plan-and-release-gates) · [Hosted roadmap](#from-chart-add-on-to-analytics-as-a-service)

## Red flags in the original specification

| Original commitment | Consequence for the product | Revision for the MVP |
| --- | --- | --- |
| “Only option” on existing charts, with local statistics | Orbit already adds analysis to shipped charts, offers optional AI and connects filters across a dashboard. Generic natural-language Q&A and type-aware tools also exist. | Sell a FusionCharts integration with checkable metric definitions, reproducible answers and a tested installation time. Benchmark the same workflow during discovery. |
| One script, cloud AI on, chart data by default | A chart that renders successfully can still carry customer names, sensitive metrics or hidden series. An install snippet cannot grant tenant permissions. | Local analysis on installation. Managed intent requires a host identity endpoint, an approved tenant and a user action. |
| “Stats-only” guarantees raw values never leave | Minimum and maximum can be actual observations. A one-member group or the user’s own prompt can reveal a value. Array rejection cannot prove privacy. | The pilot sends a user-approved question and operation names for intent parsing. All chart-derived values and field names stay in the local calculation path. |
| “Why?” promises a narrated cause | A plotted total can establish a change. It cannot identify churn, pricing decisions or a regional split. Arbitrary multi-series charts may mix balances, rates and overlapping totals. | Show the change immediately. Unlock contribution only for a host-declared additive partition. A missing dimension generates a specific integration hint. |
| About 11 people, broad chart coverage, Rust/WASM, Arrow, multiple model vendors, consoles and self-hosting | The team could build infrastructure for a year before learning which question earns a purchase. Enterprise CSP and legacy versions can still block the pilot. | Start with TypeScript, four operations, a supported-shapes list, one optional gateway and manual provisioning. Test the first two partner versions before promising coverage. |
| Browser-only data and unattended alerts, remote agents and “exact” share links | A closed browser cannot provide fresh data. A saved filter can resolve to a different dataset or entitlement tomorrow. | Session evidence in the pilot. Later, save versioned view definitions, reauthorize viewers and give scheduled jobs their own revocable data access. |
| Every answer numerically correct, as long as it cites numbers | A correct amount can be attached to the wrong entity, date, aggregation or direction. Filtering generated digits fails to catch that error. | Verify the full typed claim and its source revision. Measure accuracy, useful answer coverage and correct abstention separately. |
| Six pricing rows, 70% gross margin and a board revenue line | The draft’s Growth allowance at full utilization yields a model-only margin ceiling of 59.8%. Its $20 overage yields 50%. Annual contract value at signing measures bookings. | Run one price test. Record bookings, recognized revenue, direct costs and renewal influence separately. Rebuild the forecast from observed conversion. |

Highsoft currently advertises a 60-day trial and sales-assisted pricing. Its FAQ identifies the AI features as opt-in beta. Its docs also show tool eligibility by chart data and reviewable cross-chart relationships. AG Studio is a browser-based embedded dashboard toolkit with edit and view modes, grids, charts, KPIs and a visual builder. Its quick start takes object rows. These establish the bar for each product direction. In discovery, run the same revenue change, missing-region and rate questions through the publicly available Orbit workflow wherever the feature is accessible. Record the time to find the operands and the wording on insufficient data. [Orbit product and FAQ](https://www.highcharts.com/products/orbit/) · [Orbit installation](https://orbit.highcharts.com/demos/) · [Orbit page mode](https://www.highcharts.com/blog/post/turn-dashboards-into-connected-analytics-workspaces-with-highcharts-orbit/) · [AG Studio](https://www.ag-grid.com/studio/) · [AG Studio quick start](https://www.ag-grid.com/studio/javascript/quick-start/)

## What customers can do in the pilot

| User and question | Minimum supplied data | Experience and limit |
| --- | --- | --- |
| An account manager asks “How much did revenue change?” | Two comparable observations from one series | Choose the observations or complete periods. Get absolute and eligible relative change, scope, source values and a copyable sentence. |
| A finance lead asks “Which region contributed most to the decline?” | Dates, one additive metric, region, complete periods and a disjoint, exhaustive partition | See signed group changes, including offsets. With only a total, get the total change and “Add revenue by region to see the breakdown.” |
| An operations lead asks “Which queues have the most open tickets?” | One authorized backlog snapshot, one value per queue, with a common unit | Open a ranked bar or table. Ties share a rank. The snapshot can be compared at two dates when each queue matches. Adding open tickets across dates is disabled. |
| A product manager asks “Did conversion improve?” | A declared rate at two observations with a known percentage scale | A move from 2.0% to 2.5% is **+0.5 percentage points**. Show the base values. A rollup across markets requires numerator and denominator support in a later release. |
| An engineer has rows but no chart configuration | An element and a flat row array | A clean time/value pair produces a line. A category/value pair produces a ranked bar if eligible. Ambiguous measures open a field picker and preview. |
| A privacy-sensitive vendor wants the local workflow | A same-origin bundle and an authorized chart or row slice | Suggested questions, comparisons and evidence work with the network disconnected after assets load. Token acquisition and external planning require separate activation. |

**Interaction contract.** Explore opens a side panel, or a full-width sheet on narrow screens. Show up to three eligible questions and the scope, such as “Visible series · 2 complete months.” The answer includes **Show work**, **Copy brief** and **Change selection**. A missing prerequisite gets a plain-language explanation. Developers can inspect inferred fields, rejected operations and the suggested mapping in the same view. Handling a mapping correction is local to the current view.

**Accessible evidence.** Every action works with a keyboard and touch. Return focus to the trigger on close. Announce a completed answer once. Source values appear in a semantic table. A point highlight is an enhancement when the adapter can map it reliably. The integration leaves host shortcuts free and uses a visible button on touch devices. Test keyboard operation, focus and status announcements against the relevant WCAG criteria. [W3C accessibility principles](https://www.w3.org/WAI/fundamentals/accessibility-principles/)

## Minimum installation and production defaults

**Existing charts, one script.** On an approved route that already loads FusionCharts and its chart modules, serve the pinned pilot bundle with the app. The auto entry point finds eligible existing and future chart instances. Staging and local use require the delivered pilot bundle. The local runtime performs no online licence check.

```html
<script defer src="/vendor/fusionlens/0.1.0/auto.js"></script>
```

**Rows, one call.** The npm entry takes the host’s FusionCharts constructor. The host supplies the chart modules for line and bar rendering. Manual mode is useful on a route with unrelated charts. The first call below defines the installation, and the second creates an explorable view.

```js
import FusionCharts from 'fusioncharts';
import { FusionLens } from '@fusioncharts/lens';

const lens = FusionLens.init(FusionCharts, { attach: 'manual' });
const view = lens.explore(document.querySelector('#weekly'), [
  { date: '2026-03-02', tickets: 35 },
  { date: '2026-03-09', tickets: 42 }
]);
```

The result is a two-point line and an eligible comparison of **+7 tickets (+20%)** between the observations. The same data could represent snapshots. Lens needs additional business metadata before summing it across time. If the required chart module is unavailable, the evidence table and question controls are still usable.

| Setting | Effective value when omitted | Host control |
| --- | --- | --- |
| Discovery | All supported, rendered charts on the installed page | Set `scope` to one container or `attach: 'manual'`. A `data-fusionlens="off"` ancestor excludes a subtree, including from manual calls. |
| Entry and language | Visible Explore button, English controls, numbers formatted with the chart or page locale | `ui.entry: 'api'` delegates opening to the host. `ui.locale` overrides display formatting. |
| Available questions | Summary, rank, compare, contribution, each gated by data and permissions | `tools` is an allowlist. An empty list leaves the evidence table. |
| Computation and loading | Local deterministic analysis. Load the panel and local worker on first open. No speculative chart scan for insights. | Serve versioned same-origin assets. Use explicit attachment for a single SPA component. |
| Communications and storage | AI off, telemetry off, in-memory session, content copied only on user action | Managed intent is a separate app-level opt-in. The host can collect disclosed, content-free pilot counters. |
| Theme | Read the host’s light/dark mode and respect reduced motion. | Override Lens colors and fonts through scoped CSS variables. |
| Numbers, units and privacy | Chart display formatting where safe. Units, business aggregation and sensitive IDs require explicit handling. | Apply per-view field hints. Host supplies only the rows and fields this viewer may inspect. |

**Precedence.** Host authorization and excluded subtrees apply first. Tools must pass the app allowlist, current-view permissions and data prerequisites. For field meaning, a valid host declaration takes precedence over adapter metadata, a confirmed mapping and value inference, in that order. A conflicting declaration disables the affected operation and produces a diagnostic. Session corrections can refine inferred roles. Changing an explicit host declaration requires a host update.

## How drop-in column recognition works

Recognizing a number and deciding whether it can be summed are separate decisions. The profiler returns a physical type, a proposed role, evidence for the choice, eligible operations and a reason for each disabled operation. A developer can copy the confirmed per-view mapping as JSON and commit it alongside the dashboard.

| Observed input | Default interpretation | What the user can do |
| --- | --- | --- |
| A valid ISO date or offset-qualified instant | Time field. Date-only values are calendar dates. Offset-qualified timestamps preserve the instant. | Order observations. Confirm grain and completed periods before calendar comparisons. |
| `03/04/2026`, a bare epoch integer, or `Q1` without a year | Ambiguous date or category. The browser locale supplies display preferences only. | Keep the original label or provide a supported date format. Epoch units and fiscal calendars require upstream normalization in the pilot. |
| A finite number or an unambiguous canonical numeric string | Numeric measurement candidate. Plain numeric primitives outrank name-based suggestions. | Compare and rank like-for-like observations. `aggregation: 'sum'` requires an explicit declaration. |
| `order_id`, ZIP/postal code, leading-zero digit strings or UUID-shaped values | Identifier. Names and leading zeros take precedence over numeric parsing. Uniqueness alone is insufficient to identify an ID. | Hide from suggested measures, grouping and the evidence table. Hosts can use a key privately to resolve evidence. |
| Currency codes or `$`, `€` and formatted amounts | A validated ISO code can label a currency. A symbol or formatted string supplies a hint. Mixed or ambiguous formats require mapping or normalization. | Compare a common currency. Block totals across multiple currencies. An optional `currencyField` verifies the code for each contributing row. |
| Explicit percent strings such as `2.5%`, or decimals such as `0.025` | A percent suffix establishes the display scale. A bare decimal is an ordinary number until the host declares a rate and its scale. | Compare percentage points. Suppress sums and unweighted rate rollups. |
| Repeated text or booleans | Category or flag. Long free text, likely email addresses and high-cardinality personal identifiers are excluded from suggestions. | Offer category rankings for one value per group. Flags can act as dimensions when mapped. |
| Nulls, blanks, mixed types, duplicate keys or a later schema change | Missing values remain missing. Preserve source positions. A declared key must be unique within the snapshot. | Show valid/missing counts. Clear affected mappings and explain which tool needs a correction. |

**Decision algorithm.** Inspect up to 256 evenly spaced rows for suggestions, including both ends. Validate every selected column against the entire authorized input before enabling an operation. Classify as **confirmed** for valid declarations, **inferred** for a single lossless interpretation, or **needs mapping** for conflicts. Empty and all-null fields receive no suggested role. Field names can suggest a metric label but never establish additivity, period completeness, sensitivity clearance or a business cause. Only an authorized developer should persist a mapping for other viewers.

## How FusionLens chooses the first view

The rows entry point builds one usable starting view in the element the developer supplies. The existing-chart entry point uses these same decisions to select questions for the host’s visualization.

| Validated shape supplied as rows | First view |
| --- | --- |
| One time field, one measure, one observation per timestamp | Line with gaps for known missing values and chronological ordering. |
| One category, one measure, one observation per category, 2–20 categories | Horizontal bar ordered by value. For more categories, use a sortable table. |
| Time, one additive measure and a declared complete partition | Grouped regional values by period in a table, with the contribution question available. |
| One measure, one observation | One value with its unit and the evidence row. |
| Two plausible measures, repeated keys without a rollup, mixed currencies or an unsupported shape | Table and field picker. State which choice would unlock a chart. |
| Existing supported FusionCharts instance | Preserve the host’s chart presentation. Apply the same rules to which questions are offered. |

**What the developer sees.** For the two ticket rows in the installation example, the following is an excerpt of `view.inspect()`. This record explains why a comparison is available and why a contribution question stays hidden.

```json
{
  "view": "line",
  "fields": {
    "date": { "type": "date", "role": "time", "status": "inferred" },
    "tickets": { "type": "number", "role": "measure", "status": "inferred" }
  },
  "eligible": ["summary", "compare"],
  "disabled": {
    "rank": "Select comparable categories at one observation.",
    "contribution": "Add a complete partition of an additive measure."
  }
}
```

**When the choice is ambiguous.** A row set with `order_id`, `region`, `bookings` and `margin` keeps the identifier hidden and asks the user to select a metric. A selection of Bookings can produce a regional bar when the grain is one row per region. If regions repeat, Lens displays the rows and offers the developer an aggregation mapping. It never silently adds margins or drops duplicates.

**What happens after an update.** Reprofile changed fields on `replace` or chart data update. If a valid numeric field becomes mixed or a declared key disappears, mark the mapping stale, disable dependent questions and show the offending field. Store the user's temporary correction in the live view only. Persist a reviewed mapping by exporting per-view JSON and supplying it at the next integration.

## Configuration by deployment and dataset

The proposed JSON Schema validates the serializable application options at its root. `#/$defs/dataset` validates the third argument to `explore` or the second argument to `attach`. Empty objects are valid for both. The SDK supplies defaults. At runtime it also checks field references, uniqueness, calendar dates, locale, time zone and metric compatibility. An unknown option or invalid scope produces a host diagnostic and prevents the affected attachment.

**Exact default.** Calling `FusionLens.init(FusionCharts, {})` is equivalent to the following options. Omitted scope resolves to the current document.

```json
{
  "schemaVersion": 1, "attach": "page",
  "tools": ["summary", "rank", "compare", "contribution"],
  "ui": { "entry": "button", "locale": "auto" }, "ai": { "mode": "off" }
}
```

**Application configuration.** This example opts one route into manual attachment and permits managed interpretation. The existing app implements `/api/lens/session`. A relative endpoint is resolved against the host origin. Provisioning issues a short-lived, tenant-scoped credential only after the backend checks the user and entitlement. Pass this object to `FusionLens.init(FusionCharts, appConfig)`.

```json
{
  "schemaVersion": 1,
  "attach": "manual",
  "scope": "#customer-dashboard",
  "tools": ["summary", "compare", "contribution"],
  "ui": { "entry": "button", "locale": "en-US" },
  "ai": { "mode": "intent", "tokenEndpoint": "/api/lens/session" }
}
```

**Local deployment.** For a self-contained corporate dashboard, serve the package and worker on the same origin. Initialize once with a container scope. Setting `attach: 'page'` and `scope: '#operations'` attaches eligible charts only within that container. Setting `attach: 'manual'` opts in each instance with `lens.attach(chart)`.

**Customer-facing deployment.** The app’s session endpoint can be written in the host’s existing backend language. It derives tenant and viewer from the authenticated session. Maintain the pilot allowlist, provider credential and budget on the server. A single install can therefore serve local analysis to all eligible viewers and managed phrasing only to entitled tenants.

## Dataset configuration by use case

**Revenue by region.** Here the host already knows each row represents a full region-month, the unit is USD, and regions partition the authorized revenue. The declaration below is sufficient to enable monthly comparison and contribution on the worked example. Rows and options travel to the local `explore` call as separate arguments.

```json
{
  "fields": {
    "month": { "role": "time", "type": "date", "format": "YYYY-MM" },
    "region": { "role": "dimension", "type": "string" },
    "revenue": {
      "role": "measure", "type": "number", "unit": "USD",
      "aggregation": "sum"
    }
  },
  "rowKey": ["month", "region"],
  "periods": {
    "field": "month", "grain": "month", "timeZone": "UTC",
    "complete": ["2026-02", "2026-03"]
  },
  "partition": {
    "field": "region", "measure": "revenue",
    "exclusive": true, "exhaustive": true
  }
}
```

**Existing multi-series chart.** The standard adapter exposes `category`, `series` and `value`. To enable the same calculation on the shipped chart, map the three field keys above to those names and use them consistently in `rowKey`, `periods` and `partition`. Call `lens.attach(revenueChart, chartMapping)`. The host must know that the series are regions of the same metric. A chart comparing Revenue and Margin needs separate treatment.

**Conversion on a shipped line chart.** This chart stores fractional rates. Its adapter names the plotted measure `value`. The app adds this declaration and the user can then compare two observed conversion rates in percentage points.

```js
const conversionView = lens.attach(conversionChart, {
  fields: {
    value: { role: 'measure', type: 'number', unit: '%', percentScale: 'fraction' }
  }
});
conversionView.open();
```

**Other useful presets.** A stored fraction of `0.025` now displays as 2.5%. For a backlog snapshot, use `{"role":"measure","unit":"tickets","aggregation":"none"}`. For a confidential local-only dashboard, set `{"attach":"manual","ai":{"mode":"off"}}`, attach the approved chart and pass an already-authorized slice. A future enterprise preset can layer server-enforced policies on these same field definitions.

## Calculation contract and worked acceptance case

Every answer is computed against one immutable revision of the viewer’s current slice. Exact arithmetic uses normalized values, including their declared scale. Formatting happens after the calculation. The answer names the population represented by the supplied groups. An independent host total can check coverage.

| Operation | Eligibility and output |
| --- | --- |
| `summary` | Report the number of valid/missing observations and the minimum/maximum of one comparable measure. A monetary total requires an explicit additive measure, compatible units and a defined grouping. |
| `rank` | Rank comparable values at one grain and one slice. Equal values share rank and use stable label order. Multiple observations per group require an approved aggregation. Show ties at the cutoff. |
| `compare` | For two matched observations, return `current − prior`. For a positive prior, relative change is `100 × (current − prior) / prior`. Use absolute change for a zero or negative baseline. Rates return percentage-point change after scale normalization. |
| `contribution` | For a declared additive partition, subtract each group’s prior value from its current value. Compare the sum of signed differences with the net movement at source precision. List offsets alongside declines. |

**Calendar rules.** A named period comparison requires two host-attested complete periods at the same grain, time zone and metric definition. “Previous month” means the adjacent calendar month. A gap prompts the user to select observed dates. A missing group on either side is unknown unless the source supplies an explicit zero. Snapshots can be compared point to point. Monetary calculations use decimal arithmetic at source precision and reconcile before rounding for display. If the host supplies independent period totals through the optional partition field `controlTotals`, reconcile each period first. A mismatch displays the residual and blocks a full explanation. Without a control total, describe the change across the supplied groups.

**Acceptance fixture.** These are the exact four source rows used with the revenue mapping in the preceding section.

| month | region | revenue |
| --- | --- | ---: |
| 2026-02 | West | 70000 |
| 2026-02 | East | 50000 |
| 2026-03 | West | 50000 |
| 2026-03 | East | 55000 |

> **Expected answer.** Revenue across the supplied regions fell $15,000 (12.5%) from February to March. West fell $20,000 and East grew $5,000. Together those two changes account for the $15,000 net decline.

**Show work** displays the two totals ($120,000 and $105,000), the fraction `−15,000 / 120,000 = −0.125` displayed as −12.5% and each group’s pair of values. Every factual clause resolves to a metric ID, unit, operation, period or observation pair, current filters, source references and revision. For raw rows a source reference is a snapshot-local row locator. For charts it is a revision-scoped series/category locator. The viewer can inspect individual operands and navigate to a matching point when the adapter supports it.

**Counterexamples for QA.** Remove East in March and the contribution tool asks for the missing value. An independent March control total of $110,000 reveals a $5,000 gap, which blocks the full breakdown. A total series mixed into the region series must be excluded in the host-supplied slice. A forecast request returns the supported comparison choices. “Did a promotion cause the decline?” returns the measured movement and explains that campaign exposure is missing. A data refresh invalidates the old answer before another highlight or copy can run.

## SDK boundaries and integration behavior

| Surface | Pilot contract |
| --- | --- |
| Existing charts | Target `line`, `column2d`, `bar2d`, `msline`, `mscolumn2d` and `msbar2d` with standard JSON data. Start compatibility tests on 4.2.3 and a second version actually installed by a partner. Publish verified versions with the pilot. Unsupported charts keep their host behavior and emit one local diagnostic. |
| Adapter | Single series uses `data[].label/value`. Multi-series aligns `categories[].category` and `dataset[].data` by position. A missing value stays at its original index. Exclude trendlines, cosmetic display text, links and tooltip HTML. Duplicate labels keep separate source locators. |
| Discovery and lifecycle | Enumerate `FusionCharts.items`, subscribe to `renderComplete`, `dataUpdated` and `disposed`, and detach on unmount. Handle script load before or after chart render. Repeated init for the same constructor/scope is idempotent. Explicit attachment can refine the existing handle’s metadata. |
| Viewer scope | Read the authorized, visible series and current view range where provable. A legend change, filter or host refresh invalidates the revision. If the adapter cannot establish visibility, offer an app-supplied projected row slice and disable the affected tools. |
| Rows and handles | `explore(element, rows, dataset?)` creates a Lens-owned view. `attach(chart, dataset?)` enhances a host chart. Both return `open()`, `inspect()` and `destroy()`. A rows handle also exposes `replace(rows, dataset?)`. `inspect()` returns effective mappings, eligibility and diagnostics. |
| Limits | Analyze up to 10,000 plotted observations per chart or 10,000 rows with up to 20 fields. An oversize input prompts for a smaller authorized slice. The SDK never labels sample statistics as exact. |
| Embedding | Vanilla JavaScript and one React integration recipe share the same SDK. The React example initializes after mount and destroys the handle on cleanup. A DOM scope and constructor belong to one document. Cross-origin frames require installation inside the frame by its owner. |

**Implementation.** Use one TypeScript engine with a small operation registry and versioned inputs and outputs. A same-origin worker handles normalization and numeric operations. When a worker is unavailable, process at most 1,000 observations or rows in short, cancellable tasks. Larger inputs get a narrow-selection prompt. Ignore completions from a superseded revision. Never run two full profiles for a burst of renders. Keep host chart options owned by the host, including in React-controlled rerenders. Initialize only in the browser in server-rendered apps. Page the evidence table in groups of 50 rows, with every row available by keyboard.

**Adapter evidence.** FusionCharts documents enumeration of chart instances, JSON retrieval and lifecycle events. Its multi-series JSON has separate category and series arrays. FusionTime uses its own DataTable schema and data engine. That justifies a separate adapter and a test for visible binning before FusionTime receives a compatibility claim. [Chart registry](https://www.fusioncharts.com/dev/api/fusioncharts/fusioncharts-properties) · [Data methods](https://www.fusioncharts.com/dev/api/fusioncharts/fusioncharts-methods) · [Lifecycle events](https://www.fusioncharts.com/dev/advanced-chart-configurations/events/handling-events) · [Multi-series format](https://www.fusioncharts.com/dev/chart-attributes/mscolumn2d) · [FusionTime DataTable](https://www.fusioncharts.com/dev/fusiontime/fusiontime-data-engine/fusiontime-methods)

## Managed questions, data handling and failure states

The question experience has two levels. In the baseline, the user selects a suggested question or enters a supported English phrase. A local parser binds it to one of the four operations. In an enrolled app, **Ask AI** can interpret additional phrasing. Both paths use the same local calculation and evidence renderer.

| Stage | Contract |
| --- | --- |
| Before sending | Show the exact user text and destination. The user can edit the question. A normal local question, panel open, chart refresh or unsuccessful parse makes zero planning requests. |
| Browser → gateway | After explicit submission, POST to the configured same-origin session endpoint using the host session. It returns `{token, expiresAt}` with a maximum five-minute lifetime. The request body contains a request ID, question text, locale and eligible operation names. User-entered text may itself include a customer name or amount. Chart labels, rows, plotted values, statistics and results are excluded from the payload. |
| Gateway → one provider | Verify the signed token, audience, tenant entitlement, expiry and budget. Send only the question, locale, eligible operation names and a fixed intent schema. The provider returns a tool name and literal spans in the question. Resolve field names, dates, series and permissions locally. |
| Validation and rendering | Validate the returned operation and spans against the current question and eligible tools. Ambiguous references open a local selector. Only verified typed claims reach the deterministic renderer. The model has no calculation, query, mutation or notification tools. |
| Cost and diagnostics | Use one provider with a hard app budget. Reserve quota atomically using a per-tenant request ID, deduplicate retries and release failed reservations. Meter one successful managed interpretation. Record status, timing, tokens and billed cost. Count provider retries separately as cost. Exclude prompts, labels, credentials and answers from logs and analytics. |
| Failure | Expired identity, policy denial, provider outage, exhausted budget or stale data returns the user to local questions. Clear in-memory data on destroy, logout or tenant change. The host can inspect a content-free reason code. |

**Authorization boundary.** The host filters rows and columns before they reach the browser. Hiding a column in Lens only changes presentation. The managed gateway checks its own policy from the signed session. A chart option can narrow available operations. Its payload cannot authorize a tenant or increase its allowance. Maintain an allowlisted gateway and make receipts available locally for each managed request.

**Pilot security evidence.** Run the same dashboard with a self-served bundle under a restrictive content security policy. Capture Lens traffic for idle, type, submit, failure and retry. A local-only session must make zero external Lens calls, including telemetry and licence requests. On the managed path, match the captured request to the displayed receipt. Verify vendor retention conditions for the actual account and endpoint before making a contractual claim. A provider can require prior approval for special retention controls. [Example provider data controls](https://developers.openai.com/api/docs/guides/your-data)

## Eight-week build plan and release gates

| When | Accountable lead | Deliverable and exit test |
| --- | --- | --- |
| Weeks 1–2 | Product + SDK engineer | Recruit three design partners. Collect 12 permission-cleared chart fixtures, installed versions and 30 actual end-user questions. Identify one champion and buyer per app. Demonstrate attach, update and dispose on two real dashboards. |
| Weeks 3–4 | SDK + analysis engineers | Ship both input paths, typed normalization, inference diagnostics, field correction and the four local operations. The worked fixture and ambiguous-type counterexamples pass. |
| Weeks 5–6 | UI + integration engineers | Finish evidence, copy brief and the React recipe. Integrate one opt-in intent provider and a capped tenant endpoint. Run one accessibility session and a pricing conversation with each partner. |
| Weeks 7–8 | Tech lead + QA + product | Harden stale-state handling, worker fallback, content-free metrics and scope checks. Two partners integrate on staging. Offer the paid pilot when the technical gates pass. |
| Following six weeks | Product + partner champions | Observe actual customer reviews, compare against the existing workflow, measure repeat usage and ask each buyer to convert. Use the result for the next investment decision. |

**Staffing.** One engineer owns the SDK and adapters, one owns analysis and profiling, and one owns UI and gateway integration. Product, design, QA and a security reviewer are shared. The analysis engineer also backs the SDK owner during gateway integration. If staffing is smaller or partner data takes longer, ship the local path to design partners first. Keep identity, evidence and egress tests as prerequisites for paid managed use.

| Gate | Pass condition proposed for the pilot |
| --- | --- |
| Correct and useful | For at least 120 versioned cases, every answered numeric claim matches the expected entity, sign, units, slice, arithmetic and revision. Answer at least 90% of eligible cases. Every designated insufficient-data case clarifies or abstains. Keep supported, ambiguous and out-of-scope denominators visible. |
| Drop-in recognition | Blind-label the 12 partner fixtures. At least 80% of unambiguous datasets reach the expected first view without edits. Every seeded ID, ambiguous date, mixed currency and non-additive rate blocks the unsafe operation. Track how many field corrections each install required. |
| Permissions and host compatibility | Two tenants with the same chart ID see only their own slice. No stale evidence survives a filter, logout or tenant switch. Local and managed traffic match their contracts. Repeated renders and 50 mount/unmount cycles leave a single handle while mounted and zero Lens listeners after teardown. |
| Performance and access | On a pinned 4-vCPU, 8-GB test laptop, run 30 trials on 10,000 rows × 20 fields. Warm local answer and evidence table ready within 300 ms p95, cold panel within 1 s p95 from cached assets. Test Chrome, Firefox and Safari on named versions. Screen-reader and keyboard users can reach the source operands. |
| Adoption and buyer value | Two independent partner developers get a local staging answer in ≤30 minutes. At least 8 of 10 observed users can answer a real question and find its evidence within one minute. Two buyers sign a paid pilot. Target ≥30% of activated users returning in a later week, with at least 10 activated users per app before interpreting the rate. |

Count an activation when a viewer completes one answer. A returning user must complete another answer in a different calendar week. Track copy and evidence opens separately. Use host-approved counters or consented observation. Treat small-sample figures as pilot decision criteria. Also record **which questions went unanswered** and whether the blocker was data access, semantics, phrasing or missing analysis.

## Packaging and commercial test

Start with **one paid pilot at $1,500 per customer-facing app for six weeks**, including onboarding and up to 1,000 successful managed interpretations. Local questions are unmetered. Credit the pilot payment against a proposed $6,000 first-year app subscription if the buyer converts. Offer local evaluation on the buyer’s staging chart before signature. Define one app as one named host product, including its staging environment and authorized customer tenants.

| What the buyer tests | How to measure it |
| --- | --- |
| End-user value | Time the same review question using the host’s existing chart/export workflow and FusionLens. Capture the answer, time, need for analyst help and whether the manager reuses the brief. |
| Engineering value | Record time to first answer, time to production-ready identity, charts that require changes and support hours per account. A one-script local install and a production managed deployment have separate clocks. |
| Incremental value of AI | Replay the same 30 partner questions through local interpretation and the managed planner. On supported intents, target a 20 percentage-point gain in successful resolution with the same evidence accuracy. If the gain is small, invest in missing data and operations first. |
| Willingness to pay | First obtain two signed pilot agreements. Target at least one signed annual conversion over the six-week evaluation. Record rejection reasons and willingness to pay separately for local evidence, free-form questions and saved reporting. |
| Economics | Measure cost per successful interpretation including failed provider attempts. Attribute model, gateway, support and onboarding delivery cost per paying app. Set the annual included allowance after observing usage and direct costs. |

**What breaks in the draft’s price card.** At its assumed $0.01 model cost per question and full allowance use, Growth spends $100 from $249 monthly revenue. The remaining $149 is **59.8%** before hosting and service. At $20 per extra 1,000 questions, model cost alone consumes $10, leaving **50%**. The $6,000 annual customer-facing tier leaves exactly 70% after model cost at its 15,000-question monthly allowance, with nothing left for other costs at a 70% target. Treat the assumed unit cost as a hypothesis.

**Decision after the pilot.** A repeat purchase of verified chart explanations justifies the SDK. Repeated requests for authorable reports justify testing Studio. Buyers willing to pay FusionCharts to operate scheduled analytics justify a separate managed-service test. Confirm portfolio embedding rights and the install base with the commercial owner. Use CRM cohorts and signed prices for board reporting. Fiscal dates, renewal lift, licence counts and availability of existing security attestations remain internal inputs to verify.

## From chart add-on to analytics as a service

AG Studio is the reference for the **in-app authoring experience**. Its JavaScript quick start takes a data source and an edit canvas, and its documentation describes typed fields and inferred formatting. A hosted-service buyer also delegates authorization, refresh, retention, metering and support when the user is offline. Luzmo’s server-issued, scoped embed authorizations are a relevant model for that boundary. [AG Studio quick start](https://www.ag-grid.com/studio/javascript/quick-start/) · [AG Studio data types](https://www.ag-grid.com/studio/javascript/data-types/) · [Luzmo embed authorization](https://developer.luzmo.com/guide/dashboard-embedding--generating-an-authorization-token)

| Stage | What a customer gets | Reuse, new work and investment gate |
| --- | --- | --- |
| **1 · FusionLens SDK** | Existing chart or raw rows → question → verified answer and evidence. The host owns the data. | Build the typed field mapping, operation registry and revision-aware evidence once. Fund the next SDK increment after two buyers pay for pilots and one signs an annual conversion. |
| **2 · Embedded Studio** | A business user starts from an approved dataset, accepts a suggested line/bar/table, adds KPI and chart tiles, filters, and saves a personal or team report. The host can embed it in view or edit mode. | Add a versioned `ViewSpec`, a layout editor, explicit dimension relationships and host persistence callbacks. Save metric IDs, layout and filters. Recheck permissions on reopen. Prototype when three paying or pilot apps request authoring and two will test it. |
| **3 · Managed analytics service** | The vendor embeds a branded report, schedules a refresh or digest and reviews usage by tenant. FusionCharts operates storage, execution and delivery. | First integrate one host-owned HTTPS endpoint returning authorized aggregates. Add scoped job identity, retries, quotas, deletion and revocation. Fund a service pilot only when two buyers commit to its incremental price and the cost model has a credible 70% gross margin. |

**First service workflow.** A host registers a dataset ID, schema version, metric definitions and an approved aggregate endpoint. A signed-in viewer receives a short-lived, scoped embed session. A report saves its definition and authorized audience. A scheduler later fetches a fresh, restricted slice using a revocable job identity, executes the same versioned operations and renders a brief with an “as of” timestamp. Reauthorize the destination and current recipients at send time. An expired permission suspends the job.

**Storage and billing.** Start by storing report definitions and job metadata. Cache aggregates only with an agreed retention window and tenant boundary. Identify each run by tenant, job and scheduled time. Pin the data revision on its first successful fetch and deduplicate deliveries per recipient and run. Expose freshness, deletion and usage to admins. Price-test an annual platform fee plus successful scheduled runs. Compare realized gross margin, retention burden and support hours to the SDK product before adding warehouse connectors or storing raw rows.

**Portfolio leverage.** Offer FusionGrid as the large interactive data view once a buyer needs it. FusionTime can supply schema and time-series semantics after its visible-bucket adapter passes fixtures. FusionExport can render an image or PDF inside a server job. Its server dependency belongs in the managed-service budget. [FusionGrid installation](https://www.fusioncharts.com/dev/fusiongrid/installation/install-fusiongrid) · [FusionTime data engine](https://www.fusioncharts.com/dev/fusiontime/fusiontime-data-engine/fusiontime-methods) · [FusionExport overview](https://www.fusioncharts.com/dev/exporting-charts/using-fusionexport/overview)

## Feature priorities after the pilot

| Priority | Feature and user value | Trigger or prerequisite |
| --- | --- | --- |
| First extension | **Named metric definitions and permissioned breakdowns.** A host-supplied aggregate data provider answers “by product” when the chart has only a total. A weighted conversion rate can use its numerator and denominator. | Multiple real questions blocked by the same missing dimension. Start with one signed-in host endpoint and one dimension. Verify row and column restrictions on the host. |
| First extension | **Reusable mappings and saved views.** A developer promotes a corrected mapping to versioned config. A manager can reopen the same question next week and identify changes in data or schema. | Two partners repeat the same mapping or investigation across sessions. Store a view definition. Label “live” and “as of” explicitly and reauthorize the viewer. |
| First extension | **FusionTime and guarded outlier detection.** Identify an unusual point with the baseline, method and evidence visible. | Validate the plotted bucket, cadence, missing intervals and a minimum-history rule. Test false positives on partner history before enabling proactive badges. |
| On demand | **Local CSV import.** An analyst pastes or drops a tabular export into the same row-based explorer and confirms the detected fields. | Two partners need file onboarding. Start with one format, a delimiter/locale preview and the same inference and privacy tests. |
| Studio extension | **Linked filters, report templates and role-based publishing.** A vendor ships one reusable customer-review report across tenants. | Stable metric IDs, explicit join keys with known cardinality and a published view schema. Names that happen to match are only suggestions. |
| Analytics extension | **Forecast and what-if.** A manager compares a baseline projection and a declared scenario. | Backtests on held-out periods must beat a naïve baseline for the supported series class. Validate interval coverage. Scenario inputs and formulas must be supplied by the host. |
| Managed extension | **Digests, alerts and secure sharing.** The service delivers a repeatable customer report and an authorized link. | Scoped background access, freshness policy, revocation, redelivery and unit economics for the chosen channel. Start with one delivery channel. |
| Enterprise extension | **Bring your own model, private deployment and read-only agent tools.** A qualified customer can operate the planner or query authorized saved results through MCP. | Obtain a funded deployment requirement. Implement a second provider only against the same intent and egress tests. Remote access needs a service-side dataset or approved snapshot. |
| Segment-specific | **Maps, Gantt, dual-axis charts, multilingual questions and presentation export.** | Prioritize a paid use case with representative fixtures. Validate map keys, task dependencies, axis units or language-specific intent quality for the relevant feature. |

**First implementation ticket.** On a partner’s permitted monthly revenue dashboard, attach the same local build before and after chart render. Ask for the change, open the exact operands, refresh March, and verify that the prior answer expires. Then supply four region-month rows and reproduce the signed breakdown. Passing that ticket demonstrates the proposed product with or without a model.
