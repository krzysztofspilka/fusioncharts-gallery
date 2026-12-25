# Real data in the dashboards

20 of the 33 dashboards replay real open data. Each one says on screen what is real and what is simulated, and names at least two sources on two different sites. A dashboard's catalog entry in `src/lib/dashboards.ts` has a `data` field exactly when it draws real data.

Every source line reads its links from one exported list, so the page and the tests can't drift apart. `tests/unit/dashboard-sources.test.ts` checks that every dashboard with real data exports that list, with two sources or more on two different sites. Licence questions are in [`../legal-review.md`](../legal-review.md), and how to refresh each dataset is in [`../data-refresh.md`](../data-refresh.md).

## At a glance

| Dashboard | What is real | Sources on screen | Refresh |
| --- | --- | --- | --- |
| Trading Desk | Daily closes for currencies, yields and energy, and the Fed's decisions | Fed H.10, US Treasury, EIA, Fed decisions | `pnpm gen:dashboard-markets` |
| Hedge Fund Monitor | Treasury yields, the euro and Brent since 2023 | US Treasury, Fed H.10, EIA | `pnpm gen:dashboard-markets` |
| Retirement Odds | Yields, inflation, COLAs and survival odds | US Treasury, BLS, SSA COLAs, SSA life table | `pnpm gen:retirement-data` |
| Earthquake Watch | Fault traces, where people live, one day of quakes | USGS ComCat, USGS, CGS, 2020 Census | `pnpm gen:earthquake-data` |
| Mars Mission Control | 100 sols of Perseverance weather and drives | NASA PDS, NASA JPL | `pnpm gen:mars-data` |
| Reactor Control Room | McGuire 1's daily power, 2025 and 2026 | NRC, NukeWorker | `pnpm gen:nuclear-plant-data` |
| Election Night | The certified 2024 presidential result | FEC, Clerk of the House | `pnpm gen:election-data` |
| Match Day | The 2026 World Cup final, event by event | FIFA, ESPN, Sky Sports | `pnpm gen:match-day-data` |
| Rank Race | 2024 campaign receipts, month by month | FEC, OpenSecrets | `pnpm gen:rank-race-data` |
| Security Operations | CISA's known exploited vulnerabilities, 2025 and 2026 | CISA KEV, NIST NVD | `pnpm gen:security-ops-data` |
| Airline Operations | Every flight at eight US hubs on 22 June 2025 | BTS, TSA | `pnpm gen:airline-occ-data` |
| Grid Control Room | Great Britain's grid on 22 April 2026 | Elexon BMRS, NESO | `pnpm gen:grid-control-data` |
| Hospital Capacity | Massachusetts' 2025–26 respiratory season | CDC NHSN, CDC NSSP, Massachusetts DPH | `pnpm gen:hospital-data` |
| Taxi Fleet | New York yellow-taxi trips on 1 November 2025 | NYC TLC trip records, TLC monthly reports | `pnpm gen:taxi-fleet-data` |
| Offshore Wind Farm | Beatrice's output and weather on two days | Elexon BMRS, Open-Meteo | `pnpm gen:offshore-wind-data` |
| Ski Resort | The 2025–26 winter at Fremont Pass, Colorado | NRCS SNOTEL, NWS Climax, NOAA HRRR via Open-Meteo | `pnpm gen:ski-data` |
| Container Terminal | Rotterdam's container volumes by quarter | Port of Rotterdam, Eurostat | `pnpm gen:container-terminal-data` |
| Metro Control | Subway entries on 29 October 2026 | MTA hourly and daily ridership, Governor of New York, Time Out | `pnpm gen:metro-control-data` |
| Pharma R&D Pipeline | Success rates by phase, sizes and lengths of company trials, new medicines approved each year | ClinicalTrials.gov, FDA, two published studies | `pnpm gen:pharma-pipeline-data` |
| Crypto Trading | Every trade and price of 22 December 2026 for three coins, block by block | Ethereum's public ledger through SQD Portal and PublicNode, Chainlink price rounds | `pnpm gen:crypto-trading-data` |

Where the lists live: `X.real.ts` exports `SOURCES` for most dashboards. Airline Operations and Metro Control read `REAL_SOURCES`, and Container Terminal reads `PORT_SOURCES`, from their `X.data.ts`. The `.real.ts` modules of Earthquake Watch, Election Night and Taxi Fleet hold only the sources, by hand, because their data lives in a `.data.ts` that a script writes.

## Each dashboard

### Trading Desk

