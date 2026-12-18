# FusionLens AI
## Product strategy, use cases and delivery plan

**Decision draft · 3 December 2026 · FusionCharts portfolio**

### Product decision

Build FusionLens as an **embeddable AI analyst for operational software**. A user starts with a cell, a chart, a set of reports or an approved dataset. Lens takes the question, chooses a verifiable analysis, presents the answer and lets the user inspect the records and assumptions. The software vendor can embed that experience inside its existing product. The same user can open a dedicated browser workspace for longer investigations.

The **first buyer** is a B2B software vendor with a customer-facing finance or operations portal, recurring customer reviews, and an existing way to fetch data under the signed-in user’s permissions. The VP of Product owns the purchase, an integration engineer installs it, and an account manager, controller or operations lead uses it. Start with current FusionCharts customers for distribution. Let other vendors start by passing a table or registering a metric endpoint. FusionCharts renders the new charts Lens creates.

In the **first paid workflow**, a collections lead investigates a change in overdue receivables across a chart and an aging table, identifies the customers that account for it, and produces a brief for the customer review. The **second pilot** uses the same engine for inventory exceptions in a distributor portal. A second vertical tests whether the product travels across industries without custom analysis code for every customer.

**What changes from the December 2 MVP.** The local operations, typed data, revision tracking, Show work and Copy brief are the foundation. The existing schema defines an optional managed intent parser. This proposal adds a customer-controlled model connection, planning across approved sources, optional narration from permitted evidence and a workspace for batch analysis. The local package and the extensions are proposed work. The delivery plan gives separate estimates for the local foundation and the BYOK extension.

