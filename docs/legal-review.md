# Legal review of real data

For the owner's legal check before launch. It lists each real-data dashboard and source with its licence or terms, the attribution it asks for, what the site shows today, and the concerns, with options. It is a record of what the terms say, not legal advice. Each term was read on 23 or 24 December 2026, from the page linked.

Nothing in this round changed the data of Match Day, the election dashboards, the Open-Meteo dashboards or the parked F1 work. Their concerns wait for a decision.

## Decisions needed

| # | Concern | Where | Risk | Options |
| --- | --- | --- | --- | --- |
| 1 | The script reads FIFA's and ESPN's undocumented data endpoints, and the page names FIFA's tournament, two national teams and their players | Match Day | High | Keep, with counsel's view that plain match facts are free to use. Rebuild on an openly licensed event dataset whose terms allow commercial use. Replay a fictional match on simulated events |
| 2 | Open-Meteo's free API is for non-commercial use only, and a product website is commercial in its own examples. Its data is CC BY 4.0 either way | Offshore Wind Farm, Ski Resort | High | Buy an Open-Meteo API plan for the script runs. Fetch ERA5 straight from the Copernicus Climate Data Store, CC BY 4.0, and HRRR from NOAA's open data, public domain. Then decide on the data already fetched |
| 3 | Two dashboards name the 2024 candidates and their parties. The project's own rule keeps divisive politics out | Election Night, Rank Race | Medium | Keep, as certified public records shown side by side. Show candidates by party only. Replace with a non-political real dataset |
| 4 | Real places, teams and names appear as subjects, and the fictional names haven't been cleared | Several, listed below | Medium | Counsel's view on each real name. A trademark search on the fictional names |
| 5 | The parked F1 work uses Jolpica data under CC BY-NC-SA, which bars commercial use and asks derivatives to share alike. It also names Formula 1 teams and drivers | F1 Pit Wall, parked on another branch | High | Keep it parked. Rebuild on simulated data. Ask the data's keepers for a commercial licence |
| 6 | ESA distributes the Hipparcos catalogue under CC BY-NC 3.0 IGO. One chart demo shows six counts derived from it | Logarithmic Stacked Column chart | Low | Counsel's view on whether counts derived from a catalogue are covered. Swap to the Yale Bright Star Catalogue's counts, which agree within 4 stars in five of six bars |

## Fixed this round

- **Elexon's statement.** Its BMRS licence allows commercial use if every page carries "Contains BMRS data © Elexon Limited copyright and database right [year]" and links to the licence. Grid Control Room and Offshore Wind Farm now do.
- **NESO's statement.** Its open data licence asks for "Supported by National Energy SO Open Data". The same two footnotes now carry it.
- **MITRE ATT&CK.** Security Operations shows the ATT&CK matrix. MITRE's terms allow commercial use when its copyright line and licence travel with the copy. The footnote now carries the line.
- **Named sources.** Every real-data dashboard names at least two sources on two different sites, and `tests/unit/dashboard-sources.test.ts` holds that.

## Still open, low effort

- **CVE records.** Security Operations keeps some scores from CVE Program records. The CVE terms allow reuse if MITRE's copyright designation and the licence go with each copy. Add a short CVE notice to the footnote, or keep NIST's own scores only, which are public domain.
- **EIA and the Fed.** Both are public domain but ask to be named. The market dashboards name both.
- **Eurostat.** CC BY 4.0, with the source acknowledged and no suggestion that Eurostat endorses the use. Container Terminal names it.
- **Open-Meteo's CC BY 4.0.** It asks for a credit and a link. Both dashboards that use it link it.

## Comparisons section

The Comparisons pages set FusionCharts beside 22 other chart libraries. Their facts come from each library's own pages first. The page links to each product's website, and to its own online demo where the page doesn't draw its chart. Every fact's source is kept in `src/lib/comparisons/libraries/` and linked in the Markdown version of the page. The copy leads with FusionCharts' strengths without saying anything untrue about the others.

