# The local phrase set

What the local parser in `src/intent` reads, and what it declines. No model is involved: a typed English question is matched against the words below and against the names of the current view (its measures, dimensions, values and time keys).

Every row that has an **Example** is checked by `phrases.test.ts`. The example is parsed against the named view and must read exactly as the row says, so this file and the parser cannot drift apart.

## Ground rules

- English only. Case and punctuation never matter, except for one thing: a value spelled like a grammar word ("US", "IT") is matched only with its capitals.
- Only the first 500 characters of a question are read.
- A question is read in this order, and the first rule that applies wins: a correlation phrase ("move together"), causal factor, statistics and estimates (with what-ifs, seasonal patterns, percentiles and "when will" declined there), operators Lens does not have, then the family (contribution, rank by change, rank, compare, summary).
- Whatever the question does not say is left unset, and the caller fills it from the tool's defaults.
- Whatever the question says and the view does not have is reported in `unbound` or `ambiguous`, or refused as `unsupported`. It is never dropped.

## Views used in the examples

| View | What it has |
| --- | --- |
| revenue | month (2026-02, 2026-03) × region (West, East) × revenue |
| total | month (2026-02, 2026-03) × revenue, with no breakdown |
| years | month (2025-01, 2025-02, 2025-03, 2025-12, 2026-01, 2026-02, 2026-03) × region (West, East) × revenue |
| daily | date (every day from 2026-01-01 to 2026-03-09) × region (West, East) × revenue, with periods declared by month |
| queues | queue (Billing, Technical support, Returns, Onboarding) × open_tickets, one snapshot |
| channels | a chart: category labelled "Channel" (Phone, Live chat, Email) × value labelled "First response time" |
| segments | month (2026-02, 2026-03) × region (West, East, Other) × segment (Enterprise, SMB, Other) × revenue, margin |
| receivables | as_of (2026-09-30, 2026-10-31) × customer (Acme, Globex) × ar_over60_usd labelled "Overdue receivables" (aliases "AR over 60", "balance"), ar_total_usd labelled "Total receivables" (alias "balance") |
| budget | dept_name labelled "Department" (Rooms, IT) × scenario (Budget, Actual) × amount_usd labelled "Spend" (additive) |
| scenarios | scenario (Budget, Forecast, Actual) × amount_usd labelled "Spend" (additive) |
| quota | a chart: category labelled "Rep" (Okafor, Lindqvist, Novak) × value labelled "Quota attainment" |
| stock | as_of (2026-11-20, 2026-11-27) × location_name labelled "Location" (Central warehouse, Northgate store) × on_hand_qty labelled "Stock on hand" (a level; aliases "inventory", "units on hand", "stock") |
| incidents | assignment_group labelled "Queue" (Network, Crew apps) × nearing_sla labelled "Incidents nearing SLA", open_incidents labelled "Open incidents" (both levels) |
| campaigns | campaign (Fibre search, Connected TV) × spend (additive), leads (additive), cost_per_lead |

## How a reading is written

One line: the tool, then what was bound, in a fixed order.

`compare measure=revenue axis=month prior=2026-02 current=2026-03 slice={region:West}`

The parts are `measure`, `groupBy`, `rankBy`, `axis`, `prior`, `current`, `relative`, `slice`, `order`, `limit`, `requestedBreakdown`, `causal`, `wantsTotal`, `unbound` and `ambiguous`. A part that is absent was not said. `unsupported:id` is a refusal whose message is in the table under "Unsupported"; `unrecognized` means nothing matched.

A statistic or an estimate reads as `estimate:method`, then `focus`, `measure`, `versus` (the second measure of a correlation), `along` (the field the population runs across), `slice`, `keys` (dates named), `when` (the period a forecast asks about), `perGroup` (several series at once), `threshold` (a value of the view to judge a projection against), `line` (a line that is not in the data), `yesNo`, `causal`, `unbound` and `ambiguous`.

In the patterns, X is a measure, *dimension* a field to group by, *value* one of its values, *key* a date or period, *factor* any words, and N a number.

## Summary

Counts, the minimum and maximum of one measure, and its total when one may be given.

