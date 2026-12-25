# Refreshing the data

Every number the site shows from the outside world comes from a script in `scripts/`. The scripts fetch their sources, check one publisher against another, and rewrite a data file. Nothing is fetched while a visitor reads a page, except FusionCharts maps from its CDN. Run a script only to refresh its data, then review the diff before it is committed.

**Owner:** _name to be set_. Each row below has its own owner field, for when the work is shared.

## Before you start

- **Node and pnpm,** as `AGENTS.md` sets out, with `pnpm install` done. Every script runs as `pnpm gen:<name>`.
- **Internet access.** Every script but `gen:map-tiles` reads its sources over the network.
- **`unzip`** for the BTS, Fed and election files. macOS and most Linux systems have it.
- **`pdftotext`,** from Poppler, for the election script. The container script uses it when it is there, to check its typed figures. On macOS: `brew install poppler`.
- **Python 3** only for `scripts/real-data-files.sh`, which installs `h5py` and `numpy` into its own work folder.
- **Work folders.** Scripts that download keep files in a temporary folder by default. Most take a folder as their first argument, or `--cache=<dir>`, or an environment variable, so a rerun skips the downloads.
- **Fixed windows.** Each script names the days it covers in constants at its top, such as `LAST_DAY`, and drops anything later, so a rerun gives the same file. To move to newer data, change those constants first. The market scripts' Fed address and year loops end in 2026 and need the same change.

## After a run

1. Read the script's printed checks. A script stops when two publishers disagree beyond their tolerance; never loosen a tolerance to make a run pass.
2. Look at the diff. With the same window, a rerun should change only the day it was read and any figure a publisher has revised. Once a window has moved, the data and its dates change too. The header comes from the script's template.
3. Run `pnpm test:unit`, then the specs for what changed, such as `PORT=4321 pnpm exec playwright test tests/dashboards-real-energy.spec.ts --project=chromium`.
4. Update the research file if a figure in its text moved: `docs/real-world-data/` for charts and dashboards.

## The scripts

Cadence says when a refresh makes sense. Most dashboards replay one real day or season on purpose, so they never need a refresh unless a newer day tells a better story.

### Chart and Stock demos

| Command | Reads | Writes | Needs | Cadence | Owner |
| --- | --- | --- | --- | --- | --- |
| `gen:market-data` | Federal Reserve, US Treasury, ECB, BIS, World Bank, EIA. NBER dates are typed in | `src/lib/real-data/market-breadth.ts`, `market-economy.ts` | `unzip`, about 25 MB | Quarterly | _tbd_ |
| `gen:stock-data` | Fed H.10, ECB reference rates, EIA monthly Brent, World Bank Pink Sheet, Fed dollar weights | `src/lib/real-data/markets-shared.ts` | Network | Quarterly | _tbd_ |
| `sh scripts/real-data-files.sh` | NOAA GOES-16 X-ray flux, IERS Earth orientation | `public/data/` files for two long-series demos | Python 3, `curl`, about 38 MB. Check the X-ray file's SHA-256 | Only when a source changes | _tbd_ |

### Maps

| Command | Reads | Writes | Needs | Cadence | Owner |
| --- | --- | --- | --- | --- | --- |
| `gen:map-tiles` | world-atlas and the FusionCharts usa map, from `node_modules` | `src/components/map-demos/art/geo.ts` | Nothing outside the repository | After a tile's frame changes | _tbd_ |
| `gen:map-drill` | Map definitions on the FusionCharts CDN | `src/lib/map-drill.json` | Network. `--cache=<file>` | After the map catalogue changes | _tbd_ |
| `gen:map-profiles` | World Bank API (CC BY 4.0), Wikidata (CC0) | `src/lib/map-profiles.json` | Network. `--cache=<dir>` | Yearly, and after the map catalogue changes | _tbd_ |
| `gen:wildfire-basemap` | US Census TIGERweb, USGS 3DEP elevation, USGS GNIS names | `src/components/map-demos/WildfireSmoke.basemap.ts`, `public/maps/wildfire-relief.webp` | Network. `--cache=<dir>` | Only when a source changes | _tbd_ |

### Dashboards