- **Real:** daily closes from 1 October 2024 to 15 December 2026 for eight currencies, four Treasury yields, Brent, WTI and Henry Hub gas, and the Fed's target range changes. The replay runs 9 to 15 December 2026.
- **Simulated:** the path within each day, the order book, positions and P&L.
- **Sources and terms:** Federal Reserve H.10 and the Board's decisions, the US Treasury's par yield curve and the EIA's spot prices. All public domain as works of the US government. The Board asks to be cited and the EIA asks to be named.
- **Checks:** the ECB's reference rates for currencies (free to reuse with the source named), the Fed's fitted curve and H.15 bill rates for yields, and the World Bank's Pink Sheet for energy (CC BY 4.0). They are used to confirm only.
- **Files:** `src/components/dashboards/TradingDesk.real.ts`, written by `scripts/dashboard-markets-data.mjs`.

### Hedge Fund Monitor

- **Real:** US 10-year and 2-year yields, the euro in dollars and Brent, each day all four publish, from 3 January 2023. December 2026 replays day by day.
- **Simulated:** the fund, its holdings, equities and credit.
- **Sources and terms:** the US Treasury, the Fed's H.10 and the EIA. Public domain.
- **Checks:** the Fed's fitted curve, the ECB's reference rate and the World Bank's monthly Brent.
- **Files:** `HedgeFund.real.ts`, written by the same script as Trading Desk.

### Retirement Odds

- **Real:** Treasury yields on 22 December 2026, CPI-U since January 2025, Social Security COLAs and the SSA's 2023 period life table.
- **Simulated:** the 1,000 market paths, which are a model.
- **Sources and terms:** the US Treasury, the BLS and the SSA. Public domain.
- **Checks:** the Fed's fitted curves for yields, the BLS's CPI-W for each COLA, and the CDC's life expectancy at 65 for the life table.
- **Files:** `RetirementOdds.real.ts`, written by `scripts/retirement-real-data.mjs`. The SSA blocks scripted downloads, so its two series are typed into the script.

### Earthquake Watch

- **Real:** fault traces, the coastline, where Californians live, and every quake of M0.5 or more on 14 April 2025.
- **Simulated:** scenario shaking and warning times, which are model estimates, and the seismograph traces.
- **Sources and terms:** USGS ComCat and the USGS Quaternary Fault and Fold Database, public domain. The California Geological Survey's Fault Activity Map, the California part of the same database. US Census Bureau 2020 centers of population, public domain. Natural Earth for land, public domain.
- **Checks:** the headline quake against the SCEDC catalog, and the population total against the 2020 Census count.
- **Files:** `EarthquakeWatch.data.ts` and `EarthquakeWatch.replay.ts`, written by `scripts/earthquake-data.mjs`. The sources list is in `EarthquakeWatch.real.ts`.

### Mars Mission Control

- **Real:** Perseverance's MEDA air temperature and pressure, and its drive log, sols 1880 to 1979.
- **Simulated:** the ship Meridian and its crew.
- **Sources and terms:** the NASA Planetary Data System Atmospheres Node and NASA JPL's waypoint file. Public domain as works of NASA.
- **Checks:** NASA's own figures, such as the marathon sol and its Mars weather report. Both sources are NASA's, as it is the only keeper of rover data, but they sit on two sites.
- **Files:** `MarsMission.real.ts`, written by `scripts/mars-mission-data.mjs`.

### Reactor Control Room

- **Real:** McGuire 1's percent power every day of 2025 and 2026, with its two refuelling outages.
- **Simulated:** the control room and its unit.
- **Sources and terms:** the NRC's power reactor status reports, public domain. NukeWorker's outage log confirms the outages and a trip on 30 December 2025.
- **Checks:** NukeWorker builds its log from the same NRC reports, so it confirms the reading, not the measurement. The NRC is the official keeper.
- **Files:** `NuclearPlant.real.ts`, written by `scripts/nuclear-plant-data.mjs` from the NRC's yearly files saved by hand.

### Election Night

- **Real:** the certified 2024 presidential result in every state, with each state's poll closing time.
- **Simulated:** nothing in the count. Each state appears when its polls close.
- **Sources and terms:** the FEC and the Clerk of the House. Where they differ, the National Archives' certificates of ascertainment settle it. All public domain.
- **Checks:** poll closing times against PBS NewsHour and CBS News, and the two split districts against the American Presidency Project and Inside Elections.
- **Files:** `ElectionNight.data.ts`, written by `scripts/election-night-data.mjs`. The sources list is in `ElectionNight.real.ts`.

### Match Day

