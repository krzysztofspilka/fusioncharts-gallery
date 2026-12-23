# Real-world data: Market & Economy

Research for the 10 demos in the `market` group, shown on the Stock page after Stock & Trading. Each demo draws real market data from open sources, confirmed by a second, independent publisher within a stated tolerance. Every page and file was read on 2026-12-23.

How to read this file:

- Demos follow catalog order. Each section gives the topic, the data, both publishers and the check.
- `scripts/market-real-data.mjs` downloads every source, runs the checks below and rewrites the data blocks in `src/lib/real-data/market-breadth.ts` and `market-economy.ts`. It stops when a check fails. The copy, notes and source lists outside those blocks are written by hand.
- Daily data runs from 2 January 2025 to the latest day both publishers had on 2026-12-23: 18 December 2026 for the Fed's exchange rates, 22 December for the ECB's and the Treasury's, and 18 December for the Fed's fitted curve. Monthly data ends in November 2026.
- Three demos need long history on purpose and say so in their note: the yield spread from 1990, the euro's real exchange rate from 1999 and natural gas seasonality from 2006.
- Not used: index levels owned by index providers, single companies, and crypto exchanges, whose terms forbid republishing their data.

## Summary

| Slug | Topic | Data | Publishers | Confirmed |
| --- | --- | --- | --- | --- |
| `advance-decline-line` | Advance-decline line of 18 currencies against the US dollar | Daily, 2 Jan 2025 to 18 Dec 2026 | Fed H.10, checked against the ECB | Yes: every rate within 3% on every day |
| `percent-above-moving-average` | Share of the 18 above their 50-day and 200-day averages | Same | Same | Yes |
| `volatility-index` | One-month volatility of the euro against the dollar, worked out from the daily rate | Daily, 2 Jan 2025 to 22 Dec 2026 | ECB, checked against Fed H.10 | Yes: within 1.5% every day |
| `yield-curve` | US Treasury par yield curve on 2 Jan 2025, 31 Dec 2025 and 18 Dec 2026 | 11 maturities on 3 days | US Treasury, checked against the Fed's fitted curve and H.15 bill rates | Yes: within 0.15 points |
| `yield-spread-and-recessions` | 10-year minus 2-year Treasury yield, with NBER recessions | Monthly averages, Jan 1990 to Dec 2026 | US Treasury, checked against the Fed's fitted curve; NBER for the dates | Yes: within 0.2 points since 2010, 0.8 before |
| `valuation-bands` | The euro's real effective exchange rate against its average since 1999 | Monthly, Jan 1999 to Nov 2026 | ECB EER-40, checked against the BIS broad index | Yes: within 2.5% of each other, each over its own average |
| `seasonality` | Months US natural gas usually rises, Henry Hub | Monthly averages, Nov 2006 to Nov 2026 | World Bank Pink Sheet, checked against the EIA | Yes: within 6%, and the same seasonal pattern |
| `new-highs-and-lows` | The 18 currencies at a one-year high or low against the dollar | Daily, 2 Jan 2025 to 18 Dec 2026 | Fed H.10, checked against the ECB | Yes |
| `rolling-correlation` | Mexican peso and Japanese yen against the dollar, 20-day correlation | Daily, 2 Jan 2025 to 18 Dec 2026 | Fed H.10, checked against the ECB's cross rates | Yes: within 2.5% every day |
| `mcclellan-oscillator` | McClellan oscillator of the 18 currencies | Daily, from 1 Oct 2024 so the averages settle | Fed H.10, checked against the ECB | Yes |

## Sources and licences

