# Real-world data: Stock & Trading

Research for the 53 demos in the `stock` group, on the Stock page at `/demos/stock/<slug>`. 42 draw real open data and 11 stay simulated, because no open source publishes what they need. Every page was read on 2026-12-23.

How to read this file:

- The summary comes first, then the licence findings, which decided the data, then the sources, the checks and the notes per demo.
- The data is in `src/lib/real-data/markets-shared.ts`, written by `pnpm gen:stock-data` (`scripts/stock-real-data.mjs`). The captions, notes and sources are in `src/lib/real-data/stock.ts`. The builders are in `src/lib/builders/stock.ts` (its indicator families in `src/lib/builders/stock/`), `market-trend.ts`, `market-flow.ts` and `market-candles.ts`.
- Dates are ISO (`YYYY-MM-DD`). Weekly candles are dated by the Monday of their week.

## Summary

Status is one of these:

- **Real, weekly:** candles built from the Federal Reserve's daily rates. Each opens at the week's first rate and closes at its last, and its wick spans the week's range. They are not intraday highs and lows, and each note says so.
- **Real, daily** or **real, monthly:** the published values themselves.
- **Simulated:** no open source publishes the data the demo needs. The chart says "Simulated data:" and why, and its data still changes with the seed.

| Slug | Topic | Sources | Status |
| --- | --- | --- | --- |
| `candlestick` | The US dollar in yen, week by week in 2026 | Fed H.10, ECB | Real, weekly |
| `ohlc-chart` | The dollar in yen as weekly price bars, 2025 to 2026 | Fed H.10, ECB | Real, weekly |
| `stock-chart-with-volume` | Prices with trading volume | None | Simulated: no open source publishes trading volume |
| `candlestick-with-moving-average` | The dollar in yen with a 10-week average | Fed H.10, ECB | Real, weekly |
| `kagi` | The dollar's weekly close in yen as a kagi line | Fed H.10, ECB | Real, weekly closes |
| `real-time-candlestick` | One-minute candles arriving live | None | Simulated: no open source publishes intraday prices |
| `bollinger-bands` | The dollar in yen inside Bollinger Bands | Fed H.10, ECB | Real, weekly; indicator worked out from it |
| `rsi` | The dollar in yen with its 14-week RSI | Fed H.10, ECB | Real, weekly; indicator worked out from it |
| `macd` | The dollar in yen with MACD | Fed H.10, ECB | Real, weekly; indicator worked out from it |
| `technical-analysis-dashboard` | Bands, RSI and MACD on the dollar in yen | Fed H.10, ECB | Real, weekly. The volume panel is gone, because no open source publishes volume |
| `money-flow-chart` | Price bars, volume and money flow | None | Simulated: no open source publishes trading volume |
| `performance-comparison` | Five currencies against the dollar in 2026 | Fed H.10, ECB | Real, weekly closes |
| `stock-events-and-levels` | The dollar in yen, the news that moved it and the yen Japan bought | Fed H.10, ECB, Japan's Ministry of Finance | Real, weekly |
| `intraday-with-vwap` | Five sessions of 15-minute prices with VWAP | None | Simulated: no open source publishes intraday prices |
| `heikin-ashi` | The dollar in yen as Heikin Ashi candles | Fed H.10, ECB | Real, weekly; averaged in code |
| `depth-chart` | Orders waiting at each price | None | Simulated: no open source publishes an order book |
| `volume-profile` | Volume traded at each price | None | Simulated: no open source publishes trading volume |
| `market-map` | Dollar index currencies: weight and change in 2026 | Fed H.10, ECB, Fed trade weights | Real |
| `monthly-returns-heat-map` | The dollar against the yen, month by month since 2019 | Fed H.10, ECB | Real, monthly. Goes back to 2019 because a seasonal table needs several years |
| `moving-average-crossover` | 10-week and 40-week averages of the dollar in yen | Fed H.10, ECB | Real, weekly |
| `stochastic-oscillator` | The dollar in yen with the slow stochastic | Fed H.10, ECB | Real, weekly |
| `ichimoku-cloud` | The dollar in yen with the Ichimoku cloud | Fed H.10, ECB | Real, weekly |
| `fibonacci-retracement` | Retracement of the September 2025 to July 2026 swing | Fed H.10, ECB | Real, weekly |
| `supertrend` | The dollar in yen with a supertrend line | Fed H.10, ECB | Real, weekly |
| `trend-channel` | The dollar in yen inside its trend channel | Fed H.10, ECB | Real, weekly |
| `drawdown-chart` | The euro below its peak against the dollar | Fed H.10, ECB | Real, weekly closes |
| `order-book` | The best eight prices on each side | None | Simulated: no open source publishes an order book |
| `renko-chart` | The dollar in yen as ¥1 bricks, 2025 to 2026 | Fed H.10, ECB | Real, daily |
| `relative-rotation-graph` | Five currencies rotating against the dollar | Fed H.10, ECB | Real, weekly closes |
| `hollow-candlestick` | The dollar in yen as hollow candles | Fed H.10, ECB | Real, weekly |
| `weekly-data-grouping` | Daily rates grouped into weeks by the chart | Fed H.10, ECB | Real, daily. The volume panel is gone |
| `average-true-range` | The dollar in yen with its average true range | Fed H.10, ECB | Real, weekly |
| `on-balance-volume` | Prices and on-balance volume | None | Simulated: no open source publishes trading volume |
| `awesome-oscillator` | The dollar in yen with the awesome oscillator | Fed H.10, ECB | Real, weekly |
| `keltner-channels` | The dollar in yen inside Keltner Channels | Fed H.10, ECB | Real, weekly |
| `price-channels` | The dollar in yen inside its 20-week channel | Fed H.10, ECB | Real, weekly |
| `zig-zag` | The dollar's swings of 3% or more against the yen | Fed H.10, ECB | Real, weekly |
| `cumulative-profit-and-loss` | A 10-week trend rule tested on the dollar in yen | Fed H.10, ECB | Real, weekly closes; the rule is worked out from them |
| `logarithmic-price` | Brent crude oil since 1987, plain and logarithmic | EIA, World Bank | Real, monthly. Goes back to 1987 because a log scale needs a long rise |
| `point-and-figure` | The dollar in yen as ¥1 boxes | Fed H.10, ECB | Real, daily |
| `impulse-candles` | Weekly candles coloured by trend and momentum | Fed H.10, ECB | Real, weekly |
| `moving-average-ribbon` | Eight weekly averages of the dollar in yen | Fed H.10, ECB | Real, weekly |
| `pivot-points` | Monthly pivot levels on the dollar in yen | Fed H.10, ECB | Real, weekly |
| `candlestick-patterns` | Five classic candle patterns | None | Simulated: hand-made prices, because real prices rarely hold five textbook patterns in a row |
| `adx-trend-strength` | The dollar in yen with ADX | Fed H.10, ECB | Real, weekly |
| `relative-strength-ratio` | The yen against the euro, both priced in dollars | Fed H.10, ECB | Real, weekly closes |
| `mini-chart-grid` | Twelve currency pairs, 26 weekly candles each | Fed H.10, ECB | Real, weekly |
| `three-line-break` | The dollar in yen as three line break blocks | Fed H.10, ECB | Real, daily |
| `anchored-vwap` | Averages anchored at three days, weighted by volume | None | Simulated: no open source publishes trading volume |
| `volatility-squeeze` | Quiet spells of the dollar in yen | Fed H.10, ECB | Real, weekly |
| `chaikin-money-flow` | Prices with Chaikin money flow | None | Simulated: no open source publishes trading volume |
| `multi-timeframe-view` | The dollar in yen by week, month and quarter | Fed H.10, ECB | Real, grouped from daily rates. Goes back to 2023 for 16 quarters |
| `pitchfork` | A pitchfork from three weekly turning points | Fed H.10, ECB | Real, weekly |