- **Real:** the 2026 World Cup final, its line-ups, goal, cards, substitutions, every attempt, corners and offsides, and the official team totals.
- **Simulated:** player ratings, passes and the exact shot positions.
- **Sources and terms:** FIFA's match centre and ESPN's match page, cross-checked event by event, plus Sky Sports for possession and passes. All copyrighted sites, used for plain facts only. The script reads their undocumented data endpoints. See the legal review.
- **Files:** `MatchDay.real.ts`, written by `scripts/match-day-data.mjs`.

### Rank Race

- **Real:** the net receipts of the 14 campaigns over $3 million, at each month end from December 2022 to December 2024.
- **Simulated:** nothing in the totals. Month ends inside a quarter are interpolated.
- **Sources and terms:** the FEC's filings through the OpenFEC API, public domain. OpenSecrets, which compiles the same filings on its own, confirms the two largest totals within 1%. OpenSecrets is linked and cited only, as its terms ask for credit and permission for commercial reprints.
- **Checks:** each campaign's reports must add up to the FEC's own summary within $400,000. Four period totals also match news coverage of the filings.
- **Files:** `RankRace.real.ts`, written by `scripts/rank-race-data.mjs`.

### Security Operations

- **Real:** every CVE CISA added to its known exploited vulnerabilities catalog from 1 January 2025 to 22 December 2026, with CVSS scores.
- **Simulated:** the company, its alerts, incidents and analysts. The ATT&CK matrix is MITRE's, shown with MITRE's required notice.
- **Sources and terms:** CISA's KEV catalog and NIST's NVD, public domain. Scores are checked against the CVE Program's records, whose terms allow reuse with MITRE's copyright notice.
- **Files:** `SecurityOps.real.ts`, written by `scripts/security-ops-data.mjs`.

### Airline Operations

- **Real:** every flight at eight US hubs on 22 June 2025, all carriers added together, and that day's TSA count.
- **Simulated:** the airline Velora Air, its aircraft, crews and passengers.
- **Sources and terms:** BTS on-time data and TSA checkpoint numbers, public domain. ABC's Good Morning America confirms the record day.
- **Files:** `AirlineOcc.data.ts`, written by `scripts/airline-occ-data.mjs`.

### Grid Control Room

- **Real:** Great Britain's frequency, generation by fuel, interconnector flows, demand, inertia, prices and balancing costs on 22 April 2026.
- **Simulated:** the network under the national totals, and the interconnector trip.
- **Sources and terms:** Elexon BMRS under its BMRS open data licence, and NESO's data portal under the NESO Open Data Licence. Both allow commercial use with a set attribution, which the footnote carries.
- **Checks:** Elexon against NESO for the gas low, demand and wind.
- **Files:** `GridControl.real.ts`, written by `scripts/grid-control-data.mjs`.

### Hospital Capacity

- **Real:** Massachusetts' weekly beds, occupancy and admissions, and its share of ED visits for each virus, 2025–26.
- **Simulated:** the hospital and its system, scaled to each week's real load.
- **Sources and terms:** CDC NHSN and CDC NSSP on data.cdc.gov, public domain. They are separate data systems: hospital reports and emergency department feeds.
- **Checks:** the Massachusetts Department of Public Health's own archived season data, on a second site. Its admissions peak in the same weeks as NHSN for all three viruses.
- **Files:** `HospitalCapacity.real.ts`, written by `scripts/hospital-capacity-data.mjs`.

### Taxi Fleet

- **Real:** pickups, fares, tips and destinations by zone and hour on Saturday 1 November 2025.
- **Simulated:** the cabs and their drivers.
- **Sources and terms:** the TLC's trip records and taxi zones on NYC Open Data, free to reuse with the source named. The TLC's monthly reports on nyc.gov check the day's total within 0.2%.
- **Files:** `TaxiFleet.data.ts`, written by `scripts/taxi-fleet-data.mjs`. The sources list is in `TaxiFleet.real.ts`.

### Offshore Wind Farm

- **Real:** Beatrice's metered output, curtailment orders and the weather at the site, on Britain's record wind day and through a storm.
- **Simulated:** each turbine, the crews and their jobs.
- **Sources and terms:** Elexon BMRS, under its licence. ERA5 wind and waves through Open-Meteo, whose data is CC BY 4.0 but whose free API is for non-commercial use only. NESO for the wind record, under its licence. See the legal review.
- **Files:** `OffshoreWind.real.ts`, written by `scripts/offshore-wind-data.mjs`.

### Ski Resort