| Publisher | What | Address | Terms |
| --- | --- | --- | --- |
| Federal Reserve Board | H.10 foreign exchange rates, daily noon buying rates in New York | https://www.federalreserve.gov/releases/h10/ and the data download at https://www.federalreserve.gov/datadownload/Choose.aspx?rel=H10 | US government data, public domain |
| Federal Reserve Board | H.15 selected interest rates: Treasury bill secondary market rates, daily | https://www.federalreserve.gov/releases/h15/ | Public domain. H.15's constant maturity yields come from the Treasury, so only its bill rates are used, which the Fed collects itself |
| Federal Reserve Board | The US Treasury yield curve, 1961 to the present (Gürkaynak, Sack and Wright), par yields `SVENPY01` to `SVENPY30` | https://www.federalreserve.gov/data/nominal-yield-curve.htm, file `feds200628.csv` | Public domain. A staff research product fitted to off-the-run notes and bonds, so it is independent of the Treasury's own curve |
| US Treasury | Daily Treasury par yield curve rates | https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve | US government data, public domain |
| ECB | Euro foreign exchange reference rates, daily at 14:15 CET | https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html and the Data Portal series `EXR.D.<currency>.EUR.SP00.A` | Free to reuse with the source named |
| ECB | Euro real effective exchange rate, EER-40, CPI-deflated, monthly, Q1 1999 = 100 | https://data.ecb.europa.eu/data/datasets/EXR/EXR.M.E03.EUR.ERC0.A | Free to reuse with the source named |
| BIS | Effective exchange rates, real, broad basket of 64 economies, euro area, monthly | https://data.bis.org/topics/EER, bulk file `WS_EER_csv_flat.zip` | Free to reproduce with the source stated. Used to confirm only |
| World Bank | Commodity price data (the Pink Sheet), monthly: "Natural gas, US" | https://www.worldbank.org/en/research/commodity-markets, file `CMO-Historical-Data-Monthly.xlsx` (updated 2 December 2026) | CC BY 4.0 |
| EIA | Henry Hub natural gas spot price, monthly | https://www.eia.gov/dnav/ng/hist/rngwhhdm.htm (released 16 December 2026) | US government publication. Used to confirm only; the chart draws the World Bank's values |
| NBER | US business cycle expansions and contractions | https://www.nber.org/research/data/us-business-cycle-expansions-and-contractions (data last updated 14 March 2023) | Dates are facts; NBER is their official keeper |
| St. Louis Fed | What dates are used for the US recession bars? | https://fred.stlouisfed.org/help/data/understanding-the-data/recession-bars/ | Lists the same NBER dates. Not independent: NBER is the only body that dates US recessions |

NBER and the BLS block scripted downloads, so the recession dates are typed into the data module, with a comment, after reading both pages in a browser.

## The demos

### Breadth: `advance-decline-line`, `percent-above-moving-average`, `new-highs-and-lows`, `mcclellan-oscillator`

- **Topic:** breadth of the US dollar's moves. Stocks need a licensed index and every member's prices, so the basket is 18 currencies instead. A currency "rises" when it gains on the dollar.
- **Basket:** every currency both the Fed's H.10 and the ECB publish daily, less two pegs: the Hong Kong dollar, pegged to the US dollar, and the Danish krone, which tracks the euro. That leaves the Australian, Brazilian, Canadian, Chinese, euro, British, Indian, Japanese, Korean, Mexican, Malaysian, Norwegian, New Zealand, Swedish, Singapore, Swiss, Thai and South African currencies.
- **Values:** each currency's value in dollars from H.10 (H.10 quotes four in dollars per unit and the rest per dollar, so those are inverted). Only days on which all 18 have a rate count.
- **Worked out by the script:** for each day, how many of the 18 rose and fell against the day before; how many trade above their 50-day and 200-day simple averages; how many close above every rate of the previous 52 weeks (a one-year high) or below every one (a one-year low). The index is the geometric mean of the 18 values over their 2 January 2025 values, times 100.
- **Worked out in the Code tab:** the A-D line and net columns, the McClellan oscillator (10% and 5% exponential averages of the ratio-adjusted net advances, times 1,000) and its running total, and the shares of 18.
- **Check:** for every currency and every day from 2024 on, the ECB's rate, turned into dollars through its dollar rate, against H.10's. 13,176 pairs: largest gap 2.63% (the Brazilian real on 26 October 2026), 99% within 1.04%. The two fix hours apart, so a busy day shows up as a gap.
- **Story:** the A-D line climbs through 2025 as the dollar falls, peaks at +143 on 29 January 2026, then turns down to −97 by December 2026. The index peaks at 111.66 on 11 February 2026. One-year highs crowd into December 2025 and January 2026; lows take over in November and December 2026.

### `volatility-index`

- **Topic:** how much the euro's price in dollars swings. Worked out here, not a published index, and labelled so. Cboe's VIX is not used.
- **Values:** the ECB's daily US dollar reference rate, from 21 trading days before 2 January 2025 to 22 December 2026.
- **Worked out in the Code tab:** the standard deviation of the last 21 daily log changes, times √252, in percent.
- **Levels:** the calmest and the busiest tenth of all days since 4 January 1999, from the same calculation over the whole ECB history: 5% and 12.7%. Pins mark where volatility rises above 12.7% and falls back.
- **Check:** H.10's noon rate against the ECB's on 506 shared days: largest gap 1.31%, 99% within 0.69%.
- **Story:** volatility peaks at 13.93% on 11 April 2025 and stays in the busiest tenth until early May. It then settles, and spends 152 days of the period below 5%.

### `yield-curve`