| Pattern | Example | View | Reads as |
| --- | --- | --- | --- |
| summarize X · summary of X · describe X | `Summarize revenue` | revenue | `summary measure=revenue` |
| overview · recap · stats | `Give me an overview of revenue` | revenue | `summary measure=revenue` |
| range of X | `What is the range of revenue?` | revenue | `summary measure=revenue` |
| minimum and maximum X | `minimum and maximum revenue` | revenue | `summary measure=revenue` |
| how many X · how much X | `How many open tickets?` | queues | `summary measure=open_tickets` |
| total X · sum of X · combined X · X in total · overall X | `What is the total revenue in March?` | revenue | `summary measure=revenue slice={month:2026-03} wantsTotal` |
| a measure on its own | `revenue` | revenue | `summary measure=revenue` |
| X in *key* · X for *value* | `revenue for West in February` | revenue | `summary measure=revenue slice={month:2026-02, region:West}` |
| which *time noun* had the highest / lowest X | `Which month had the highest revenue?` | revenue | `summary measure=revenue` |
| when was X highest / lowest | `When was revenue highest?` | revenue | `summary measure=revenue` |
| the best / worst *time noun* | `What was the worst month for West?` | revenue | `summary slice={region:West}` |

A time noun reads as a summary only at the grain the rows are kept in, or when it is the axis's own name. At another grain it is refused (see `grain` under "Unsupported").

## Rank

The values of one measure across the values of a dimension.

| Pattern | Example | View | Reads as |
| --- | --- | --- | --- |
| which *dimension* have the most / highest X | `Which regions have the highest revenue in March?` | revenue | `rank measure=revenue groupBy=region slice={month:2026-03} order=desc` |
| lowest · least · fewest · smallest | `Which queues have the fewest open tickets?` | queues | `rank measure=open_tickets groupBy=queue order=asc` |
| top N *dimension* by X | `top 5 regions by revenue` | revenue | `rank measure=revenue groupBy=region order=desc limit=5` |
| bottom N *dimension* | `bottom three regions` | revenue | `rank groupBy=region order=asc limit=3` |
| the N highest · the worst N | `the 2 highest regions` | revenue | `rank groupBy=region order=desc limit=2` |
| largest · biggest · best *dimension* | `largest region` | revenue | `rank groupBy=region order=desc` |
| smallest · worst *dimension* | `worst region` | revenue | `rank groupBy=region order=asc` |
| rank *dimension* by X · sort · order by | `Rank regions by revenue` | revenue | `rank measure=revenue groupBy=region` |
| X by / per / across *dimension* · X for each *dimension* | `revenue by region` | revenue | `rank measure=revenue groupBy=region` |
| total X by *dimension* | `total revenue by region` | revenue | `rank measure=revenue groupBy=region wantsTotal` |
| shortest · cheapest (ascending) | `Which channel has the shortest first response time?` | channels | `rank measure=value groupBy=category order=asc` |
| longest · most expensive (descending) | `Which channel has the longest first response time?` | channels | `rank measure=value groupBy=category order=desc` |
| low / little X (ascending) · high / large X (descending) | `Which locations have low stock?` | stock | `rank measure=on_hand_qty groupBy=location_name order=asc` |
| which *noun no field provides* | `Which product has the highest revenue?` | revenue | `rank measure=revenue order=desc requestedBreakdown="product"` |

## Rank by change

The groups of a dimension ordered by how much each changed between two observations. Rising words put the largest rise first, falling words the largest fall, and "largest change" alone reads as the largest rise. With no keys named, the caller uses the latest two observations.