- **Names and logos.** Each overview tile and sidebar row shows the library's logo, and every page says product names and logos are trademarks of their owners. This relies on nominative use, which lets a page name another product to compare with it. Counsel should confirm that showing the logos is fine. If not, the tiles can show names alone.
- **Where each logo came from.** Each one is from the product's own site or its official GitHub organization, saved as a small WebP in `public/brand/libraries/`. Three products have no mark of their own, so their tiles show the maker's:
  - Kendo UI Charts shows Progress Telerik's.
  - ngx-charts shows Swimlane's.
  - AntV G2 shows AntV's.
- **The playgrounds' logos.** The docs home page shows the logos of six playground services on the buttons that open them. They come from each service's own site or GitHub organization and are saved in `public/brand/playgrounds/`. The same question goes to counsel.
- **The integrations' logos.** Each tile of the integrations in the docs shows the tool's logo. Most drawings are from Simple Icons, which are CC0, and a few come from the tool's own repository. `src/lib/integrations/logos.ts` names each source. The marks stay their owners' trademarks, so the same question goes to counsel.
- **The charts and their code.** Each page draws the same chart in both libraries and shows the code of both. The code was written for this site from each library's documentation.
  - Most libraries are open source, so their charts run on the page.
  - amCharts runs under its free license, which asks for its logo on the chart and its license file with the code. Both are in place.
  - Highcharts, ApexCharts, Syncfusion and Kendo UI don't let competing products use their software. Highcharts' free license is for personal and educational use only, and it counts a script tag as use. ApexCharts' free license stops at a revenue limit that includes the parent company. None of the four is installed, and those pages say "Preview not available" beside the code. Counsel should confirm that showing sample code for them is fine.
  - Google allows screenshots of Google Charts, so that page shows one. Matplotlib and QuickChart draw pictures, and those pages show theirs.
- **AI assistants.** The AI prompt tab shows the marks of the assistants it links to. They come from `@lobehub/icons-static-svg`, which is MIT licensed, and only name where each link goes.
- **Facts that age.** Licenses, plans and download counts change. `docs/data-refresh.md` says how to refresh them.

## Website

- **Customer logos.** Home shows the marks of 32 companies on the customer list that fusioncharts.com publishes. The drawings are from Simple Icons, which are CC0, but each mark is its owner's trademark. Counsel should confirm that every customer agreed to be shown.
- **Ratings.** Home and Pricing quote the averages on G2 and Capterra as text, with links. Neither site's logo is shown.

## Per dashboard and source

Public domain below means a work of the US federal government, which US copyright law leaves free to use.

### Markets and money

| Dashboard | Source | Licence or terms | Attribution asked | On screen | Concern |
| --- | --- | --- | --- | --- | --- |
| Trading Desk, Hedge Fund | Federal Reserve H.10, Board decisions | Public domain | Cite the Board | Named and linked | None |
| Trading Desk, Hedge Fund, Retirement Odds | US Treasury yield curves | Public domain | None | Named and linked | None |
| Trading Desk, Hedge Fund | EIA spot prices | Public domain | Name the EIA | Named and linked | None |
| Trading Desk, Hedge Fund | ECB reference rates, World Bank Pink Sheet | ECB: reuse with the source named. World Bank: CC BY 4.0 | Name the source | Used only to confirm, not shown | None |
| Retirement Odds | BLS CPI, SSA COLAs and life table | Public domain | None | Named and linked | None |
| Crypto Trading | Ethereum trades through SQD Portal | Public ledger facts. No data terms found | None found | Named and linked | Confirm SQD's terms. WBTC and PAXG are named in the data line |
| Crypto Trading | PublicNode | Terms: ledger data is not its content and may be shown to users | None | Named and linked | None |
| Crypto Trading | Chainlink price rounds | Terms not read | None found | Named and linked as a check | None while it stays a check |
| All three | Fictional fund and desk names, such as Kestrel Multi-Strategy Fund | Not a source | None | Labelled fictional | Clear the fictional names |