- **Real:** snow depth, new snow, temperatures and wind for the 2025–26 winter at Fremont Pass.
- **Simulated:** the resort Mont Selvane, its lifts and skiers.
- **Sources and terms:** NRCS SNOTEL and the NWS observer at Climax through NOAA NCEI, public domain. NOAA's HRRR through Open-Meteo, with ERA5 as a check. See the legal review for Open-Meteo.
- **Files:** `SkiResort.real.ts`, written by `scripts/ski-resort-data.mjs`.

### Container Terminal

- **Real:** thousand TEU handled by the port of Rotterdam each quarter, 2024 to 2026, in two independent counts.
- **Simulated:** the terminal and everything in it.
- **Sources and terms:** the Port of Rotterdam Authority's throughput tables, used for plain facts only, as its copyright notice bars reproducing its content. Eurostat, CC BY 4.0 with the source acknowledged.
- **Files:** `ContainerTerminal.data.ts`, written by `scripts/container-terminal-data.mjs`.

### Metro Control

- **Real:** hourly entries at every station of four subway lines on 29 October 2026, the busiest day since the pandemic.
- **Simulated:** the trains and everything else.
- **Sources and terms:** the MTA's hourly and daily ridership on data.ny.gov, under the OPEN-NY terms. The Governor of New York and Time Out New York confirm the record.
- **Files:** `MetroControl.data.ts`, written by `scripts/metro-control-data.mjs`.

### Pharma R&D Pipeline

- **Real:** success rates by phase in six disease areas from two studies, phase lengths, the median size and length of completed company trials, and the FDA's yearly count of new medicines from 2010 to 21 December 2026.
- **Simulated:** the company Aldermoor Therapeutics, its 20 candidates, their enrollment, results and all money. The odds and later phase lengths behind them are the real averages. The preclinical step is an assumption, as neither study covers it.
- **Sources and terms:** ClinicalTrials.gov, whose terms ask to be named, to show the date the registry processed the data and to state any change. The subtitle shows the date, and the footnote says the medians are ours. The FDA, public domain. Wong, Siah and Lo in Biostatistics, CC BY 4.0. The report by BIO, Informa and QLS Advisors is copyrighted, so only its plain figures are typed in.
- **Checks:** the FDA's compilation against its yearly lists, and its totals against Zhou et al. in Nature Communications for 2010 to 2023, the same in all 14 years. The two studies agree that phase 2 is the hardest step in every area and that oncology does worst after phase 3. They differ by up to 17 points elsewhere, so the panel shows both and lets the reader choose. Cancer trials take twice as long as others in the registry and in Wong et al. alike.
- **Files:** `PharmaPipeline.real.ts`, written by `scripts/pharma-pipeline-data.mjs`.

### Crypto Trading

- **Real:** the price of bitcoin, ether and gold at the end of every 12-second block on 22 December 2026, UTC, and 13,362 trades in seven public pools on the Ethereum ledger. Bitcoin trades there as WBTC and gold as PAXG, tokens backed one for one. The depth chart and the price impact come from the liquidity those pools reported at each price that day.
- **Simulated:** the practice account, its orders and its 1% fee. Depth at prices the day never reached repeats the nearest reading.
- **Cleaning:** one trade per transaction. Transactions that buy and sell the same coin at once are left out as bots, and so are same-size pairs by one account in one block. A price is taken at the end of a block, so a push and a pull inside one leave no mark. One 4% dent in the small gold pools, traded back within seconds, is left out with its 12 trades. So are trades under $100, or under $25 for gold.
- **Sources and terms:** the trades are public facts on the ledger. They are read through SQD's keyless Portal, which publishes no terms for the data. PublicNode's terms say ledger data is not its content and may be shown to users. No exchange or price site is used, as their terms bar republishing.
- **Checks:** Chainlink's price rounds for each coin, a median gap of 0.02% to 0.14% and 0.42% at most. 40 trades spread over the day were read again from PublicNode, and all matched in amount, price, block and time. The script stops over 0.3% and 1%, or on any mismatch.
- **Files:** `CryptoTrading.real.ts`, written by `scripts/crypto-trading-data.mjs`.

## Adding a real-data dashboard

1. Write a script in `scripts/` that fetches the sources, checks one against the other and writes `X.real.ts`. Its template writes the header, a `SOURCES` list and the data, so a rerun changes only the data.
2. Read the source line's links from `SOURCES`, never from a hand-typed URL.
3. Give the catalog entry a `data` field, and add the dashboard to the map in `tests/unit/dashboard-sources.test.ts`.
4. Add an entry here, a row in `../data-refresh.md` and its terms in `../legal-review.md`.

The parked F1 Pit Wall work lives on another branch and isn't covered here.