| Pattern | Example | View | Reads as |
| --- | --- | --- | --- |
| which *dimension* rose / grew / increased / gained the most | `Which regions grew the most?` | revenue | `rank groupBy=region rankBy=change order=desc` |
| which *dimension* fell / lost / dropped / declined the most | `Which region fell the most?` | revenue | `rank groupBy=region rankBy=change order=asc` |
| the largest rise · the biggest increase in X | `Which regions have the largest rise in revenue?` | revenue | `rank measure=revenue groupBy=region rankBy=change order=desc` |
| the largest fall · the biggest drop in X | `Which regions had the biggest drop in revenue?` | revenue | `rank measure=revenue groupBy=region rankBy=change order=asc` |
| the largest change (no direction) | `Which regions have the largest change?` | revenue | `rank groupBy=region rankBy=change order=desc` |
| which *dimension* are losing / gaining X | `Which regions are losing revenue?` | revenue | `rank measure=revenue groupBy=region rankBy=change order=asc` |
| which *dimension* is up / down | `Which regions are up?` | revenue | `rank groupBy=region rankBy=change order=desc` |
| top N *dimension* by increase / decrease / growth in X | `top 5 customers by increase in overdue receivables` | receivables | `rank measure=ar_over60_usd groupBy=customer rankBy=change order=desc limit=5` |
| the smallest rise · bottom N by growth | `Which regions had the smallest rise?` | revenue | `rank groupBy=region rankBy=change order=asc` |
| … since *key* | `Which regions fell the most since February?` | revenue | `rank groupBy=region rankBy=change axis=month prior=2026-02 current=2026-03 order=asc` |
| … from *key* to *key* | `Which regions grew the most from February to March?` | revenue | `rank groupBy=region rankBy=change axis=month prior=2026-02 current=2026-03 order=desc` |
| … versus the previous *period* | `Which regions grew the most versus the previous month?` | revenue | `rank groupBy=region rankBy=change relative=previous-period order=desc` |
| … from *value* to *value* (two values of another field) | `Which departments rose the most from Budget to Actual?` | budget | `rank groupBy=dept_name rankBy=change axis=scenario prior=Budget current=Actual order=desc` |
| which *dimension* explain / account for *value* above *value* | `Which departments explain actual spend above budget?` | budget | `rank measure=amount_usd groupBy=dept_name rankBy=change axis=scenario prior=Budget current=Actual order=desc` |
| which *dimension* have *value* above / below *value* | `Which departments have actual spend below budget?` | budget | `rank measure=amount_usd groupBy=dept_name rankBy=change axis=scenario prior=Budget current=Actual order=asc` |
| which *noun no field provides* rose the most | `Which products rose the most?` | revenue | `rank rankBy=change order=desc requestedBreakdown="product"` |

"Account for", "explain" and "contributed to" stay contribution questions. The exception is a question that names two values of one field ("actual spend above budget"): there are no periods to break a change down over, so it ranks the groups by how far apart the two sides are. Periods cannot be ranked by change (see `periods-by-change`).

## Compare

The difference between two observations of one measure: two keys on a time axis, or two values of a dimension.

| Pattern | Example | View | Reads as |
| --- | --- | --- | --- |
| how much did X change | `How much did revenue change?` | revenue | `compare measure=revenue` |
| change in X · difference in X | `What is the change in revenue?` | revenue | `compare measure=revenue` |
| did X improve / increase / decrease / grow / fall / drop | `Did revenue fall?` | revenue | `compare measure=revenue` |
| is X up / down · what happened to X | `Is revenue up?` | revenue | `compare measure=revenue` |
| how is X doing · how did X do | `How did revenue do in West?` | revenue | `compare measure=revenue slice={region:West}` |
| from *key* to *key* | `How much did revenue change from February to March?` | revenue | `compare measure=revenue axis=month prior=2026-02 current=2026-03` |
| between *key* and *key* | `revenue between February and March` | revenue | `compare measure=revenue axis=month prior=2026-02 current=2026-03` |
| *key* vs *key* · compare *key* and *key* | `March vs February` | revenue | `compare axis=month prior=2026-02 current=2026-03` |
| *value* vs *value* · compare *value* and *value* | `Compare West and East` | revenue | `compare axis=region prior=West current=East` |
| difference in X between *value* and *value* | `What is the difference in open tickets between Billing and Returns?` | queues | `compare measure=open_tickets axis=queue prior=Billing current=Returns` |
| *value* than *value* (the second is the baseline) | `How much longer does Email take than Phone?` | channels | `compare axis=category prior=Phone current=Email` |
| *value* behind / ahead of *value* | `How far is Billing behind Returns?` | queues | `compare axis=queue prior=Returns current=Billing` |
| *value* over / above / under / below *value* (both named) | `How much is actual spend over budget?` | budget | `compare measure=amount_usd axis=scenario prior=Budget current=Actual` |
| variance against a plan: the plan is the baseline | `What is the budget variance?` | budget | `compare axis=scenario prior=Budget current=Actual` |
| variance, in a view that holds a plan beside one other value | `What is the spend variance?` | budget | `compare measure=amount_usd axis=scenario prior=Budget current=Actual` |
| month over month · MoM · day over day | `revenue month over month` | revenue | `compare measure=revenue relative=previous-period` |
| versus the previous *period* · the *period* before | `March versus the previous month` | revenue | `compare axis=month current=2026-03 relative=previous-period` |
| year over year · YoY (when the view has the earlier year) | `revenue year over year` | years | `compare measure=revenue axis=month prior=2025-03 current=2026-03` |
| since *key* | `How much did revenue change since February?` | revenue | `compare measure=revenue axis=month prior=2026-02 current=2026-03` |
| … in *key* (one key is the current observation) | `How did revenue change in March?` | revenue | `compare measure=revenue axis=month current=2026-03` |
| compare *dimension* | `compare regions` | revenue | `compare axis=region` |