- **Topic:** the US Treasury par yield curve at the close on the first trading day of 2025, the last of 2025 and 18 December 2026, the latest day the Fed's fitted curve covers.
- **Values:** 1, 3 and 6 months, then 1, 2, 3, 5, 7, 10, 20 and 30 years.
- **Check:** 1 to 30 years against the Fed's fitted par yields on the same day; 1 to 6 months against H.15's secondary-market bill rates, turned from a discount basis into bond-equivalent yields with 28, 91 and 182 days. 33 pairs: largest gap 0.116 points.
- **Story:** in January 2025 short and long rates sit close, with a dip at one year. By the end of 2025 short rates have fallen to 3.47% to 3.74% and the curve rises steeply from two years. In December 2026 every rate is higher, from 4.31% to 5.41%.

### `yield-spread-and-recessions`

- **Topic:** the 10-year minus the 2-year Treasury yield, as the monthly average of the daily gap, with NBER's recessions shaded. Long history on purpose: four recessions since 1990.
- **Recessions:** NBER says a recession starts in the month after a peak and ends in the month of the trough. Peaks and troughs since 1990: July 1990 to March 1991, March 2001 to November 2001, December 2007 to June 2009, February 2020 to April 2020. No later recession has been dated. The shading runs from the first day of the month after each peak to the last day of the trough month.
- **Check:** the same monthly average from the Fed's fitted 10-year and 2-year par yields. 444 months: largest gap 0.76 points (January 2009), 99% within 0.53. Since 2010: largest gap 0.17 points. The fitted curve leaves out the newest bonds, which trade dearer in stressed months, so the two part most in the early 1990s and in 2009.
- **Story:** monthly averages drop below zero in 1990, 1998, 2000 and 2006 to 2007, and from July 2022 for 26 months, the longest stretch on the chart. In 2019 the monthly average came within 0.05 points but stayed above zero. December 2026 averages 0.18 points.

### `valuation-bands`

- **Topic:** is the euro cheap or dear? Its real effective exchange rate, the value against 40 trading partners adjusted for consumer prices, against its own average since 1999, with a band 10% either side. Index providers' P/E data is not open, so a currency's long-run value stands in for a stock's earnings. Long history on purpose: the average needs the whole life of the euro.
- **Values:** ECB EER-40, CPI-deflated, monthly, January 1999 to November 2026 (the latest months are provisional).
- **Worked out in the Code tab:** the average of all months (96.35) and the band edges at 90% and 110% of it.
- **Check:** the BIS real broad index for the euro area. The two baskets and bases differ, so each series is divided by its own average over the shared months. 335 months: largest gap 1.80%.
- **Story:** below the band in 2000 to 2002 and briefly in April 2015; above it in 2004 to 2005 and from late 2007 to the end of 2009. November 2026: 94.81, inside the usual range.

### `seasonality`

- **Topic:** which months US natural gas usually gets dearer, at Henry Hub, Louisiana.
- **Values:** the World Bank's monthly average, November 2006 to November 2026, so each calendar month's change is counted 20 times.
- **Worked out in the Code tab:** each month's change from the month before, then per calendar month the share of years it rose and the average change.
- **Check:** the EIA's monthly average. 241 months: largest gap 5.86%, 99% within 3.12%. The pattern the chart draws matches too: each month's count of rises differs by 2 at most, and each average change by 0.32 points at most.
- **Story:** February and March rose in only 6 of 20 years, as heating demand fades; May rose in 15. January has the largest average rise, 6.8%, from a few winter spikes, though it rose in only 11 years.

### `rolling-correlation`

- **Topic:** the Mexican peso and the Japanese yen against the dollar, and the correlation of their last 20 daily changes. Above zero they move together, mostly when the dollar itself moves; below zero they move apart, as when investors buy the yen for safety and sell the peso.
- **Values:** H.10's pesos and yen per dollar, from 20 business days before 2 January 2025 to 18 December 2026.
- **Check:** the ECB's cross rates (its peso or yen rate over its dollar rate). Largest gap: 1.96% for the peso, 2.18% for the yen.
- **Why this pair:** of 12 pairs tried, it changes sign most often: below zero on about a fifth of days in 2025 and 2026. Pairs of major currencies stay above zero all the time, because the dollar moves them all.

## Gallery tiles

All 20 tiles (10 demos in both themes) return 200 and draw the same shapes, panels, colours and pins as their charts. Two small things in the shared drawer, not fixed here: in multi-panel FusionTime tiles a panel's title can touch the tick labels or pins beside it (Percent Above Moving Average, Rolling Correlation), and the Seasonality tile's "Half the years" label sits on the line.