### Elections

| Dashboard | Source | Licence or terms | Attribution asked | On screen | Concern |
| --- | --- | --- | --- | --- | --- |
| Election Night | FEC results, Clerk of the House statistics, National Archives certificates | Public domain | None | FEC and Clerk named and linked | Names the candidates, decision 3 |
| Election Night | PBS NewsHour and CBS News poll closing times | Times are set by state law, a plain fact | None | Named, not linked | None |
| Rank Race | FEC filings through OpenFEC | Public domain | None | Named and linked | Names 14 campaigns, decision 3 |
| Rank Race | OpenSecrets | Free to cite with credit. Commercial reprints need its permission | Credit OpenSecrets | Named and linked as a check. None of its data is reproduced | None while it stays a link |

### Science and health

| Dashboard | Source | Licence or terms | Attribution asked | On screen | Concern |
| --- | --- | --- | --- | --- | --- |
| Earthquake Watch | USGS ComCat and fault database, Census 2020 | Public domain | None | Named and linked | None |
| Earthquake Watch | California Geological Survey fault map | State data. The same traces are in the public-domain USGS database | None found | Named and linked | Confirm CGS's terms, or cite only the USGS copy |
| Earthquake Watch | Natural Earth land | Public domain | None | Not shown | None |
| Mars Mission | NASA PDS and JPL | Public domain as NASA works. NASA's logos and marks are not covered | None | Named and linked | Don't show NASA's insignia |
| Reactor Control Room | NRC status reports | Public domain | None | Named and linked | Names McGuire 1, a real plant. Its operator isn't named |
| Reactor Control Room | NukeWorker outage log | A private site | None | Linked as a check | None while it stays a link |
| Security Operations | CISA KEV, NIST NVD | Public domain | None | Named and linked | None |
| Security Operations | CVE Program records | CVE terms: reuse with MITRE's copyright designation and licence | MITRE's notice | Not shown yet | Add a CVE notice, see above |
| Security Operations | MITRE ATT&CK matrix | ATT&CK terms: commercial use with MITRE's line and licence | "© 2026 The MITRE Corporation…" | Shown in the footnote | None |
| Hospital Capacity | CDC NHSN and NSSP | Public domain | None | Named and linked | None |
| Hospital Capacity | Massachusetts DPH archived season data | State data. It asks reports to credit its programs and give the dates | Credit the DPH | Named and linked as a check | None while it stays a check |
| Pharma R&D Pipeline | ClinicalTrials.gov | Open, with terms: name the source, keep it current, show the processing date, state changes | As in the terms | Named, linked and dated, medians marked as ours | Check its note on copyright outside the US |
| Pharma R&D Pipeline | FDA approvals | Public domain | None | Named and linked | None |
| Pharma R&D Pipeline | Wong, Siah and Lo, Biostatistics | CC BY 4.0 | Credit the authors | Linked with its license | None |
| Pharma R&D Pipeline | BIO, Informa and QLS Advisors report | Copyrighted | None for plain facts | Named and linked, figures only | Confirm that using the figures is fine |
| Pharma R&D Pipeline | Zhou et al., Nature Communications | CC BY-NC-ND | None as a check | Not shown on the page | None while it stays a check |

### Energy and weather