## Contribution

How much each group of a declared split contributed to a change. A "why" question is a contribution request: it never promises a cause.

| Pattern | Example | View | Reads as |
| --- | --- | --- | --- |
| which *dimension* contributed most | `Which region contributed most to the decline?` | revenue | `contribution groupBy=region` |
| what drove / is driving … | `What drove the change in revenue from February to March?` | revenue | `contribution measure=revenue axis=month prior=2026-02 current=2026-03` |
| why did X fall / change · why is X down | `Why did revenue fall?` | revenue | `contribution measure=revenue` |
| breakdown · break down · broken down | `Revenue breakdown` | revenue | `contribution measure=revenue` |
| *change word* … by / across / per *dimension* | `How did revenue change across regions?` | revenue | `contribution measure=revenue groupBy=region` |
| account for · explain · responsible for · behind | `Which regions account for the rise in revenue?` | revenue | `contribution measure=revenue groupBy=region` |
| what caused … · what is the cause of … | `What caused the decline?` | revenue | `contribution` |
| which *noun no field provides* contributed | `Which product contributed most?` | revenue | `contribution requestedBreakdown="product"` |
| the same question when the view has only a total | `Which region contributed most to the decline?` | total | `contribution requestedBreakdown="region"` |

## Causal questions

A question that names something as a cause is read as a comparison, with the factor as typed. The caller reports the measured movement and says the data cannot show why.

| Pattern | Example | View | Reads as |
| --- | --- | --- | --- |
| did *factor* cause … | `Did a promotion cause the decline?` | revenue | `compare causal="promotion"` |
| because of · due to · caused by · driven by *factor* | `Did revenue fall because of the outage?` | revenue | `compare measure=revenue causal="outage"` |
| is *factor* the cause of … | `Is pricing the main cause of the decline?` | revenue | `compare causal="pricing"` |
| did *factor* improve / increase / raise / lift / reduce / lower X | `Did the redesign improve revenue?` | revenue | `compare measure=revenue causal="redesign"` |
| did *factor* hurt / help / boost / drive / affect X | `Did the outage hurt revenue in West?` | revenue | `compare measure=revenue slice={region:West} causal="outage"` |
| a value of the view named as the cause | `Did West cause the decline?` | revenue | `compare causal="West"` |

"Did X improve?" and "Did West increase revenue?" are plain comparisons: the subject is the measure, or one value of the view.

## Qualifiers that are bound

| Qualifier | Example | View | Reads as |
| --- | --- | --- | --- |
| A measure by its label, its field name, or their word-split forms | `Summarize ar_over60_usd` | receivables | `summary measure=ar_over60_usd` |
| A measure by a name the host declared | `How much did AR over 60 change?` | receivables | `compare measure=ar_over60_usd` |
| A measure by one word that only its name has | `How much did the overdue amount change?` | receivables | `compare measure=ar_over60_usd` |
| A month: "feb", "february", "feb 2026", "2026-02" | `revenue in Feb 2026` | revenue | `summary measure=revenue slice={month:2026-02}` |
| A day: "oct 31", "october 31", "31 october", "october 31 2026", "2026-10-31" | `overdue receivables on 31 October` | receivables | `summary measure=ar_over60_usd slice={as_of:2026-10-31}` |
| Two time keys: the earlier is `prior`, whatever the order typed | `revenue from March to February` | revenue | `compare measure=revenue axis=month prior=2026-02 current=2026-03` |
| One time key in a ranking or summary: a slice | `Which regions have the highest revenue in March?` | revenue | `rank measure=revenue groupBy=region slice={month:2026-03} order=desc` |
| A declared period over finer rows (a month over daily rows) | `How much did revenue change from January to February?` | daily | `compare measure=revenue axis=date prior=2026-01 current=2026-02` |
| Two category keys: the order typed | `from Returns to Billing` | queues | `compare axis=queue prior=Returns current=Billing` |
| A dimension value, with or without "for" / "in" | `West revenue` | revenue | `summary measure=revenue slice={region:West}` |
| A value that exists in two fields, with the field named beside it | `revenue for Other segment` | segments | `summary measure=revenue slice={segment:Other}` |
| A dimension to group by, by its label, a declared name, or one word of them | `revenue by region` | revenue | `rank measure=revenue groupBy=region` |
| Direction and limit | `bottom three regions` | revenue | `rank groupBy=region order=asc limit=3` |
| A total asked for by name | `combined revenue for West` | revenue | `summary measure=revenue slice={region:West} wantsTotal` |

