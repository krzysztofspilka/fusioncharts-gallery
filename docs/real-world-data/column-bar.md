# Real-world data for the Column & Bar demos

Research for the `column-bar` group: 34 demos, all sources read on 23 December 2026.

Each demo keeps its chart type. Only the data and the copy change. The JSON blocks are ready to drop into the builders, but many builders hard-code revenue copy such as the "$" prefix, so every section says what to change.

- **Confirmed: yes** means every number was read on the pages of at least two independent publishers.
- **Confirmed: partly** means some numbers rest on one primary source, or the second publisher repeats the first.

## Summary

| # | Slug | Topic | Confirmed |
|---|---|---|---|
| 1 | `column-chart` | Highest peak on each continent (Seven Summits) | yes |
| 2 | `bar-chart` | Hours of sleep per day of eight mammals | yes |
| 3 | `multi-series-column` | World records in the four jumps, men and women | yes |
| 4 | `multi-series-bar` | The Great Lakes, deepest point and average depth | yes (both governments draw on one joint atlas) |
| 5 | `stacked-column` | Britain's electricity by source, 2010–2025 | yes |
| 6 | `stacked-bar` | Triathlon formats split into their three legs | yes |
| 7 | `stacked-grouped-column` | Paralympic medals, Tokyo 2020 and Paris 2024, top four nations | yes |
| 8 | `multi-series-stacked-bar` | Big Three Grand Slam titles by tournament and decade | yes |
| 9 | `overlapped-column` | Four EU countries' renewable energy shares against their 2020 targets | yes (replaces the Mars missions) |
| 10 | `overlapped-bar` | Nepal's wild tigers against the goal of 250 | yes |
| 11 | `column-3d` | The ten tallest buildings in the world | yes |
| 12 | `bar-3d` | Primary mirrors of the largest optical telescopes | yes |
| 13 | `multi-series-column-3d` | Solar eclipses per half-century, by type, 1801 to 2050 | yes (NASA's canon and the US Naval Observatory's own calculations) |
| 14 | `multi-series-bar-3d` | Five famous peaks, height and prominence | yes (two prominence values rounded to 10 m) |
| 15 | `stacked-column-3d` | Adult teeth by type in four mammals | yes |
| 16 | `stacked-bar-3d` | Apollo landings: moonwalks and time inside the lander | yes |
| 17 | `pareto` | The ions in seawater's salt, by mass | yes (replaces Earth's crust) |
| 18 | `pareto-3d` | Elements in the human body by mass | yes |
| 19 | `log-column` | How long a day and a year last on each planet | yes (replaces renewable power capacity) |
| 20 | `log-stacked-column` | Stars to magnitude 6 by brightness, northern and southern sky | yes (Hipparcos and the Yale catalogue; replaces Earth's water) |
| 21 | `inverse-column` | Speedcubing world records, single and average | yes |
| 22 | `negative-columns` | Monthly mean temperature in Qiqihar, China, 1991–2020 | yes (replaces the planets' temperatures) |
| 23 | `population-pyramid` | Iceland's population by age and sex, 1 January 2025 | yes |
| 24 | `data-labels` | Length of five great long-distance trails | yes |
| 25 | `rotated-labels` | The twelve largest moons in the Solar System | yes (the IAU confirms NASA's sizes) |
| 26 | `100-stacked-column` | Britain's electricity mix as shares, 2010–2025 | yes |
| 27 | `100-stacked-bar` | What five gemstones are made of, by weight | yes (two mineral references; replaces Eurobarometer 557) |
| 28 | `patterned-columns` | What the universe is made of, WMAP and Planck | yes |
| 29 | `diverging-stacked-bar` | How 11 state conventions voted on the US Constitution, 1787–1790 | yes (two states left out; replaces Eurobarometer 557) |
| 30 | `column-with-target-line` | Tallest known tree of each species against a 100 m line | yes |
| 31 | `highlighted-column` | Peak rates of the year's six major meteor showers | yes |
| 32 | `lollipop-chart` | Foggy days a month at Milan Linate, 2015–2024 | yes (two archives of the airport's reports; replaces sunspots) |
| 33 | `dumbbell-chart` | Shortest and longest day in seven cities | yes |
| 34 | `variable-width-column` | The oceans: share of area and average depth | partly (only NOAA publishes every ocean's area and depth on one set of boundaries) |

**Totals:** 33 demos are confirmed and 1 is partly confirmed. Every demo shows real data.

A second pass on 23 December 2026 moved nine demos to "yes":

- Five found a second, independent publisher for the missing numbers: `stacked-grouped-column`, `multi-series-bar-3d`, `stacked-bar-3d` and `rotated-labels`, plus `column-3d`, which keeps only the three Giza pyramids.
- `multi-series-column-3d` counts half-centuries from 1801 to 2050, the span the US Naval Observatory covers.
- Three swapped topics, keeping the data shape and the builder:
  - `pareto`: Earth's crust became the ions in seawater.
  - `log-column`: renewable power capacity became the days and years of the planets.
  - `negative-columns`: the planets' temperatures became a cold city's months.

A third pass on 23 December 2026, with builder changes allowed, moved four more demos to "yes" by swapping topics. Every source was read on that date.

- `log-stacked-column`: Earth's water became the stars to magnitude 6, counted in two independent star catalogues. Every per-store water figure went back to one study.
- `100-stacked-bar`: the Eurobarometer statements became the elements in five gemstones. A survey has one primary source.
- `diverging-stacked-bar`: the Eurobarometer statements became the state conventions' votes on the US Constitution.
- `lollipop-chart`: the 2024 sunspots became the foggy days a month at Milan's city airport. The sunspot number has one publisher by definition, and "Two observatories count the same sunspots" already shows it.

One stays partly confirmed:

- `variable-width-column`: other estimates draw the ocean boundaries differently, and the one independent per-ocean study, Costello et al. (2010), could not be opened. A swap to the continents' land and population needed a second population estimate. The US Census Bureau's data now needs an API key, and PRB published no 2025 data sheet.

Four topics were swapped during research because the first choice could not be verified:

- `rotated-labels`: the 12 largest islands became the 12 largest moons. Island areas disagree between sources and the main directories were offline.
- `multi-series-bar`: the world's deepest lakes became the Great Lakes. Lake Baikal's published depths differ by up to 100 m.
- `overlapped-bar`: tiger counts for several countries became Nepal alone. WWF says most national counts since 2010 can't be compared.
- `inverse-column`: year-end record history became today's records across five events. The record-history pages refuse automated reading.

A fourth pass on 23 December 2026 swapped `overlapped-column` from the Mars missions to the EU's 2020 renewable energy targets. Each plan was a sliver under its mission, 7 sols under 83 and 90 under 5,111, so the chart showed no overlap at all. Each result is 7 to 23% above its target, close enough for the two to overlap. Section 9 has the research.

---

## 1. `column-chart` — Column Chart

- **Identity:** type `column2d`, builder `channelBars` (cartesian.ts). Shape: one series of 5–8 label and value pairs. The builder hard-codes revenue axes and a "$" prefix.
- **Topic:** the highest peak on each continent, known as the Seven Summits. Seven named categories with one measure each make a clean comparison, and the ranking reads at a glance.
- **Suggested copy:** caption "Highest peak on every continent"; subtitle `Source: USGS, Britannica, Explorersweb, WorldAtlas`; x-axis "Continent"; y-axis "Height above sea level (m)"; no prefix; suffix " m". Put the peak name in the tooltip.

```json
{"categories": ["Asia", "South America", "North America", "Africa", "Europe", "Antarctica", "Oceania"],
 "peaks": ["Everest", "Aconcagua", "Denali", "Kilimanjaro", "Elbrus", "Vinson", "Puncak Jaya"],
 "series": [{"name": "Height (m)", "values": [8849, 6961, 6190, 5895, 5642, 4892, 4884]}]}
```

- **Sources:**
  - https://www.britannica.com/place/Mount-Everest — Everest at 8,849 m, rounded from the 8,848.86 m China–Nepal survey of 2020 (read 2026-12-23)
  - https://www.usgs.gov/news/national-news-release/new-elevation-nations-highest-peak — Denali at 20,310 ft (6,190 m), measured in 2015 (read 2026-12-23)
  - https://www.nps.gov/articles/denali-crp-summit-survey.htm — the same 2015 Denali survey (read 2026-12-23)
  - https://explorersweb.com/2021/06/03/the-seven-summits/ — every height except Denali's, plus Kosciuszko at 2,228 m (read 2026-12-23)
  - https://www.worldatlas.com/articles/the-seven-summits.html — the five heights from Aconcagua to Puncak Jaya, plus Kosciuszko (read 2026-12-23)
  - https://americanalpineclub.org/publications/aaj/antarctica-sentinel-range-vinson-massif-vinson-new-height-4892m-first-ascents-of-sub-peaks-many-new-peak-names/ — Vinson at 4,892 m from a GPS survey (read 2026-12-23)
- **Notes:**
  - Explorersweb and WorldAtlas still give Denali's old height of 6,194 m. I used the USGS 2015 figure.
  - The other four heights rest on two independent compilations. No national-survey page for them could be opened.
  - Oceania uses Puncak Jaya, from the Messner list. Kosciuszko (2,228 m) is the alternative from the Bass list.
  - The categories are continents, so the naming dispute over Denali never shows on the axis.

## 2. `bar-chart` — Bar Chart

- **Identity:** type `bar2d`, builder `channelBars`. Shape: one series of label and value pairs. Same "$" and "Channel" defaults as the column chart.
- **Topic:** average hours of sleep per day for eight mammals, from bats to horses. It is a ranking with long names, which suits horizontal bars, and the spread from 20 hours to 3 is striking.
- **Suggested copy:** caption "How many hours a day mammals sleep"; subtitle `Source: Allison & Cicchetti 1976, Savage & West 2007`; x-axis "Mammal"; y-axis "Sleep per day (hours)"; no prefix; suffix " h".

```json
{"categories": ["Little brown bat", "Giant armadillo", "Owl monkey", "Human", "Asian elephant", "African elephant", "Donkey", "Horse"],
 "series": [{"name": "Sleep per day (hours)", "values": [19.9, 18.1, 17.0, 8.0, 3.9, 3.3, 3.1, 2.9]}]}
```

- **Sources:**
  - https://stat.ethz.ch/Teaching/Datasets/sleep.txt+dat — the Allison & Cicchetti table (*Science* 194:732, 1976), with all eight values (read 2026-12-23)
  - https://raw.githubusercontent.com/tidyverse/ggplot2/main/data-raw/msleep.csv — the Savage & West compilation (*PNAS*, 2007), with the same eight values (read 2026-12-23)
  - https://teams.semel.ucla.edu/sites/default/files/publications/p05_nature_review.pdf — Siegel (*Nature*, 2005): bats sleep 18–20 hours and elephants about 3–4 (read 2026-12-23)
- **Notes:**
  - Only species where both compilations agree were kept.
  - The cat was dropped: 14.5 h in one compilation and 12.5 h in the other.
  - The North American opossum was dropped: 19.4 h against 18.0 h.
  - The giraffe was dropped: it is missing from one compilation.
  - Most values come from animals in captivity. Say "average" in the copy.

## 3. `multi-series-column` — Multi-series Column

- **Identity:** type `mscolumn2d`, builder `multiSeries`. Shape: categories plus 2–4 series. The builder hard-codes quarterly revenue copy.
- **Topic:** world records in the four jumps, for men and for women. The same four events side by side make the gap between the two records easy to compare.
- **Suggested copy:** caption "World records in the four jumps, men and women"; subtitle `Source: World Athletics, Guinness World Records`; x-axis "Event"; y-axis "Record (m)"; no prefix; suffix " m".

```json
{"categories": ["High jump", "Pole vault", "Long jump", "Triple jump"],
 "series": [{"name": "Men", "values": [2.45, 6.31, 8.95, 18.29]},
            {"name": "Women", "values": [2.10, 5.06, 7.52, 15.74]}]}
```

- **Sources:**
  - https://worldathletics.org/stats/records?gender=men — all four men's records, including 6.31 m set indoors in Uppsala on 12 March 2026 (read 2026-12-23)
  - https://worldathletics.org/records/by-category/world-records — all four women's records (read 2026-12-23)
  - https://www.guinnessworldrecords.com/world-records/highest-pole-vault-(male) — 6.31 m, Duplantis, 12 March 2026 (read 2026-12-23)
  - https://www.guinnessworldrecords.com/world-records/highest-high-jump-(male) and https://www.guinnessworldrecords.com/world-records/highest-high-jump-(female) — 2.45 m and 2.10 m (read 2026-12-23)
  - https://www.guinnessworldrecords.com/world-records/highest-pole-vault-(female) — 5.06 m (read 2026-12-23)
  - https://www.guinnessworldrecords.com/world-records/farthest-long-jump-(male) and https://www.guinnessworldrecords.com/world-records/farthest-long-jump-(female) — 8.95 m and 7.52 m (read 2026-12-23)
  - https://www.guinnessworldrecords.com/world-records/longest-triple-jump-(male) and https://www.guinnessworldrecords.com/world-records/longest-triple-jump-(female) — 18.29 m and 15.74 m (read 2026-12-23)
  - https://www.skysports.com/athletics/news/12040/13519023/mondo-duplantis-pole-vaulter-sets-15th-world-record-as-he-registers-jump-of-6-31m-in-sweden — 6.31 m, up from 6.30 m (read 2026-12-23)
  - https://www.flotrack.org/articles/16172203-mondo-duplantis-wins-pole-vault-at-world-ultimate-championships — a 6.32 m attempt missed on 11 September 2026 (read 2026-12-23)
- **Notes:**
  - Call these "world records", not "outdoor" records. World Athletics counts indoor marks in field events, and two of these were set indoors.
  - The pole vault record moves often. Check it again before publishing.
  - Keep the y-axis starting at 0.

## 4. `multi-series-bar` — Multi-series Bar

- **Identity:** type `msbar2d`, builder `multiSeries`. Shape: categories plus 2–4 series, drawn horizontally. Same revenue defaults as above.
- **Topic:** the five Great Lakes, maximum depth against average depth. Paired horizontal bars show how a deep trench can hide inside a fairly shallow lake.
- **Suggested copy:** caption "The Great Lakes: deepest point and average depth"; subtitle `Source: US EPA, Environment and Climate Change Canada`; x-axis "Lake"; y-axis "Depth (m)"; no prefix; suffix " m".

```json
{"categories": ["Lake Superior", "Lake Michigan", "Lake Ontario", "Lake Huron", "Lake Erie"],
 "series": [{"name": "Maximum depth", "values": [406, 282, 244, 229, 64]},
            {"name": "Average depth", "values": [147, 85, 86, 59, 19]}]}
```

- **Sources:**
  - https://www.epa.gov/greatlakes/physical-features-great-lakes — average and maximum depth of all five lakes in metres (read 2026-12-23)
  - https://www.canada.ca/en/environment-climate-change/services/great-lakes-protection/maps.html — the same ten values (read 2026-12-23)
- **Notes:**
  - The two governments publish identical figures from their jointly produced Great Lakes atlas. They agree, but they are not separate measurements.
  - This replaces the world's deepest lakes. Lake Baikal alone is given as 1,637–1,741 m deep, and 680–744 m on average, depending on the source.

## 5. `stacked-column` — Stacked Column

- **Identity:** type `stackedcolumn2d`, builder `stacked` (`regionSeries` with `showSum`). Shape: categories by series, all positive. Remove the "$" prefix.
- **Topic:** Britain's electricity by source from 2010 to 2025, as coal leaves the grid. Totals and the mix both matter: generation falls while renewables grow to more than half of it.
- **Suggested copy:** caption "Britain's electricity, from coal to wind"; subtitle `Source: DESNZ (DUKES 2026), Ember`; x-axis "Year"; y-axis "Electricity generated (TWh)"; no prefix; suffix " TWh".

```json
{"categories": ["2010", "2015", "2020", "2025"],
 "series": [
  {"name": "Coal", "values": [107.6, 75.9, 5.7, 0]},
  {"name": "Gas", "values": [175.7, 99.9, 111.9, 93.2]},
  {"name": "Nuclear", "values": [62.1, 70.3, 50.2, 35.9]},
  {"name": "Renewables", "values": [26.2, 83.4, 133.6, 153.0]},
  {"name": "Oil and other", "values": [10.5, 9.4, 8.8, 11.5]}
 ]}
```

- **Sources:**
  - https://assets.publishing.service.gov.uk/media/6a6a3616862aaf18d9c629eb/DUKES_5.6.xlsx — DUKES table 5.6, "Annual summaries", generation by all generating companies. It confirms every value (read 2026-12-23)
  - https://assets.publishing.service.gov.uk/media/6aba96e8997a4b2950ccf02c/DUKES_2026_Chapter_5.pdf — the 2025 figures, a 52.1% renewable share, and 2025 as the first full year with no coal (read 2026-12-23)
  - https://files.ember-energy.org/public-downloads/generation/outputs/release_generation_yearly_global.csv — Ember's yearly UK figures, which match 2010, 2015 and 2020 to 0.1 TWh (read 2026-12-23)
  - https://ember-energy.org/countries-and-regions/united-kingdom/ — coal was phased out in 2024 (read 2026-12-23)
- **Notes:**
  - The years run from 2010 to 2025 in five-year steps. DUKES 2026 now covers 2025, the first full coal-free year.
  - "Renewables" covers bioenergy and natural-flow hydro. It also covers wind and solar.
  - "Oil and other" covers oil and other thermal plants. It also includes pumped storage. With it, every yearly total matches DUKES.
  - For 2025, Ember shows coal at 0.33 TWh where DUKES shows 0. I used DUKES, the official statistics.
  - Ember builds its UK history on official data, so the two sources are not fully separate. No other measurement exists.
  - The original years are available too, in TWh:

    | Year | Coal | Gas | Nuclear | Renewables |
    |---|---|---|---|---|
    | 2012 | 142.8 | 100.2 | 70.4 | 41.2 |
    | 2016 | 30.7 | 143.4 | 71.7 | 83.0 |
    | 2024 | 2.0 | 87.4 | 40.6 | 144.5 |

## 6. `stacked-bar` — Stacked Bar

- **Identity:** type `stackedbar2d`, builder `stacked`. Shape: categories by three series, drawn horizontally. Remove the "$" prefix.
- **Topic:** how far each triathlon format goes, split into swim, bike and run. Each bar shows the total and how it divides. The swim is a sliver even in the longest race, which is the surprise.
- **Suggested copy:** caption "How far each triathlon format goes"; subtitle `Source: World Triathlon, Triathlon Scotland`; x-axis "Race format"; y-axis "Distance (km)"; no prefix; suffix " km".

```json
{"categories": ["Sprint", "Standard (Olympic)", "Middle", "Long"],
 "series": [
  {"name": "Swim", "values": [0.75, 1.5, 1.9, 4]},
  {"name": "Bike", "values": [20, 40, 90, 120]},
  {"name": "Run", "values": [5, 10, 20, 30]}
 ]}
```

- **Sources:**
  - https://www.triathlon.org/uploads/docs/World-Triathlon_Competition-Rules_2024_20240416.pdf — the distances table: exact sprint and standard distances, and ranges for middle and long (read 2026-12-23)
  - https://www.triathlonmanitoba.ca/wp-content/uploads/World-Triathlon_Competition-Rules_20260429.pdf — the April 2026 rules, with the same sprint distances (read 2026-12-23)
  - https://www.triathlonscotland.org/?p=8 — a national governing body giving the exact distances for all four formats (read 2026-12-23)
- **Notes:**
  - World Triathlon sets middle and long only as ranges. Triathlon Scotland's values sit inside them.
  - The popular 3.8 / 180 / 42.2 km race is one brand's format, so it was left out. It also fits World Triathlon's long range.
  - Totals run from 25.75 km for a sprint to 154 km for a long race.

## 7. `stacked-grouped-column` — Stacked Grouped Column

- **Identity:** type `msstackedcolumn2d`, builder `stackedGrouped`. Shape: categories, then groups, where each group is a dataset of stacked sub-series.
- **Topic:** Paralympic medals of the top four nations at Tokyo 2020 and Paris 2024, split by medal colour. Each nation gets one bar per Games, and each bar stacks its medal colours, so readers compare the Games and the colours at once.
- **Suggested copy:** caption "Paralympic medals, Tokyo 2020 and Paris 2024"; subtitle `Source: IPC, national Paralympic committees`; x-axis "Nation"; y-axis "Medals won"; no prefix or suffix.

```json
{"categories": ["China", "Great Britain", "United States", "Netherlands"],
 "groups": [
  {"name": "Tokyo 2020", "stacks": [
    {"name": "Gold", "values": [96, 41, 37, 25]},
    {"name": "Silver", "values": [60, 38, 36, 17]},
    {"name": "Bronze", "values": [51, 45, 31, 17]}]},
  {"name": "Paris 2024", "stacks": [
    {"name": "Gold", "values": [94, 49, 36, 27]},
    {"name": "Silver", "values": [76, 44, 42, 17]},
    {"name": "Bronze", "values": [51, 31, 27, 12]}]}
 ]}
```

- **Sources:**
  - https://www.paralympic.org/tokyo-2020/results/medaltable — IPC, every Tokyo figure (read 2026-12-23)
  - https://www.paralympic.org/paris-2024-paralympic-games/results/medalstandings — IPC, every Paris figure, with China on 94, 76 and 51 (read 2026-12-23)
  - https://news.cgtn.com/news/2021-09-05/Team-China-conclude-Tokyo-Paralympics-with-96-golds-207-medals-13j1X5agGvm/index.html — China at Tokyo (read 2026-12-23)
  - https://news.cgtn.com/news/2024-09-09/China-top-Paralympics-medal-table-with-94-gold-76-silver-50-bronze-1wKEfbgGUW4/p.html — China at Paris, with 50 bronze at the close (read 2026-12-23)
  - https://www.skysports.com/olympics/news/26864/12399572/tokyo-paralympics-gb-end-paralympics-second-in-medal-table-with-two-bronzes — Great Britain at Tokyo (read 2026-12-23)
  - https://www.skysports.com/olympics/news/12040/13211566/paralympics-2024-paralympicsgb-surpass-tokyo-achievements-by-winning-124-medals-including-49-gold-in-paris — Great Britain at Paris (read 2026-12-23)
  - https://paralympics.org.uk/articles/paralympicsgb-surpass-tokyo-achievements-at-thrilling-paris — Great Britain at Paris (read 2026-12-23)
  - https://nocnsf.nl/nederlandse-medailles-op-de-paralympische-spelen — the Netherlands at both Games (read 2026-12-23)
  - https://nos.nl/collectie/13978/artikel/2536425-van-tristans-triple-tot-van-zons-vierde-dit-waren-de-paralympische-spelen-voor-nederland — the Netherlands at Paris (read 2026-12-23)
  - https://www.nbcsports.com/olympics/news/united-states-medal-tracker-for-tokyo-paralympics — NBC Sports: the United States at Tokyo, "104 medals (37 gold, 36 silver, 31 bronze)" (read 2026-12-23)
  - https://annualreports.teamusa.org/2021impactreport/athlete-excellence/competitive-success.html — the US Olympic & Paralympic Committee's 2021 Impact Report: 37, 36 and 31 at Tokyo (read 2026-12-23)
  - https://www.teamusa.com/paris-2024/paralympics/medals — Team USA: 36 gold, 42 silver and 27 bronze at Paris, 105 in all (read 2026-12-23)
  - https://www.wusf.org/2024-09-09/team-usa-finished-3rd-in-the-paralympic-medal-count-here-are-the-highlights — United States at Paris: 105 medals, 36 gold (read 2026-12-23)
  - https://www.paralympic.org/paris-2024-paralympic-games/results/cycling/men-s-time-trial-h5 — IPC: the men's H5 road time trial now lists China's Liu Qiangli third, with the original bronze medallist disqualified (read 2026-12-23)
  - https://granfondodailynews.com/2024/12/20/portuguese-paralympic-bronze-medalist-costa-stripped-of-medal-doping-case-referred-to-uci/ — Gran Fondo Daily, 20 December 2024: the H5 bronze was taken back (read 2026-12-23)
  - https://www.abola.pt/noticias/luis-costa-perde-bronze-conquistado-em-paris-2024-2025010817244388758 — A Bola, 8 January 2025: the H5 results were annulled, and Liu Qiangli had finished next (read 2026-12-23)
  - http://www.news.cn/sports/20240905/037d0b0494c7426b96223fc6f3daf731/c.html — Xinhua, 5 September 2024: Liu Qiangli fourth in the H5 time trial in 44:40.85, the time the IPC lists (read 2026-12-23)
  - https://www.destatis.de/DE/Themen/Laender-Regionen/Internationales/Thema/bevoelkerung-arbeit-soziales/Sport/Olympia/Paralympics.html — the Tokyo table for all four nations, citing the IPC (read 2026-12-23)
- **Notes:**
  - China's Paris bronze is 51. At the close, the IPC, CGTN and Xinhua all gave 50. In December 2024 the H5 time trial bronze passed to Liu Qiangli, who had finished fourth. The IPC result page, Gran Fondo Daily, A Bola and Xinhua confirm each step, so 50 plus one makes 51.
  - The United States splits now have second publishers: NBC Sports and the USOPC for Tokyo, Team USA for Paris.
  - Every number has two publishers.

## 8. `multi-series-stacked-bar` — Stacked Grouped Bar

- **Identity:** type `msstackedbar2d`, builder `stackedGrouped`. Shape: categories, then groups of stacked sub-series, drawn horizontally. Same note as above: the builder must read the stacks.
- **Topic:** the Big Three's Grand Slam men's singles titles, grouped by tournament and player and stacked by decade. Within each tournament every player has a bar stacked by decade. Nadal's 14 Roland-Garros titles stand out at once.
- **Suggested copy:** caption "Big Three Grand Slam titles by event and decade"; subtitle `Source: ATP Tour, ESPN, AP`; x-axis "Tournament"; y-axis "Men's singles titles"; no prefix or suffix.

```json
{"categories": ["Australian Open", "Roland-Garros", "Wimbledon", "US Open"],
 "groups": [
  {"name": "Djokovic", "stacks": [
    {"name": "2000s", "values": [1, 0, 0, 0]},
    {"name": "2010s", "values": [6, 1, 5, 3]},
    {"name": "2020s", "values": [3, 2, 2, 1]}]},
  {"name": "Nadal", "stacks": [
    {"name": "2000s", "values": [1, 4, 1, 0]},
    {"name": "2010s", "values": [0, 8, 1, 4]},
    {"name": "2020s", "values": [1, 2, 0, 0]}]},
  {"name": "Federer", "stacks": [
    {"name": "2000s", "values": [3, 1, 6, 5]},
    {"name": "2010s", "values": [3, 0, 2, 0]},
    {"name": "2020s", "values": [0, 0, 0, 0]}]}
 ]}
```

- **Sources:**
  - https://www.atptour.com/en/news/grand-slams-tournaments-records — updated 16 September 2026: totals of 24, 22 and 20, and each player's record at his best event (read 2026-12-23)
  - https://africa.espn.com/tennis/story/_/id/34222470/ranking-novak-djokovic-grand-slam-titles — all 24 Djokovic titles with years (read 2026-12-23)
  - https://www.thescore.com/atp/news/2711406 — all 24 Djokovic titles with years (read 2026-12-23)
  - https://www.tsn.ca/tennis/a-look-at-rafael-nadal-s-22-grand-slam-titles-as-he-prepares-to-retire-after-davis-cup-1.2206758 — AP's list of all 22 Nadal titles (read 2026-12-23)
  - https://africa.espn.com/tennis/story/_/id/33182595/ranking-every-single-one-rafael-nadal-22-grand-slam-tennis-titles — all 22 Nadal titles (read 2026-12-23)
  - https://www.irishtimes.com/sport/tennis/2022/09/15/twentys-plenty-a-look-at-roger-federers-grand-slam-title-successes — all 20 Federer titles (read 2026-12-23)
  - https://africa.espn.com/tennis/story/_/id/34632623/ranking-roger-federer-20-grand-slam-titles — all 20 Federer titles (read 2026-12-23)
- **Notes:**
  - Djokovic is still on 24 in December 2026. ATP's September 2026 page confirms it.
  - Decades run 2000–2009, 2010–2019 and 2020 onwards.
  - Federer's 2020s stack is all zeros. Drop it, or its legend entry may confuse readers.
  - Several sources say "French Open". "Roland-Garros" is the tournament's own name.

## 9. `overlapped-column` — Overlapped Column

- **Identity:** type `overlappedcolumn2d`, builder `overlapped`. Shape: categories plus two series, Target first and Achieved second. FusionCharts draws each later series narrower, so the target becomes a wide, pale frame and the result a solid column inside it.
- **Topic:** four EU countries' share of energy from renewable sources in 2020, against the binding 2020 target the EU set each of them in 2009. All four beat their targets, by 2.5 to 11.1 points.
- **Copy:** caption "How four EU countries beat their 2020 renewables targets"; subtitle `Source: Eurostat and national energy statistics`; x-axis "Country"; y-axis "Share of energy from renewables"; no prefix; suffix "%".

```json
{"categories": ["Sweden", "Finland", "Austria", "Estonia"],
 "series": [{"name": "Target", "values": [49, 38, 34, 25]},
            {"name": "Achieved", "values": [60.1, 43.9, 36.5, 30.1]}]}
```

| Country | Target | Achieved | Target confirmed by | Achieved confirmed by |
|---|---|---|---|---|
| Sweden | 49% | 60.1% | Directive Annex I; Swedish Energy Agency | Eurostat (60.124); Swedish Energy Agency |
| Finland | 38% | 43.9% | Directive Annex I; Statistics Finland | Eurostat (43.939); Statistics Finland |
| Austria | 34% | 36.5% | Directive Annex I; Austria's climate ministry | Eurostat (36.545); Austria's climate ministry |
| Estonia | 25% | 30.1% | Directive Annex I; EurObserv'ER | Eurostat (30.069); Statistics Estonia |

- **Sources:**
  - https://ec.europa.eu/eurostat/databrowser/view/nrg_ind_ren/default/table?lang=en — Eurostat's `nrg_ind_ren` table, share of renewables in gross final energy consumption for 2020, updated 18 December 2026 and read through its open API (read 2026-12-23)
  - https://ec.europa.eu/eurostat/web/products-eurostat-news/-/DDN-20220119-1 — Eurostat's news item of 19 January 2022: the EU reached 22%, Sweden 60%, and 26 countries met their targets (read 2026-12-23)
  - https://www.legislation.gov.uk/eudr/2009/28/annex/I — Annex I of Directive 2009/28/EC: Sweden 49%, Finland 38%, Austria 34%, Estonia 25% (read 2026-12-23). EUR-Lex refused automated reading.
  - https://energimyndigheten.a-w2m.se/arkitektkopia/GetTemplateResource/121?id=8dddf75ad20f4d5b9df566d44f505cc3&res=2e8606cd87b742e1a719b36c9dfdc942&lr=False&fn=ER+2025_27webb.pdf&elp=portal&elt=t&eloid=8dddf75ad20f4d5b9df566d44f505cc3 — Swedish Energy Agency, ER 2025:27 (November 2025): Sweden reached the EU target of 49% with 60.1% in 2020 (read 2026-12-23)
  - https://stat.fi/til/ehk/2020/ehk_2020_2021-12-16_tie_001_en.html — Statistics Finland, 16 December 2021: the binding target of 38%, and 43.9% after Finland sold part of its surplus to Belgium (read 2026-12-23)
  - https://nachhaltigwirtschaften.at/resources/nw_pdf/Erneuerbare_Energie_2020_in_Oesterreich_BMK.pdf — Austria's climate ministry (BMK), "Erneuerbare Energien 2020", January 2022: the 34.0% target met with 36.5%, from Statistik Austria's energy balance (read 2026-12-23)
  - https://www.stat.ee/en/find-statistics/statistics-theme/energy-and-transport/energy — Statistics Estonia's energy indicators: 30.1% for 2020 (read 2026-12-23)
  - https://eurobserv-er.org/pdf/renewable-energy-policy-factsheet-2022-estonia — EurObserv'ER factsheet, June 2022: Estonia's 2020 target of 25.0% (read 2026-12-23)
- **Licensing:** Eurostat data may be reused with acknowledgement. Targets set in law and national shares are plain facts.
- **Notes:**
  - Eurostat is the official keeper of these shares. Each national office or ministry computes its own country's share and publishes it separately, which is the second confirmation.
  - Shares count after statistical transfers. Finland sold part of its surplus to Belgium, so its share before the sale, 44.6%, is not the one shown.
  - Croatia, Denmark and Latvia were left out. Croatia's own early estimate was 29.6% against Eurostat's 31.0%, and the Croatian report that gives 31.02% could not be opened. Denmark's 31.7% (Danish Energy Agency, KF23 sector note 11B) and Latvia's 42.1% (Statistics Latvia, energy balance 2021) were confirmed, but with six countries a phone broke their names over two lines.
  - The Mars missions this replaces are still in git history. Their plans were 2 to 9% of the missions' real lengths, too small to show as an overlap.

## 10. `overlapped-bar` — Overlapped Bar

- **Identity:** type `overlappedbar2d`, builder `overlapped`. Shape: categories plus Target and Actual series, drawn horizontally.
- **Topic:** Nepal's wild tigers in each national survey against its goal of 250 by 2022. The overlapped bars show the count growing past the goal.
- **Suggested copy:** caption "Nepal's wild tigers against the 250 goal"; subtitle `Source: Nepal tiger surveys, Kathmandu Post, WWF`; x-axis "National survey"; y-axis "Wild tigers"; no prefix or suffix.

```json
{"categories": ["2009 survey", "2013 survey", "2018 survey", "2022 survey", "2026 survey"],
 "series": [{"name": "Goal", "values": [250, 250, 250, 250, 250]},
            {"name": "Counted", "values": [121, 198, 235, 355, 429]}]}
```

- **Sources:**
  - https://thehimalayantimes.com/kathmandu/tiger-conservation-plan-made-public — the goal of 250 by 2022, then the counts of 121 and 198 (read 2026-12-23)
  - https://www.sbs.com.au/language/nepali/en/article/tiger-population-in-nepal-almost-doubles-over-past-decade/9aa9tm4vd — 121 in 2008/09, 235 in 2018, and the pledge of 250 (read 2026-12-23)
  - https://kathmandupost.com/climate-environment/2022/07/30/tigers-return-in-nepal-their-number-now-reaches-355 — the four counts up to 355 (read 2026-12-23)
  - https://wwf.ca/?p=60848 — about 121, then 235 and 355 (read 2026-12-23)
  - https://news.mongabay.com/2022/07/nepal-was-supposed-to-double-its-tiger-population-since-2010-it-tripled-it/ — 121 and 355 against the 250 target (read 2026-12-23)
  - https://kathmandupost.com/national/2026/07/29/nepal-s-tiger-population-rises-to-429-latest-census-shows — 429 in 2026, up from 355 (read 2026-12-23)
  - https://ianslive.in/from-121-in-2009-to-429-in-2026-nepal-witnesses-significant-increase-in-tiger-population--20260729145843 — 121 in 2009, 355 in 2022 and 429 in 2026 (read 2026-12-23)
- **Notes:**
  - Sources date the baseline 2008/09, 2009 or 2010. The 198 survey ran in 2013 and was published in 2014.
  - Counted is drawn over Goal, so Goal comes first in the data. FusionCharts draws it as the wider band, and Counted shows as a solid bar inside it.
  - This replaces a several-country comparison. WWF's 2016 status note says most national counts since 2010 can't be compared, and the Bhutan and Russia baselines could not be confirmed.

## 11. `column-3d` — Column 3D

- **Identity:** type `column3d`, builder `channelBars` with `flat3d`. Shape: label and value pairs, with an optional detail per label.
- **Topic:** the heights of the ten tallest completed buildings. Ten towers standing side by side is what a 3D column looks like anyway.
- **Suggested copy:** caption "The ten tallest buildings in the world"; subtitle `Source: The Skyscraper Center, the buildings' architects`; x-axis "Building"; y-axis "Height"; no prefix; suffix " m".

```json
{"categories": ["Burj Khalifa", "Merdeka 118", "Shanghai Tower", "Makkah Clock Tower", "Ping An Finance Center", "Lotte World Tower", "One World Trade Center", "Guangzhou CTF", "Tianjin CTF", "CITIC Tower"],
 "series": [{"name": "Height", "values": [828, 679, 632, 601, 599, 555, 541, 530, 530, 528]}],
 "detail": {"head": "Where and when", "values": ["Dubai, 2010", "Kuala Lumpur, 2023", "Shanghai, 2015", "Mecca, 2012", "Shenzhen, 2017", "Seoul, 2017", "New York City, 2014", "Guangzhou, 2016", "Tianjin, 2019", "Beijing, 2018"]}}
```

- **Sources:**
  - https://www.skyscrapercenter.com/buildings — all ten heights and completion years, from the Council on Vertical Urbanism (read 2026-12-25)
  - https://www.som.com/projects/burj-khalifa/ — the architect's 828 m (read 2026-12-25)
  - https://www.arup.com/en-us/projects/merdeka-118/ — the engineer's 678.9 m (read 2026-12-25)
  - https://www.gensler.com/projects/shanghai-tower — the architect's 632 m (read 2026-12-25)
  - https://www.skyscraper.org/supertall/building/makkah-royal-clock-tower/ — 601 m, from the Skyscraper Museum in New York (read 2026-12-25)
  - https://www.dezeen.com/2016/05/11/shanghai-skyscraper-otis-worlds-highest-elevator-test-tower-china/ — 599 m for Ping An and 555 m for Lotte, from the maker of their lifts (read 2026-12-25)
  - https://www.som.com/projects/one-world-trade-center/ — the architect's 1,776 ft, which is 541 m (read 2026-12-25)
  - https://www.kpf.com/project/ctf-finance-centre — the architect's 530 m for Guangzhou (read 2026-12-25)
  - https://www.som.com/projects/tianjin-ctf-finance-centre/ — the architect's 530 m for Tianjin (read 2026-12-25)
  - https://farrells.com/project-details/china-zun — 528 m, from the firm behind the CITIC Tower's concept (read 2026-12-25)
- **Notes:**
  - Britannica prints the same ten heights, but it takes them from The Skyscraper Center, so it is not a second source.
  - KPF rounds Ping An to 600 m. The Skyscraper Center and Dezeen both say 599 m.
  - The Skyscraper Center now lists Merdeka 118 as Menara Merdeka Maybank. The chart keeps the name people know.
  - This replaces the three pyramids of Giza, which left the chart with only three columns.

## 12. `bar-3d` — Bar 3D

- **Identity:** type `bar3d`, builder `channelBars` with `flat3d`. Shape: label and value pairs with long labels. Same "$" and "Channel" defaults.
- **Topic:** the primary mirrors of the world's largest optical telescopes. It is a ranked list of observatories with long names, which suits horizontal bars.
- **Suggested copy:** caption "Primary mirrors of the largest optical telescopes"; subtitle `Source: observatory sites, NASA PDS, Caltech`; x-axis "Telescope"; y-axis "Primary mirror diameter (m)"; no prefix; suffix " m".

```json
{"categories": ["Southern African Large Telescope, South Africa", "Hobby-Eberly Telescope, Texas", "Gran Telescopio Canarias, La Palma", "Keck I and II, Maunakea", "Large Binocular Telescope, Arizona", "Subaru Telescope, Maunakea", "Very Large Telescope, Chile", "Gemini North and South"],
 "series": [{"name": "Primary mirror (m)", "values": [11, 11, 10.4, 10, 8.4, 8.2, 8.2, 8.1]}]}
```

- **Sources:**
  - https://www.salt.ac.za/telescope/ and https://www.saao.ac.za/astronomers/salt/ — SALT's 11 m mirror of 91 segments (read 2026-12-23)
  - https://mcdonaldobservatory.org/research/telescopes/HET and https://science.psu.edu/news/first-scientific-discovery-made-hobby-eberly-telescope — HET's 11 m mirror, with a 10 m effective aperture (read 2026-12-23)
  - https://www.gtc.iac.es/gtc/gtc.php and https://www.iac.es/en/observatorios-de-canarias/telescopes-and-experiments/gran-telescopio-canarias — GTC at 10.4 m (read 2026-12-23)
  - https://www.caltech.edu/about/news/two-decades-discoveries-38935 and https://pds.nasa.gov/ds-view/pds/viewContext.jsp?identifier=urn:nasa:pds:context:telescope:keck.10m_keck1&version=1.1 — Keck at 10 m (read 2026-12-23)
  - https://www.lbto.org/about/ and https://astro.arizona.edu/large-binocular-telescope — LBT's two 8.4 m mirrors (read 2026-12-23)
  - https://subarutelescope.org/en/about/ and https://pds.nasa.gov/ds-view/pds/viewContext.jsp?identifier=urn%3Anasa%3Apds%3Acontext%3Afacility%3Aobservatory.naoj-hawaii&version=1.1 — Subaru at 8.2 m (read 2026-12-23)
  - https://www.eso.org/public/teles-instr/paranal-observatory/vlt/ and https://pds.nasa.gov/ds-view/pds/viewContext.jsp?identifier=urn:nasa:pds:context:telescope:eso-paranal.vlt_melipal_8m2_ut3&version=1.1 — VLT unit telescopes at 8.2 m (read 2026-12-23)
  - https://webarchive.gemini.edu/media/mediafacts.html and https://pds.nasa.gov/ds-view/pds/viewContext.jsp?identifier=urn%3Anasa%3Apds%3Acontext%3Afacility%3Aobservatory.gemini-south — Gemini at 8.1 m (read 2026-12-23)
- **Notes:**
  - Values are the mirror sizes each observatory publishes.
  - SALT and HET use fixed spherical mirrors, so only part of each mirror collects light at once. That is why GTC is usually called the largest single-aperture telescope. Say so in a tooltip.
  - Subaru's glass blank is 8.3 m; 8.2 m is its effective aperture.
  - Several entries are twin telescopes, as the labels say.

## 13. `multi-series-column-3d` — Multi-series Column 3D

- **Identity:** type `mscolumn3d`, builder `multiSeries`. Shape: categories plus 2–3 series.
- **Topic:** solar eclipses in each half-century from 1801 to 2050, by type. Annular eclipses come a little more often than total ones, and the rare hybrid eclipses come and go.
- **Suggested copy:** caption "Solar eclipses per half-century, by type"; subtitle `Source: NASA eclipse canon, US Naval Observatory`; x-axis "Half-century"; y-axis "Solar eclipses"; no prefix or suffix.

```json
{"categories": ["1801–1850", "1851–1900", "1901–1950", "1951–2000", "2001–2050"],
 "series": [{"name": "Total", "values": [31, 32, 36, 35, 32]},
            {"name": "Annular", "values": [37, 40, 37, 36, 37]},
            {"name": "Hybrid", "values": [10, 5, 4, 2, 6]}]}
```

- **Sources:**
  - https://eclipse.gsfc.nasa.gov/SEcat5/SE1801-1900.html — NASA's Five Millennium Canon (Espenak and Meeus): every eclipse of 1801 to 1900, with its type (read 2026-12-23)
  - https://eclipse.gsfc.nasa.gov/SEcat5/SE1901-2000.html — the same for 1901 to 2000 (read 2026-12-23)
  - https://eclipse.gsfc.nasa.gov/SEcat5/SE2001-2100.html — the same for 2001 to 2100 (read 2026-12-23)
  - https://aa.usno.navy.mil/data/api — the US Naval Observatory's data services, whose solar eclipse service covers 1800 to 2050 (read 2026-12-23)
  - https://aa.usno.navy.mil/api/eclipses/solar/year?year=2024 — one year of that service. It was read for every year from 1801 to 2050 (read 2026-12-23)
- **Notes:**
  - The USNO computes eclipses with its own software, built for The Astronomical Almanac, not from Espenak's tables. Both list the same 580 eclipses from 1801 to 2050, with the same dates and types.
  - Partial eclipses are left out. They number 47, 40, 40, 38 and 35.
  - The USNO calls a hybrid eclipse "Annular-Total".
  - The first version counted whole centuries to 2200. The USNO stops at 2050, so half-centuries keep every count confirmed.

## 14. `multi-series-bar-3d` — Multi-series Bar 3D

- **Identity:** type `msbar3d`, builder `multiSeries`. Shape: categories plus 2–3 series, drawn horizontally.
- **Topic:** five famous peaks, height against topographic prominence. The pairs show that K2, the world's second-highest peak, stands out far less than Denali or Kilimanjaro.
- **Suggested copy:** caption "Five famous peaks: height and prominence"; subtitle `Source: Peaklist.org, Peakbagger`; x-axis "Peak"; y-axis "Height"; no prefix; suffix " m".

```json
{"categories": ["Mount Everest", "K2", "Aconcagua", "Denali (Mount McKinley)", "Kilimanjaro"],
 "series": [{"name": "Elevation", "values": [8849, 8611, 6961, 6190, 5895]},
            {"name": "Prominence", "values": [8849, 4020, 6961, 6140, 5885]}]}
```

- **Sources:**
  - http://www.peaklist.org/WWlists/WorldTop50.html — Peaklist.org: elevation and prominence for all five peaks, with K2 at 4,017 m and Denali at 6,138 m of prominence (read 2026-12-23)
  - https://www.peakbagger.com/list.aspx?lid=402 — Peakbagger, world top 50 by prominence: K2 4,020 m, Denali 6,140 m, Kilimanjaro 5,885 m. The live site blocks automated reading, so the copy of 7 March 2026 at https://web.archive.org/web/20260307233411/https://www.peakbagger.com/list.aspx?lid=402 was read (read 2026-12-23)
  - https://www.peakbagger.com/peak.aspx?pid=10515 — Peakbagger, K2: 4,020 m, with its key col at Lo Mustang, 4,594 m (read 2026-12-23 through https://web.archive.org/web/20260305061646/https://www.peakbagger.com/peak.aspx?pid=10515)
  - https://www.peakbagger.com/peak.aspx?pid=271 — Peakbagger, Denali: 6,140 m (read 2026-12-23 through https://web.archive.org/web/20251102142402/https://www.peakbagger.com/peak.aspx?pid=271)
  - https://www.peakbagger.com/peak.aspx?pid=11202 — Peakbagger, Kilimanjaro: 5,885 m (read 2026-12-23 through https://web.archive.org/web/20251117025318/https://www.peakbagger.com/peak.aspx?pid=11202)
  - https://peakvisor.com/peak/k2.html — PeakVisor, its own terrain model: K2 at 8,611 m, prominence 13,169 ft (about 4,014 m) (read 2026-12-23)
  - https://peakvisor.com/peak/kilimanjaro.html — PeakVisor: 5,895 m, prominence 19,337 ft (about 5,894 m) (read 2026-12-23)
  - https://peakvisor.com/peak/mount-everest.html — prominence equal to height (read 2026-12-23)
  - https://www.usgs.gov/news/national-news-release/new-elevation-nations-highest-peak — Denali at 20,310 ft (6,190 m) (read 2026-12-23)
  - https://kathmandupost.com/national/2020/12/08/it-s-official-mount-everest-is-8-848-86-metres-tall — Everest at 8,848.86 m (read 2026-12-23)
  - https://rpp.pe/lima/actualidad/nueva-altura-oficial-del-cerro-aconcagua-es-de-69608-metros-noticia-518097 — Aconcagua at 6,960.8 m, from Argentina's IGN in 2012 (read 2026-12-23)
  - https://americanalpineclub.org/publications/aaj/south-america-argentina-new-altitude-measurements-for-aconcagua-and-the-ojos-del-salado/ — the earlier 6,962 m survey (read 2026-12-23)
- **Notes:**
  - Everest and Aconcagua are the highest points of their landmasses, so their prominence equals their height.
  - Kilimanjaro's prominence is 5,885 m in both lists.
  - K2's and Denali's prominence are rounded to 10 m. Peaklist gives 4,017 m and 6,138 m, and Peakbagger 4,020 m and 6,140 m, so both lists round to the same values.
  - Peaklist and Peakbagger are separate publishers, but they use the same key cols. PeakVisor's own terrain model agrees within 10 m for K2 and Kilimanjaro. Its Denali figure, about 6,169 m, is not used.
  - Both lists give Aconcagua's height as 6,962 m, from the older survey. The chart uses the 2012 national survey, 6,961 m.
  - The US peak is labelled "Denali (Mount McKinley)" because its federal name changed in 2025.

## 15. `stacked-column-3d` — Stacked Column 3D

- **Identity:** type `stackedcolumn3d`, builder `stacked`. Shape: categories by four series. Remove the "$" prefix.
- **Topic:** a full adult set of teeth by type, for people and three other mammals. Each column shows the total and how it splits. A cat's 30 teeth against a pig's 44 is a tangible contrast.
- **Suggested copy:** caption "How many adult teeth, and of which kind"; subtitle `Source: Merck Veterinary Manual, Cleveland Clinic`; x-axis "Species"; y-axis "Permanent teeth"; no prefix or suffix.

```json
{"categories": ["Human", "Dog", "Cat", "Pig"],
 "series": [
  {"name": "Incisors", "values": [8, 12, 12, 12]},
  {"name": "Canines", "values": [4, 4, 4, 4]},
  {"name": "Premolars", "values": [8, 16, 10, 16]},
  {"name": "Molars", "values": [12, 10, 4, 12]}
 ]}
```

- **Sources:**
  - https://www.merckvetmanual.com/multimedia/table/dental-formulas-of-various-animal-species — dental formulas for the pig, dog and cat (read 2026-12-23)
  - https://www.akc.org/expert-advice/health/how-many-teeth-do-dogs-have/ — the dog's 42 teeth by type (read 2026-12-23)
  - https://www.dvm360.com/view/feline-dental-problems — the cat's teeth by type (read 2026-12-23)
  - https://www.vet.cornell.edu/departments-centers-and-institutes/cornell-feline-health-center/health-information/feline-health-topics/when-kitty-needs-dentist — the cat's 30 permanent teeth (read 2026-12-23)
  - https://micro.magnet.fsu.edu/optics/olympusmicd/galleries/darkfield/enamelformationpig.html — Florida State University: the pig's formula and 44 teeth (read 2026-12-23)
  - https://my.clevelandclinic.org/health/body/24655-teeth — the human's 32 teeth by type (read 2026-12-23)
  - https://smilesforlifeoralhealth.org/topic/adult-dentition — the same human split (read 2026-12-23)
- **Notes:**
  - Human molars include the four wisdom teeth, which some people never grow.
  - Merck notes that some cats lack the upper second premolar and first molar.
  - Horses were left out because their count varies from 36 to 44.

## 16. `stacked-bar-3d` — Stacked Bar 3D

- **Identity:** type `stackedbar3d`, builder `stacked`. Shape: categories by two series, drawn horizontally with long labels.
- **Topic:** time on the Moon for each Apollo landing, split into moonwalks and time inside the lunar module. Each bar shows the whole stay and how it splits. Stays tripled from Apollo 11 to Apollo 17.
- **Suggested copy:** caption "Time on the Moon: moonwalks and time in the lander"; subtitle `Source: NASA, The Planetary Society`; x-axis "Landing"; y-axis "Time on the surface"; no prefix; suffix " h".

```json
{"categories": ["Apollo 11, Sea of Tranquility", "Apollo 12, Ocean of Storms", "Apollo 14, Fra Mauro", "Apollo 15, Hadley–Apennine", "Apollo 16, Descartes Highlands", "Apollo 17, Taurus–Littrow"],
 "series": [
  {"name": "Moonwalks", "values": [2.5, 7.8, 9.4, 18.6, 20.2, 22.1]},
  {"name": "Inside the lunar module", "values": [19.1, 23.7, 24.1, 48.3, 50.8, 52.9]}
 ]}
```

- **Sources:**
  - https://www.nasa.gov/wp-content/uploads/static/history/SP-4012/vol3/table2.39.htm (tables 2.39 to 2.45) — NASA Historical Data Book, volume III: time on the surface and lunar EVA time for each landing (read 2026-12-23)
  - https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_18-30_Extravehicular_Activity.htm — "Apollo by the Numbers": every EVA and its total (read 2026-12-23)
  - https://nssdc.gsfc.nasa.gov/planetary/lunar/apolloland.html — NSSDCA's EVA hours for each landing (read 2026-12-23)
  - https://airandspace.si.edu/stories/editorial/small-steps-and-giant-leaps-apollo-lunar-landings — Smithsonian: the moonwalks of Apollo 11 and 12 (read 2026-12-23)
  - https://www.lpi.usra.edu/lunar/missions/apollo/apollo_14/ — Lunar and Planetary Institute (USRA): 33.5 h on the Moon, 9 h 23 min of moonwalks (read 2026-12-23; the live page refuses automated reading, so https://web.archive.org/web/20240713121136/https://www.lpi.usra.edu/lunar/missions/apollo/apollo_14/ was read too)
  - https://www.lpi.usra.edu/lunar/missions/apollo/apollo_15/ — 67 h on the Moon, 18 h 35 min of moonwalks (read 2026-12-23, also as https://web.archive.org/web/20230602142231/https://www.lpi.usra.edu/lunar/missions/apollo/apollo_15/)
  - https://www.lpi.usra.edu/lunar/missions/apollo/apollo_16/ — 71 h and 20 h 14 min (read 2026-12-23, also as https://web.archive.org/web/20241013004314/https://www.lpi.usra.edu/lunar/missions/apollo/apollo_16/)
  - https://www.lpi.usra.edu/lunar/missions/apollo/apollo_17/ — 75 h and 22 h 4 min (read 2026-12-23, also as https://web.archive.org/web/20230529000458/https://www.lpi.usra.edu/lunar/missions/apollo/apollo_17/)
  - https://www.planetary.org/space-missions/apollo-14 — The Planetary Society: 33 h 30 min on the surface and 9 h 22 min of EVA (read 2026-12-23)
  - https://www.planetary.org/space-missions/apollo-15 — its timeline: 66 h 55 min on the surface (read 2026-12-23)
  - https://www.planetary.org/space-missions/apollo-16 — 20 h 14 min of moonwalks over 71 hours (read 2026-12-23)
  - https://www.planetary.org/space-missions/apollo-17 — just over 22 hours of moonwalks, 75 hours on the Moon (read 2026-12-23)
- **Notes:**
  - Apollo 11 and 12 are confirmed by NASA and the Smithsonian. Apollo 14 to 17 are confirmed by NASA, the Lunar and Planetary Institute and The Planetary Society, each to the precision it prints.
  - The Lunar and Planetary Institute works under NASA agreements, so The Planetary Society is the more independent check.
  - Apollo 15's moonwalk total leaves out the 33-minute stand-up EVA. NSSDCA's figure includes it, and The Planetary Society's timeline gives a slightly longer third EVA.
  - "Inside the lunar module" is the surface stay minus the moonwalks, rounded so each bar adds up to the stay.

## 17. `pareto` — Pareto

- **Identity:** type `pareto2d`, builder `channelBars`. Shape: label and value pairs. FusionCharts sorts them and adds the cumulative-% line.
- **Topic:** the ions dissolved in seawater, as shares of the mass of its salt. Chloride and sodium make up 86% of it, a clean "vital few". This replaces the elements in Earth's crust: both publishers of those values reproduce the CRC Handbook, and an independent estimate differs by up to 0.6 points.
- **Suggested copy:** caption "Two ions make up 86% of the salt in seawater"; subtitle `Source: Open University, Roger Williams University`; x-axis "Ion"; y-axis "Share of dissolved salt by mass"; no prefix; suffix "%".

```json
{"categories": ["Chloride", "Sodium", "Sulfate", "Magnesium", "Calcium", "Potassium", "All others"],
 "series": [{"name": "Share of dissolved salt", "values": [55.0, 30.6, 7.7, 3.7, 1.2, 1.1, 0.7]}]}
```

- **Sources:**
  - https://www.open.edu/openlearn/science-maths-technology/the-oceans/content-section-3.1 — Open University, OpenLearn "The oceans", Table 2, % by mass of the dissolved salt: chloride 55.04, sodium 30.61, sulfate 7.68, magnesium 3.69, calcium 1.16, potassium 1.10, bicarbonate 0.41, bromide 0.19 (read 2026-12-23)
  - https://rwu.pressbooks.pub/webboceanography/chapter/5-3-salinity-patterns/ — Paul Webb, Introduction to Oceanography (Roger Williams University), Table 5.3.1: chloride 55.07%, sodium 30.6%, sulfate 7.72%, magnesium 3.68%, calcium 1.17%, potassium 1.1% (read 2026-12-23)
  - https://www.teos-10.org/pubs/TEOS-10_Manual.pdf — the TEOS-10 manual (IOC, SCOR and IAPSO), Table D.3, the Reference Composition of Millero et al. (2008), in g/kg at a salinity of 35.165: chloride 19.3527, sodium 10.7815, sulfate 2.7123, magnesium 1.2837, calcium 0.4121, potassium 0.3991, bicarbonate 0.1048, bromide 0.0673 (read 2026-12-23)
- **Notes:**
  - Every share is rounded to one decimal. The two textbooks agree on all six named ions. The Reference Composition agrees on five, and gives sodium 30.7%.
  - All others is 100 minus the six named ions: 0.7 in both textbooks. It is mostly bicarbonate and bromide. Bicarbonate alone is 0.4% in the Open University table and 0.3% in the Reference Composition, so it is not shown on its own.
  - The shares hold for any ocean water, whatever its salinity, because the ions keep the same proportions.

## 18. `pareto-3d` — Pareto 3D

- **Identity:** type `pareto3d`, builder `channelBars`. Shape: label and value pairs, sorted, with a cumulative-% line. Same defaults to remove.
- **Topic:** the elements that make up the human body, by mass. Four elements make up 96% of us, a striking "vital few".
- **Suggested copy:** caption "Four elements make up 96% of the human body"; subtitle `Source: OpenStax; HyperPhysics (Audesirk)`; x-axis "Element"; y-axis "Share of body mass (%)"; no prefix; suffix "%".

```json
{"categories": ["Oxygen", "Carbon", "Hydrogen", "Nitrogen", "Calcium", "Phosphorus", "Potassium", "Sulfur", "Sodium", "Chlorine", "Magnesium"],
 "series": [{"name": "Share of body mass", "values": [65.0, 18.5, 9.5, 3.2, 1.5, 1.0, 0.4, 0.3, 0.2, 0.2, 0.1]}]}
```

- **Sources:**
  - https://openstax.org/books/anatomy-and-physiology-2e/pages/2-1-elements-and-atoms-the-building-blocks-of-matter — OpenStax Anatomy and Physiology 2e, Figure 2.2: all eleven values (read 2026-12-23)
  - http://hyperphysics.phy-astr.gsu.edu/hbase/Tables/elabund.html — Audesirk & Audesirk's table: the same values, with nitrogen at 3.3 (read 2026-12-23)
- **Notes:**
  - Nitrogen is 3.2 in OpenStax and 3.3 in Audesirk; OpenStax is used.
  - The CRC Handbook gives a different set, with oxygen at 61%. Don't mix the two sets.
  - The values add up to 99.9%. Trace elements make up the rest.

## 19. `log-column` — Logarithmic Column

- **Identity:** type `logmscolumn2d`, builder `logColumn`. Shape: categories by up to four series spanning orders of magnitude.
- **Topic:** how long a day and a year last on each of the eight planets, in Earth days. A day on Jupiter lasts under half an Earth day, and a year on Neptune lasts 60,190 days, so only a log axis shows them together. Mercury's day lasts two of its years. This replaces renewable power capacity, whose second sources differ from IRENA by up to 9%, and by 24% for solar in 2025, because they measure capacity differently.
- **Suggested copy:** caption "How long a day and a year last on each planet"; subtitle `Source: The Planetary Society, BBC Sky at Night`; x-axis "Planet"; y-axis "Earth days (log scale)"; no prefix or suffix.

```json
{"categories": ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"],
 "series": [
  {"name": "Day", "values": [176, 117, 1, 1.03, 0.41, 0.44, 0.72, 0.67]},
  {"name": "Year", "values": [88, 225, 365, 687, 4333, 10759, 30687, 60190]}
 ]}
```

- **Sources:**
  - https://www.planetary.org/worlds/mercury, https://www.planetary.org/worlds/venus, https://www.planetary.org/worlds/earth, https://www.planetary.org/worlds/mars, https://www.planetary.org/worlds/jupiter, https://www.planetary.org/worlds/saturn, https://www.planetary.org/worlds/uranus, https://www.planetary.org/worlds/neptune — The Planetary Society: solar day and solar year of each planet. Days: 176 and 117 Earth days for Mercury and Venus, then 24, 25, 10, 11, 17 and 16 hours. Years: 88, 225, 365, 687, 4,333, 10,759, 30,687 and 60,190 Earth days (read 2026-12-23)
  - https://www.skyatnightmagazine.com/space-science/how-long-year-solar-system-planet — BBC Sky at Night Magazine, 9 September 2024: the same eight years (read 2026-12-23)
  - https://nssdc.gsfc.nasa.gov/planetary/factsheet/ — NASA's Planetary Fact Sheet: length of day 4,222.6, 2,802.0, 24.0, 24.7, 9.9, 10.7, 17.2 and 16.1 hours (read 2026-12-23)
  - https://www.esa.int/articles/about-us/directorates/science/bepicolombo/meet-mercury — ESA: Mercury's solar day of 176 days and its year of 88 days (read 2026-12-23)
  - https://www.esa.int/articles/about-us/directorates/science/juice/facts-about-jupiter — ESA: Jupiter's day of 9.93 hours (read 2026-12-23)
  - https://cnes.fr/en/folders/planet-mars, https://cnes.fr/en/folders/planet-saturn, https://cnes.fr/en/folders/planet-uranus, https://cnes.fr/en/folders/planet-neptune — CNES, the French space agency: rotation of Mars 24.7 h, Saturn 10 h 33 min, Uranus 17 h 14 min, Neptune 16 h 6 min (read 2026-12-23)
  - https://news.ucsc.edu/2019/01/saturn-rings/ — UC Santa Cruz, 18 January 2019: a day on Saturn lasts 10 h 33 min 38 s, measured from waves in its rings (read 2026-12-23)
  - https://www.nationalgeographic.com/science/article/how-long-is-day-on-saturn-astronomers-just-found-out — National Geographic, 24 January 2019: the same 10 h 33 min 38 s (read 2026-12-23)
- **Notes:**
  - A day here is the solar day, from one sunrise to the next. It is given in Earth days, rounded to two decimals below 2 and to whole days above. Each value has two publishers at that precision: Mercury The Planetary Society and ESA, Venus The Planetary Society and NASA, Mars NASA and CNES, Jupiter NASA and ESA, Saturn CNES with UC Santa Cruz and National Geographic, Uranus and Neptune NASA and CNES.
  - Saturn's day uses the 2019 ring-seismology measurement, 10.56 h. NASA's fact sheet still gives the older Voyager period of 10.7 h.
  - A year here is the sidereal period, one orbit measured against the stars. NASA's fact sheet gives the slightly different tropical year, so its values for Jupiter to Neptune are not used.

## 20. `log-stacked-column` — Logarithmic Stacked Column

- **Identity:** type `logstackedcolumn2d`, builder `logStacked` (cartesian.ts). Shape: categories by two series on a log axis.
- **Confirmed:** yes. Third pass: replaces where Earth's water is, whose per-store figures all trace to Shiklomanov (1993).
- **Topic:** how many stars shine at each brightness, to magnitude 6, split at the celestial equator. Each magnitude fainter holds about three times as many stars, so the counts run from 7 to 1,768 and only a log axis shows them together.
- **Copy:** caption "How many stars shine at each brightness, north and south"; source line `ESA Hipparcos and Yale Bright Star Catalogue`; x-axis "Magnitude, lower is brighter"; y-axis "Stars (log scale)"; no unit, as " stars" read badly on the 1 gridline.

```json
{"categories": ["Brighter than 1", "1 to 2", "2 to 3", "3 to 4", "4 to 5", "5 to 6"],
 "series": [
  {"name": "Northern sky", "values": [7, 13, 53, 156, 525, 1618]},
  {"name": "Southern sky", "values": [8, 21, 70, 187, 566, 1768]}
 ]}
```

- **Sources:**
  - https://www.cosmos.esa.int/web/hipparcos/catalogues — ESA's own page for the Hipparcos catalogue (ESA SP-1200, 1997), the one the demo links. It names CDS VizieR as a copy of the catalogue (read 2026-12-24)
  - https://vizier.cfa.harvard.edu/viz-bin/VizieR?-source=I/239 — the same Hipparcos catalogue at VizieR, where the counts were run. All stars with V below 6.5 were downloaded, 8,794 rows, and counted by V band and by the sign of their J2000 declination. These are the values above (read 2026-12-23)
  - https://vizier.cfa.harvard.edu/viz-bin/VizieR?-source=V/50 — the Yale Bright Star Catalogue, 5th edition (Hoffleit and Warren, 1991). The same count, 8,360 rows, gives 7/8, 12/21, 56/66, 155/188, 522/569 and 1,660/1,759 (read 2026-12-23)
- **Notes:**
  - The two catalogues measure the stars independently. They agree within 4 stars in every bar except the faintest, where the northern count differs by 42 stars, 2.6%. Stars near a band edge and double stars, which the Yale catalogue often lists as one, explain the gaps.
  - Bands run from the lower magnitude up to, not including, the higher one. "Brighter than 1" includes the stars brighter than 0, such as Sirius.
  - The CDS server in Strasbourg refused the queries, so the CfA mirror of VizieR was used.
  - The demo links ESA's page for Hipparcos rather than VizieR, so its two sources sit on two sites, as `tests/unit/real-data.test.ts` requires.
  - ESA distributes the Hipparcos catalogue under CC BY-NC 3.0 IGO and asks for "Credit: ESA". The chart shows six counts derived from it, not the catalogue, but `docs/legal-review.md` lists it for the owner. The Yale counts above could replace them if needed.


## 21. `inverse-column` — Inverse Y-axis Column

- **Identity:** type `inversemscolumn2d`, builder `inverse`. Shape: categories plus two series, with the y-axis reversed so lower is better. The builder hard-codes "Month" and "ms".
- **Topic:** speedcubing world records across five puzzle events, a single solve against the average of five. Faster is better, so the reversed axis puts the quickest records highest.
- **Suggested copy:** caption "Speedcubing world records, single and average"; subtitle `Source: World Cube Association, Guinness World Records`; x-axis "Event"; y-axis "Time (s), lower is better"; no prefix; suffix " s".

```json
{"categories": ["Skewb", "Clock", "3x3x3 cube", "Square-1", "3x3x3 one-handed"],
 "series": [{"name": "Single solve", "values": [0.73, 1.53, 2.51, 2.85, 5.62]},
            {"name": "Average of five", "values": [1.37, 2.14, 3.51, 4.63, 6.99]}]}
```

- **Sources:**
  - https://www.worldcubeassociation.org/api/v0/records — the official records: all ten values, in hundredths of a second (read 2026-12-23)
  - https://www.guinnessworldrecords.com/world-records/72863-fastest-time-to-solve-a-rubiks-cube — the 2.51 s single, 6 October 2026 (read 2026-12-23)
  - https://www.guinnessworldrecords.com/world-records/fastest-average-time-to-solve-a-rubiks-cube-in-competition — the 3.51 s average, 17 June 2026 (read 2026-12-23)
  - https://www.guinnessworldrecords.com/world-records/113889-fastest-time-to-solve-a-skewb-rubiks-cube and https://www.guinnessworldrecords.com/world-records/695601-fastest-average-time-to-solve-a-skewb-puzzle-cube — both Skewb records (read 2026-12-23)
  - https://www.guinnessworldrecords.com/world-records/fastest-average-time-to-solve-a-rubiks-clock-(rubiks-cube) — both Clock records (read 2026-12-23)
  - https://www.guinnessworldrecords.com/world-records/fastest-time-to-solve-a-square-1-(rubiks-cube) and https://www.guinnessworldrecords.com/world-records/fastest-average-time-to-solve-a-square-1-(rubiks-cube) — both Square-1 records (read 2026-12-23)
  - https://www.guinnessworldrecords.com/world-records/87711-fastest-time-to-solve-a-rubiks-cube-one-handed and https://www.guinnessworldrecords.com/world-records/fastest-average-time-to-solve-a-rubiks-cube-one-handed — both one-handed records (read 2026-12-23)
- **Notes:**
  - Labels use the World Cube Association's event names, not the brand name in Guinness's titles.
  - The 2x2x2 event was dropped: the association says 0.83 s average while Guinness still shows 0.86 s.
  - These records move often. Check them again before publishing.
  - This replaces a year-end history of the 3x3x3 record. The history pages refuse automated reading, so it couldn't be cross-checked.

## 22. `negative-columns` — Negative Columns

- **Identity:** type `column2d`, variant `negative` (variants.ts). Shape: one series of signed values, coloured warm above zero and cool below it.
- **Topic:** the mean temperature of each month at Qiqihar, a city in north-east China, from the 1991–2020 climate normals. Five months average below freezing and seven above, so the sign carries the story: January is −17.9 °C and July +23.8 °C. This replaces the mean temperature of the eight planets. Outside NASA, only Earth, Jupiter and Uranus could be confirmed, and no other publisher gives a mean for Mercury.
- **Suggested copy:** caption "Qiqihar's year runs from −18 °C to +24 °C"; subtitle `Source: China Meteorological Administration, Japan Meteorological Agency`; x-axis "Month"; y-axis "Mean temperature"; no prefix; suffix " °C".

```json
{"categories": ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
 "series": [{"name": "Mean temperature", "values": [-17.9, -12.6, -3.2, 7.4, 15.6, 21.3, 23.8, 21.7, 15.3, 6.0, -6.0, -15.8]}]}
```

- **Sources:**
  - https://www.ncei.noaa.gov/data/oceans/archive/arc0216/0253808/3.3/data/0-data/Region-2-WMO-Normals-9120/China/CSV/QIQIHAR_50745.csv — the China Meteorological Administration's 1991–2020 normals for Qiqihar (WMO 50745), as submitted to the WMO and archived by NOAA NCEI: all twelve monthly means, each from 30 years (read 2026-12-23)
  - https://www.data.jma.go.jp/cpd/monitor/nrmlist/NrmMonth.php?stn=50745 — the Japan Meteorological Agency's own normals for Qiqihar: the same twelve values (read 2026-12-23)
  - https://ds.data.jma.go.jp/gmd/cpd/monitor/normal/about_normal.html — how the JMA makes its world normals: from its own archive of the monthly reports stations send, kept since 1982, with gaps filled from GHCN (read 2026-12-23)
  - https://opendata.dwd.de/climate_environment/CDC/observations_global/CLIMAT/monthly/qc/air_temperature_mean/historical/50745_197603_202312.txt — Deutscher Wetterdienst's archive of the same monthly reports. Its 1991–2020 means equal the normals in 11 months, and in May too once one missing month, May 1996, is filled (read 2026-12-23)
- **Notes:**
  - The CMA and the JMA agree on all twelve months to 0.1 °C. The JMA computes its normals itself from its own archive, so it does not copy the CMA's table, although both start from the station's measurements.
  - The month nearest zero is March, at −3.2 °C, so every bar is clearly above or below the line.
  - Other cold cities were tried. Astana and Moscow also match in two sources, but Astana's JMA normals differ by 0.1 to 0.2 °C in five months, and Moscow's March and November sit within a degree of zero.
  - The colours follow the temperature: orange above 0 °C and blue below it.

## 23. `population-pyramid` — Population Pyramid

- **Identity:** type `msbar2d`, variant `pyramid` (variants.ts). Shape: eight ordered age bands with male and female counts. The builder negates the male values so they draw to the left.
- **Topic:** Iceland's population by sex and ten-year age band on 1 January 2025. Men outnumber women in every band up to 59, which reflects working-age immigration. Women outnumber men from 60, and more clearly from 70.
- **Suggested copy:** caption "Iceland's population by age and sex, 1 January 2025"; subtitle `Source: Statistics Iceland; UN WPP 2024`; x-axis "Age band"; y-axis "People"; no prefix or suffix.

```json
{"bands": ["0–9", "10–19", "20–29", "30–39", "40–49", "50–59", "60–69", "70+"],
 "male": [23482, 25586, 28217, 32189, 27014, 22736, 20209, 20189],
 "female": [21710, 24012, 26123, 28169, 24693, 22214, 20571, 22131]}
```

- **Sources:**
  - https://px.hagstofa.is/pxen/pxweb/en/Ibuar/Ibuar__mannfjoldi__1_yfirlit__Yfirlit_mannfjolda/MAN00101.px — Statistics Iceland table MAN00101 by single year of age and sex, summed into ten-year bands (read 2026-12-23)
  - https://statice.is/publications/news-archive/inhabitants/the-population-on-1-january-2025 — 389,444 people, of whom 199,622 male and 189,623 female; the bands add up to these totals exactly (read 2026-12-23)
  - https://www.populationpyramid.net/iceland/2025/ — UN World Population Prospects 2024, an independent mid-year model estimate (read 2026-12-23)
- **Notes:**
  - The official 1 January count is used. The UN's mid-2025 estimates range from 1.5% lower to 5.5% higher per band, and 2.3% higher in total. Part of the gap comes from Statistics Iceland revising its method downward in 2024.
  - 199 people registered as non-binary or other are left out, because the chart has only two sides. Say so in a footnote.
  - Figures for 1 January 2026 are also out: 202,181 males and 191,927 females.

## 24. `data-labels` — Data Labels

- **Identity:** type `column2d`, variant `labels` (variants.ts). Shape: five label and value pairs, with values printed inside the bars. The builder hard-codes "$" and `formatNumberScale: "1"`; set it to "0" so 4,989 doesn't print as "4.99K".
- **Topic:** the length of five great long-distance hiking trails. Each value is a precise, quotable distance, so printing it on the bar is the point.
- **Suggested copy:** caption "Length of five great long-distance trails"; subtitle `Source: trail bodies, US National Park Service, NZ DOC, Parks WA`; x-axis "Trail"; y-axis "Length (km)"; no prefix; suffix " km".

```json
{"categories": ["Continental Divide Trail", "Pacific Crest Trail", "Appalachian Trail", "Te Araroa", "Bibbulmun Track"],
 "series": [{"name": "Length (km)", "values": [4989, 4265, 3538, 3000, 1003]}]}
```

- **Sources:**
  - https://cdtcoalition.org/explore-the-trail/ — the Continental Divide Trail at 3,100 miles (read 2026-12-23)
  - https://www.nps.gov/subjects/nationaltrailssystem/national-scenic-trails.htm — the three US trails in miles, with the Appalachian at "2,190" (read 2026-12-23)
  - https://www.parks.ca.gov/?page_id=29304 — the Pacific Crest Trail at 2,650 miles (read 2026-12-23)
  - https://appalachiantrail.org/explore/hike-the-a-t/ — the Appalachian Trail at 2,198.6 miles, remeasured each year (read 2026-12-23)
  - https://www.nps.gov/appa/index.htm — the Appalachian Trail at "2,190+" miles (read 2026-12-23)
  - https://www.teararoa.org.nz/ and https://www.doc.govt.nz/about-us/our-partners/our-supporting-partners/te-araroa/ — Te Araroa at 3,000 km (read 2026-12-23)
  - https://exploreparks.dbca.wa.gov.au/trail/bibbulmun-track — the Bibbulmun Track at 1,003 km (read 2026-12-23)
  - https://www.bibbulmuntrack.org.au/ — the Bibbulmun Track at about 1,000 km (read 2026-12-23)
- **Notes:**
  - Miles were converted at 1.609344 km per mile and rounded.
  - The Appalachian Trail uses the conservancy's 2,198.6 miles; the Park Service rounds to "2,190+".
  - The two western US trails use official round numbers.
  - The Bibbulmun Track replaces the Camino Francés, which had no two official sources that opened.

## 25. `rotated-labels` — Rotated Labels

- **Identity:** type `column2d`, variant `rotated` (variants.ts). Shape: twelve label and value pairs with long labels.
- **Topic:** the diameters of the twelve largest moons in the Solar System, each labelled with its planet. Twelve two-part names collide on a flat axis, which is exactly what slanted labels solve. Ganymede and Titan are both larger than Mercury.
- **Suggested copy:** caption "The twelve largest moons in the Solar System"; subtitle `Source: IAU, NASA JPL`; x-axis "Moon"; y-axis "Mean diameter"; no prefix; suffix " km".

```json
{"categories": ["Ganymede (Jupiter)", "Titan (Saturn)", "Callisto (Jupiter)", "Io (Jupiter)", "The Moon (Earth)", "Europa (Jupiter)", "Triton (Neptune)", "Titania (Uranus)", "Rhea (Saturn)", "Oberon (Uranus)", "Iapetus (Saturn)", "Charon (Pluto)"],
 "series": [{"name": "Mean diameter (km)", "values": [5262, 5150, 4821, 3643, 3475, 3122, 2705, 1578, 1527, 1523, 1469, 1212]}]}
```

- **Sources:**
  - https://d9-wret.s3.us-west-2.amazonaws.com/assets/palladium/production/s3fs-public/atoms/files/WGCCRE2015reprint.pdf — the IAU Working Group on Cartographic Coordinates and Rotational Elements, report for 2015 (Archinal et al. 2018), Table 5: mean radii of all twelve moons. This is the reprint the USGS links from https://www.usgs.gov/media/files/report-iau-working-group (read 2026-12-23)
  - https://ssd.jpl.nasa.gov/sats/phys_par/ — JPL's mean radii for all twelve moons (read 2026-12-23)
  - https://nssdc.gsfc.nasa.gov/planetary/factsheet/joviansatfact.html — the four Galilean moons (read 2026-12-23)
  - https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturniansatfact.html — Titan, Rhea and Iapetus (read 2026-12-23)
  - https://nssdc.gsfc.nasa.gov/planetary/factsheet/uraniansatfact.html — Titania and Oberon (read 2026-12-23)
  - https://nssdc.gsfc.nasa.gov/planetary/factsheet/neptuniansatfact.html — Triton (read 2026-12-23)
  - https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html — the Moon (read 2026-12-23)
  - https://nssdc.gsfc.nasa.gov/planetary/factsheet/plutofact.html — Charon (read 2026-12-23)
- **Notes:**
  - Diameter is twice the mean radius, rounded. The IAU radii give all twelve values: Ganymede 2,631.2 km, Titan 2,575.0, Callisto 2,410.3, Io 1,821.49, the Moon 1,737.4, Europa 1,560.8, Triton 1,352.6, Titania 788.9, Rhea 763.5, Oberon 761.4, Iapetus 734.3 and Charon 606.0.
  - JPL agrees within 2 km on every moon. Triton is 2,705 km from the IAU and 2,707 km from JPL, and the chart follows the IAU.
  - The IAU is the primary source. JPL's table cites it in part, while NSSDCA keeps its own fact sheets.
  - This replaces the 12 largest islands. The UNEP Island Directory is offline, and the secondary lists disagree by up to 45,000 km² for a single island.

## 26. `100-stacked-column` — 100% Stacked Column

- **Identity:** type `stackedcolumn2d`, variant `stack100column` (cartesian.ts). Shape: categories by series of amounts; the chart works out the shares. Its tooltips format amounts as money, so they need a TWh formatter.
- **Topic:** the same British electricity data as demo 5, shown as shares. Total generation fell by about a quarter, so the change in the mix reads clearly only when every column is 100%.
- **Suggested copy:** caption "Renewables went from 7% to 52% of UK power"; subtitle `Source: DESNZ (DUKES 2026), Ember`; x-axis "Year"; y-axis "Share of electricity generated (%)"; no prefix; suffix "%".

```json
{"categories": ["2010", "2015", "2020", "2025"],
 "series": [
  {"name": "Coal", "values": [107.6, 75.9, 5.7, 0]},
  {"name": "Gas", "values": [175.7, 99.9, 111.9, 93.2]},
  {"name": "Nuclear", "values": [62.1, 70.3, 50.2, 35.9]},
  {"name": "Renewables", "values": [26.2, 83.4, 133.6, 153.0]},
  {"name": "Oil and other", "values": [10.5, 9.4, 8.8, 11.5]}
 ]}
```

- **Sources:** the same as demo 5. The DUKES 2026 chapter 5 PDF confirms the 52.1% renewable share for 2025.
- **Notes:**
  - The resulting shares:

    | Year | Coal | Gas | Nuclear | Renewables | Oil and other |
    |---|---|---|---|---|---|
    | 2010 | 28.2% | 46.0% | 16.3% | 6.9% | 2.7% |
    | 2015 | 22.4% | 29.5% | 20.8% | 24.6% | 2.8% |
    | 2020 | 1.8% | 36.1% | 16.2% | 43.1% | 2.9% |
    | 2025 | 0% | 31.7% | 12.2% | 52.1% | 3.9% |
  - Keep "Oil and other" in. Without it, the renewable share for 2025 comes out at 54% instead of the official 52.1%.
  - Sharing the data with the stacked column is deliberate: together they teach total against share.

## 27. `100-stacked-bar` — 100% Stacked Bar

- **Identity:** type `stackedbar2d`, variant `stack100bar` (cartesian.ts). Shape: five named rows by five parts that fill each bar.
- **Confirmed:** yes. Third pass: replaces Special Eurobarometer 557, a survey with one primary source.
- **Topic:** what five gemstones are made of, by weight. Each gem is one mineral with a fixed ideal formula, so every stone of that kind has the same split. Diamond is pure carbon, and four others are mostly oxygen.
- **Copy:** caption "What five gemstones are made of, by weight"; source line `Handbook of Mineralogy and Webmineral`; category axis "Gemstone"; value axis "Share of weight"; suffix "%". The tooltip now prints the value axis name, "Share of weight", in place of "of people asked".

```json
{"categories": ["Diamond", "Ruby and sapphire", "Emerald and aquamarine", "Amethyst and citrine", "Alexandrite"],
 "series": [
  {"name": "Oxygen", "values": [null, 47.07, 53.58, 53.26, 50.4]},
  {"name": "Silicon", "values": [null, null, 31.35, 46.74, null]},
  {"name": "Aluminium", "values": [null, 52.93, 10.04, null, 42.5]},
  {"name": "Beryllium", "values": [null, null, 5.03, null, 7.1]},
  {"name": "Carbon", "values": [100, null, null, null, null]}
 ],
 "detail": {"head": "Mineral", "values": ["Diamond, C", "Corundum, Al₂O₃", "Beryl, Be₃Al₂Si₆O₁₈", "Quartz, SiO₂", "Chrysoberyl, BeAl₂O₄"]}}
```

- **Sources:**
  - https://www.handbookofmineralogy.org/pdfs/beryl.pdf and the pages for chrysoberyl, corundum, quartz and diamond — Handbook of Mineralogy (Mineralogical Society of America). Each gives the ideal formula, and beryl and chrysoberyl their ideal oxide shares: BeO 13.96, Al₂O₃ 18.97 and SiO₂ 67.07 for beryl, BeO 19.70 and Al₂O₃ 80.30 for chrysoberyl (read 2026-12-23)
  - http://webmineral.com/data/Beryl.shtml and the pages for Chrysoberyl, Corundum, Quartz and Diamond — Webmineral's composition by element for the same ideal formulas, which gives the values above, and the same oxide shares (read 2026-12-23)
- **Notes:**
  - Worked out again from the formulas with standard atomic weights, every share matches Webmineral to two decimals.
  - Both references name the gem varieties: ruby and sapphire for corundum, emerald for beryl. Webmineral also names aquamarine, amethyst, citrine and alexandrite.
  - Jadeite and zircon were dropped, because Webmineral uses a non-ideal formula for them.


## 28. `patterned-columns` — Patterned Columns

- **Identity:** type `mscolumn2d`, variant `patterned` (cartesian.ts). Shape: three categories by two series, the first filled with circles and the second with lines. The builder hard-codes quarterly revenue copy.
- **Topic:** what the universe is made of, as measured by WMAP's nine years of data and then by Planck's first release in 2013. Two measurements of the same three parts make a natural pair of series, and the comparison has to survive black-and-white printing.
- **Suggested copy:** caption "What the universe is made of, WMAP and Planck"; subtitle `Source: NASA JPL, ESA, Hinshaw et al. 2013`; x-axis "Component"; y-axis "Share of mass and energy (%)"; no prefix; suffix "%".

```json
{"categories": ["Dark energy", "Dark matter", "Ordinary matter"],
 "series": [{"name": "WMAP (2012)", "values": [71.4, 24.0, 4.6]},
            {"name": "Planck (2013)", "values": [68.3, 26.8, 4.9]}]}
```

- **Sources:**
  - https://www.jpl.nasa.gov/news/planck-mission-brings-universe-into-sharp-focus/ — Planck's new figures, each given against the earlier one it replaces: all six values (read 2026-12-23)
  - https://www.jpl.nasa.gov/images/pia16878-refining-the-ingredients-of-our-universe/ — Planck's three figures, and that the earlier ones come from nine years of WMAP data (read 2026-12-23)
  - https://www.esa.int/Science_Exploration/Space_Science/Planck/Planck_reveals_an_almost_perfect_Universe — ESA, 21 March 2013: normal matter 4.9% and dark matter 26.8% (read 2026-12-23)
  - https://www.esa.int/spaceinimages/Images/2013/03/Planck_cosmic_recipe — ESA: all three Planck figures, and that the "before Planck" figure is WMAP's nine-year release (Hinshaw et al. 2013) (read 2026-12-23)
  - https://arxiv.org/pdf/1212.5226 — Hinshaw et al. 2013, Table 4, WMAP with external data: ΩΛ 0.7135, Ωc 0.2402 and Ωb 0.04628, which round to the three WMAP values (read 2026-12-23)
- **Notes:**
  - The WMAP values are the combined fit with other data sets, the one NASA quoted. WMAP data alone gives a dark energy share of 72.1%.
  - Planck's final 2018 release shifted these figures by a few tenths of a point. The 2013 values are the ones both agencies published side by side with WMAP's.
  - Each series adds up to 100%.

## 29. `diverging-stacked-bar` — Diverging Stacked Bar

- **Identity:** type `stackedbar2d`, variant `diverging` (cartesian.ts). Shape: named rows with votes against stored as negative numbers, so they draw to the left.
- **Confirmed:** yes. Third pass: replaces Special Eurobarometer 557, a survey with one primary source.
- **Topic:** how the state conventions voted when they ratified the US Constitution, from Delaware's 30 to 0 in December 1787 to Rhode Island's 34 to 32 in May 1790. For and against either side of zero is what this chart is for.
- **Copy:** caption "How the states' conventions voted on the US Constitution"; source line `University of Wisconsin and US Senate`; category axis "State, in the order it ratified"; value axis "Delegates' votes"; no unit.

```json
{"categories": ["Delaware", "Pennsylvania", "New Jersey", "Georgia", "Connecticut", "Massachusetts", "Maryland", "South Carolina", "Virginia", "New York", "Rhode Island"],
 "series": [
  {"name": "Against", "values": [0, -23, 0, 0, -40, -168, -11, -73, -79, -27, -32]},
  {"name": "For", "values": [30, 46, 38, 26, 128, 187, 63, 149, 89, 30, 34]}
 ]}
```

- **Sources:**
  - https://csac.history.wisc.edu/wp-content/uploads/sites/1026/2026/11/DC9_Ratification-at-a-Glance-Table-v2.pdf — the Center for the Study of the American Constitution (University of Wisconsin–Madison), "Ratification at a Glance": every state's ratifying vote (read 2026-12-23)
  - https://www.govinfo.gov/content/pkg/SMAN-110/html/SMAN-110-pg1301.htm — the US Senate Manual: the same 11 votes, with the three unanimous ones as 30, 38 and 26 yeas (read 2026-12-23)
  - https://billofrightsinstitute.org/activities/handout-a-state-by-state-ratification-summary-the-ratification-debate/ — Bill of Rights Institute: the same votes, with the unanimous ones marked as such (read 2026-12-23)
- **Notes:**
  - New Hampshire and North Carolina are left out. Wisconsin gives 57–47 and 194–77, the Senate Manual 57–46 and 184–77, and the Bill of Rights Institute 57–46 and 195–77.
  - North Carolina's first convention rejected the Constitution, 83 to 184, in 1788. The chart shows only the votes that ratified.
  - The sources differ by a day or two on some dates, so the chart gives the order, not the dates.
  - The builder now draws a side with one series in the deep shade, and hides a value under a tenth of the largest, such as Maryland's 11.


## 30. `column-with-target-line` — Column with Target Line

- **Identity:** type `column2d`, variant `target` (cartesian.ts). Shape: a list of labels and values plus one numeric target, drawn as a dashed trend line. The builder hard-codes revenue copy and a "Target" label. Relabel the line "100 m".
- **Topic:** the tallest known tree of each species against a 100 m line. One reference line answers which species reach 100 m. Three clear it, one just touches it and one falls short.
- **Suggested copy:** caption "Tallest known tree of each species"; subtitle `Source: Guinness, Peking University, Frontiers, Gymnosperm Database`; x-axis "Tree"; y-axis "Height (m)"; no prefix; suffix " m"; line label "100 m".

```json
{"categories": ["Hyperion, coast redwood", "Himalayan cypress, Tibet", "Menara, yellow meranti", "Sitka spruce, California", "Giant sequoia, California"],
 "series": [{"name": "Height (m)", "values": [116.1, 102.3, 100.8, 100.2, 94.9]}],
 "target": 100}
```

- **Sources:**
  - https://www.guinnessworldrecords.com/world-records/tallest-tree-living — Hyperion at 116.07 m, measured in 2019 (read 2026-12-23)
  - https://www.conifers.org/cu/Sequoia.php — Hyperion at 115.85 m in an earlier survey (read 2026-12-23)
  - https://newsen.pku.edu.cn/news_events/news/research/13370.html — Peking University: the 102.3 m cypress in Bome County, Tibet, May 2023, and Menara at 100.8 m (read 2026-12-23)
  - https://www.eurekalert.org/news-releases/996484 — the Tibet cypress at 102.3 m (read 2026-12-23)
  - https://www.frontiersin.org/journals/forests-and-global-change/articles/10.3389/ffgc.2019.00032/full — Menara tape-measured at 100.8 m in January 2019 (read 2026-12-23)
  - https://news.mongabay.com/2019/04/climber-verifies-that-tallest-tropical-tree-topping-100-meters/ — Menara at 100.8 m (read 2026-12-23)
  - https://www.conifers.org/pi/Picea_sitchensis.php — the tallest Sitka spruce at 100.2 m, measured in 2021 (read 2026-12-23)
  - https://sugarpinefoundation.org/blog/finding-the-elusive-100m-non-redwood-with-michael-taylor-and-steve-sillett — the Sitka spruce at 100.2 m (read 2026-12-23)
  - https://www.conifers.org/cu/Sequoiadendron.php — the tallest giant sequoia at 94.9 m, first measured in 1998 (read 2026-12-23)
  - https://www.worldatlas.com/national-parks/the-national-parks-with-the-tallest-trees-in-the-world.html — the tallest giant sequoia at 311 ft 5 in (94.9 m) (read 2026-12-23)
- **Notes:**
  - Hyperion uses the 2019 Guinness figure.
  - The cypress's 102.3 m includes a dead top. Sources disagree on its species name, so it is labelled "Himalayan cypress".
  - Doerner Fir was left out because a 2025 fire took about 15 m off it.
  - Centurion, a mountain ash, was left out because sources disagree after bushfires.
  - The demo has five bars rather than eight months. The builder only needs a list of labels.

## 31. `highlighted-column` — Highlighted Column

- **Identity:** type `column2d`, variant `highlight` (cartesian.ts). Shape: six labelled values; the largest gets the strong colour. The builder multiplies each value by 100 and calls it "leads", so remove the ×100.
- **Topic:** the peak hourly rate (ZHR) of the year's six major meteor showers, in calendar order. Six months with one clear winner, the Geminids, is exactly the single-message story this chart tells.
- **Suggested copy:** caption "Peak rates of the year's major meteor showers"; subtitle `Source: International Meteor Organization, NASA`; x-axis "Shower (peak month)"; y-axis "Meteors per hour at peak (ZHR)"; no prefix or suffix.

```json
{"categories": ["Quadrantids (Jan)", "Lyrids (Apr)", "Eta Aquariids (May)", "Perseids (Aug)", "Orionids (Oct)", "Geminids (Dec)"],
 "series": [{"name": "Zenithal hourly rate", "values": [80, 18, 50, 100, 20, 150]}],
 "highlight": "Geminids (Dec)"}
```

- **Sources:**
  - https://www.imo.net/files/meteor-shower/cal2026.pdf — the IMO's 2026 calendar: all six rates (read 2026-12-23)
  - https://science.nasa.gov/solar-system/meteors-meteorites/quadrantids/ — 60 to 200 per hour (read 2026-12-23)
  - https://science.nasa.gov/solar-system/meteors-meteorites/lyrids/ — 10 to 20 per hour (read 2026-12-23)
  - https://science.nasa.gov/solar-system/meteors-meteorites/eta-aquarids/ — about 50 per hour in the southern hemisphere (read 2026-12-23)
  - https://science.nasa.gov/solar-system/meteors-meteorites/perseids/ — 50 to 100 per hour (read 2026-12-23)
  - https://science.nasa.gov/solar-system/meteors-meteorites/orionids/ — about 20 per hour (read 2026-12-23)
  - https://science.nasa.gov/solar-system/meteors-meteorites/geminids/ — 150 per hour under perfect conditions (read 2026-12-23)
- **Notes:**
  - The IMO's single values are used. Each falls within NASA's stated range.
  - ZHR is an ideal rate, with a dark sky and the radiant overhead. Real-world rates are lower, so add a one-line note.

## 32. `lollipop-chart` — Lollipop Chart

- **Identity:** type `mscombi2d`, variant `lollipop` (creative-columns.ts). Shape: twelve monthly values, drawn as thin columns and again as dots.
- **Confirmed:** yes. Third pass: replaces the 2024 sunspots. The international sunspot number has one publisher, SILSO, and another demo already compares it with NOAA's count.
- **Topic:** how many days a month bring fog to Milan Linate, the airport beside the city, averaged over 2015 to 2024. The Po Valley's winter fog makes the months from November to January stand out, and December peaks.
- **Copy:** caption "Foggy days a month at Milan Linate, 2015 to 2024"; source line `Iowa Environmental Mesonet and NOAA NCEI`; x-axis "Month"; y-axis "Days with fog"; suffix " days".

```json
{"categories": ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
 "series": [{"name": "Days with fog", "values": [9.9, 6.6, 1.8, 0.3, 0.4, 0.1, 0, 0.2, 0.5, 5.1, 9.1, 14.2]}]}
```

- **Sources:**
  - https://mesonet.agron.iastate.edu/sites/site.php?station=LIML&network=IT__ASOS — Iowa Environmental Mesonet's archive of the airport's weather reports (METARs). All 168,569 reports from 2015 to 2024 were downloaded; these are the values above (read 2026-12-23)
  - https://www.ncei.noaa.gov/products/land-based-station/integrated-surface-database — NOAA NCEI's Integrated Surface Database, station 16080099999, read from https://noaa-global-hourly-pds.s3.amazonaws.com/index.html. The same count gives 9.9, 6.4, 1.8, 0.3, 0.4, 0.1, 0.0, 0.2, 0.5, 5.1, 8.7 and 14.0 (read 2026-12-23)
  - https://weather.metoffice.gov.uk/learn-about/weather/types-of-weather/fog — Met Office: fog means visibility under 1,000 m (read 2026-12-23)
- **Notes:**
  - A foggy day is a local day with at least one routine half-hourly report of fog (FG, including freezing fog). Shallow fog, fog patches and fog nearby are not counted. A script (`python3 -I`) counted both archives the same way.
  - The two archives agree within 0.4 days in every month. NOAA's file for 2025 stops in August, so the ten years end in 2024.
  - The values sit between 0 and 15, so the y-axis starts at 0.


## 33. `dumbbell-chart` — Dumbbell Chart

- **Identity:** type `stackedcolumn2dline`, variant `dumbbell` (creative-columns.ts). Shape: two values per category, the lower one first, joined by a bar. The builder needs three changes:
  - Set `yAxisMaxValue` to 24 instead of 100.
  - Drop the rule that forces the end at least 3 above the start, or Singapore's 12.2 becomes 15.1.
  - Rename the series "Shortest day" and "Longest day", and change the "Gain … points" tooltip to hours.
- **Topic:** the shortest and longest day of the year in seven cities, from the equator to the Arctic. The bar is the seasonal swing, and it widens with latitude until Tromsø spans the full 0 to 24 hours.
- **Suggested copy:** caption "Shortest and longest day, from equator to Arctic"; subtitle `Source: US Naval Observatory, timeanddate.com`; x-axis "City (latitude)"; y-axis "Hours of daylight"; no prefix; suffix " h".

```json
{"categories": ["Singapore (1°N)", "Cairo (30°N)", "Rome (42°N)", "London (52°N)", "Stockholm (59°N)", "Fairbanks (65°N)", "Tromsø (70°N)"],
 "series": [{"name": "Shortest day", "values": [12.1, 10.2, 9.1, 7.8, 6.1, 3.7, 0]},
            {"name": "Longest day", "values": [12.2, 14.1, 15.2, 16.6, 18.6, 21.8, 24]}]}
```

- **Sources:**
  - https://aa.usno.navy.mil/api/rstt/oneday?date=2026-06-21&coords=51.5072,-0.1276&tz=0 — US Naval Observatory sunrise and sunset. The same query was run for all seven cities on 21 June and 21 December 2026, and day length is sunset minus sunrise. It also gives "continuously above the horizon" and "continuously below the horizon" for Tromsø (read 2026-12-23)
  - https://www.timeanddate.com/sun/singapore/singapore?month=6&year=2026 and https://www.timeanddate.com/sun/singapore/singapore?month=12&year=2026 — Singapore: 12:11:46 and 12:03:04 (read 2026-12-23)
  - https://www.timeanddate.com/sun/egypt/cairo?month=6&year=2026 and https://www.timeanddate.com/sun/egypt/cairo?month=12&year=2026 — Cairo: 14:04:54 and 10:12:42 (read 2026-12-23)
  - https://www.timeanddate.com/sun/italy/rome?month=6&year=2026 and https://www.timeanddate.com/sun/italy/rome?month=12&year=2026 — Rome: 15:13:46 and 9:07:40 (read 2026-12-23)
  - https://www.timeanddate.com/sun/uk/london?month=6&year=2026 and https://www.timeanddate.com/sun/uk/london?month=12&year=2026 — London: 16:38:22 and 7:49:42 (read 2026-12-23)
  - https://www.timeanddate.com/sun/sweden/stockholm?month=6&year=2026 and https://www.timeanddate.com/sun/sweden/stockholm?month=12&year=2026 — Stockholm: 18:37:08 and 6:04:49 (read 2026-12-23)
  - https://www.timeanddate.com/sun/usa/fairbanks?month=6&year=2026 and https://www.timeanddate.com/sun/usa/fairbanks?month=12&year=2026 — Fairbanks: 21:49:42 and 3:41:34 (read 2026-12-23)
  - https://www.timeanddate.com/sun/norway/tromso?month=6&year=2026 and https://www.timeanddate.com/sun/norway/tromso?month=12&year=2026 — Tromsø: the sun never sets in June and never rises in December (read 2026-12-23)
- **Notes:**
  - The two calculators agree to the minute for every city. Hours are rounded to one decimal place.
  - The dates are the 2026 solstices. Day length barely changes for a few days either side.
  - Singapore's swing is only nine minutes. That near-invisible bar is part of the story.

## 34. `variable-width-column` — Variable-width Column

- **Identity:** type `marimekko`, variant `varwidth` (creative-columns.ts). Shape: six categories, each with a `widthPercent` (adding up to 100) and a height. The builder hard-codes margin and revenue-share copy.
- **Topic:** the world's oceans, with width as the share of ocean area and height as the average depth. Width times height is each ocean's share of the water, so the area of each block shows its volume. The Pacific holds almost half of all seawater.
- **Suggested copy:** caption "How much water each ocean holds"; subtitle `Source: NOAA NCEI (Eakins & Sharman 2010)`; x-axis "Share of ocean area (column width)"; y-axis "Average depth (m)"; no prefix; suffix " m".

```json
{"categories": ["Pacific Ocean", "Atlantic Ocean", "Indian Ocean", "Southern Ocean", "Arctic Ocean", "South China Sea"],
 "widthPercent": [44.7, 23.5, 19.5, 6.1, 4.3, 1.9],
 "series": [{"name": "Average depth (m)", "values": [4080, 3646, 3741, 3270, 1205, 1419]}]}
```

- **Sources:**
  - https://web.archive.org/web/2016/https://www.ngdc.noaa.gov/mgg/global/etopo1_ocean_volumes.html — NOAA's "Volumes of the World's Oceans from ETOPO1" (Eakins & Sharman 2010): the area share and average depth of every row. The live page now redirects, so the archived copy was read (read 2026-12-23)
  - https://scholars.unh.edu/ccom/972 — Jakobsson (2002): the Arctic Ocean's mean depth of 1,201 m, with 4.3% of ocean area and 1.4% of its volume (read 2026-12-23)
  - https://www.whoi.edu/press-room/news-release/whoi-study-calculates-volume-and-depth-of-the-worlds-oceans/ — Charette & Smith (2010): a global mean depth of 3,682.2 m, against NOAA's 3,688 m (read 2026-12-23)
  - https://geo.libretexts.org/Bookshelves/Oceanography/Introduction_to_Oceanography_(Webb)/01%3A_Introduction_to_the_Oceans/1.01%3A_Overview_of_the_Oceans — a textbook table with the Arctic at 1,205 m, and deeper averages for the other oceans because it leaves out their shallow seas (read 2026-12-23)
- **Notes:**
  - NOAA's six rows add up to exactly 100% of ocean area, so no derived values are needed. Area-weighted, the depths give NOAA's global average of 3,688 m.
  - Ocean boundaries vary between agencies. NOAA includes marginal seas such as the Mediterranean and lists the South China Sea on its own. Folded into the Pacific, the two give 168.7 million km² and an average of 3,970 m.
  - The Arctic and the global average have independent second estimates. The other oceans' depths come from NOAA alone, because other estimates draw the boundaries differently.
  - The builder rounds widths to whole numbers. Use 45, 23, 20, 6, 4 and 2, which still add up to 100.
  - Third pass, 23 December 2026: still partly. Costello et al. (2010), the one independent per-ocean study, would not download from any of its three hosts. A swap to the continents' land and population fell through: the US Census Bureau's population API now needs a key, and PRB published no 2025 data sheet.

---

## Implementation notes

Built into `src/lib/real-data/column-bar.ts` on 23 December 2026. Where the code differs from the sections above:

- **Source lines name two publishers at most.** The chart prints "Source: A and B", and the demo page lists every source. For example, `column-chart` reads "USGS and Explorersweb", which together cover all seven peaks.
- **`column-3d` shows only the three Giza pyramids.** The Red Pyramid's 105 m and Meidum's 92 m each rest on one solid source, so they were dropped, as section 11 suggests. The caption is "Original heights of the pyramids of Giza".
- **`variable-width-column` has five oceans.** The South China Sea is folded into the Pacific, giving 46.6% of the area and an average depth of 3,970 m, as section 34 works out. Widths keep one decimal. The labels are the short names, such as "Pacific", and stagger under the narrow columns.
- **Long labels are shortened, with the full text kept.** The telescope names drop their sites into a "Site" detail. The gemstones keep their mineral and formula in a "Mineral" detail.
- **`overlapped-column` and `overlapped-bar` draw the target behind.** Target and Goal come first, as a wide, pale frame with a solid edge. Achieved and Counted follow, narrower and solid, and print their values with a halo so the frame's edge never crosses the digits.
- **`dumbbell-chart`** runs from 0 to 24 hours in 6-hour steps, with no forced gap between the two values.
- **`highlighted-column`** no longer multiplies by 100, and highlights the largest value, the Geminids.
- **Colours that carry meaning:**
  - `negative-columns` is orange above 0 °C and blue below it.
  - `stacked-grouped-column` uses gold, grey and bronze tones for the medals, paler for Tokyo.
  - `multi-series-stacked-bar` gives each player a hue, with decades from light to dark.
  - `column-with-target-line` colours the trees that reach 100 m differently from those below it.
  - `lollipop-chart` marks the foggiest month, December, in a second colour.
- **The Allison & Cicchetti table** is at `https://stat.ethz.ch/Teaching/Datasets/sleep.txt+dat`. The `+dat` is part of the address.