Totals: 42 real, 11 simulated. `SIMULATED` in `tests/unit/catalog-data.test.ts` lists the 11, and the test checks the other 42 as real.

`anchored-vwap` was meant to be intraday in the brief. Its builder is daily and needs volume, so it stays simulated with the other volume demos.

## Licence findings

The brief asked for Bitcoin from two exchanges' public APIs, on the understanding that their terms allow display with attribution. They don't. Don't use exchange data on this site without a signed licence.

| Source | Terms | Finding |
| --- | --- | --- |
| Coinbase Exchange API | [Market data terms](https://www.coinbase.com/legal/market_data), last updated 6 February 2023 | Use is limited to your own entity's officers and employees. Showing the data externally, derived charts included, needs Coinbase's prior written consent. Read through search excerpts, because the page sits behind a bot check |
| Kraken API | [Global terms](https://www.kraken.com/en-us/legal/global-terms), last updated 2 December 2026 | "Our Content" is for your own benefit only. Any other use needs Kraken's prior permission. No separate market data terms exist |
| Bitstamp API | [API page](https://www.bitstamp.net/api/) | Commercial redistribution needs a signed data licence agreement, arranged through partners@bitstamp.net |
| Federal Reserve H.10 | [Website policies](https://www.federalreserve.gov/disclaimer.htm) | Public domain: may be copied and distributed without permission. Cite the Board as the source |
| ECB reference rates | [Statistics usage policy](https://www.ecb.europa.eu/stats/ecb_statistics/governance_and_quality_framework/html/usage_policy.en.html) | Free reuse, commercial too, with the source named. The statistics must not be modified. The demos draw the Fed's rates and use the ECB's only to confirm them, so nothing of the ECB's is changed |
| US EIA | [Copyrights and reuse](https://www.eia.gov/about/copyrights_reuse.php) | Public domain, with an acknowledgment that names the EIA |
| World Bank Pink Sheet | [Data licences](https://datacatalog.worldbank.org/public-licenses#cc-by), linked from the [commodity markets page](https://www.worldbank.org/en/research/commodity-markets) | CC BY 4.0. Give credit and say what changed. Used only to confirm the EIA's Brent prices |
| IMF primary commodity prices | [Copyright and usage](https://www.imf.org/en/About/copyright-and-terms) | Commercial reuse needs permission from copyright@imf.org, so it is not used |

Bitcoin daily data was fetched once from Coinbase and Bitstamp before these findings and then deleted. It was never committed.

No open source publishes trading volume, intraday prices or an order book for currencies or commodities. The exchanges that publish them restrict reuse as above. That is why the 11 demos stay simulated.

## Sources

Read on 2026-12-23:

| Source | Address | What it gives |
| --- | --- | --- |
| Federal Reserve, H.10 | [Release](https://www.federalreserve.gov/releases/h10/) and its [data download](https://www.federalreserve.gov/datadownload/Choose.aspx?rel=H10) | Noon buying rates in New York, one per US business day, 2018 to 18 December 2026. The source of record for every currency demo |
| ECB, euro reference rates | [Reference rates](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html) and the [data API](https://data-api.ecb.europa.eu/service/data/EXR/D..EUR.SP00.A) | Rates against the euro, set at 14:15 CET. Crossed through the dollar, they confirm the Fed's rates |
| Federal Reserve, dollar index weights | [Trade weights](https://www.federalreserve.gov/releases/h10/weights/default.htm), as of 2 February 2026 | Each currency's weight in the broad dollar index, the size of the market map's tiles |
| US EIA | [Europe Brent spot price, monthly](https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?n=PET&s=RBRTE&f=M), released 16 December 2026 | Monthly average Brent price from May 1987 to November 2026 |
| World Bank | [Pink Sheet monthly prices](https://www.worldbank.org/en/research/commodity-markets), updated 2 December 2026 | Monthly Brent price, to confirm the EIA's |

## Checks

`scripts/stock-real-data.mjs` checks every value it writes and stops if a check fails. Its output on 2026-12-23:

The Fed's rate against the ECB's for the same day, crossed through the dollar. The two are fixed about four hours apart, so a busy day moves them apart. The script fails if any day differs by more than 3%.

| Currency | Days kept | Days the ECB also fixed | Median gap | 95% of days within | Largest gap | Within 0.5% |
| --- | --- | --- | --- | --- | --- | --- |
| JPY, from 2023 | 992 | 977 | 0.16% | 0.66% | 2.13%, on 2026-07-30 | 862 |
| EUR, from 2025 | 492 | 485 | 0.14% | 0.49% | 1.32%, on 2025-08-01 | 463 |
| GBP, 2026 | 242 | 239 | 0.12% | 0.46% | 0.84% | 231 |
| CHF, 2026 | 242 | 239 | 0.14% | 0.50% | 1.28% | 226 |
| CAD, 2026 | 242 | 239 | 0.10% | 0.38% | 0.58% | 234 |
| AUD, 2026 | 242 | 239 | 0.16% | 0.59% | 1.13% | 220 |
| CNY, 2026 | 242 | 239 | 0.01% | 0.12% | 0.23% | 239 |
| MXN, 2026 | 242 | 239 | 0.21% | 0.72% | 1.37% | 202 |
| KRW, 2026 | 242 | 239 | 0.15% | 0.59% | 1.53% | 224 |
| INR, 2026 | 242 | 239 | 0.01% | 0.18% | 0.79% | 235 |
| BRL, 2026 | 242 | 239 | 0.26% | 0.92% | 2.63% | 185 |
| SGD, 2026 | 242 | 239 | 0.07% | 0.24% | 0.54% | 238 |
| HKD, 2026 | 242 | 239 | 0.01% | 0.03% | 0.05% | 239 |
| MYR, 2026 | 242 | 239 | 0.06% | 0.11% | 0.20% | 239 |
| THB, 2026 | 242 | 239 | 0.12% | 0.48% | 0.83% | 229 |
| SEK, 2026 | 242 | 239 | 0.22% | 0.63% | 1.33% | 208 |

The days the ECB did not fix are its own holidays, when the Fed did publish.

- **Yen month ends, December 2018 to November 2026:** every month end is within 1.05% of the ECB's.
- **Brent, May 1987 to November 2026:**
  - 474 months were checked against the World Bank, with a median gap of 0.35% and a largest gap of 5.23%.
  - April 2020 is left out of that count. The EIA gives $18.38 and the World Bank $23.30: dated Brent fell further than the assessment the World Bank averages. The note says so.
- **Dollar index weights:** these are the Fed's own definition, so the Fed is their only keeper. The page was read directly.

Each note states the largest gap for the currencies its chart draws, rounded up: 2.2% for the yen, 1.4% for the euro and 2.7% where the Brazilian real is in the chart.

## Notes per demo

- **Weekly candles.** The H.10 gives one rate a day, so no daily candle can be built. A weekly candle from the week's rates is real and well defined. The 2023 and 2024 weeks warm up the indicators, and the charts start in the week of 6 January 2025.
- **Daily lines.** FusionTime draws the gap at each weekend as a dashed line. Clipping the weekends did not hold: the clips drift by an hour in summer time. So the line demos take weekly closes instead:
  - `performance-comparison`;
  - `drawdown-chart`;
  - `relative-strength-ratio`;
  - `cumulative-profit-and-loss`.

  The demos that ignore time draw daily rates:
  - `renko-chart`;
  - `point-and-figure`;
  - `three-line-break`;
  - `weekly-data-grouping`, which groups them itself.
- **`stock-events-and-levels`.** Read on 2026-12-26. The columns are the yen Japan's Ministry of Finance bought, added up by week from its daily figures. It reports six days of buying: 30 April, 4 May, 6 May, 30 July, 31 July and 3 August 2026. Its quarterly reports show zero for every quarter of 2025 and the first of 2026, and its monthly ones show zero up to 26 November 2026. The five flags are news with two sources each, listed on the demo's page. Add a flag only for news that two sources date. The line is ¥160.
- **`fibonacci-retracement`.** The swing runs from the lowest low of the 50 weeks before the high (¥146.36, week of 15 September 2025) to the highest high shown (¥163.86, week of 27 July 2026). The code finds both.
- **`pitchfork`.** The turning points are the weekly low of 26 January 2026, the high of 27 July 2026 and the low of 7 September 2026.
- **`volatility-squeeze`.** The squeeze compares the Bollinger Bands with Keltner Channels two average true ranges wide, the width Keltner Channels draws. At 1.5 ranges, the weekly candles never squeeze, because candles built from noon rates have narrower ranges than intraday ones. At 2, two spells show: June to October 2025 and February to May 2026.
- **`market-map`.** The Taiwan dollar is in the Fed's index but not in the ECB's rates, so it is left out. The index weights of the 16 currencies shown add up to 89.9%.
- **`monthly-returns-heat-map`.** The months run from January 2019 to November 2026. December 2026 is left blank until it ends.
- **`logarithmic-price`.** The pins mark seven falls of 40% or more. A fall starts at the highest price since the last bottom, and ends once the price is half as high again as its low. They are 1990 to 1993, 1996 to 1998, 2000 to 2001, 2008, 2012 to 2016, 2018 to 2020 and 2022 to 2025.
- **`cumulative-profit-and-loss`.** The rule lost money over 2026. That is the honest result on real prices, and the note says the chart is a test of the chart, not advice.
- **`mini-chart-grid`.** Each pair is quoted as traders quote it, so EUR/USD rising means a stronger euro and USD/JPY rising a stronger dollar. Each tile names its pair. A grid has no shared title, so each tile carries the source line.