## Unbound: a qualifier that matched nothing

Reported as typed, so the caller can name it instead of answering without it. Candidates are the object of for / in / at / on / during / since / from / to / between / versus / than / after / before; a month, year, quarter label or number that fits no key; a capitalized word in mid-sentence; a noun where the metric goes when no measure is named; and a word directly in front of the measure.

| What is reported | Example | View | Reads as |
| --- | --- | --- | --- |
| A filter value the view does not have | `How much did revenue change for South?` | revenue | `compare measure=revenue unbound=["South"]` |
| A month or day that fits no key | `Which region has the highest revenue in April?` | revenue | `rank measure=revenue groupBy=region order=desc unbound=["April"]` |
| A year, quarter or number that fits no key | `What is the total revenue in 2025?` | revenue | `summary measure=revenue wantsTotal unbound=["2025"]` |
| One side of a range that is absent | `How much did revenue change from September to March?` | revenue | `compare measure=revenue axis=month current=2026-03 unbound=["September"]` |
| A metric the view does not have | `How much did profit change?` | revenue | `compare unbound=["profit"]` |
| A metric after a superlative | `Which region has the highest profit?` | revenue | `rank groupBy=region order=desc unbound=["profit"]` |
| A proper noun in mid-sentence | `Did Germany improve?` | revenue | `compare unbound=["Germany"]` |
| A word in front of the measure that narrows it | `net revenue in March` | revenue | `summary measure=revenue slice={month:2026-03} unbound=["net"]` |
| A superlative with no direction of its own | `Which channel is fastest?` | channels | `rank groupBy=category unbound=["fastest"]` |
| A hyphenated word, whole | `How much did sell-through change?` | stock | `compare unbound=["sell-through"]` |
| The metric after an adjective of size, not the adjective | `Which products have high sell-through and little stock left?` | stock | `rank measure=on_hand_qty order=asc requestedBreakdown="product" unbound=["sell-through"]` |
| A verb that names another quantity than a level: sold, shipped, hired | `Which location sold the most units?` | stock | `rank measure=on_hand_qty groupBy=location_name order=desc unbound=["sold"]` |
| The same verb in a summary | `How many units did Northgate store sell?` | stock | `summary measure=on_hand_qty slice={location_name:Northgate store} unbound=["sell"]` |
| How long a level lasts: days of stock, weeks of supply | `How many days of stock does Northgate store have left?` | stock | `summary measure=on_hand_qty slice={location_name:Northgate store} unbound=["days of stock"]` |
| The same with a noun the view does not have | `How many days of cover does Northgate store have?` | stock | `summary slice={location_name:Northgate store} unbound=["days of cover"]` |
| A word in front of a noun that several measures share | `Which queues have the most breached incidents?` | incidents | `rank groupBy=assignment_group order=desc unbound=["breached"]` |
| Not reported: politeness and filler | `Hey Lens, what exactly is the total revenue so far, please?` | revenue | `summary measure=revenue wantsTotal` |
| Not reported: words for what happened | `Which region contributed most to the shortfall?` | revenue | `contribution groupBy=region` |
| Not reported: the causal factor and the requested breakdown | `Did the Spring Campaign cause the decline?` | revenue | `compare causal="Spring Campaign"` |

When the view's only measure has no name of its own (a chart with no axis title, so the measure is just "Value"), any word is accepted for the metric. Filters and dates are still reported.

Adjectives of size ("high", "low", "little") are never reported: the noun after them is. A hyphenated word is reported whole. A verb is reported only when it names a quantity of its own and the measure is a level, so "shipped the most units" is fine for units shipped and "sold the most units" is not for stock on hand.

## Ambiguous: a name that fits more than one thing

Reported with the fields it could mean, and left out of what is bound.