| Command | Reads | Writes | Needs | Cadence | Owner |
| --- | --- | --- | --- | --- | --- |
| `gen:dashboard-markets` | Fed H.10, US Treasury, EIA, Fed decisions. Checks: ECB, Fed fitted curve and H.15, World Bank | `TradingDesk.real.ts`, `HedgeFund.real.ts` | `unzip`, `curl`. Work folder as first argument | Monthly, to move the replay to a recent week | _tbd_ |
| `gen:retirement-data` | US Treasury, BLS CPI. SSA COLAs and life table are typed in, as the SSA blocks scripts | `RetirementOdds.real.ts` | Network | Monthly for yields. Each October, type in the new COLA | _tbd_ |
| `gen:earthquake-data` | CGS fault map, USGS ComCat, Census 2020, Natural Earth. Check: SCEDC | `EarthquakeWatch.data.ts`, `EarthquakeWatch.replay.ts` | Network. `--cache=<dir>` | Only for a new replay day | _tbd_ |
| `gen:mars-data` | NASA PDS MEDA files, NASA JPL drive log | `MarsMission.real.ts` | About 500 MB on the first run. `MARS_CACHE` | Twice a year, as the PDS releases new sols | _tbd_ |
| `gen:nuclear-plant-data` | NRC power reactor status reports | `NuclearPlant.real.ts` | The NRC's yearly files, saved from a browser first, as nrc.gov turns away scripts. Pass their paths | Quarterly | _tbd_ |
| `gen:election-data` | FEC, Clerk of the House, National Archives certificates | `ElectionNight.data.ts` | `unzip`, `pdftotext`, about 20 MB | Never for 2024. A new election needs new work | _tbd_ |
| `gen:match-day-data` | FIFA match centre data, ESPN match data. Sky Sports figures are typed in | `MatchDay.real.ts` | Network. `MATCH_DATA_DIR`, by default a folder in the system temp folder | Never: one match. See `legal-review.md` first | _tbd_ |
| `gen:rank-race-data` | FEC filings through OpenFEC | `RankRace.real.ts` | `FEC_API_KEY` for more than about 10 calls an hour. Work folder as first argument | Never for 2024 | _tbd_ |
| `gen:security-ops-data` | CISA KEV catalog, NIST NVD, CVE Program records | `SecurityOps.real.ts` | About 6 MB. Work folder as first argument | Monthly | _tbd_ |
| `gen:airline-occ-data` | BTS on-time data, TSA checkpoint numbers | `AirlineOcc.data.ts` | `unzip`, about 31 MB | Only for a new replay day | _tbd_ |
| `gen:grid-control-data` | Elexon BMRS, NESO data portal | `GridControl.real.ts` | Network | Only for a new replay day | _tbd_ |
| `gen:hospital-data` | CDC NHSN, CDC NSSP, CDC ILINet through Delphi. Massachusetts DPH is checked by hand | `HospitalCapacity.real.ts` | Network. `HOSPITAL_DATA_DIR`, by default a folder in the system temp folder | Once a season, after it ends in June | _tbd_ |
| `gen:pharma-pipeline-data` | ClinicalTrials.gov API, FDA approvals. Success rates from two studies are typed in. Check: Zhou et al. | `PharmaPipeline.real.ts` | About 3 MB. Work folder as first argument | Quarterly | _tbd_ |
| `gen:crypto-trading-data` | Ethereum trades through SQD Portal, checked against PublicNode and Chainlink price rounds | `CryptoTrading.real.ts` | Network, about 15 MB and ten minutes. Work folder as first argument | Only for a new replay day | _tbd_ |
| `gen:taxi-fleet-data` | NYC TLC trip records and zones, TLC monthly reports | `TaxiFleet.data.ts` | Network. `TAXI_RAW_DIR` to cache answers | Only for a new replay day | _tbd_ |
| `gen:offshore-wind-data` | Elexon BMRS, NESO, Open-Meteo (ERA5, previous forecasts, waves) | `OffshoreWind.real.ts` | Network. Open-Meteo's terms first, see `legal-review.md` | Only for a new replay day | _tbd_ |
| `gen:ski-data` | NOAA NCEI GHCN-Daily for SNOTEL and Climax, Open-Meteo (HRRR and ERA5) | `SkiResort.real.ts` | About 9 MB. Open-Meteo's terms first | Once a season, after it ends in April | _tbd_ |
| `gen:container-terminal-data` | Eurostat API. Port of Rotterdam figures are typed in, with their PDFs | `ContainerTerminal.data.ts` | `pdftotext` to check the typed figures | Quarterly, after each port report | _tbd_ |
| `gen:metro-control-data` | MTA hourly and daily ridership on data.ny.gov | `MetroControl.data.ts` | Network | Only for a new replay day | _tbd_ |

### Comparisons

| Command | Reads | Writes | Needs | Cadence | Owner |
| --- | --- | --- | --- | --- | --- |
| `gen:comparison-stats` | GitHub stars, npm weekly downloads and releases, PyPI downloads through pypistats.org | `src/lib/comparisons/stats.gen.ts` | Network. `GITHUB_TOKEN` past 60 GitHub calls an hour | Monthly | _tbd_ |

It counts what each file in `src/lib/comparisons/libraries/` names in `packages`. The other facts on those pages are written by hand, each with its sources; check them at least twice a year, licenses and prices first, and update each file's `checked` date.

### Data sources

The Data sources catalog in `src/lib/data-sources/` is written by hand: no script fills it. Every tile links to official documentation, and a tile that says Built in or Add-on links to the FusionCharts page that proves it. Check the links at least twice a year.

The dashboards' files are in `src/components/dashboards/`. Each script's header says more: what it checks, its tolerances and its sources' terms. `docs/real-world-data/dashboards.md` says what each dashboard shows.

## When a source moves or closes

- **A URL changes.** Update it in the script, then in the list that names the sources. `tests/unit/dashboard-sources.test.ts` and `tests/unit/real-data.test.ts` check every list. Where the list lives depends on the data:
  - most dashboard scripts write it themselves, into the file they generate;
  - three dashboards keep it by hand, as `SOURCES` in their `X.real.ts`:
    - Earthquake Simulator;
    - Election Night;
    - Taxi Fleet;
  - chart and Stock demos keep it by hand beside the data, in `src/lib/real-data/`.
- **A source stops publishing.** Find a second open source that matches, as the `real-world-data` skill describes. If none exists, the dashboard keeps its last good data, which is still real for its date.
- **Terms change.** Record the new terms in `docs/legal-review.md` before the next run.