[Documented buying patterns](#what-real-implementations-tell-us) · [Eight entry scenarios](#the-eight-requested-scenarios) · [Use-case catalog](#use-cases-by-system-and-decision) · [Customer-owned AI](#how-customer-owned-ai-works) · [Data partners](#enrichment-and-potential-partners) · [BI migration](#replacing-a-thin-bi-implementation) · [Delivery and economics](#delivery-and-commercial-plan)

### What real implementations tell us

| Public evidence | What it suggests for FusionLens |
| --- | --- |
| **Basware** embedded Tableau in its procurement-to-payment SaaS. Its own benchmark dashboard names invoice processing days, touchless processing and on-time payment among its KPIs. [Customer story][basware] · [Basware’s dashboard][baswaremetrics] | A software vendor already owns the customer relationship, the screen and the metric. Offer an explanation of the tenant’s invoice or payment change in that screen. Industry benchmarking becomes a later paid extension. |
| **Catalyst Cloud** used Qlik to build Coeus SEP, a supplier portal for builders’ merchants. Qlik describes sharing sales and stock information with suppliers, including the original Travis Perkins use case. [Qlik case study][catalyst] | A supplier review cuts across sales, stock and financial measures. The user must see their own account across all three. This is a stronger test for a batch workspace than showing three unrelated charts. |
| **Ingenico** connects systems including SAP and Salesforce to Anaplan for demand and supply planning. **Circle K** uses station- and product-level scenarios in its supply planning. [Ingenico][ingenico] · [Circle K][circle] | Add read-only scenarios with visible assumptions. An operations user can ask what happens if a receipt moves two days. The host planning system owns the official plan and approvals. |
| **GitLab’s public sales handbook** describes quarterly business reviews that examine the forecast and upcoming sales plan. Salesforce Pipeline Inspection exposes changes such as amounts, close dates and stages. [Operating handbook][gitlab] · [Salesforce workflow][sftrail] | A recurring review gives the product a natural reason for a return visit. Resolve “what slipped?” using historical snapshots and save the question, time window and metric definition for next week. |
| **Jacobs** describes a customer-facing platform built with Power BI and Microsoft Fabric. Its project data had been scattered across APIs, databases and storage, and its solution includes multi-tenant access. [Microsoft customer story][jacobs] | A visually simple page can depend on substantial data engineering and authorization. Qualify an individual embedded report for replacement and price the actual avoidable cost. |

**Competitive implications.** Tableau Pulse defines metrics, time behavior and dimensions. Tableau also demonstrates the usefulness of details on hover. Sigma lets organizations configure external AI providers. Snowflake supports a repository of verified questions and queries. AG Studio shows how visual authoring works over application data. BYOK, chat and a dashboard canvas already have precedents. The proposition worth testing is the combination of **a selected cell or chart as the starting point, existing host permissions, cross-source investigation and a brief whose figures reconcile**. [Tableau Pulse][pulse] · [Viz in Tooltip][viz] · [Sigma AI providers][sigma] · [Snowflake verified queries][vqr] · [AG Studio][ag]

**Where the incumbent is the better fit.** A company whose users already work in a curated warehouse assistant can use that assistant for internal Q&A. Databricks Genie and ThoughtSpot Spotter both support supplying business context for such questions. A company that needs planners to write back and approve a coordinated operational plan has a substantial Anaplan use case. Prioritize a FusionLens sales opportunity when the user spends their day in the vendor’s own application, needs to start from a selected record, and must share the result with a particular customer. [Databricks Genie][genie] · [ThoughtSpot Spotter][spotter] · [Ingenico on Anaplan][ingenico]

These sources document workflows and implementations. The proposed priority, commercial demand and delivery estimates are product judgments. The named companies are examples of how buyers work. A FusionLens purchase or partnership would need direct validation.

For acquisition, prioritize vendors whose customers currently export a report to finish the review. Salesforce and Shopify already explain several native metrics. Their best opportunity for Lens is an embedded question that draws on another approved dataset or produces a customer-ready brief. [Salesforce Pipeline Inspection][sftrail] · [Shopify analytics][shop]

### The eight requested scenarios

| User situation | What they actually do in Lens | First deliverable and boundary |
| --- | --- | --- |
| **1. I host my own data.** | The developer registers an authorized HTTPS metric endpoint, warehouse view or in-memory rows. The analyst chooses the source and asks a question about its measures. | **Pilot** delivers a host callback and one query contract for PostgreSQL, BigQuery, Snowflake or ERP-backed services. The host executes the query. A dbt metric or existing authorized view can supply the answer. [dbt][dbt] · [BigQuery][bq] |
| **2. I want to analyze a table on the fly.** | Select cells, rows or a column, right-click **Analyze in Lens**, then choose the selection or the full filtered result if the host offers it. A keyboard menu and a touch action open the same view. | **Pilot** supports semantic HTML tables and a host grid selection callback. Prototype a Handsontable adapter for the first partner already using it. **Expansion** adds a managed browser extension for other approved sites, with an explicit user gesture and a scope preview. [Handsontable][hot] · [AG Grid][grid] · [Chrome activeTab][chrome] |
| **3. I have many tables and charts.** | Open the source picker, select the reports for this review and run one batch. Inspect aligned periods, coverage, duplicate measures, changes and exceptions. Open any result at its source. | **Pilot** runs up to three registered sources for one tenant in a single interactive review. **Expansion** adds larger saved batches, comparison with a prior run and resumable jobs. Unrelated measures can be reviewed side by side. Joining them requires declared keys and grain. |
| **4. I need public, private or premium context.** | The user asks for an exchange-rate comparison, an explanation from an internal memo or a licensed peer benchmark. Lens previews the source, join and permitted use. | **Pilot** tests one public FX source with a finance partner. **Expansion** adds a permissioned private-document connector and a buyer-licensed commercial dataset. Comparisons, document statements and hypotheses each retain their own evidence. [ECB][ecb] · [Microsoft Graph][graph] · [APQC][apqc] |
| **5. I want options only on hover.** | A chart reveals **Explain point**, **Compare** and **Add to workspace** on hover or keyboard focus. Touch users get a compact actions button. Opening a menu costs zero model calls. | **Pilot** provides a configurable host entry on a chart or mark. Preserve native chart interactions. Keep the action reachable while the pointer moves to it and dismissible with Escape. [Tableau][viz] · [W3C][focus] |
| **6. I want Lens to have its own UI.** | Open a full-page analyst workspace. Choose authorized sources, inspect inferred fields, ask follow-ups, compare evidence and copy a review brief. An engineer can mount this on the host’s `/analytics` route. | **Pilot** delivers a reusable full-page component with a source list, conversation and evidence. **Expansion** adds an independently addressable workspace with SSO, named investigations, revision history and team access. [AG Studio][ag] · [Luzmo embed authorization][luz] |
| **7. I want Lens in a popup.** | A host button opens a modal containing the current row, selection or chart point. The user can finish there or promote the investigation to the workspace with its scope intact. | **Pilot** includes a host-controlled in-page modal and side panel over the same session. Trap focus while the modal is open and return it to the trigger. Keep persistent source credentials outside the UI. [W3C dialog pattern][modal] |
| **8. I want to replace a thin Tableau, QlikView or Power BI implementation.** | Inventory one embedded page, reuse its governed metrics, recreate its filters and reader workflow in Lens, compare results under real roles and switch traffic behind a feature flag. | **Expansion** offers one facilitated migration per early customer. Best candidate is a read-only customer report with a few KPIs, known filters and an accessible data contract. [Power BI shared models][pbi] · [QlikView set analysis][qset] · [Tableau filter order][lod] |

A right-click menu, hover action, popup and full-page route are presentation choices. A **single analysis session** should follow the user between them, carrying source IDs, selection, filters, cutoff, permissions and evidence revision. A prospect with no existing chart can start in a local preview by pasting a table with headers. A prospect with hosted data connects their first query through the same preview using a server-side adapter. The developer can then embed the approved view in their app. This prevents four independent products from emerging around the same calculation.

### Use cases by system and decision

Stages indicate the earliest product version that can support the described workflow, assuming the customer supplies the stated data. References identify the underlying workflow. The questions and outputs are proposed FusionLens experiences. Validate the first integrations with a finance vendor and a distributor using host-provided data. Other Pilot rows illustrate how the same capabilities could serve additional systems.

| Stage | User and system | Question and minimum evidence | Decision or deliverable |
| --- | --- | --- | --- |
| Pilot · first | Collections lead, **SAP S/4HANA Finance** | “Which customers account for the rise in 60-day-plus receivables?” Two as-of balances by company, customer, aging bucket and reporting currency. | Signed change by customer, reconciled with the total. Open invoice references where the host permits. [SAP receivables][sap] · [SAP Fiori reporting][saplearn] |
| Pilot | Controller, **Oracle NetSuite OneWorld** | “Which departments explain actual spend above budget?” Actual and approved budget by fiscal period, account, department, subsidiary and consolidation currency. | Ranked favorable and unfavorable amounts with sign convention. Freeze budget revision and consolidated scope. [NetSuite budgeting][net] · [OneWorld currency][netcurrency] |
| Pilot · second vertical | Inventory planner, **Dynamics 365 Business Central** | “Which SKU/location first goes short before its confirmed receipt?” On-hand balance, dated scheduled receipts and dated gross requirements in the same unit. | First projected deficit, responsible events and link to documents in the host. A snapshot alone yields an on-hand comparison. [Business Central availability][bc] |
| Pilot | Revenue operations manager, **Salesforce Sales Cloud** | “Which opportunities moved out of this quarter since last Friday?” Stable opportunity ID, amount, stage and close date at both snapshots. | Separate slipped, newly created and amended deals. Do not count the same opportunity twice in a net bridge. [Salesforce Pipeline Inspection][sftrail] · [GitLab QBR][gitlab] |
| Pilot | Service delivery manager, **ServiceNow ITSM** | “Which queues have the largest rise in incidents nearing SLA?” Consistent breach definition, assignment group, observation date and eligible population. | Ranked queues and underlying counts. Compare percentage points only with matched denominators. [ServiceNow dashboard][snow] |
| Pilot | Merchant, **Shopify** | “Which products have high sell-through and little stock left?” Product/variant, location, stock, sales window and source data date. | Shortlist for replenishment with the formula and freshness of both measures. [Shopify inventory metrics][shop] |
| Pilot | Analyst, **internal PostgreSQL app, BigQuery view or Snowflake-backed SaaS** | “Show the largest change for my customers using our definition of revenue.” Approved metric, permitted dimensions and time bounds. | Select the right metric, submit a bounded aggregate query, inspect result and cite its revision. [PostgreSQL row security][pg] · [BigQuery authorized views][bq] · [Snowflake verified queries][vqr] |
| Pilot | Account manager, **B2B supplier portal** | “Across this supplier’s sales, stock and overdue deliveries, what merits a review?” Three registered datasets, one supplier ID, source-specific dates and control totals. | Batch exception list and copyable review agenda with separate denominators. [Catalyst Cloud portal][catalyst] |
| Pilot | Business analyst, **an Excel export or authorized HTML table** | “Chart these two fields and show the largest change.” A selected range or pasted rows with headers, comparable units and a confirmed date/category. | Suggest a chart with the field mapping visible. Open its supporting table, change the measure, and promote the investigation to a browser workspace. [Excel Analyze Data][excel] · [AG Studio][ag] |
| Expansion | AP operations analyst, **Basware invoice data quality** | “Which supplier fields require manual corrections most often?” Original and corrected values or approved change counts, supplier scope and invoice volume. | Rank correction counts and rates separately. Show the observed denominator and the field causing rework. [Basware data quality][quality] |
| Expansion | Procurement analyst, **SAP purchase orders and invoices** | “Which invoice prices differ from the agreed PO price?” Matched PO line, invoice line, units, quantities, currency and tolerance. | Flag verifiable price/quantity differences. Cite the approved contract excerpt if document access permits. [SAP invoice variances][variance] · [SharePoint search][graph] |
| Expansion | AP process owner, **Basware or ERP AP plus APQC** | “How do our invoice approval days compare with a relevant peer group?” Matched clock start/end, statistic, industry cohort, observation period and licensed comparator. | Peer comparison with cohort size/coverage when supplied. Approval time and payment-transmission time appear as separate measures. [Basware metrics][baswaremetrics] · [APQC measure][apqc] |
| Expansion | Account lead, **NetSuite or SAP plus SharePoint** | “Does a customer dispute explain part of the movement?” Current receivables, invoice ID and a permitted, dated case note. | Show the amount tied to that invoice and the note’s claim. Leave the remainder open for investigation. [SAP receivables][sap] · [Graph delegated permissions][delegated] |
| Pilot · one agreed currency pair | Finance analyst, **multi-currency ERP plus ECB** | “What would the movement look like at a constant reference rate?” Source-currency balances for both periods, a declared base currency and rate convention. | Actual and constant-rate views with published date, calculation and reconciliation. The ERP’s booked rate stays authoritative for reported accounts. Expansion adds self-service setup for additional currency pairs. [ECB reference rates][ecb] · [NetSuite currency context][netcurrency] |
| Expansion | Retail category manager, **Shopify or distributor POS plus NIQ** | “Did our category underperform the measured market?” A matching category, channel, geography, time window and licensed data coverage. | Own sales growth versus covered market growth. Calculate market share only when the numerator belongs in the denominator. [Shopify analytics][shop] · [NIQ retail measurement][niq] |
| Expansion | Supply planner, **Business Central or SAP plus a planning model** | “If the inbound receipt arrives two days earlier, which shortage disappears?” Host-approved balance equation, dated events and explicit changed assumption. | Side-by-side baseline and hypothetical balances. Save the scenario separately and link to the host for execution. [Business Central][bc] · [Ingenico][ingenico] |
| Expansion | SaaS product owner, **embedded Tableau, QlikView or Power BI** | “Can this customer portal page run in Lens?” Inventory of KPIs, definitions, access roles, filters, exports and interaction dependencies. | Costed migration decision and a shadow report with parity evidence for each role. [Tableau][lod] · [QlikView][qacl] · [Power BI][pbiaccess] |
| Managed | Portfolio operations lead, **multi-site or multi-tenant reporting** | “Every Monday, rerun the approved review and send each customer its own exceptions.” Versioned report, revocable job identity, fresh inputs, recipient rights and delivery rules. | A timestamped brief per authorized recipient, with failed or stale sources shown and retry-safe delivery. [Jacobs customer platform][jacobs] · [Luzmo authorization][luz] |

### What the AI actually does

A customer is paying to reduce the work between a question and a decision. A general chat box that rephrases the chart title would be a weak reason to install another SDK.

| User asks | Model’s job | Deterministic or host-owned job | What appears on screen |
| --- | --- | --- | --- |
| “Why did overdue balances jump?” | Resolve the intended aging measure, suggest the comparison period and choose a permitted breakdown. Ask which meaning of “overdue” applies if several qualify. | Query the same tenant and currency twice, compute signed contributions and reconcile with the control totals. | Verified movement, contributing groups, offsets and **Show work**. A business cause needs separate evidence. |
| “Look at these three reports and flag what I should bring up.” | Propose an investigation plan, detect duplicated metric references, and order eligible findings by the host’s materiality rules. | Check dates and permissions per source. Compute each result once. Rank materiality within comparable units and apply the approved priority rule across metrics. | One exception list with source coverage, a reason each item was selected and a link to the original slice. |
| “Does the contract or market data change that interpretation?” | Identify a permitted document or series, propose a match and summarize attributed evidence. | Resolve entity, dates, entitlements and units. Retrieve the exact version and compute any adjusted figures. | Measured changes, attributed explanations and unresolved questions, each with its own evidence. |
| “What if delivery arrives Tuesday?” | Translate the request into a proposed change to one named assumption. | Recompute the host’s approved formula on a temporary scenario. Check units, bounds and event order. | Baseline, scenario, delta and the precise changed assumption. The user decides whether to take action in the source system. |
| “Write this up for my customer.” | Draft a short audience-appropriate brief using claim references. | Resolve each numeric statement, direction, entity and date to verified facts. Recheck sharing rights for citations and external benchmarks. | Editable text with figure-level provenance, source dates and a permission-aware share or copy action. |

The following two demonstrations use synthetic data.

**Receivables review.** The ERP’s two closed snapshots show $360,000 and $420,000 in 60-day-plus receivables. Customer A moves from $160,000 to $240,000, B from $120,000 to $90,000, and C from $80,000 to $90,000. Ask “Which customer accounts for the increase, and what do we know about it?” Lens reports **+$60,000 (+16.7%)**, with A **+$80,000**, B **−$30,000**, and C **+$10,000**. An authorized note referencing a $50,000 invoice can establish that it was disputed on a stated date. Establishing how much of the *change* that invoice explains also requires its prior and current aging-bucket membership. An unavailable note leaves the numeric answer intact.

**Inventory review.** A location opens Monday with 90 units, needs 60 Tuesday and 50 Wednesday, and expects 40 Thursday. The projected balances are **30, −20 and 20**. In the proposed scenario the 40 units arrive Tuesday before demand. The balances become **70, 20 and 20**. The first deficit disappears while the ending inventory is identical. Lens shows the two dated event schedules. This tests that a model can understand the question while the arithmetic and event ordering remain reproducible. Dynamics documents the underlying on-hand, receipts and requirements relationship. [Business Central][bc]

### The browser and workspace experience

1. **Start in context.** The host passes the source, selected fields, rows or chart mark, filters, revision and viewer session. The user sees the actual population, for example “40 selected rows” or “all 1,847 matching records.” When the total is unknown, show “40 loaded rows, total unknown.” A virtualized grid returns its selection through its own data API. An HTML-table adapter is suitable for the cells it can actually read. [AG Grid context menu][grid] · [Excel Analyze Data][excel]
2. **Confirm meaning when needed.** Infer dates, measures, categories and likely IDs locally. Ask before interpreting an ambiguous date, adding a balance across dates or treating a decimal as a rate. Add per-field display labels, business aliases and approved formulas. Users should see **Overdue receivables**, while the host can retain `ar_over60_usd` as its stable metric ID.
3. **Choose scope and cost.** A single chart opens a drawer by default. A host action can open a modal. **Open in workspace** preserves the current result. The full-page layout has a source navigator, question/plan area and evidence panel. An administrator chooses permitted source classes and the customer model deployment. The runtime exposes any additional cost or external retrieval before a batch or enrichment runs.
4. **Review a batch.** Each source card shows its tenant, cutoff, grain, currency, metric version and status. The user can exclude a stale source or pin a common period. Canonical metric and snapshot IDs let a chart and the table that feeds it count once. Same dates alone do not authorize a join. A one-to-many relationship can support a drill-through while being ineligible for summing the parent amount.
5. **See partial results.** Give each step a status, timeout and cancel action. Reuse an identical authorized result within the run. “Two of three sources completed. Deliveries are current to Thursday and were omitted from the Friday comparison” is a usable outcome. Refreshing a source invalidates dependent claims. Navigation and copying work with keyboard and touch. [W3C hover guidance][focus] · [W3C modal guidance][modal]
6. **Keep the investigation.** A saved investigation records metric IDs, transformations, data revisions, provenance and approved filters. Reopen live or, if the contract permits a retained snapshot, as-of. A new viewer must pass the host’s permissions. Start with a copied brief and an in-session trail. Add shared, revocable links with team persistence.

**A browser extension is a distinct distribution bet.** Inside an application, a first-party “Analyze in Lens” action can receive real field labels and the entire authorized result. On another site, an extension should act only after invocation, preview the selected visible table and offer “paste or upload an authorized export” for canvas, inaccessible frames or partially rendered grids. Exclude hidden cells by default. Enterprise administrators can allowlist sites. The initial customer-owned credential lives in the organization’s relay. A future personal edition would need its own server-side or local-companion credential store. [Chrome activeTab][chrome]

### How customer-owned AI works

**Default deployment.** The software vendor installs the Lens client and a small relay in its own backend. The vendor can use its own model account across selected tenants or let a tenant administrator bind that tenant’s own account. A signed-in end user inherits the applicable policy. The browser receives a short-lived first-party session. Store the model credential in the customer’s secret manager and invoke the model from the relay. The provider bills that model account. An enterprise with Microsoft Foundry can also use an approved workload identity. [OpenAI key guidance][openai] · [Microsoft Foundry authentication][azure]

| Policy profile | What the configured model may receive | Supported experience |
| --- | --- | --- |
| **Local** | No model request. | Deterministic suggestions, metrics and evidence. This is the install default before a customer configures AI. |
| **Plan** | On explicit Ask, the user-entered question plus approved operation names and metric aliases or opaque IDs. A typed question may itself contain sensitive text. | Natural-language planning, follow-ups and suggested checks. Local or host execution renders a templated, verified answer. |
| **Explain** | The Plan envelope plus explicitly permitted aggregate facts with units, dates and claim IDs. Min/max and small groups can identify records. Suppress restricted groups before constructing the packet. | A narrated investigation and audience-specific brief. Verify every numeric statement and maintain a local rendering fallback. |
| **Enrich** | Only the permitted provider’s minimal lookup parameters. Sending an authorized document excerpt or licensed fact onward to a model requires a separate source-specific grant. | Source-cited comparisons and explanations. The UI can display a restricted source result directly when model narration or export is prohibited. |

**Execution boundary.** The relay derives tenant, viewer, model, region, exposure policy and spending cap from the authenticated session. It issues typed read operations such as `comparePeriods`, `rankChanges`, `getDocumentExcerpt` and `getReferenceSeries`. Retrieved notes and external text are evidence inputs. Only the server’s allowlist can select tools, sources and destinations. An adapter validates source, dimensions, time window, cardinality, grouping, data revision and estimated cost. The host executes a parameterized operation on an approved view under its access rules. Existing dbt definitions or verified Snowflake queries can anchor those operations. Credentials for the model, customer data and licensed feeds are separate grants. [dbt Semantic Layer][dbt] · [Snowflake verified queries][vqr] · [NetSuite role restrictions][netroles]

**Operating the connection.** Start with one tested provider adapter, proposed OpenAI project credentials. Switch the first implementation to Microsoft Foundry if both paid design partners require it. Admin setup includes a connection test on synthetic data, model selection, secret rotation, per-tenant daily and per-run budgets, and an immediate disable control. Track provider usage, query cost, latency and errors separately from FusionLens licensing. Enforce max calls/tokens and query budget before execution. Deduplicate a retry within tenant, viewer and run. A failed provider leaves the local tools available. Provider retention and residency depend on the customer’s account, endpoint and agreement. [OpenAI data controls][retention] · [Sigma’s external-provider implementation][sigma]

**Future managed option.** Some buyers will want FusionCharts to operate the relay. Test this as a separate hosting offer with tenant-scoped secrets, rotation, deletion, region and audit commitments. A customer’s model key covers its inference bill. FusionCharts would still operate compute, queues, storage and support. Start with the customer-hosted relay to establish whether buyers value the analysis itself.

**Proposed configuration.** This is a v2 design example. Today’s v0.2 schema validates only `off` and `intent`. Use a new schema version for customer-model mode. Keep fields such as endpoint credentials and external-source permissions in the server configuration.

```json
{
  "schemaVersion": 2,
  "attach": "manual",
  "ai": { "mode": "customer", "tokenEndpoint": "/api/lens/session" },
  "ui": { "entry": "hover", "surface": "drawer" }
}
```

| Integration choice | Minimum | Default after enrollment | Advanced use |
| --- | --- | --- | --- |
| Input | Authorized rows or one chart instance | One source with a scope badge and visible revision | Host registers additional source IDs, query adapters, valid joins and control totals. |
| Entry | Host button or chart action | Hover/focus on opted-in charts, touch button, drawer on activation | Table context menu, modal, full-page workspace, or host-rendered entry. |
| Model | Customer relay and one provider credential or approved identity | Plan profile. Cloud calls follow an explicit user action. | Per-tenant Explain policy, permitted document sources and licensed-data restrictions. |
| Results | Verified answer and Show work | In-session brief under the host’s session | Saved reviews, team sharing, authorized exports and scheduled reruns. |

#### Drop-in configuration on three real screens

| Screen | Smallest useful setup | What the viewer gets by default | What the host can unlock |
| --- | --- | --- | --- |
| Existing FusionCharts revenue chart | Install the local script on an approved route. Opt this chart into hover actions and register the relay to enable English questions. | Hover, keyboard focus or the touch button reveals an action. Selecting a point opens a drawer scoped to the visible series and dates. | Supply a region breakdown, period boundaries and an additive measure to answer which regions account for a change. |
| Order table in a customer portal | Pass the element and authorized rows to `lens.explore(element, rows)`. For a virtualized grid, wire the host’s context menu to its selection callback. | Right-clicking a selection opens a modal that shows the selected population, proposed fields and eligible questions. An empty selection uses the full authorized result only if the host offers it and the user selects it. | Map invoice ID as a private evidence key, order amount as a currency measure, and a document route for authorized drill-through. |
| Full-page supplier review | Register sales, on-hand stock and deliveries as separate sources. Give each a metric definition, cutoff, units and an authorized query. Mount the workspace on the host’s analytics route. | Show each source’s coverage and display material changes independently. The planner can suggest which finding to investigate first. | Declare supplier/product keys, grain and compatible periods for a cross-source question. Limit sharing to authorized values and recipients. |

**Recognition rules.** Sample up to 256 evenly spaced rows locally to propose a mapping. Validate the selected fields against the full authorized scope before running the operation. For a remote source, the host can supply a typed response and control totals for that scope. A 40-row browser viewport stays labeled as such. A valid host declaration takes precedence, followed by adapter metadata, a confirmed mapping and finally value inference. Conflicts disable the affected operation and identify the exact field to fix.

| Observed columns | First view or question | Meaning that needs confirmation |
| --- | --- | --- |
| ISO date and one number, one row per date | Chronological line and period comparison | A number may be a balance. Enable sums over time only for approved additive measures. |
| Category and one numeric observation per category | Ranked bar for 2–20 categories, otherwise a sortable table | Repeated category keys need a grain and aggregation rule. |
| Percent values or a numerator/denominator pair | Percentage-point change between compatible rates | A combined rate needs approved numerator and denominator totals. A bare decimal provides no scale. |
| A leading-zero SKU, postal code, account number or a mixed date such as `03/04/2026` | Preserve the original value. Treat likely IDs as private keys and offer a mapping control for the date. | The host declares a key’s intended use and the calendar/format. The model cannot approve an inference or expose a private key. |
| Multiple measures, currencies or dates with equally plausible meanings | Evidence table and a field picker | The user picks a measure or date. A common currency and explicit conversion policy unlock cross-currency comparison. |

**Baseline gaps to close during the already-approved local work.** Add a display `label` and aliases while binding evidence to stable field IDs. Define a local English phrase set for summary, rank, compare and contribution including ambiguous and unsupported variants. Put the 30 partner questions in a regression corpus alongside the 120-case target. Implement cross-field, real-calendar-date and declaration/partition validation in the SDK. Then run the same corpus through local and BYOK planning to measure what the model adds.

### Enrichment and potential partners

An external fact is useful when Lens can explain **what it was matched to, as of when, in which unit, and under whose rights**. Build a catalog of approved sources. Each entry declares coverage, stable lookup keys, grain, update schedule, revision handling, required credentials, attribution and permitted destinations. Put those fields next to the result. For open-ended questions such as “Did our supplier announce a plant closure?”, support an approved filing or publication search with a dated excerpt and a link. The user can distinguish a public announcement from a measured change in their own deliveries.

#### Public and customer-private sources

| Source | Concrete use | Match and limitation |
| --- | --- | --- |
| **ECB euro reference rates** · first public pack | Compare native-currency movement with a constant-FX view of a NetSuite or SAP metric. | Currency pair, date, quotation direction, rate policy and provenance. Declare the holiday fallback. The ECB publishes reference rates for information and specifies reuse conditions including attribution. [Rates][ecb] · [Reuse policy][ecbreuse] |
| **Eurostat HICP** | Compare a retail category’s local-currency growth with an inflation index, or calculate a real-growth scenario using a chosen index. | Match geography, category, frequency, index base, release vintage and revisions. Show a general consumer basket as context where a category-specific match is unavailable. [Eurostat methodology][euro] |
| **GLEIF LEI data** | Resolve legal entities for public company or group-level context. | Prefer an exact LEI. Route fuzzy names or conflicting parent relationships to review. Preserve unmatched entities and the reporting date. [GLEIF API][gleif] |
| **NOAA GHCN-Daily** | Compare stockouts or store traffic with observed precipitation or temperature. | Map location to a station, local date, unit, station distance, variable coverage and quality flags. Show association and missing observations. [NOAA daily observations][noaa] |
| **SEC EDGAR** | A buyer asks whether a public supplier disclosed an event around the time its delivery performance changed. | Match the legal entity to its CIK, filing/accession, filed date and reporting period. A filing is an attributed source. Private suppliers can have no matching filing. [SEC APIs][sec] |
| **Customer’s SharePoint, OneDrive or case system** | Cite an invoice dispute, promotion calendar, signed policy or service incident behind a movement. | Use delegated access or a host ACL-aware retrieval API, document/invoice IDs, version and quoted location. Recheck access for each reader. External reference services receive only the lookup data they need. [Microsoft Graph search][graph] · [Delegated permissions][delegated] |
| **Customer’s ERP, CRM or semantic layer** | An authorized customer breakdown, bookings bridge or budget revision adds a fact missing from the chart. | Start with one host aggregate endpoint. Preserve the customer’s metric version, row scope and as-of time. A service identity must reproduce the end user’s effective scope. [dbt][dbt] · [NetSuite roles][netroles] · [BigQuery views][bq] |

**An acceptance test for public enrichment.** Use synthetic rates of 1.10 and 1.20 USD per EUR. A move from USD 110,000 to USD 132,000 is EUR 100,000 to EUR 110,000 at the two respective rates. At the first rate, the later amount is EUR 120,000. The bridge is **+EUR 20,000 at constant FX, −EUR 10,000 rate effect, +EUR 10,000 net**. Show the rate dates, direction and formula. Query the public source by pair and date only. Keep the tenant’s balances in its authorized calculation environment.

#### Commercial data partner shortlist

These are proposed partner conversations. Start with one buyer who already holds the relevant subscription, test a narrow integration inside that customer’s tenant, and negotiate any broader OEM or distribution rights separately.

| Candidate and commercial route | First proposition | Feasibility question before funding |
| --- | --- | --- |
| **1. Dun & Bradstreet** · D&B Partner Program / Direct+ | For receivables, match a customer to a D-U-N-S number, verify hierarchy, then show an entitled payment-history indicator alongside the aging balance. PAYDEX describes prior payment experience. | Seek a sandbox for customers’ existing entitlements. Test subsidiary versus parent matching, stale signals and unmatched records. Obtain permitted fields, audiences, caching, AI processing and derived-output terms. [Partner route][dnb] · [D-U-N-S data exchange][dnbapi] · [Payment indicator][paydex] |
| **2. APQC** · benchmark data licensing contact | For AP analytics, compare invoice approval cycle time with one well-matched peer cohort. This adds a commercial answer the customer’s own ledger cannot supply. | Ask for a small dated benchmark extract with cohort definition, statistic and refresh cadence. APQC documents internal access and professional-services licensing. Confirm a separate software/OEM right for embedded display and model use. [Measure definition][apqc] · [Access routes][apqclicense] |
| **3. Meteomatics** · enterprise Weather API | A retail or distribution buyer compares delivery exceptions with local weather history and labels forecasts distinctly. | Trial a limited set of coordinates and weather variables. Confirm commercial terms for customer-facing derived indicators, caching, onward use and call volumes. [Weather API][meteo] |
| **4. NIQ Retail Measurement Services** · existing subscriber and NIQ commercial team | Compare a CPG customer’s category performance with a covered market and channel. Use the contracted category/product crosswalk and retail calendar. | NIQ’s published AI Enable terms restrict customer-facing use and external outputs. Treat a closed internal subscriber pilot and an OEM product as different negotiations. Obtain explicit rights before offering an external portal or AI-derived benchmark. [Retail measurement][niq] · [AI Enable terms][niqterms] |
| **5. S&P Global Energy / Platts** · market-data licensing team | A procurement customer compares unit purchase cost with the same commodity grade, region, delivery basis, unit and date window. | A benchmark may have a different basis from the physical purchase. Obtain the correct licensed series and terms for display, derived spreads, evidence exports and model exposure. Validate willingness to pay with an energy or industrial buyer first. [Market data and delivery][platts] |

**Two enabling partnerships serve different purposes.** CData has an OEM connectivity program. It is a candidate for reaching ERP systems after repeated customer demand justifies buying connector maintenance. Snowflake Marketplace can deliver datasets that a buyer has already licensed in its own account. The listing’s terms and the provider’s rights still govern use. Neither route supplies blanket redistribution rights across Lens tenants. [CData OEM][cdata] · [Snowflake listing requirements][market]

**Order of investment.** Build ECB first because the result is easy to reconcile. Test one permissioned private note next because it explains how a user moves from a numeric change to documented business context. Approach D&B first for a receivables design partner and APQC first for an invoice-processing design partner. Measure match coverage, definition alignment, rights granted, cost per investigation and the percentage of users who change their next action after seeing the enrichment. A premium API that adds background color but never changes a review is a weak subscription benefit.

### Replacing a thin BI implementation

Sell a **one-report migration assessment** to vendors that already own the underlying data and need a white-label customer experience. A dashboard’s visual simplicity says little about the complexity of its calculations or permissions. A product can also coexist with the incumbent when that platform still operates the semantic model.

| Incumbent | Suitable first report | Most important qualification test |
| --- | --- | --- |
| **Tableau** | A read-only customer KPI page with a known dataset, two or three filters and a detail table. Recreate it as a Lens view with questions and cited evidence. | Match context filters, level-of-detail expressions, table calculations, timezone, totals and row permissions. Tableau’s evaluation order can change a denominator even when the visible filter looks identical. [Tableau calculation order][lod] |
| **QlikView / Qlik Sense** | A supplier or customer portal sheet with a defined set of measures and a documented selection model. Start with one sheet and its drill-through. | Identify set expressions, alternate states, associative exclusions, data reduction and Section Access. An ordinary SQL filter can produce a different total. Validate the selected and excluded population for each test role. [QlikView set analysis][qset] · [Section Access][qacl] |
| **Power BI Embedded** | A thin report using a shared model whose owner can expose an approved metric result under each viewer’s identity. | Identify DAX filter context, effective identity, RLS/OLS, access to the model API, export rights and existing capacity commitments. Microsoft documents limitations for service principals using the Execute Queries API on RLS/SSO datasets. Verify the proposed access route on the customer’s model before quoting the migration. [Shared models][pbi] · [DAX][dax] · [Embed security][pbiaccess] · [Execute Queries limitations][qapi] |

**Qualification.** Green candidates have a named owner, governed data access, a small measure set, known filters and two test roles. Amber candidates have calculated measures, shared models, drill-through or export dependencies that the host can expose. Fund a short compatibility spike. Red candidates depend on writeback, complex planning approvals, unsupported semantic-model identity, entangled cross-report behavior or contractual restrictions. For those accounts, sell Lens alongside the existing report or start with another page.

**Migration proof.** Inventory the metrics, filter defaults, currency, timezone, blank handling, fiscal dates, exports, subscriptions and access matrix. Run both reports on the same frozen revision across at least two tenant/role combinations and representative filter states. Reconcile amounts at agreed precision, weighted rates at the agreed rounding, and every permission denial. Compare latency and time to answer the buyer’s actual question. Roll out behind a tenant-level switch and retain a short rollback window.

**Commercial qualification.** Calculate annual avoidable BI capacity/licence and support cost, plus the value of the premium reporting feature, less the Lens licence, cloud/warehouse usage and ongoing support. Estimate migration engineering separately. If the incumbent capacity stays contracted for other reports, its immediate cash saving may be zero. A buyer can still justify white-label control, better workflow or lower support load. Use their invoices and usage, not a generic per-seat savings claim.

### Delivery and commercial plan

**Risks that change the investment decision**

| Assumption to challenge | Earliest test | Product decision if it fails |
| --- | --- | --- |
| Customers will pay to investigate a change every week. | Watch three operators replay their last review. Record how often it happens, what they exported and how the finding affected a decision. Ask the owning vendor to buy the pilot. | If the work is occasional or fully served inside the ERP, recruit a different workflow before building a general-purpose workspace. |
| A second screen adds evidence. | Trace the first three dashboard sources to their metric and snapshot IDs. Count distinct measures, consistent cutoffs and keys that actually match. | If two panels just repeat the same metric, deduplicate them and show which missing source would answer the next question. |
| Using the customer’s model makes onboarding easy. | Have a design partner’s admin configure a least-privilege model account, an authorized endpoint and an allowed data profile in staging. Measure setup time and involve the purchasing owner. | If model setup is the barrier, test the local experience with the same operator and cost a hosted relay separately. If data access is the barrier, validate with an approved snapshot first. |
| Paid data or a BI migration improves the customer’s economics. | Obtain the exact audience rights and quote for one feed, or identify the actual reporting capacity or engineering work the buyer can retire. | Put investment behind a named buyer, a funding decision and a measurable outcome. An unlicensed benchmark or shared BI bill cannot fund the case. |

| Priority | What engineering and product deliver | Gate for the next investment |
| --- | --- | --- |
| **Local foundation and discovery** · prior draft estimated eight weeks to staging | Complete local operations, deterministic evidence, schema/runtime checks and chart lifecycle. In parallel, recruit three qualified software vendors, including a finance vendor and a distributor. Collect 30 real questions plus sanitized snapshots and current review outputs. | Two customers provide an endpoint or authorized export, a metric owner, two test roles and a person who conducts the review. Demonstrate the local case on their data. |
| **First BYOK pilot** · proposed 8–12 additional weeks for three engineers with shared design/QA | Weeks 1–3 of the increment cover one provider, relay, policy, budget and verified planning. Weeks 4–6 cover table selection, hover/focus, popup/drawer and a reusable full-page UI. Weeks 7–8 cover up to three registered sources, partial results and the customer brief. Reserve weeks 9–12 for ERP reconciliation, partner identity integration, a first ECB comparison and release hardening. | Two buyers pay for pilots and their users can repeat a real cross-source review in a later week and find each decisive operand. Start with host projections for SAP and Business Central. |
| **Workspace expansion** · estimate a further 6–10 weeks for the first selected increment | Use paid demand to select one increment from saved investigations and repeated foreground batches, a SharePoint document source, a thin-report migration or a read-only planning scenario. Add full workspace SSO when another app needs independent access. | At least two customers request the same extension, one funds it, and its permissions, cost and measurable user value can be demonstrated. Size each subsequent increment separately. |
| **Managed analytics service and premium distribution** · separate investment decision | Tenant administration, externally reachable signed embed sessions, report definitions, scheduling, job identity, retries, recipient authorization, deletion and usage billing. Evaluate licensed data packs and FusionExport rendering when the output needs images or PDFs. | Two buyers commit to incremental service fees. Confirm data-provider rights, delivery costs and retention obligations. Simulate revocation, stale input and duplicate delivery before production scheduling. [Luzmo embed authorization][luz] · [FusionExport][fusion] |

**Staffing judgment.** One engineer owns the host data contract and calculations, one owns the SDK and workspace, and one owns the relay, policy and integrations. Keep one product owner accountable for partner access and one analyst/controller accountable for metric definitions. If development starts from zero and these stages run sequentially, the prior eight weeks plus the 8–12 week BYOK increment imply **16–20 weeks to the extended staging pilot**. Allow a further six weeks to observe paid use. These are elapsed-time hypotheses conditional on access to representative data. A customer gateway with no permitted aggregate endpoint is a discovery constraint, not a reason to build a warehouse inside the first release.

**Pilot scorecard and suggested thresholds.**

| Decision | Measure |
| --- | --- |
| Does AI earn its place? | Replay the same labeled real questions through local interpretation and BYOK. Target a 20-percentage-point improvement in correctly resolved, supported phrasing. Require correct entity, period, metric and authorization. Track abstentions separately. |
| Can users trust it? | Across the 120-case baseline plus new cross-source, permission and provider-failure fixtures, verify every displayed numeric claim against its source revision. Target at least 90% coverage of eligible questions and zero cross-tenant disclosures or forbidden provider packets in the test set. |
| Does batch save work? | Observe 10 operators completing the same review with their existing workflow and Lens. Target at least 30% less median preparation time, with 8 of 10 able to find the decisive source within one minute. Count partial/stale runs and repeated use. |
| Is the product commercially useful? | Two vendors pay for the pilot and at least one signs an annual extension. Have each buyer identify the purchasing reason from embedded answers, repeatable reviews, external context, authoring and replacement of an existing embed. |
| Is operation sustainable? | Record model tokens and spend billed to the customer, warehouse query cost, external data calls, FusionCharts service cost, onboarding and support time per app. Evaluate margin on FusionCharts revenue after its direct costs. |

**Pricing experiment.** Keep the original $1,500/six-week local pilot as a reference. Test a **$3,000 six-week BYOK design-partner pilot** for one named app, one customer relay, two use cases and hands-on reconciliation. Credit it toward a first-year app subscription if the buyer converts. Use $6,000/year from v0.2 as the comparison anchor and test a higher annual quote only when the buyer identifies measurable additional value. Under this deployment the customer pays its model provider and contracted data suppliers directly. Price operating scheduled jobs, hosted workspaces or sublicensed data separately after measuring their costs.

**Questions for the first three design partners.** Ask them to replay their last actual review, show the spreadsheet export or support ticket it produced, identify who owns the metric and its permissions, and show how a disputed result gets checked today. Obtain one expected answer and one legitimate access denial. Have the buyer choose between a paid in-product review pilot, an incumbent-report migration assessment and a premium benchmark add-on. Their choice determines which branch of the roadmap to fund.

**Release decision.** Fund the local foundation and the customer-hosted BYOK pilot around receivables and inventory. Make table selection, unobtrusive chart entry, popup and a three-source workspace variations of the same product. The evidence to fund broader Studio, licensed data or managed analytics is a repeatable customer decision, a verified source contract and a buyer who will pay for that additional capability.

[basware]: https://www.tableau.com/solutions/customer/basware-drives-innovation-and-engagement-over-2500-global-customers-embedded
[baswaremetrics]: https://customer.basware.com/en/features/new-dashboard-benchmarks
[catalyst]: https://assets.qlik.com/image/upload/v1749591474/qlik/docs/resource-library/customer-stories/resource-cs-catalyst-cloud-sep-en_jdcrpe.pdf#page=2
[ingenico]: https://www.anaplan.com/customers/ingenico/
[circle]: https://www.anaplan.com/customers/circle-k/
[gitlab]: https://handbook.gitlab.com/handbook/sales/qbrs/
[sftrail]: https://trailhead.salesforce.com/content/learn/modules/introduction-to-revenue-intelligence-for-sales-cloud/review-deal-health-with-pipeline-inspection
[jacobs]: https://www.microsoft.com/en/customers/story/1655187821653342085-jacobs-microsoft-fabric-power-bi-partner-professional-services-usa
[pulse]: https://help.tableau.com/current/online/en-us/pulse_create_metrics.htm
[viz]: https://help.tableau.com/current/pro/desktop/en-us/viz_in_tooltip.htm
[sigma]: https://help.sigmacomputing.com/docs/manage-external-ai-integrations
[vqr]: https://docs.snowflake.com/en/user-guide/views-semantic/verified-query-repository
[ag]: https://www.ag-grid.com/studio/javascript/overview/
[genie]: https://docs.databricks.com/gcp/en/genie/add-instructions
[spotter]: https://docs.thoughtspot.com/cloud/26.9.0.cl/spotter-ai-context
[shop]: https://help.shopify.com/en/manual/products/analytics
[dbt]: https://docs.getdbt.com/docs/use-dbt-semantic-layer/sl-architecture
[bq]: https://docs.cloud.google.com/bigquery/docs/authorized-views
[hot]: https://handsontable.com/docs/javascript-data-grid/api/options/
[grid]: https://www.ag-grid.com/javascript-data-grid/context-menu/
[chrome]: https://developer.chrome.com/docs/extensions/develop/concepts/activeTab
[ecb]: https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html
[graph]: https://learn.microsoft.com/en-us/graph/search-concept-files
[apqc]: https://www.apqc.org/resources/benchmarking/open-standards-benchmarking/measures/cycle-time-days-receipt-invoice-until-0
[focus]: https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus
[luz]: https://developer.luzmo.com/guide/dashboard-embedding--generating-an-authorization-token
[modal]: https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
[pbi]: https://learn.microsoft.com/en-us/power-bi/connect-data/desktop-report-lifecycle-datasets
[qset]: https://help.qlik.com/en-US/qlikview/May2024/Subsystems/Client/Content/QV_QlikView/ChartFunctions/SetAnalysis/set-analysis-expressions.htm
[lod]: https://help.tableau.com/current/pro/desktop/en-us/order_of_operations.htm
[sap]: https://help.sap.com/docs/SAP_S4HANA_CLOUD/918bca53037f408f91a2295d04ac16bc/4d808854c46ee75ee10000000a44176d.html?locale=en-US
[saplearn]: https://learning.sap.com/live-sessions/sap-fiori-analytical-apps-for-accounts-receivable-reporting-in-sap-s-4hana-cloud-public-edition-1
[net]: https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_158801165026.html
[netcurrency]: https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_N2125541.html
[bc]: https://learn.microsoft.com/en-gb/dynamics365/business-central/inventory-how-availability-overview
[snow]: https://www.servicenow.com/docs/r/it-service-management/incident.html
[pg]: https://www.postgresql.org/docs/16/ddl-rowsecurity.html
[excel]: https://support.microsoft.com/en-gb/excel/analyze-data-in-excel
[quality]: https://customer.basware.com/en/features/invoice-data-quality-dashboard
[variance]: https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/af9ef57f504840d2b81be8667206d485/4270b6531de6b64ce10000000a174cb4.html
[delegated]: https://learn.microsoft.com/en-us/graph/permissions-overview
[niq]: https://nielseniq.com/global/en/products/retail-measurement-services-rms/
[qacl]: https://help.qlik.com/en-US/qlikview/September2025/Subsystems/QMC/Content/QV_QMC/QMC_Users_SectionAccessManagement.htm
[pbiaccess]: https://learn.microsoft.com/power-bi/developer/embedded-row-level-security
[openai]: https://developers.openai.com/api/docs/guides/api-keys
[azure]: https://learn.microsoft.com/azure/foundry/foundry-models/how-to/configure-entra-id
[netroles]: https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1549964695.html
[retention]: https://developers.openai.com/api/docs/guides/your-data
[ecbreuse]: https://www.ecb.europa.eu/stats/ecb_statistics/governance_and_quality_framework/html/usage_policy.en.html
[euro]: https://ec.europa.eu/eurostat/web/hicp/information-data
[gleif]: https://www.gleif.org/en/lei-data/gleif-api
[noaa]: https://www.ncei.noaa.gov/products/land-based-station/global-historical-climatology-network-daily
[sec]: https://www.sec.gov/search-filings/edgar-application-programming-interfaces
[dnb]: https://www.dnb.com/en-us/why-dnb/partnerships/partner-program.html
[dnbapi]: https://docs.dnb.com/partner/en-US/plus/dataexchange/quick_start
[paydex]: https://www.dnb.com/en-us/smb/resources/credit-scores/what-is-paydex-score.html
[apqclicense]: https://www.apqc.org/benchmarking-portal/bod/access-options
[meteo]: https://www.meteomatics.com/en/weather-api/
[niqterms]: https://nielseniq.com/global/en/legal/service-specific-terms-niq-ai-enable/
[platts]: https://www.spglobal.com/energy/en/products-solutions/market-data
[cdata]: https://www.cdata.com/partner/oem/
[market]: https://docs.snowflake.com/en/collaboration/collaboration-listings-legal
[dax]: https://learn.microsoft.com/en-us/dax/calculate-function-dax/
[qapi]: https://learn.microsoft.com/rest/api/power-bi/datasets/execute-queries
[fusion]: https://www.fusioncharts.com/dev/exporting-charts/using-fusionexport/overview