| What is reported | Example | View | Reads as |
| --- | --- | --- | --- |
| A value that exists in two fields, with nothing to attribute it | `What is the total revenue for Other in March?` | segments | `summary measure=revenue slice={month:2026-03} wantsTotal ambiguous=["Other": region or segment]` |
| Two month names with more than one pair to choose from | `How much did revenue change from January to March?` | years | `compare measure=revenue ambiguous=["January": month, "March": month]` |
| "from A to B" with one pair in which A comes first: bound, not ambiguous | `How much did revenue change from January to December?` | years | `compare measure=revenue axis=month prior=2025-01 current=2025-12` |
| One month name alone: the latest such month, not ambiguous | `revenue in January` | years | `summary measure=revenue slice={month:2026-01}` |
| A word that several measures have in their names | `Summarize receivables` | receivables | `summary ambiguous=["receivables": ar_over60_usd or ar_total_usd]` |
| The same after a superlative | `Which queues have the most incidents?` | incidents | `rank groupBy=assignment_group order=desc ambiguous=["incidents": nearing_sla or open_incidents]` |
| A declared name that two fields share | `How much did balance change?` | receivables | `compare ambiguous=["balance": ar_over60_usd or ar_total_usd]` |

A value in two fields is attributed, in this order, to the field named beside it ("Other segment"), to the field of the value it is compared with ("Other vs Enterprise"), or to the one field that is not already filtered ("Other in West").

## Statistics and estimates

Labelled outputs kept apart from the checked figures (see `src/estimates` and the README, "Estimates"). The parser names the method and binds the rest of the question as it binds a check; the engine then makes the statistic or estimate, or says plainly why it cannot (a single snapshot, too few complete periods, a choice to make).

| Pattern | Example | View | Reads as |
| --- | --- | --- | --- |
| average · mean · avg · typical X | `What is the average revenue?` | revenue | `estimate:statistics focus=mean measure=revenue` |
| average X across *dimension* in *key* | `What is the average revenue across regions in March?` | revenue | `estimate:statistics focus=mean measure=revenue along=region slice={month:2026-03} keys=2026-03` |
| median X | `median revenue` | revenue | `estimate:statistics focus=median measure=revenue` |
| median X across all *dimension* | `What is the median first response time across all channels?` | channels | `estimate:statistics focus=median measure=value along=category` |
| the mean of X for *value* | `What is the mean of revenue for West?` | revenue | `estimate:statistics focus=mean measure=revenue slice={region:West}` |
| how many / how much X per day · a week · each month | `How much revenue per day in February?` | daily | `estimate:statistics focus=mean measure=revenue slice={date:2026-02} keys=2026-02` |
| daily / weekly / monthly average X | `What is the daily average revenue for West?` | daily | `estimate:statistics focus=mean measure=revenue slice={region:West}` |
| an average of a measure that is not in the view | `What is the average profit?` | revenue | `estimate:statistics focus=mean unbound=["profit"]` |
| distribution · distributed · histogram · spread out | `How is revenue distributed?` | revenue | `estimate:distribution measure=revenue` |
| trend · trending · regression · over time | `What is the trend in revenue?` | revenue | `estimate:trend measure=revenue` |
| is X trending up / down for *value* | `Is revenue trending down for West?` | revenue | `estimate:trend measure=revenue slice={region:West} yesNo` |
| X for each *dimension* over time | `Show revenue for each region over time` | revenue | `estimate:trend measure=revenue perGroup=region` |
| what will X be next *period* | `What will revenue be next month?` | revenue | `estimate:forecast measure=revenue when=next:1 month` |
| forecast · predict · projection · where is X heading | `Forecast revenue for West` | revenue | `estimate:forecast measure=revenue slice={region:West}` |
| what will X be in *month* (the next one after the data) | `What will revenue be in April?` | revenue | `estimate:forecast measure=revenue when=month:4` |
| predict X for *month year* | `Predict revenue for April 2026` | years | `estimate:forecast measure=revenue when=month:4/2026` |
| a whole quarter or year ahead | `Forecast revenue for next quarter` | revenue | `estimate:forecast measure=revenue when=quarter` |
| will X be over N · over budget (a line not in the data) | `Will revenue be over 60000 next month?` | revenue | `estimate:forecast measure=revenue when=next:1 month line="over 60000" yesNo` |
| will *version* X be over *another version* (a line in the data) | `Will Actual spend be over budget for IT?` | budget | `estimate:forecast measure=amount_usd slice={scenario:Actual, dept_name:IT} threshold=over Budget yesNo` |
| which *dimension* will … | `Which region will grow the most?` | revenue | `estimate:forecast perGroup=region` |
| will *factor* lift / hurt X | `Will the promotion lift revenue next month?` | revenue | `estimate:forecast measure=revenue when=next:1 month yesNo causal="promotion"` |
| unusual · anomaly · outlier · abnormal · stand out | `Are any revenue values unusual?` | revenue | `estimate:anomalies measure=revenue yesNo` |
| outliers in X for *value* | `Any outliers in revenue for West?` | daily | `estimate:anomalies measure=revenue slice={region:West}` |
| control limits · in control · control chart | `Is revenue for East in control?` | daily | `estimate:control-limits measure=revenue slice={region:East} yesNo` |
| move together · correlation · correlated · related to | `Do spend and leads move together?` | campaigns | `estimate:correlation measure=spend versus=leads yesNo` |
| correlation between X and Y | `What is the correlation between spend and leads?` | campaigns | `estimate:correlation measure=spend versus=leads` |
| standard deviation · variability · volatility · how much X varies | `What is the standard deviation of revenue?` | revenue | `estimate:spread focus=sd measure=revenue` |
| variance of X (nothing planned in the view) | `What is the variance of stock on hand?` | stock | `estimate:spread focus=variance measure=on_hand_qty` |