| Dashboard | Source | Licence or terms | Attribution asked | On screen | Concern |
| --- | --- | --- | --- | --- | --- |
| Grid Control Room, Offshore Wind | Elexon BMRS | BMRS open data licence. Commercial use allowed. No suggestion of endorsement | "Contains BMRS data © Elexon Limited copyright and database right [year]", with a link to the licence | Shown and linked | None |
| Grid Control Room, Offshore Wind | NESO data portal | NESO Open Data Licence v1.0, based on the Open Government Licence. Commercial use allowed | "Supported by National Energy SO Open Data" | Shown | None |
| Offshore Wind, Ski Resort | Open-Meteo, carrying ERA5 and HRRR | Data CC BY 4.0. The free API is non-commercial only | Credit and link Open-Meteo | Named and linked | Decision 2 |
| Offshore Wind | Copernicus ERA5, through Open-Meteo | CC BY 4.0, per Copernicus | Credit Copernicus | "Copernicus ERA5" named | None |
| Offshore Wind | Wikipedia and Power Technology, for the farm's facts | Plain facts only | None | Not shown | Names Beatrice, a real wind farm |
| Ski Resort | NRCS SNOTEL, NWS observer, NOAA HRRR | Public domain | None | Named and linked | None |

### Transport

| Dashboard | Source | Licence or terms | Attribution asked | On screen | Concern |
| --- | --- | --- | --- | --- | --- |
| Airline Operations | BTS on-time data, TSA counts | Public domain | None | Named and linked | Airlines are added together, so none is named. The fictional Velora Air needs clearing |
| Airline Operations | ABC Good Morning America | One plain fact, quoted only | None | Not shown | None |
| Taxi Fleet | NYC TLC trip records and zones, NYC Open Data | Free to reuse. The file's header records that a re-publisher names the source and describes changes | Name the source | Named and linked | Confirm the NYC Open Data terms of use |
| Taxi Fleet | TLC monthly reports on nyc.gov | City data | Name the source | Named and linked | None |
| Container Terminal | Port of Rotterdam throughput tables | Its copyright notice bars reproducing its content, so only figures are used | Name the source | Named and linked | Names the Port of Rotterdam as the subject. Counsel's view on facts drawn from its tables |
| Container Terminal | Eurostat | CC BY 4.0, under Commission Decision 2011/833/EU | Acknowledge Eurostat | Named and linked | None |
| Metro Control | MTA ridership on data.ny.gov | OPEN-NY terms: free to use, no attribution required | None | Named and linked | Shows the MTA's real line names |
| Metro Control | Governor of New York, Time Out New York | One plain fact, confirmed | None | Time Out linked | None |

### Sport

| Dashboard | Source | Licence or terms | Attribution asked | On screen | Concern |
| --- | --- | --- | --- | --- | --- |
| Match Day | FIFA match centre and api.fifa.com | © FIFA. The data endpoint is undocumented and has no published licence | None found | "FIFA" named and linked | Decision 1. "FIFA World Cup" is a FIFA mark |
| Match Day | ESPN match page and site.api.espn.com | © ESPN. Undocumented endpoint, no published licence | None found | Named and linked | Decision 1 |
| Match Day | Sky Sports match stats | © Sky. Plain facts only | None found | Named and linked | Decision 1 |
| Match Day | Player and team names | Personality and trademark rights may apply | None | Shown throughout | Decision 1 and 4 |

## Real names on screen

Decision 4 covers these. Each is shown as a fact, never as an endorsement.

- **Teams and people:** Spain, Argentina and every player in the final. The 2024 candidates and campaigns.
- **Places and facilities:** McGuire 1, Beatrice wind farm, the Port of Rotterdam, Fremont Pass, New York's subway lines and taxi zones, eight US airports.
- **Organisations as sources:** every agency named in the tables above.
- **Fictional names to clear:** Velora Air, Kestrel Multi-Strategy Fund, Quillon Dynamics, Kestrel Bay Medical Center, Mont Selvane, the ship Meridian, and the other dashboards' invented companies.

## Chart demos

The Charts and Stock demos follow the same rule: open sources only, each named under its chart. Their research files record each source's terms. Two notes for this review:

- **Hipparcos,** decision 6.
- **IRENA** is used only to confirm two charts, never shown, because its website terms may be non-commercial.

The Market & Economy research in `real-world-data/market.md` records each market source's licence.