A forecast never says whether something will happen: a yes/no question gets the projection and its range, and the plain statement that Lens does not say. A verdict against a line is given only when the line is itself in the data (a Budget value for the projected period) and the whole range lies on one side of it; even then it is labelled Estimate. A line that is not in the data (`line`) gets no verdict, and the answer says so.

## Unsupported: recognized, and outside the four tools

| Pattern | Example | View | Reads as |
| --- | --- | --- | --- |
| what if · what would · happens if · suppose | `What if revenue doubles?` | revenue | `unsupported:forecast` |
| when will … | `When will stock run out?` | stock | `unsupported:when` |
| seasonality · seasonal | `Is there seasonality in revenue?` | revenue | `unsupported:seasonal` |
| percentile · quartile · decile | `What is the 90th percentile of revenue?` | revenue | `unsupported:percentile` |
| share of · percentage of · proportion | `What share of revenue comes from West?` | revenue | `unsupported:share` |
| above / below / over / under N · within N · target · quota · over budget | `Which regions are above 60000?` | revenue | `unsupported:threshold` |
| beat / missed / hit / met / exceeded / fell short of *target or measure* | `Which reps beat quota?` | quota | `unsupported:threshold` |
| over / under / above / below / ahead of / behind a target that is a value of the view, the other side not named | `Which departments are over budget?` | budget | `unsupported:threshold-pointer` |
| statistically significant | `Is the change statistically significant?` | revenue | `unsupported:significance` |
| per *noun the view does not count* · overall / blended rate · weighted · ratio | `revenue per shipment` | revenue | `unsupported:ratio` |
| combined · aggregate · across all *groups*, of a ratio or a rate | `What is the overall cost per lead across all campaigns?` | campaigns | `unsupported:ratio` |
| in percentage terms · by percent · proportionally · the largest percentage drop (in a ranking) | `Which locations fell the most in percentage terms?` | stock | `unsupported:percent` |
| at constant exchange rates · in constant currency | `What is the variance at constant exchange rates?` | budget | `unsupported:constant-rate` |
| a variance against a plan when the field has more than two values | `What is the budget variance?` | scenarios | `unsupported:name-pair` |
| last N *periods* · year to date · before / after *key* · first quarter | `revenue in the last 3 months` | revenue | `unsupported:window` |
| a summary or ranking over two dates, or "since *key*" | `Summarize revenue from February to March` | revenue | `unsupported:window` |
| not · excluding · except · without | `Which region has the lowest revenue excluding West?` | revenue | `unsupported:negation` |
| yesterday · a weekday · last / this *period* · *period* ago | `How did revenue change in March vs last month?` | revenue | `unsupported:clock` |
| several values of one field outside a comparison | `total revenue for West and East` | revenue | `unsupported:several-values` |
| two measures in one question | `revenue and margin for West` | segments | `unsupported:several-measures` |
| how many *dimension* · how many *periods* | `How many regions are there?` | revenue | `unsupported:count` |
| a ranking against one of its own members | `Which region is ahead of West?` | revenue | `unsupported:member` |
| periods ranked by change | `Which month had the biggest drop?` | revenue | `unsupported:periods-by-change` |
| a time noun at a grain the rows are not kept in | `Which quarter had the highest revenue?` | revenue | `unsupported:grain` |
| a time noun at the declared period grain, over finer rows | `Which month had the highest revenue?` | daily | `unsupported:declared-grain` |
| *period* over *period* at a grain the view does not have | `Did revenue improve week over week?` | revenue | `unsupported:period` |
| year over year without the earlier year | `revenue year over year` | revenue | `unsupported:year-over-year` |

"Overall" or "total" in front of a rate ("the overall conversion rate in October") is not refused here: it reads as a summary with `wantsTotal`, and the caller says why no total is shown. "In percentage terms" is refused only in a ranking; a comparison of two observations already reports the change in percent.

### The messages

`forecast` and `when` have the category "forecast"; every other refusal has the category "other". An ellipsis stands for words taken from the question or the view.

| Id | Message |
| --- | --- |
| forecast | What-ifs are not available: Lens works from the values that were observed and does not model a change that has not happened. It can project the pattern so far as a labelled estimate, or compare two observed values. |
| when | Lens does not say when something will happen or when a line will be crossed. It can project the next periods of a series, labelled as an estimate, with their range. |
| seasonal | Seasonal patterns are not modelled: Lens fits a straight line or a recent average, never a season. It can show the trend line, or compare the same period across two years where the view has both. |
| percentile | Percentiles are not available. Lens can give the median, the lowest and the highest, or show how the values are distributed. |
| share | Shares of a total are not available. Lens can rank the groups by their values, or show how much each group contributed to a change where a complete split is declared. |
| threshold | Lens does not check values against a threshold or a target. It can rank the values, so you can see which are above or below the line, or compare two of them. |
| threshold-pointer | Lens does not check values against a threshold or a target. It can rank the values, so you can see which are above or below the line, or compare two of them. This view has … and … side by side: ask … |
| percent | Lens ranks groups by the size of each value or change, not by its percentage. You can compare one group at a time to see its change in percent. |
| constant-rate | Lens does not restate figures at another exchange rate: it reports the values in the currency the view has them in. You can compare two observed values as they are. |
| name-pair | A variance sets two … values side by side, and this view has more than two. Name both, for example "What is the difference between … and …?". |
| significance | Statistical significance is not available: Lens reports the measured difference and does not test it. You can compare two observed values. |
| ratio | Ratios and blended rates are not available: Lens reports each measure as the view has it, and does not divide one by another or combine rates. You can summarize, rank or compare a measure the view already has. |
| window | Lens does not total or filter over a range of dates. It can summarize one period or all of them, or compare two periods. |
| negation | Lens cannot leave groups out or apply a negative condition ("not", "excluding", "without"). You can ask about one group at a time, or rank all of them. |
| clock | Lens does not read the clock, so it cannot tell which dates "…" means. Name the dates or periods, or ask about "the previous month". |
| several-values | Lens answers for one … at a time, or for all of them together. You can compare … with …, or ask about each one separately. |
| several-measures | Lens answers about one measure at a time. Ask about each measure separately. It can summarize, rank or compare the observed values, or break a change down by a declared grouping. |
| count | Lens does not count how many … a view has. It can rank them, which lists each one, or summarize a measure. |
| member | Lens cannot rank … against one of them. It can rank all of them, or compare … with another …. |
| periods-by-change | Lens can rank groups by how much each one changed, but not periods. You can compare two periods, or ask which group rose or fell the most. |
| grain | This view has one value per …, so Lens cannot answer by …. You can ask which … was highest or lowest, or compare two …s. |
| declared-grain | This view has one value per …, so Lens cannot say which … was highest or lowest. You can compare two …s, or ask which … was highest. |
| period | Comparisons by … are not available here: this view is by …. You can compare two observed … instead. |
| year-over-year | A year-over-year comparison needs the same period one year earlier, and this view does not have it. You can compare two observed periods instead. |

## Unrecognized

No family word and nothing from the view.

| What was typed | Example | View | Reads as |
| --- | --- | --- | --- |
| A greeting | `hello there` | revenue | `unrecognized` |
| A question about something else | `What is the weather?` | revenue | `unrecognized` |
