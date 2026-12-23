# Real-world data for the Custom charts

Each Custom demo now uses invented sample data. This file gives every demo a real, positive topic with numbers you can drop into its builder. Every number was checked in at least two independent sources, or the demo is marked "partly" with the reason.

- Researched on 2026-12-23. Every source was opened on that date.
- Demos follow the catalog order in `src/lib/catalog/groups/custom.ts`.
- Advanced Heat Map is in the appendix. It belongs to the Relationship group.
- No code was changed. Each section lists the builder changes its data needs.

## Summary

Of the 34 Custom demos, 33 are fully confirmed and 1 is partly confirmed. Every demo has real data, and none needs simulated numbers. Advanced Heat Map, in the appendix, is now fully confirmed too.

A second pass on 23 December 2026 moved ten demos to "yes":

- Five found an independent second source: `globe-with-flight-arcs`, `violin-plot`, `spiral-plot`, `arc-diagram` and `network-graph`, whose groups are now the published ones.
- Five changed their data within the same topic, so the builders stay as they are:
  - `globe-with-bubbles` drops MASP, whose exact figure is in one survey only.
  - `pictorial-stacked` uses the body table that two publishers give.
  - `isotype-chart` keeps the four rows with two estimates each.
  - `polar-scatter` compares December with July, as January's calm hours split the sources.
  - `candlevolume` uses the hourly highs and lows and a rain window a second source reports.

A third pass on 23 December 2026, with builder changes allowed, moved six demos and the appendix to "yes". Every source was read on that date.

- Two narrowed their data to what both sources agree on:
  - `choropleth-globe` colours only the 138 countries that Ember and IRENA put in the same 20-point step. The other 34 are grey, with a "Sources differ" key.
  - `advanced-heat-map` keeps the 25 countries where the two agree in every year from 2010 to 2024.
- Four swapped to a new topic, with the builder's words changed to fit:
  - `partition-chart`: land use became Earth's eons and eras.
  - `radar-heat-map`: the Fremont Bridge bikes became thunder over Singapore, by month and hour.
  - `pictogram`: Copenhagen's bike trips became left-handedness.
  - `honeycomb-tile-map`: Germany's forests became the year each country joined the European Union.

One stays partly confirmed:

- `voronoi-treemap`: the ICO's table by country is for subscribers, and Brazil's estimates differ by a fifth. Every open hierarchy found either had one publisher or repeated another demo's topic.

| # | Slug | Topic | Confirmed |
|---|---|---|---|
| 1 | `choropleth-globe` | Share of each country's electricity from renewables, 2024 | yes (only the 138 countries both sources put in the same step are coloured) |
| 2 | `dotted-globe` | Land covers 29% of Earth, and so do 29.1% of the dots | yes |
| 3 | `globe-with-flight-arcs` | Solar Impulse 2's 17 legs around the world on sunlight alone | yes (Solar Impulse and NPR settle legs 10 and 17) |
| 4 | `globe-with-bubbles` | The world's most-visited art museums in 2025 | yes (MASP, in one survey only, is dropped) |
| 5 | `globe-with-3d-columns` | The tallest building in 13 cities around the Mediterranean | yes |
| 6 | `day-and-night-globe` | Real sun position from NOAA formulas, at the December solstice | yes |
| 7 | `day-and-night-map` | Real daylight at the June solstice 2026, when the Arctic has no night | yes |
| 8 | `pixel-map` | Hours of daylight on land on the June solstice, 21 June 2026 | yes |
| 9 | `world-map-projections` | Africa is 14 times the size of Greenland, whatever Mercator shows | yes |
| 10 | `flame-chart` | Where Apollo 11's 195 hours went, launch to splashdown | yes |
| 11 | `partition-chart` | Earth's 4,567 million years, by eon and era | yes (replaces land use) |
| 12 | `violin-plot` | Body mass of Palmer Archipelago penguins by species | yes (the EDI originals match) |
| 13 | `word-cloud` | The 50 most used words in the Universal Declaration of Human Rights | yes |
| 14 | `wind-rose` | Gibraltar's two-way wind, 2021–2025 hourly observations | yes |
| 15 | `radar-heat-map` | Thunder over Singapore by month and hour, 2015–2024 | yes (replaces the Fremont Bridge bikes) |
| 16 | `voronoi-treemap` | Where the world's coffee grew in 2024/25, by region and country | partly: the ICO country table isn't public, and Brazil's estimates differ |
| 17 | `curved-columns` | The Seven Summits: the highest peak on each continent | yes |
| 18 | `pictorial-stacked` | What a human body is made of, by weight and by atom count | yes (the weights two publishers give) |
| 19 | `isotype-chart` | If the world were 10 people: four measures of global progress | yes (three single-source rows replaced) |
| 20 | `pictorial-bar` | Battery-electric share of new cars in six countries, 2025 | yes |
| 21 | `nightingale-rose` | Monthly sunshine hours in Abisko, Arctic Sweden (1991–2020) | yes (Abisko replaces Tromsø, which has no confirmable sunshine normals) |
| 22 | `parliament-chart` | All 206 National Olympic Committees by continental association | yes |
| 23 | `beeswarm-plot` | Age of science Nobel laureates on award day, 2010–2026 | yes |
| 24 | `polar-scatter` | Mumbai's daily winds, December vs July 2025 (monsoon) | yes (December replaces January) |
| 25 | `spiral-plot` | Five years of weekly temperatures at De Bilt, NL (2021–2025) | yes |
| 26 | `pictogram` | About 1 in 10 people is left-handed | yes (replaces Copenhagen's bike trips) |
| 27 | `packed-bubble` | Paris 2024 medals: top 22 teams by total, each circle in its team's flag | yes |
| 28 | `venn-diagram` | Countries that hosted the Olympics and the World Cup, to 2026 | yes |
| 29 | `arc-diagram` | Who answers whom in A Midsummer Night's Dream | yes (a third edition matches the Folger) |
| 30 | `network-graph` | Social network of the bottlenose dolphins of Doubtful Sound, NZ | yes (the published groups) |
| 31 | `radial-tree` | The Sun's family tree, out to every moon over 1,000 km across | yes |
| 32 | `honeycomb-tile-map` | The year each of the 27 countries joined the European Union | yes (replaces Germany's forests) |
| 33 | `serpentine-timeline` | Thirteen firsts on Mount Everest, 1953 to 2001 | yes |
| 34 | `candlevolume` | Rotterdam's spring days as candles, March and April 2023 | yes (replaces the Nikkei 225) |
| A | `advanced-heat-map` | Solar power's share of electricity in 25 countries, 2010 to 2024 | yes (narrowed to the countries where both sources agree in every cell) |

## Before you swap the data in

**Turn off the random nudges.** Most of these builders change the values on Shuffle. Helpers like `vary` and `nudge` do it, and so do seeded randoms. Real numbers must stay as they are. Shuffle can switch the view or the year instead, or be dropped.

**Remove the sample labels.** Several drawings print labels such as "Sample data" in the chart itself. Their data tables say "Invented values". All of these need new wording.

**Check the scales.** Real values rarely fit the sample ranges. The section notes say which scales need a new range.

**Mind the source credits.** The subtitle on each demo should name its sources, as in `Source: NOAA, USNO`. Some publishers ask for more:

- The official Nikkei 225 file carries a notice against copying without permission. Check the terms before you publish Candlevolume.
- Open datasets ask for attribution. The subtitles give it.

**Where some sources were read.** A few sites block automated reading, so some pages were read in other ways:

- olympics.com timed out, so its pages were read as Wayback Machine copies.
- The CIA World Factbook was retired in February 2026, so a mirror of its data was used.
- The EDI data portal now needs a login, so the penguin data was checked against two other copies.
- The Energy Institute's dataset needs an email, so IRENA is the second source for energy.

Each section says which copy it used.


## The demos

### Choropleth Globe (`choropleth-globe`)

- **Identity:** slug `choropleth-globe`; custom drawing (annotations on a hidden `scatter` chart, d3-geo orthographic globe); variant `choropleth-globe` in `src/lib/builders/globe.ts`.
- **Confirmed:** yes, since the third pass: only the 138 countries that both sources put in the same 20-point step are coloured
- **Topic:** The share of each country's electricity generated from renewable sources in 2024. Europe and Africa face the viewer when the globe opens, and both hold many countries that run on almost nothing but renewables, so the five colour steps show sharp, real contrasts.
- **Suggested copy:**
  - Caption: Share of electricity from renewables, 2024
  - Subtitle: `Source: Ember, IRENA`
  - Axes: none. Colour encodes the renewable share of each country's electricity generation in five 20-point steps (0 to 20, up to 80 to 100).
  - Number format: prefix `none`, suffix `%`

**Data**

```json
{"year": 2024, "values": {
  "Afghanistan": 92.2, "Albania": 100.0, "Algeria": 1.0, "Angola": 74.1, "Argentina": 34.3, "Armenia": 29.7,
  "Australia": 35.8, "Austria": 86.2, "Azerbaijan": 12.9, "Bahamas": 2.1, "Bangladesh": 2.3, "Belarus": 3.2,
  "Belgium": 35.2, "Belize": 87.6, "Benin": 19.2, "Bhutan": 100.0, "Bolivia": 34.0, "Bosnia and Herz.": 40.3,
  "Botswana": 1.9, "Brazil": 88.0, "Brunei": 0.2, "Bulgaria": 29.9, "Burkina Faso": 28.7, "Burundi": 76.9,
  "Cambodia": 35.7, "Cameroon": 74.1, "Canada": 64.2, "Central African Rep.": 97.5, "Chad": 19.6, "Chile": 70.0,
  "China": 33.2, "Colombia": 61.2, "Congo": 20.9, "Costa Rica": 99.9, "Croatia": 73.4, "Cuba": 5.7,
  "Cyprus": 23.8, "Czechia": 16.9, "Côte d'Ivoire": 30.4, "Dem. Rep. Congo": 100.0, "Denmark": 89.2, "Djibouti": 71.7,
  "Dominican Rep.": 22.8, "Ecuador": 72.5, "Egypt": 12.0, "El Salvador": 92.1, "Eq. Guinea": 27.1, "Eritrea": 16.0,
  "Estonia": 55.7, "Ethiopia": 100.0, "Falkland Is.": 24.8, "Fiji": 64.2, "Finland": 55.8, "France": 27.5,
  "Gabon": 35.6, "Gambia": 10.7, "Georgia": 80.5, "Germany": 58.3, "Ghana": 37.4, "Greece": 49.2,
  "Greenland": 83.4, "Guatemala": 68.6, "Guinea": 75.6, "Guinea-Bissau": 7.0, "Guyana": 5.2, "Haiti": 36.5,
  "Honduras": 55.4, "Hungary": 31.4, "Iceland": 100.0, "India": 20.2, "Indonesia": 14.8, "Iran": 5.5,
  "Iraq": 1.7, "Ireland": 46.5, "Israel": 13.8, "Italy": 50.2, "Jamaica": 14.8, "Japan": 22.8,
  "Jordan": 30.3, "Kazakhstan": 15.0, "Kenya": 92.0, "Kosovo": 8.8, "Kuwait": 2.2, "Kyrgyzstan": 88.8,
  "Laos": 76.7, "Latvia": 73.5, "Lebanon": 43.3, "Lesotho": 99.7, "Liberia": 56.0, "Libya": 2.7,
  "Lithuania": 84.3, "Luxembourg": 91.1, "Macedonia": 40.5, "Madagascar": 48.3, "Malawi": 96.1, "Malaysia": 19.8,
  "Mali": 20.1, "Mauritania": 25.6, "Mexico": 19.7, "Moldova": 14.4, "Mongolia": 10.9, "Montenegro": 59.7,
  "Morocco": 26.5, "Mozambique": 83.7, "Myanmar": 50.4, "Namibia": 98.0, "Nepal": 100.0, "Netherlands": 50.7,
  "New Caledonia": 27.9, "New Zealand": 86.0, "Nicaragua": 63.2, "Niger": 13.6, "Nigeria": 28.3, "North Korea": 63.4,
  "Norway": 98.6, "Oman": 7.7, "Pakistan": 41.2, "Palestine": 43.0, "Panama": 68.7, "Papua New Guinea": 24.3,
  "Paraguay": 100.0, "Peru": 60.7, "Philippines": 23.5, "Poland": 31.1, "Portugal": 85.2, "Puerto Rico": 6.8,
  "Qatar": 4.0, "Romania": 46.5, "Russia": 18.1, "Rwanda": 49.6, "S. Sudan": 7.6, "Saudi Arabia": 2.6,
  "Senegal": 25.2, "Serbia": 32.3, "Sierra Leone": 96.6, "Slovakia": 24.1, "Slovenia": 41.1, "Solomon Is.": 13.1,
  "Somalia": 39.6, "South Africa": 12.5, "South Korea": 10.5, "Spain": 57.3, "Sri Lanka": 51.7, "Sudan": 80.0,
  "Suriname": 53.2, "Sweden": 69.4, "Switzerland": 67.5, "Syria": 10.7, "Taiwan": 11.1, "Tajikistan": 94.6,
  "Tanzania": 36.9, "Thailand": 21.8, "Timor-Leste": 0.0, "Togo": 42.7, "Trinidad and Tobago": 0.4, "Tunisia": 6.3,
  "Turkey": 45.6, "Turkmenistan": 0.1, "Uganda": 97.2, "Ukraine": 18.2, "United Arab Emirates": 8.6, "United Kingdom": 50.7,
  "United States of America": 24.1, "Uruguay": 98.9, "Uzbekistan": 16.1, "Vanuatu": 22.7, "Venezuela": 91.1, "Vietnam": 43.6,
  "Yemen": 17.8, "Zambia": 87.6, "Zimbabwe": 58.8, "eSwatini": 96.8
}}
```

**Sources**

1. https://ember-energy.org/data/yearly-electricity-data/ — Ember yearly electricity data, global CSV last updated 1 Dec 2026 (downloaded from https://files.ember-energy.org/public-downloads/generation/outputs/release_generation_yearly_global.csv). Field "Share of generation (%)" for source "Renewables", year 2024. All values above come from here except five countries. Read 2026-12-23.
2. https://pxweb.irena.org/pxweb/en/IRENASTAT/IRENASTAT__Power%20Capacity%20and%20Generation/RE-SHARE_2026_H2_PX.px/ — IRENA, Renewable Energy Statistics 2026, "RE share of electricity generation (%)" by country, updated 28 Sep 2026 (pulled through the IRENASTAT PX-Web API). Second compilation for the script check, and the value for the five countries Ember lacks. Read 2026-12-23.
3. https://www.ssb.no/energi-og-industri/energi/statistikk/elektrisitet/artikler/rekordhoy-stromproduksjon-i-2024 — Statistics Norway: Norway made 157.2 TWh in 2024. Hydro gave about 89% and wind 9.3%, which confirms Ember's 98.6%. Read 2026-12-23.
4. https://www.destatis.de/DE/Presse/Pressemitteilungen/2025/03/PD25_091_43312.html — Destatis: 59.4% of electricity fed into Germany's grid in 2024 came from renewables. Ember has 58.3% and IRENA 56.3%, all in the same step. Read 2026-12-23.
5. https://www.delfino.cr/2025/02/generacion-electrica-renovable-cayo-en-2024-por-debajo-del-90-por-primera-vez-en-10-anos — reports ICE's figure: renewables met 86.8% of Costa Rica's demand in 2024. Used only to judge the Costa Rica gap (see Notes). Read 2026-12-23.

**Notes**

- Status: partly. 167 of the 177 world-atlas countries have a 2024 value in both Ember and IRENA. A script (`python3 -I`) put 138 of them in the same 20-point step, and 144 in the same step or within 5 points. Different definitions explain most gaps. IRENA counts off-grid power and pumped-storage output, and Ember does not. Both call 2024 preliminary for many small countries.
- Values are Ember's, rounded to one decimal and capped at 100 (Ember prints a few as 100.002). Ember was used throughout so the globe has one consistent method.
- Five countries have no Ember value for 2024, so the data uses IRENA's 2024 figure. Ember's latest year falls in the same step for three of them.
  - Central African Rep.: 97.5 (Ember 2023: 99.9)
  - Ukraine: 18.2 (Ember 2022: 16.4; Ember's series ends in 2022)
  - Vanuatu: 22.7 (Ember 2023: 23.9)
  - Falkland Is.: 24.8 (Ember 2023: 0.0, so this one is unconfirmed)
  - Timor-Leste: 0.0 (IRENA 0.04; Ember has no data)
- No data in either source, so these need a "no data" fill. Today `stepOf(undefined)` returns `NaN` and the shape gets no colour.
  - W. Sahara
  - Fr. S. Antarctic Lands
  - Antarctica
  - N. Cyprus
  - Somaliland
- Countries where the two sources differ by more than 10 points (Ember first, then IRENA). Treat these values as unconfirmed.
  - Sierra Leone 96.6 vs 51.1
  - Luxembourg 91.1 vs 50.1 (IRENA counts the Vianden pumped-storage plant)
  - Mali 20.1 vs 58.7
  - Somalia 39.6 vs 13.6
  - El Salvador 92.1 vs 69.0
  - Lebanon 43.3 vs 20.6
  - Guinea 75.6 vs 97.9
  - Burundi 76.9 vs 97.3
  - Congo 20.9 vs 40.7
  - Sudan 80.0 vs 61.0
  - Liberia 56.0 vs 73.7
  - Malawi 96.1 vs 79.0
  - Togo 42.7 vs 26.4
  - Benin 19.2 vs 3.5
  - Chad 19.6 vs 5.1
  - Senegal 25.2 vs 11.5
  - Haiti 36.5 vs 23.5
  - Eq. Guinea 27.1 vs 38.0
  - Cambodia 35.7 vs 46.5
  - Myanmar 50.4 vs 39.8
  - Costa Rica 99.9 vs 89.4
  - South Africa 12.5 vs 23.0
  - Belize 87.6 vs 77.3
  - Fiji 64.2 vs 54.1
- Costa Rica: Ember's 99.9% looks out of date. A drought pushed the 2024 renewable share down to 86.8% (ICE, source 5), and IRENA has 89.4%. Suggest using IRENA's 89.4 for Costa Rica. It stays in the 80-to-100 step either way.
- Countries per step in the data:
  - 0 to 20: 49
  - 20 to 40: 39
  - 40 to 60: 28
  - 60 to 80: 20
  - 80 to 100: 36
- Keys are the world-atlas (Natural Earth) names exactly as `globe-shared.ts` reads them, so short forms such as "Dem. Rep. Congo" and "Bosnia and Herz." are intended. Partly recognised areas that Ember covers, such as Kosovo, have values too.
- I could not use the Energy Institute Statistical Review: its consolidated dataset sits behind an email form, and the site refused automated downloads (HTTP 403). IRENA replaced it as the second compilation.
- Builder changes: replace the invented `values` with a lookup by `country.properties.name`. Rename the legend title from "Sample index" to something like "Renewables, % of power". Drop the "Sample data" line. Add `%` to the tooltip. Add a no-data fill and a "No data" key swatch. Rewrite the alt text.
- Third pass, 23 December 2026: the same script was run again on the same two files. 138 countries fall in the same step, and they keep Ember's share (Costa Rica IRENA's). The rest move to a `differ` list with both shares, drawn in a grey of their own with a "Sources differ" key, and the tooltip gives both figures:
  - 29 countries the sources put in different steps: Belize, Bosnia and Herz., Burundi, Cambodia, Congo, Dominican Rep., El Salvador, Fiji, Greenland, Guinea, India, Lebanon, Liberia, Lithuania, Luxembourg, Macedonia, Malawi, Malaysia, Mali, Myanmar, Peru, Portugal, Senegal, Sierra Leone, Somalia, South Africa, Sudan, Suriname and Togo.
  - 5 countries with an IRENA figure only: Central African Rep., Falkland Is., Timor-Leste, Ukraine and Vanuatu.
  - Several of the 29 sit within 2 points of a step's edge, such as India (Ember 20.2%, IRENA 19.1%). They are grey all the same, as the colour would not be confirmed.

---

### Dotted Globe (`dotted-globe`)

- **Identity:** slug `dotted-globe`; custom drawing (annotations on a hidden `scatter` chart, d3-geo orthographic globe); variant `dotted-globe` in `src/lib/builders/globe-points.ts`.
- **Confirmed:** yes
- **Topic:** The dots reproduce a real fact: land covers about 29% of Earth's surface, and 1,455 of the 5,000 evenly spread dots (29.1%) fall on land. The Fibonacci lattice gives every dot an equal share of the sphere, so counting dots measures area.
- **Suggested copy:**
  - Caption: Land covers 29% of Earth: 1,455 of 5,000 dots
  - Subtitle: `Source: NOAA, CIA World Factbook, Natural Earth`
  - Axes: none. Each dot stands for an equal patch of the globe, about 102,000 km². Colour shows the latitude band only.
  - Number format: prefix `none`, suffix ` km²` for areas and `%` for shares

**Data**

```json
{
  "totalPoints": 5000,
  "pointsOnLand": 1455,
  "shareOnLand": 29.1,
  "realLandShare": 29.05,
  "earthSurfaceKm2": 510072000,
  "landKm2": 148172000,
  "oceanKm2": 361900000,
  "km2PerDot": 102014
}
```

**Sources**

1. https://raw.githubusercontent.com/factbook/factbook.json/master/world/xx.json — CIA World Factbook, World entry (a mirror of the Factbook's public-domain data): total area 510.072 million km², water 361,899,999 km², and the note "70.9% of the world's surface is water, 29.1% is land". Read 2026-12-23.
2. https://www.cia.gov/the-world-factbook/countries/world/ — cia.gov now shows the 4 February 2026 notice that the World Factbook has been retired, which is why source 1 is a mirror. Read 2026-12-23.
3. https://www.ncei.noaa.gov/sites/default/files/2023-01/World%20Ocean%20Volumes.pdf — NOAA NCEI "World Ocean Volumes" (ETOPO1): total ocean area 361,900,000 km², error estimate 0.10%, computed on the WGS84 ellipsoid (a = 6,378.137 km, e = 0.08181919). Read 2026-12-23.
4. https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html — NASA Earth fact sheet: equatorial radius 6,378.137 km, polar radius 6,356.752 km. The surface of that ellipsoid works out at 510,065,605 km² (computed), which agrees with the Factbook's 510.072 million to 0.001%. Read 2026-12-23.
5. https://www.usgs.gov/special-topics/water-science-school/science/how-much-water-there-earth — USGS: "about 71 percent of the Earth's surface is water-covered", so about 29% is land. Read 2026-12-23.
6. https://github.com/topojson/world-atlas — world-atlas is "a convenient redistribution of Natural Earth's vector data, version 4.1.0"; countries-110m.json is derived from Natural Earth's Admin 0 countries at 1:110m, with a land layer merged from them. Read 2026-12-23.
7. https://www.naturalearthdata.com/downloads/110m-cultural-vectors/110m-admin-0-countries/ — Natural Earth's own page for the 1:110m Admin 0 countries dataset (current download is version 5.1.1). Read 2026-12-23.
8. https://raw.githubusercontent.com/factbook/factbook.json/master/europe/ic.json — CIA World Factbook, Iceland: total area 103,000 km². Read 2026-12-23.
9. https://visiticeland.com/article/iceland-in-numbers — Visit Iceland: Iceland covers 103,592 km² (written "103.592 km2"). Read 2026-12-23.

**Notes**

- The dot count comes from the land mask in `src/lib/builders/globe-land.ts`. A `python3 -I` script decoded it: 1,455 of 5,000 points are on land, or 29.1%.
- Land share used: 29.05%. NOAA's ocean area over the Factbook's total gives 70.95% ocean and 29.05% land. The Factbook rounds this to 29.1% and USGS to "about 71 percent" water. So the dots match the real share to within 0.05 points.
- `landKm2` is derived: 510,072,000 − 361,900,000 = 148,172,000 km². The Factbook still prints an older land figure of 148.94 million km², which no longer adds up with its updated water figure and would give 29.2%. The derived value matches the Factbook's own 29.1% note, so I used it.
- The Factbook's water figure (361,899,999 km²) appears to be NOAA's ETOPO1 number, so it is not an independent check of `oceanKm2`. USGS's "about 71 percent" of 510 million km² (about 362 million km²) is the independent check, at a coarser level.
- `km2PerDot` = 510,072,000 / 5,000 = 102,014 km². That is about the size of Iceland (103,000 km² in the Factbook, 103,592 km² from Visit Iceland). A possible table row or tooltip: "Each dot stands for about 102,000 km², roughly the size of Iceland."
- The project pins world-atlas ^2.0.2, which carries Natural Earth 4.1.0. Natural Earth's site now offers 5.1.1. The 1:110m shapes are simplified, so the 29.1% is a close match, not a measurement.
- Suggested builder change: add a table row "Real share of Earth's surface that is land: 29%" under the existing "On land" row, and mention it in the alt text. No data change is needed.

---

### Globe with Flight Arcs (`globe-with-flight-arcs`)

- **Identity:** slug `globe-with-flight-arcs`; custom drawing (annotations on a hidden `scatter` chart, d3-geo orthographic globe); variant `globe-with-flight-arcs` in `src/lib/builders/globe-points.ts`.
- **Confirmed:** yes (Solar Impulse and NPR settle legs 10 and 17)
- **Topic:** The first flight around the world on solar power alone: Solar Impulse 2's 17 legs from Abu Dhabi back to Abu Dhabi, March 2015 to July 2016. Arcs on a globe show a journey that circles the whole planet, and arc width can show how long each leg stayed aloft.
- **Suggested copy:**
  - Caption: Around the world on solar power alone
  - Subtitle: `Source: FAI, BBC, Gulf News, Solar Impulse, OurAirports`
  - Axes: none. Each arc is one leg, drawn as a great circle between airports. Arc width encodes flight time in hours, from 4.7 h to 117.9 h. Colour can mark the year (2015 or 2016). Tooltips and the table show distance flown.
  - Number format: prefix `none`, suffix ` h` for flight time and ` km` for distance

**Data**

```json
{"legs":[
  {"leg":1,"from":"Abu Dhabi","fromLon":54.46,"fromLat":24.43,"to":"Muscat","toLon":58.29,"toLat":23.6,"start":"2015-03-09","time":"13:01","hours":13.0,"km":772},
  {"leg":2,"from":"Muscat","fromLon":58.29,"fromLat":23.6,"to":"Ahmedabad","toLon":72.63,"toLat":23.08,"start":"2015-03-10","time":"15:20","hours":15.3,"km":1593},
  {"leg":3,"from":"Ahmedabad","fromLon":72.63,"fromLat":23.08,"to":"Varanasi","toLon":82.86,"toLat":25.45,"start":"2015-03-18","time":"13:15","hours":13.3,"km":1170},
  {"leg":4,"from":"Varanasi","fromLon":82.86,"fromLat":25.45,"to":"Mandalay","toLon":95.98,"toLat":21.7,"start":"2015-03-18","time":"13:29","hours":13.5,"km":1536},
  {"leg":5,"from":"Mandalay","fromLon":95.98,"fromLat":21.7,"to":"Chongqing","toLon":106.65,"toLat":29.71,"start":"2015-03-29","time":"20:29","hours":20.5,"km":1636},
  {"leg":6,"from":"Chongqing","fromLon":106.65,"fromLat":29.71,"to":"Nanjing","toLon":118.87,"toLat":31.74,"start":"2015-04-20","time":"17:22","hours":17.4,"km":1384},
  {"leg":7,"from":"Nanjing","fromLon":118.87,"fromLat":31.74,"to":"Nagoya","toLon":136.92,"toLat":35.26,"start":"2015-05-30","time":"44:09","hours":44.2,"km":2942},
  {"leg":8,"from":"Nagoya","fromLon":136.92,"fromLat":35.26,"to":"Kalaeloa","toLon":-158.07,"toLat":21.31,"start":"2015-06-28","time":"117:52","hours":117.9,"km":8924},
  {"leg":9,"from":"Kalaeloa","fromLon":-158.07,"fromLat":21.31,"to":"Mountain View","toLon":-122.05,"toLat":37.42,"start":"2016-04-21","time":"62:29","hours":62.5,"km":4523},
  {"leg":10,"from":"Mountain View","fromLon":-122.05,"fromLat":37.42,"to":"Phoenix","toLon":-112.38,"toLat":33.42,"start":"2016-05-02","time":"15:52","hours":15.9,"km":1199},
  {"leg":11,"from":"Phoenix","fromLon":-112.38,"fromLat":33.42,"to":"Tulsa","toLon":-95.89,"toLat":36.2,"start":"2016-05-12","time":"18:10","hours":18.2,"km":1570},
  {"leg":12,"from":"Tulsa","fromLon":-95.89,"fromLat":36.2,"to":"Dayton","toLon":-84.22,"toLat":39.9,"start":"2016-05-21","time":"16:34","hours":16.6,"km":1113},
  {"leg":13,"from":"Dayton","fromLon":-84.22,"fromLat":39.9,"to":"Lehigh Valley","toLon":-75.44,"toLat":40.65,"start":"2016-05-25","time":"16:49","hours":16.8,"km":1044},
  {"leg":14,"from":"Lehigh Valley","fromLon":-75.44,"fromLat":40.65,"to":"New York","toLon":-73.78,"toLat":40.64,"start":"2016-06-11","time":"4:41","hours":4.7,"km":265},
  {"leg":15,"from":"New York","fromLon":-73.78,"fromLat":40.64,"to":"Seville","toLon":-5.89,"toLat":37.42,"start":"2016-06-20","time":"71:08","hours":71.1,"km":6765},
  {"leg":16,"from":"Seville","fromLon":-5.89,"fromLat":37.42,"to":"Cairo","toLon":31.4,"toLat":30.11,"start":"2016-07-11","time":"48:50","hours":48.8,"km":3745},
  {"leg":17,"from":"Cairo","fromLon":31.4,"fromLat":30.11,"to":"Abu Dhabi","toLon":54.46,"toLat":24.43,"start":"2016-07-23","time":"48:37","hours":48.6,"km":2694}
]}
```

`start` is the take-off date in UTC. `time` is the published flight time (h:mm) and `hours` is the same rounded to 0.1 h. `km` is the distance flown, not the great-circle distance. Sums: 558 h 7 min in the air and 42,875 km.

**Sources**

1. https://www-2025.fai.org/news/done-solar-impulse-2-completes-first-round-world-solar-flight-and-writes-aviation-history — FAI (World Air Sports Federation), 26 July 2016: table of all 17 legs with flight time and distance, from 13 h 01 min and 772 km (leg 1) to 117 h 52 min and 8,924 km (leg 8). Read 2026-12-23.
2. https://www.thedailystar.net/node/1259650 — BBC Online leg table, republished by The Daily Star on 26 July 2016: take-off date, flight time and distance for all 17 legs. Read 2026-12-23.
3. https://gulfnews.com/uae/environment/timeline-of-solar-impulse-2-1.1868553 — Gulf News timeline: the date of every leg, plus flight times for legs 7 to 13, 15 and 16. Read 2026-12-23.
4. https://aroundtheworld.solarimpulse.com/adventure — Solar Impulse's round-the-world site: the 17 legs in order with their cities. Its file https://aroundtheworld.solarimpulse.com/files/flight_paths.json holds the flown track of each leg, whose end points sit on the airports used. Read 2026-12-23.
5. https://davidmegginson.github.io/ourairports-data/airports.csv — OurAirports open data: coordinates of the 17 airports by ICAO code. Each is within 2.3 km of the matching end point in source 4. Read 2026-12-23.
6. https://www-2025.fai.org/node/53023 — FAI: leg 6 took off from Chongqing "at 6:06 am local time on the same day (10:06 pm GMT on 20 April 2015)" and flew 17 h 22 min. Read 2026-12-23.
7. https://www.aopa.org/news-and-media/all-news/2016/april/25/solar-impulse-in-california — AOPA: leg 9 launched 21 April, lasted 62 hours 29 minutes and covered 2,810 miles (4,522 km). Read 2026-12-23.
8. https://www.aopa.org/news-and-media/all-news/2016/may/03/solar-impulse-lands-in-phoenix — AOPA: leg 10 lifted off at 12:03 UTC on 2 May from Moffett Federal Airfield. Read 2026-12-23.
9. https://www.cbsnews.com/news/solar-impulse-2-airplane-sun-lands-new-york-city/ — CBS News (AP): leg 14 was "a 4 hour 41 minute flight of about 165 miles" (266 km) from Lehigh Valley International Airport to JFK. Read 2026-12-23.
10. https://ibtimes.com/solar-impulse-2-successfully-completes-round-world-trip-sun-powered-plane-lands-abu-2394808 — IBTimes: leg 17 took off from Cairo at 7:28 pm EDT on Saturday 23 July (23:28 UTC) and lasted 48 hours 37 minutes. Read 2026-12-23.
11. https://www.swissinfo.ch/eng/sci-tech/record-breaker_swiss-solar-plane-ends-round-the-world-tour/41329902 — Swissinfo: the longest leg, Japan to Hawaii, was 8,924 km in four days, 21 hours and 52 minutes. Read 2026-12-23.
12. https://aroundtheworld.solarimpulse.com/leg-10-from-San_Francisco-to-Phoenix — Solar Impulse's page for leg 10: 1,199 km in 15 h 52 min. The page loads its figures from https://aroundtheworld.solarimpulse.com/events/view/101. Read 2026-12-23.
13. https://aroundtheworld.solarimpulse.com/leg-17-from-Cairo-to-Abu_Dhabi — Solar Impulse's page for leg 17: 2,694 km in 2 days 37 minutes. Its leg 12 page gives 1,113 km, the figure the FAI table also prints for leg 10. Read 2026-12-23.
14. https://www.kqed.org/science/674802/solar-airplane-lands-in-phoenix-after-flight-from-silicon-valley — NPR (Bill Chappell, 3 May 2016), as republished by KQED: "The 745-mile trip", 1,199 km. The NPR original, https://www.npr.org/sections/thetwo-way/2016/05/03/476569334/solar-airplane-lands-in-phoenix-after-flight-from-silicon-valley, refused automated reading. Read 2026-12-23.
15. https://www.wvtf.org/2016-07-26/sun-powered-airplane-completes-historic-trip-around-the-world — NPR (26 July 2016), as republished by WVTF: leg 17 covered "2,694 km (1,674 miles)" in 48 h 37 min. Read 2026-12-23.

**Notes**

- Every leg's date and flight time is confirmed by at least two sources. Every distance is too, except two legs:
  - Leg 10: BBC, Solar Impulse and NPR give 1,199 km, and the FAI 1,113 km. Solar Impulse gives 1,113 km for leg 12, so the FAI's leg 10 value is a copy error.
  - Leg 17: BBC, Solar Impulse and NPR give 2,694 km. The FAI gives 2,597 km and AFP 2,763 km.
  - The BBC and NPR most likely took their distances from Solar Impulse, so these distances have one origin, the team's flight records.
- Other conflicts, and the value used:
  - Leg 9 distance: 4,523 km from BBC and AOPA, against FAI's 4,086 km, which may be the planned distance.
  - Leg 9 time: BBC prints "2 days 17 hours 29 minutes" (65:29), a typo. Three other sources give 62:29.
  - Leg 13 time: 16:49 from FAI and Gulf News, against BBC's 16:47.
  - Leg 14 distance: 265 km from FAI and AP, against BBC's 230 km.
  - Leg 15 time: 71:08 from BBC and Gulf News, against FAI's 71:23.
  - Leg 17 time: 48:37 from FAI and IBTimes, against BBC's 48:47.
  - Leg 6 distance: FAI's leg notice gives 1,241 km, a different measure from the 1,384 km flown in the FAI and BBC tables. I used 1,384.
- Dates are UTC take-off dates, as in the BBC table and Solar Impulse's own UTC timing. Several legs left after midnight local time, so their local date is one day later. For example, leg 6 left Chongqing at 06:06 on 21 April local time, which was 22:06 UTC on 20 April. Leg 14 is the reverse: it left late on 10 June local time.
- Distance flown is often much longer than the great circle. Leg 1 flew 772 km for a 400 km hop, and leg 7 was diverted to Nagoya on the way to Hawaii.
- Airports, by ICAO code:
  - Abu Dhabi is Al Bateen Executive (OMAD), not the main international airport.
  - Mountain View is Moffett Federal Airfield (KNUQ) and Phoenix is Phoenix Goodyear (KGYR).
  - Hawaii is Kalaeloa (PHJR) and Nagoya is Nagoya Airfield, Komaki (RJNA).
  - The others are the cities' main international airports.
- Builder changes the data needs:
  - A chain, not a hub: `arcPath` reads `HUB` as its start, so it needs both ends as arguments. Draw one dot per city (16 cities, since Abu Dhabi is both start and end).
  - Arc width by hours, for example `1 + hours / 20` (4.7 h gives 1.2 px and 117.9 h gives 6.9 px), with legend keys from 10 h to 100 h. Drop the "Sample data" label.
  - Colour: 17 legs is more than the 11 palette colours, so colour by year instead (8 legs in 2015, 9 in 2016).
  - No single view shows the whole route. Start the globe over the North Pacific so the record leg from Nagoya to Kalaeloa is in front, and let dragging reveal the rest.
  - Tooltip, for example: "Leg 8, Nagoya to Kalaeloa: 117 h 52 min, 8,924 km".
  - Table: list the legs in order with their take-off date (UTC), and show flight time and distance flown. The current table computes great-circle km, which would understate every leg.

---

### Globe with Bubbles (`globe-with-bubbles`)

- **Identity:** slug `globe-with-bubbles`; custom drawing (annotations on a hidden `scatter` chart, d3-geo orthographic globe); variant `globe-with-bubbles` in `src/lib/builders/globe-points.ts`.
- **Confirmed:** yes (MASP, whose exact figure is in one survey only, is dropped)
- **Topic:** Visitors to 12 of the world's most-visited art museums in 2025, one bubble per museum at its city. A bubble's area reads naturally as a crowd size, and the globe shows how the great museums cluster in Europe while Asia catches up.
- **Suggested copy:**
  - Caption: The world's most-visited art museums in 2025
  - Subtitle: `Source: The Art Newspaper, museum and agency reports`
  - Axes: none. Circle area shows visitors in 2025 (thousands). Circle colour shows the region.
  - Number format: prefix none, suffix `K`

**Data**

```json
[
  {"name":"Louvre, Paris","lon":2.34,"lat":48.86,"region":"Europe","value":9046},
  {"name":"Shanghai Museum, Shanghai","lon":121.47,"lat":31.23,"region":"Asia","value":7028},
  {"name":"Vatican Museums, Vatican City","lon":12.45,"lat":41.91,"region":"Europe","value":6934},
  {"name":"National Museum of Korea, Seoul","lon":126.98,"lat":37.52,"region":"Asia","value":6507},
  {"name":"British Museum, London","lon":-0.13,"lat":51.52,"region":"Europe","value":6440},
  {"name":"The Met, New York","lon":-73.96,"lat":40.78,"region":"Americas","value":5984},
  {"name":"National Museum of Anthropology, Mexico City","lon":-99.19,"lat":19.43,"region":"Americas","value":5049},
  {"name":"Prado, Madrid","lon":-3.69,"lat":40.41,"region":"Europe","value":3513},
  {"name":"National Palace Museum, Taipei","lon":121.55,"lat":25.10,"region":"Asia","value":2427},
  {"name":"National Museum of Scotland, Edinburgh","lon":-3.19,"lat":55.95,"region":"Europe","value":2318},
  {"name":"Rijksmuseum, Amsterdam","lon":4.89,"lat":52.36,"region":"Europe","value":2300},
  {"name":"Louvre Abu Dhabi","lon":54.40,"lat":24.53,"region":"Asia","value":1424}
]
```

Regions: `["Europe","Asia","Americas"]` (three, not four).

**Sources**

1. https://www.theartnewspaper.com/2026/03/31/exclusive-the-worlds-100-most-visited-museums-in-2025-new-museums-a-big-hit-with-visitors — The Art Newspaper's 2025 survey: Louvre "more than 9 million", Vatican 6.9m, National Museum of Korea 6.5m, British Museum 6.4m, Met almost 6m in the main building, Mexico's anthropology museum 5.1m, Shanghai Museum East 4.6m and People's Square 2.4m, Prado just over 3.5m, Rijksmuseum 2.3m, MASP 1.2m. Says the Grand Egyptian Museum had no reliable 2025 figure. Read 2026-12-23.
2. https://en.wikipedia.org/wiki/List_of_most-visited_art_museums — the survey's exact figures, citing source 1: Louvre 9,046,000; Vatican 6,933,822; Korea 6,507,483; British Museum 6,440,120; Met 5,984,091; anthropology museum 5,048,893; Shanghai East 4,593,216; Shanghai People's Square 2,434,492; Prado 3,513,402; National Palace Museum 2,426,842; National Museum of Scotland 2,318,305; Rijksmuseum 2,300,000; Louvre Abu Dhabi 1,423,588. Read 2026-12-23.
3. https://www.travelextra.ie/tea-index-2026/ — the Themed Entertainment Association's separate 2025 museum index: Louvre 9,046,000; Vatican Museums 6,934,000; National Museum of Korea 6,507,000; British Museum 6,440,000; The Met 5,984,000. Read 2026-12-23.
4. https://www.prensa.com/status-k/el-louvre-tuvo-9-millones-de-visitas-en-2025-e-inicia-2026-con-apertura-parcial-por-paros/ — EFE report, from the Louvre: 9 million visitors in 2025. Read 2026-12-23.
5. https://uk.icom.museum/alva-announces-visitor-numbers-in-2025-to-the-uks-most-popular-attractions-saw-a-rise-of-2-natural-history-museum-is-the-most-visited-attraction-in-the-uk/ — ALVA 2025 figures: British Museum 6,440,120. Read 2026-12-23.
6. https://www.glasgowlife.org.uk/news/alva-announces-2-rise-in-visitor-numbers-to-uks-most-popular-attractions-in-2025 — ALVA 2025 figures: National Museum of Scotland 2,318,305. Read 2026-12-23.
7. https://view.asiae.co.kr/en/article/2026010215525267570 — the National Museum of Korea's own count, 2 January 2026: 6,507,483 visitors in 2025. Read 2026-12-23.
8. https://news.qq.com/rain/a/20260520A02QKL00 — Shanghai's 2025 museum report: Shanghai Museum 7.0277 million visits (both sites). Read 2026-12-23.
9. https://www.inah.gob.mx/images/boletines/2026/6/Boletin%206.pdf — INAH bulletin 6, 6 January 2026: the anthropology museum had 5,048,893 visitors in 2025. Read 2026-12-23.
10. https://www.lamoncloa.gob.es/lang/en/gobierno/news/paginas/2026/20260102-museum-visitors.aspx — Spain's Ministry of Culture, 2 January 2026: Prado 3,513,402. Read 2026-12-23.
11. https://udn.com/news/story/7266/9224681 — the National Palace Museum director, 24 December 2025: about 2.4 million visits to the northern (Taipei) site. Read 2026-12-23.
12. https://www.rijksmuseum.nl/en/press/press-releases/the-rijksmuseum-in-2025 — Rijksmuseum, 22 December 2025: over 2.3 million visitors. Read 2026-12-23.
13. https://www.mediaoffice.abudhabi/en/tourism/abu-dhabis-culture-and-tourism-sectors-delivered-strong-growth-in-2025-with-26m-visitors/ — Abu Dhabi Department of Culture and Tourism, 6 April 2026: Louvre Abu Dhabi 1.4 million visitors in 2025. Read 2026-12-23.
14. https://www.uai.com.br/?p=128790 — MASP 1,195,935 visitors in 2025, citing source 1. Read 2026-12-23.
15. https://www.cnnbrasil.com.br/lifestyle/com-monet-masp-alcanca-publico-recorde-de-1-milhao-em-2025/ — MASP passed one million visitors in 2025, a record (23 December 2025). Read 2026-12-23.

**Notes**

- Values are visitors in thousands, rounded from source 2.
- Shanghai Museum is the sum of its two sites in source 2: 4,593,216 plus 2,434,492 makes 7,027,708. That matches Shanghai's own 7.0277 million (source 8). The survey lists the two sites apart, so this bubble ranks higher here than either site does in the survey.
- The Met's figure covers the Fifth Avenue building only. The Met's own reports use a July-to-June year, so they can't confirm a calendar-year count. The TEA index (source 3) carries the same figure, but TEA may take it from the same museum return.
- Vatican: I found no count published by the Vatican Museums themselves. The second source is the TEA index (source 3).
- Four museums were confirmed only to the nearest 0.1 million. Each matches the survey's exact figure:
  - Louvre: 9 million (source 4).
  - National Palace Museum: about 2.4 million, said a week before year end (source 11).
  - Rijksmuseum: over 2.3 million (source 12).
  - Louvre Abu Dhabi: 1.4 million (source 13).
- MASP is dropped. The museum itself only said it passed one million before the year ended, and every outlet with the exact 1,195,935 quotes the survey. Its own annual report for 2025 is not out yet. The Americas keep two bubbles. Sources 14 and 15 stay listed for the record.
- No African museum qualifies. The Grand Egyptian Museum opened on 4 November 2025 and the survey had no reliable 2025 figure for it. So the region list drops Africa and has three regions. Oceania was left out because the NGV and the Art Gallery of NSW report by financial year.
- Left out for lack of a second source or a clean match:
  - Musée d'Orsay (no second source found).
  - Tokyo National Museum (only reprints of the survey).
  - National Gallery Singapore (its own reports use a different year).
  - Wawel Castle (its own 3.4 million includes two branch sites).
- The National Gallery in London is confirmed at 4,147,544 by its own press release. It was left out because it shares London with the British Museum.
- Kept positive: several US federal museums fell sharply in 2025, so none are used.
- Builder changes:
  - `radiusOf` is `Math.sqrt(value) * 0.9`, which gives the Louvre an 86 px radius on a 200 px globe. Use about `Math.sqrt(value) * 0.28` (Louvre 27 px, MASP 10 px).
  - Set `SIZE_KEY` to `[1000, 3000, 6000]`.
  - Change the tooltip from "K visitors" to "thousand visitors", or show millions with one decimal.
  - Raise Shuffle's cap in `vary(visitors, 10, 900)` to about 10,000.
- Western Europe is crowded: four bubbles sit within 10° of each other, so their circles overlap. The builder draws the largest first, which keeps the small ones visible.

---

### Globe with 3D Columns (`globe-with-3d-columns`)

- **Identity:** slug `globe-with-3d-columns`; custom drawing (annotations on a hidden `scatter` chart, d3-geo orthographic globe); variant `globe-with-3d-columns` in `src/lib/builders/globe-points.ts`.
- **Confirmed:** yes
- **Topic:** The tallest completed building in 13 cities in the globe's opening view, centred near the Mediterranean, in metres to the architectural top. Columns standing up from the globe read like the towers themselves, so height on the chart is height in the world.
- **Suggested copy:**
  - Caption: The tallest building in 13 cities, in metres
  - Subtitle: `Source: CTBUH Skyscraper Center, Skyscraper Museum`
  - Axes: none. Column height and colour step show the building's height in metres.
  - Number format: prefix none, suffix ` m`

**Data**

```json
[
  {"name":"Dubai","building":"Burj Khalifa","lon":55.27,"lat":25.20,"value":828},
  {"name":"Mecca","building":"Makkah Royal Clock Tower","lon":39.83,"lat":21.42,"value":601},
  {"name":"St Petersburg","building":"Lakhta Center","lon":30.18,"lat":59.99,"value":462},
  {"name":"Kuwait City","building":"Al Hamra Tower","lon":47.99,"lat":29.38,"value":413},
  {"name":"New Administrative Capital, Egypt","building":"Iconic Tower","lon":31.73,"lat":30.02,"value":394},
  {"name":"Riyadh","building":null,"lon":46.64,"lat":24.76,"value":385},
  {"name":"Moscow","building":"Federation Tower","lon":37.54,"lat":55.75,"value":374},
  {"name":"Istanbul","building":"Central Bank of the Republic of Türkiye tower","lon":29.11,"lat":40.99,"value":354},
  {"name":"Warsaw","building":null,"lon":21.00,"lat":52.23,"value":310},
  {"name":"London","building":"The Shard","lon":-0.09,"lat":51.50,"value":306},
  {"name":"Madrid","building":"Torre de Cristal","lon":-3.69,"lat":40.48,"value":249},
  {"name":"Nairobi","building":null,"lon":36.81,"lat":-1.30,"value":200},
  {"name":"Lagos","building":null,"lon":3.39,"lat":6.45,"value":160}
]
```

**Sources**

1. https://www.skyscrapercenter.com/building/burj-khalifa/3 — CTBUH: Burj Khalifa, 828 m architectural, completed 2010. Read 2026-12-23.
2. https://www.guinnessworldrecords.com/records/hall-of-fame/burj-khalifa-tallest-building-in-the-world — Guinness World Records: 828 m. Read 2026-12-23.
3. https://www.skyscrapercenter.com/building/makkah-royal-clock-tower/84 — CTBUH: 601 m, completed 2012. Read 2026-12-23.
4. https://skyscraper.org/supertall/building/makkah-royal-clock-tower/ — The Skyscraper Museum (New York): 601 m, 2012. Read 2026-12-23.
5. https://www.skyscrapercenter.com/building/lakhta-center/12575 — CTBUH: Lakhta Center, 462 m, completed 2019. Read 2026-12-23.
6. https://skyscraper.org/supertall/building/lakhta-center/ — The Skyscraper Museum: 462 m. Read 2026-12-23.
7. https://www.skyscrapercenter.com/building/al-hamra-tower/208 — CTBUH: Al Hamra Tower, 412.6 m, completed 2011. Read 2026-12-23.
8. https://skyscraper.org/supertall/?p=4999 — The Skyscraper Museum: Al Hamra Tower, 412.6 m. Read 2026-12-23.
9. https://www.skyscrapercenter.com/building/iconic-tower/34420 — CTBUH: Iconic Tower, 393.8 m, completed 2024. Read 2026-12-23.
10. https://www.constructionkenya.com/?p=10132 — Construction Kenya, updated 20 January 2026: 393.8 m (394 m in the text), completed 2024. Read 2026-12-23.
11. https://www.skyscrapercenter.com/building/pif-tower/8774 — CTBUH: PIF Tower, Riyadh, 385 m, completed 2021. Read 2026-12-23.
12. https://skyscraper.org/supertall/building/pif-tower/ — The Skyscraper Museum: 385 m. Read 2026-12-23.
13. https://www.skyscrapercenter.com/building/federation-tower/118 — CTBUH: Federation Tower (East), 373.7 m, completed 2016. Read 2026-12-23.
14. https://www.thorntontomasetti.com/project/federation-tower-complex — Thornton Tomasetti (structural engineers): "Rising 373 meters". Read 2026-12-23.
15. https://www.skyscrapercenter.com/building/central-bank-of-the-republic-of-turkiye/41146 — CTBUH: 353.9 m, completed 2024. Read 2026-12-23.
16. https://www.dha.com.tr/foto-galeri/atasehirdeki-353-metrelik-merkez-bankasi-binasinda-40-dagcinin-zorlu-mesaisi-2309008 — DHA news agency, 8 September 2023: 353.90 m. Read 2026-12-23.
17. https://www.skyscrapercenter.com/building/varso-tower/22631 — CTBUH: Varso Tower, Warsaw, 310 m, completed 2022. Read 2026-12-23.
18. https://newatlas.com/architecture/varso-tower-foster-partners — New Atlas, 31 October 2022: 310 m. Read 2026-12-23.
19. https://www.skyscrapercenter.com/building/the-shard/451 — CTBUH: The Shard, 306 m architectural, completed 2013. Read 2026-12-23.
20. https://www.the-shard.com/about/ — The Shard's own site: 309.6 m to the very top. Read 2026-12-23.
21. https://www.skyscrapercenter.com/building/torre-de-cristal/893 — CTBUH: Torre de Cristal, 249 m, completed 2008. Read 2026-12-23.
22. https://arquitecturaviva.com/obras/torre-de-cristal-madrid — Arquitectura Viva: 249 m. Read 2026-12-23.
23. https://www.skyscrapercenter.com/building/britam-tower/16432 — CTBUH: Nairobi's tallest, 200.1 m, completed 2017. Read 2026-12-23.
24. https://www.constructionkenya.com/?p=2807 — Construction Kenya: 200.1 m, Kenya's tallest. Read 2026-12-23.
25. https://www.skyscrapercenter.com/building/necom-house/8935 — CTBUH: NECOM House, Lagos, 160.3 m, completed 1979. Read 2026-12-23.
26. https://www.pulse.ng/story/heres-the-tallest-building-in-nigeria-2024102812130836692 — Pulse Nigeria, 28 October 2024: 160 m. Read 2026-12-23.
27. https://www.skyscrapercenter.com/city/moscow — CTBUH city list. Moscow's "One" (379 m) is under construction, so Federation Tower is the tallest completed. Read 2026-12-23.

**Notes**

- Heights are CTBUH architectural heights, rounded to whole metres. Antennas are not counted; spires are.
- Small differences, all explained by rounding or how the top is measured:
  - The Skyscraper Museum gives Burj Khalifa 829.8 m to the tip. CTBUH and Guinness give 828 m.
  - The Shard's own site gives 309.6 m to the very top. CTBUH gives 306 m. I used 306 m to stay consistent with the other towers.
  - Thornton Tomasetti rounds Federation Tower down to 373 m. CTBUH gives 373.7 m.
  - Early reports gave the Iconic Tower 385 m. The finished tower is 393.8 m.
- Brand names left out on purpose (label by city only):
  - Riyadh: PIF Tower, named after the Public Investment Fund.
  - Warsaw: Varso Tower, the developer's brand.
  - Nairobi: Britam Tower, an insurer's brand.
  - Lagos: NECOM House, named after the former telecoms operator.
- Names kept are not company brands. Al Hamra Tower shares its name with its developer but is named after a cinema that once stood on the site; drop it if that feels too close. Lakhta Center is named after its district.
- The Iconic Tower stands in Egypt's New Administrative Capital, about 45 km east of Cairo. CTBUH files it under Cairo.
- Johannesburg was left out. CTBUH gives The Leonardo 227.9 m, while the press and developer say 234 m, and I couldn't confirm either twice.
- Paris and Frankfurt were left out. Paris's tallest stands outside the city limits at La Défense, and Frankfurt's is named after a bank.
- All 13 cities face the viewer at the opening view (15°E, 32°N). The farthest from the centre is Nairobi, about 40° away.
- Builder changes:
  - The column top is `lift(base, 1 + value / 1000)`. With 828 m the tallest column rises 83% of the radius, so a gentler scale such as `1 + value / 1500` may look better.
  - The colour step is `Math.min(4, Math.floor(value / 100))`, so ten of the 13 cities land on steps 3 and 4. Use `Math.min(4, Math.floor(value / 170))` to spread the steps.
  - Change the tooltip from "K orders" to metres, and add the building name when it is not null.
  - Raise Shuffle's cap in `vary(orders, 10, 490)` to about 900.

---

### Day and Night Globe (`day-and-night-globe`)

- **Identity:** slug `day-and-night-globe`; custom drawing (annotations on a hidden `scatter` chart, d3-geo orthographic globe); variant `day-and-night-globe` in `src/lib/builders/globe-sun.ts`.
- **Confirmed:** yes
- **Topic:** Real daylight on Earth, worked out from NOAA's solar position formulas, with twilight layers at the official depths below the horizon. For thumbnails and tests, freeze it at the December solstice of 2026, when the sun is overhead at 23.4° S. A globe shows how the night cap tilts with the seasons.
- **Suggested copy:**
  - Caption: December solstice 2026: the sun is overhead at 23.4° S
  - Subtitle: `Source: NOAA, USNO, timeanddate.com`
  - Axes: none. The dark layers show how far the sun is below the horizon. The sun marker shows where it is overhead.
  - Number format: prefix `none`, suffix `°` for angles

**Data**

```json
{
  "formula": "NOAA General Solar Position Calculations",
  "twilightDepthsDeg": [0, 6, 12, 18],
  "nightCircleRadiiDeg": [90, 84, 78, 72],
  "juneSolstice2026Utc": "2026-06-21T08:24Z",
  "decemberSolstice2026Utc": "2026-12-21T20:50Z",
  "subsolarPointAtDecemberSolstice": { "lat": -23.42, "lon": -133.00 }
}
```

**Sources**

1. https://gml.noaa.gov/grad/solcalc/solareqns.PDF — NOAA Global Monitoring Division, "General Solar Position Calculations": the fractional year γ = 2π/365 × (day_of_year − 1 + (hour − 12)/24), with 366 in leap years. It also gives the declination and equation-of-time series with exactly the coefficients in `sunAt`, the time offset and hour angle (tst/4 − 180), and the 90.833° zenith for sunrise and sunset. Read 2026-12-23.
2. https://www.mail-archive.com/sundial@uni-koeln.de/msg01050.html — transcription of J. W. Spencer, "Fourier series representation of the position of the sun", Search 2(5), 172, 1971 (CSIRO). It gives the same declination coefficients (0.006918 − 0.399912 cos T + 0.070257 sin T …) and the same equation-of-time coefficients. Maximum errors are 0.0006 rad for declination and 0.0025 rad (about 35 s) for the equation of time. Read 2026-12-23.
3. https://pvlib-python.readthedocs.io/en/stable/reference/generated/pvlib.solarposition.declination_spencer71.html — pvlib names the series "Solar declination from Duffie & Beckman and attributed to Spencer (1971) and Iqbal (1983)", citing Search 2(5), p. 172. Read 2026-12-23.
4. https://aa.usno.navy.mil/faq/RST_defs — US Naval Observatory: sunrise and sunset happen when the sun's centre is 50′ below the horizon (16′ for the sun's radius plus 34′ of refraction). Civil, nautical and astronomical twilight end at 6°, 12° and 18° below the horizon. Read 2026-12-23.
5. https://www.timeanddate.com/astronomy/different-types-twilight.html — timeanddate.com: the same 6°, 12° and 18° limits for civil, nautical and astronomical twilight, measured at the sun's centre. Read 2026-12-23.
6. https://aa.usno.navy.mil/api/seasons?year=2026 — USNO: June solstice 21 June 2026 08:24 UTC, December solstice 21 December 2026 20:50 UTC. Read 2026-12-23.
7. https://www.timeanddate.com/calendar/seasons.html?year=2026&n=1440 — timeanddate.com (UTC): June solstice 21 June, 8:24 am; December solstice 21 December, 8:50 pm. Read 2026-12-23.

**Notes**

- Checked and kept: the code's `angle` = 2π/365 × (days since 1 January 00:00 UTC − 0.5). Days since 1 January equal (day_of_year − 1) + hour/24, so subtracting 0.5 gives NOAA's (day_of_year − 1 + (hour − 12)/24). A script gave the same γ both ways (6.100165 rad at the December solstice).
- Checked and kept: the longitude `−15 × (hours − 12 + minutes/60)` is NOAA's hour angle set to zero, where the time offset uses longitude and timezone 0. The coefficients match NOAA digit for digit.
- Checked and kept: `DEPTHS` = [90, 84, 78, 72] around the antisolar point. Each step of 6° marks the sun another 6° below the horizon, so the layers start at sunset and at each official twilight limit. The tooltip split ("Twilight" above 72°, "Night" inside 72°) is also right.
- Subsolar point at the December solstice (computed with the code's own formula for 2026-12-21 20:50 UTC): 23.42° S, 133.00° W, over the South Pacific. The equation of time is +2.0 min. Spencer's series gives −23.42° where the true value is about −23.44°. That gap is about 1′, inside Spencer's stated maximum error of about 2′.
- At the June solstice instant the same formula gives 23.45° N, 54.32° E, over the Arabian Peninsula.
- Refraction is ignored. The 90° circle is the geometric sunset of the sun's centre. Real sunset, by USNO's rule, comes when the centre is 0.833° lower. That moves the true day-night line about 93 km into the drawn night side. On 21 June 2026 it lengthens the day by these amounts (computed with the sunrise equation and checked against USNO and timeanddate day lengths):
  - Singapore: about 8 minutes
  - London: about 14 minutes
  - Reykjavik: about 41 minutes
- On the 200 px globe, 0.833° is at most about 3 px, so it is fine to ignore. The twilight layers use the sun's centre with no refraction, which is the official definition, so they are exact.
- Small leap-year gap: NOAA uses 366 in leap years and the code always uses 365. 2026 is not a leap year, so the proposed dates are not affected. In 2028, dates after 29 February would be about a day off, which shifts the declination by up to about 0.4° near the equinoxes. A one-line fix would use 366 when the year is a leap year.
- Spencer's paper prints the equation-of-time constant as 0.000075. The Sundial List copy notes that Spencer corrected it to 0.0000075. NOAA and the code use 0.000075. The difference is under 1 second of time, so it is not worth changing.
- For static thumbnails and tests, set `clock.now = () => new Date("2026-12-21T20:50:00Z")`. The time label will read "Daylight at 2026-12-21 20:50 UTC". With the sun 23.4° south of the equator, the drawn night circle never reaches places south of 66.6° S and covers everything north of 66.6° N (computed from the code's declination). The default view centres on 20° N, so the dark Arctic cap will be in view. Turning the view to the south (for example rotate `[-(sun[0] + 45), 20]`) would show the sunlit Antarctic instead.

---

### Day and Night Map (`day-and-night-map`)

- **Identity:** slug `day-and-night-map`; custom drawing (annotations on a hidden `scatter` chart, d3-geo flat projection); variant `day-and-night-map` in `src/lib/builders/globe-sun.ts`.
- **Confirmed:** yes
- **Topic:** Real daylight from NOAA's solar formulas, frozen for thumbnails at the June solstice of 2026, when the sun never sets north of the Arctic Circle. On a flat map the night becomes a wave, and at the solstice its crest stops short of the Arctic.
- **Suggested copy:**
  - Caption: June solstice 2026: midnight sun across the Arctic
  - Subtitle: `Source: NOAA, USNO, timeanddate.com`
  - Axes: none. The dark layers show how far the sun is below the horizon, in steps of 6°. The sun marker shows where it is overhead.
  - Number format: prefix `none`, suffix `°` for angles

**Data**

```json
{
  "formula": "NOAA General Solar Position Calculations",
  "twilightDepthsDeg": [0, 6, 12, 18],
  "thumbnailUtc": "2026-06-21T08:24Z",
  "subsolarPointAtJuneSolstice": { "lat": 23.45, "lon": 54.32 },
  "midnightSunNorthOfLatDrawn": 66.55,
  "midnightSunNorthOfLatWithRefraction": 65.7,
  "checks": [
    { "place": "Tromsø", "lat": 69.65, "sun": "Up all day" },
    { "place": "Reykjavik", "lat": 64.15, "dayLength": "21 h 8 min" }
  ]
}
```

**Sources**

1. https://gml.noaa.gov/grad/solcalc/solareqns.PDF — NOAA Global Monitoring Division, "General Solar Position Calculations": the fractional year, declination and equation-of-time series that `sunAt` uses, coefficient for coefficient, plus the 90.833° zenith used for sunrise and sunset. Read 2026-12-23.
2. https://www.mail-archive.com/sundial@uni-koeln.de/msg01050.html — transcription of Spencer (1971), Search 2(5), 172: the same declination and equation-of-time coefficients, with stated maximum errors. Read 2026-12-23.
3. https://aa.usno.navy.mil/faq/RST_defs — US Naval Observatory: sunrise and sunset at 50′ below the horizon. Twilight limits at 6°, 12° and 18°. Read 2026-12-23.
4. https://www.timeanddate.com/astronomy/different-types-twilight.html — timeanddate.com: civil, nautical and astronomical twilight at 6°, 12° and 18° below the horizon. Read 2026-12-23.
5. https://aa.usno.navy.mil/api/seasons?year=2026 — USNO: June solstice 21 June 2026, 08:24 UTC. Read 2026-12-23.
6. https://www.timeanddate.com/calendar/seasons.html?year=2026&n=1440 — timeanddate.com: June solstice 21 June 2026, 8:24 am UTC. Read 2026-12-23.
7. https://aa.usno.navy.mil/api/rstt/oneday?date=2026-06-21&coords=69.6492,18.9553&tz=1 — USNO for Tromsø on 21 June 2026: "Object continuously above the Horizon". Read 2026-12-23.
8. https://www.timeanddate.com/sun/norway/tromso?month=6&year=2026 — timeanddate.com for Tromsø on 21 June 2026: "Up, doesn't set". Read 2026-12-23.
9. https://aa.usno.navy.mil/api/rstt/oneday?date=2026-06-21&coords=64.1466,-21.9426&tz=0 — USNO for Reykjavik on 21 June 2026: sunrise 02:55 UTC, sunset 00:04 UTC the next night (about 21 h 9 min), and the sun "continuously above the Twilight Limit". Read 2026-12-23.
10. https://www.timeanddate.com/sun/iceland/reykjavik?month=6&year=2026 — timeanddate.com for Reykjavik on 21 June 2026: day length 21:08:28. Read 2026-12-23.

**Notes**

- The same astronomy checks as the globe apply here. The code's fractional year equals NOAA's γ. The coefficients match NOAA. The night radii match sunset and the official twilight limits. Refraction (0.833°, about 93 km) is ignored for the day-night line. On this map that is under 2 px, at 2 px per degree.
- Subsolar point at 2026-06-21 08:24 UTC (computed with the code's formula): 23.45° N, 54.32° E, over the Arabian Peninsula. The true declination at the solstice is about 23.44°, so the formula is within 1′.
- On the drawing, the night circle stops at 90° − 23.45° = 66.55° N, so everything north of that is in daylight. With refraction, the real midnight sun reaches down to about 65.7° N (computed). Tromsø (69.65° N) shows it in both almanacs.
- Reykjavik (64.15° N) is just south of the Arctic Circle. The sun sets for about 3 hours, but USNO says it stays within the civil twilight limit all night. So on that day the map never puts Reykjavik under more than the lightest layer. At the thumbnail moment it is in full daylight.
- With the code's 18° limit, the darkest layer cannot reach anywhere north of 90° − 23.45° − 18° = 48.55° N at the solstice (computed). So London and every city north of it gets no full astronomical night in the thumbnail. timeanddate.com's London table for 21 June 2026 is consistent with this, but I read it from a table, so treat it as a check, not a second source.
- Thumbnail moment: set `clock.now = () => new Date("2026-06-21T08:24:00Z")`. The time label will read "Daylight at 2026-06-21 08:24 UTC". At that time it is afternoon in East Asia and night over the Americas.
- The globe's section proposes the December solstice, so the two thumbnails show opposite seasons.

---

### Pixel Map (`pixel-map`)

- **Identity:** slug `pixel-map`; custom drawing (annotations on a hidden `scatter` chart, a grid of land squares); variant `pixel-map` in `src/lib/builders/globe-flat.ts`.
- **Confirmed:** yes
- **Topic:** Hours of daylight on 21 June 2026, the June solstice, in four bands from under 12 hours to the midnight sun. Daylight depends only on latitude, so the land squares fall into clean bands that a pixel grid shows well.
- **Suggested copy:**
  - Caption: Hours of daylight on 21 June 2026, the June solstice
  - Subtitle: `Source: NOAA, USNO, timeanddate.com`
  - Axes: none. Colour shows the daylight band of each land square, from under 12 h to 18 h or more.
  - Number format: prefix `none`, suffix ` h`

**Data**

```json
{
  "date": "2026-06-21",
  "declinationDeg": 23.44,
  "sunriseAltitudeDeg": -0.833,
  "bands": [
    { "name": "Under 12 h", "fromLat": -90, "toLat": -2.1, "cells": 433 },
    { "name": "12 to 14 h", "fromLat": -2.1, "toLat": 29.0, "cells": 478 },
    { "name": "14 to 18 h", "fromLat": 29.0, "toLat": 57.4, "cells": 757 },
    { "name": "18 h or more", "fromLat": 57.4, "toLat": 90, "cells": 637 }
  ],
  "midnightSunFromLat": 65.7,
  "midnightSunCells": 347,
  "cities": [
    { "name": "Cape Town", "lat": -33.9, "dayLength": "9 h 54 min", "band": "Under 12 h" },
    { "name": "Singapore", "lat": 1.3, "dayLength": "12 h 12 min", "band": "12 to 14 h" },
    { "name": "London", "lat": 51.5, "dayLength": "16 h 38 min", "band": "14 to 18 h" },
    { "name": "Reykjavik", "lat": 64.1, "dayLength": "21 h 8 min", "band": "18 h or more" },
    { "name": "Tromsø", "lat": 69.6, "dayLength": "24 h", "band": "18 h or more" }
  ]
}
```

**Sources**

1. https://gml.noaa.gov/grad/solcalc/solareqns.PDF — NOAA "General Solar Position Calculations": sunrise hour angle ha = arccos(cos 90.833° / (cos lat × cos decl) − tan lat × tan decl), where 90.833° corrects for refraction and the size of the sun's disc. Read 2026-12-23.
2. https://bristol.ac.uk/media-library/sites/engineering/engineering-mathematics/documents/modelling/student/daylength.pdf — University of Bristol and MEI modelling exercise, "The length of days" (Alan Champneys): the sunrise equation cos ω = −tan φ × tan δ, and the Arctic Circle at 66.55° as the latitude where the midsummer sun stops setting. Read 2026-12-23.
3. https://aa.usno.navy.mil/api/seasons?year=2026 — USNO: June solstice 21 June 2026, 08:24 UTC. Read 2026-12-23.
4. https://www.timeanddate.com/calendar/seasons.html?year=2026&n=1440 — timeanddate.com: June solstice 21 June 2026, 8:24 am UTC. Read 2026-12-23.
5. https://www.timeanddate.com/sun/south-africa/cape-town?month=6&year=2026 — Cape Town, 21 June 2026: sunrise 07:51, sunset 17:44, length 9:53:31. Read 2026-12-23.
6. https://aa.usno.navy.mil/api/rstt/oneday?date=2026-06-21&coords=-33.9249,18.4241&tz=2 — USNO, Cape Town: sunrise 07:51, sunset 17:45. Read 2026-12-23.
7. https://www.timeanddate.com/sun/singapore/singapore?month=6&year=2026 — Singapore, 21 June 2026: sunrise 07:00, sunset 19:12, length 12:11:46. Read 2026-12-23.
8. https://aa.usno.navy.mil/api/rstt/oneday?date=2026-06-21&coords=1.2897,103.8501&tz=8 — USNO, Singapore: sunrise 07:00, sunset 19:12. Read 2026-12-23.
9. https://www.timeanddate.com/sun/uk/london?month=6&year=2026 — London, 21 June 2026: sunrise 04:43, sunset 21:21, length 16:38:22. Read 2026-12-23.
10. https://aa.usno.navy.mil/api/rstt/oneday?date=2026-06-21&coords=51.5074,-0.1278&tz=1&dst=false — USNO, London (UTC+1): sunrise 04:43, sunset 21:22. Read 2026-12-23.
11. https://www.timeanddate.com/sun/iceland/reykjavik?month=6&year=2026 — Reykjavik, 21 June 2026: sunrise 02:55, sunset 00:03, length 21:08:28. Read 2026-12-23.
12. https://aa.usno.navy.mil/api/rstt/oneday?date=2026-06-21&coords=64.1466,-21.9426&tz=0 — USNO, Reykjavik: sunrise 02:55, sunset 00:04 (about 21 h 9 min). Read 2026-12-23.
13. https://www.timeanddate.com/sun/norway/tromso?month=6&year=2026 — Tromsø, 21 June 2026: "Up, doesn't set". Read 2026-12-23.
14. https://aa.usno.navy.mil/api/rstt/oneday?date=2026-06-21&coords=69.6492,18.9553&tz=1 — USNO, Tromsø: "Object continuously above the Horizon". Read 2026-12-23.

**Notes**

- Method: day length = 2/15 × arccos((sin(−0.833°) − sin φ sin δ) / (cos φ cos δ)) hours, with δ = 23.44°. This is NOAA's form, with refraction and the sun's disc included. Without the −0.833° term it reduces to Bristol's cos ω = −tan φ tan δ. I used the refraction form because it matches the almanacs. For every city in the data it lands within a minute of both USNO and timeanddate.com.
- δ = 23.44° is the sun's declination at the solstice. Bristol rounds it to 23.45°, and the NOAA series in `globe-sun.ts` gives 23.45° at 08:24 UTC. Using 23.45° moves the band edges by under 0.05°, which changes no cell.
- The band edges are the latitudes where the day reaches each length:
  - 12 hours: 2.09° S
  - 14 hours: 29.04° N
  - 18 hours: 57.39° N
  - 24 hours (midnight sun): 65.73° N
- The cell counts come from a `python3 -I` script that decoded the `CELLS` mask in `src/lib/builders/globe-land.ts` (2,305 land cells, as expected). Each cell goes in a band by its centre latitude (83 − row × 2.6), with `fromLat` inclusive and `toLat` exclusive. The smallest band holds 19% of the cells and the largest 33%, which looks balanced. Moving the middle edge to 15 h would be a little flatter (19% to 31%), but 14 h is the rounder story.
- 347 land cells (rows 0 to 6, from 83° N to 67.4° N) have the midnight sun. That could be a tooltip or a table row.
- 12 hours falls slightly south of the equator (2.1° S) because refraction and the sun's disc lengthen every day by a few minutes. So the equator row (−0.2°) is in the "12 to 14 h" band. This is correct and worth a footnote.
- Don't use the December solstice for Shuffle. With the same edges it puts 1,843 of the 2,305 cells in the lowest band and none in the highest, because most land is in the north. A better Shuffle is the same chart at other real dates, with new counts from the same formula. Other dates would need new band edges to stay balanced.
- Builder changes:
  - Replace the sine-based `levelOf` with the latitude bands above.
  - Set the legend title to "Hours of daylight, 21 June 2026".
  - Label the legend ends "Under 12 h" and "18 h or more".
  - Remove the "Sample data" note.
  - Rename the table levels to the band names.
  - Rewrite the alt text and the table caption, which now say "The levels are invented".
- Day lengths are rounded to the minute. USNO lists times to the minute, so its day lengths can be a minute longer than timeanddate.com's to-the-second values. I used timeanddate.com's values, rounded to the nearest minute.

---

### World Map Projections (`world-map-projections`)

- **Identity:** slug `world-map-projections`; custom drawing (annotations on a hidden `scatter` chart, d3-geo projections chosen from a menu); variant `world-map-projections` in `src/lib/builders/globe-flat.ts`.
- **Confirmed:** yes
- **Topic:** Africa is 14 times the size of Greenland, yet on a Mercator map they look much closer in size. Switching projections in the menu makes the distortion visible, and these areas give it a scale.
- **Suggested copy:**
  - Caption: Africa is 14 times the size of Greenland
  - Subtitle: `Source: UN Statistics Division, CIA World Factbook, USGS`
  - Axes: none. The shapes are country outlines. Colour only separates neighbours.
  - Number format: prefix `none`, suffix ` km²`

**Data**

```json
{
  "areasKm2": [
    { "name": "Greenland", "area": 2166086 },
    { "name": "Africa", "area": 30311000 }
  ],
  "africaToGreenland": 14.0,
  "mercatorAreaScale": [
    { "lat": 0, "scale": 1 },
    { "lat": 60, "scale": 4 },
    { "lat": 72, "scale": 10.5 }
  ]
}
```

**Sources**

1. https://raw.githubusercontent.com/factbook/factbook.json/master/north-america/gl.json — CIA World Factbook, Greenland (a mirror of the Factbook's public-domain data, since cia.gov retired the Factbook on 4 February 2026): total area 2,166,086 km², about 1,710,000 km² of it ice-covered. Read 2026-12-23.
2. https://kids.nationalgeographic.com/geography/countries/article/greenland — National Geographic Kids: "836,330 square miles (2,166,086 square kilometers)". Read 2026-12-23.
3. https://unstats.un.org/unsd/publications/statistical-yearbook/files/syb62/T2_Pop.pdf — UN Statistical Yearbook, 62nd issue, table 2: surface area of Africa 30,311 thousand km² and of Greenland 2,166 thousand km² (2017). Read 2026-12-23.
4. https://www.scientificamerican.com/blog/observations/africa-is-way-bigger-than-you-think/ — Scientific American (Mark Fischetti, 16 June 2015): Africa 30.4 million km², "14 times larger" than Greenland. It also says that on the usual flat world map, "Greenland is nearly as big as Africa". Read 2026-12-23.
5. https://data.un.org/legacy/_Docs/SYB/PDFs/SYB68_1_202511_Population,%20Surface%20Area%20and%20Density.pdf — UN Statistical Yearbook, 68th issue: Africa 29,648 thousand km² and Greenland 2,166 thousand km² (2023). See the notes for why Africa is lower here. Read 2026-12-23.
6. https://pubs.usgs.gov/pp/1395/report.pdf — Snyder (1987), "Map Projections: A Working Manual", USGS Professional Paper 1395, chapter 7. The Mercator projection is conformal: "All local angles are shown correctly; therefore, small shapes are essentially true". It has "great distortion of area in polar regions", and the parallels are spaced in proportion to the secant of the latitude. It notes that "Greenland appears larger" than South America, "although it is only one-eighth the size". Read 2026-12-23.
7. https://plus.maths.org/content/maths-minute-map-projections — Plus magazine, University of Cambridge (11 August 2020): Mercator "ensures that angles are represented faithfully" and makes "places near the poles appear much larger than they actually are". Greenland looks larger than Africa, though "Africa is over 14 times bigger". Read 2026-12-23.

**Notes**

- Greenland: 2,166,086 km² in both the Factbook and National Geographic. The UN gives 2,166 thousand. Scientific American's table rounds it to 2.3 million, which looks like a loose rounding. I used 2,166,086.
- Africa: I used the UN's 30,311,000 km² (62nd yearbook, 2017 data). Scientific American gives 30.4 million. They agree to 0.3%.
- The newer UN yearbook (68th issue) gives Africa as 29,648 thousand km², 663 thousand less. Its 2023 table has no surface-area row for Sudan or South Sudan, which probably explains the gap. That is why I did not use it.
- Ratio: 30,311,000 / 2,166,086 = 13.99, shown as 14.0. Scientific American says "14 times" and Plus says "over 14 times". With Scientific American's 30.4 million the ratio is 14.03.
- `mercatorAreaScale` is computed, not sourced. On a conformal map the scale is sec φ in both directions (Snyder), so areas grow by sec² φ. That is 4 times at 60° and about 10.5 times at 72° (central Greenland), compared with the equator. This is why a country 14 times smaller can look nearly as large.
- Snyder's own classic example is Greenland and South America (one-eighth the size). It would make a good second line, but I did not verify a second, independent source for South America's area. So I left it out of the data.
- Suggested copy for the table caption: "Greenland is 2.17 million km² and Africa 30.3 million km². Switch to Mercator to see Greenland grow." No builder logic needs to change. A note under the projection table, or a tooltip on Greenland ("Real area: 2,166,086 km²"), would carry the fact.
- The demo's Mercator view is cut at 60° S and 84° N, so Antarctica is not shown. That is why I left Antarctica out.

---

### Flame Chart (`flame-chart`)

- **Identity:** slug `flame-chart`; custom drawing (annotations on a hidden `scatter` chart, d3-hierarchy partition layout); variant `flame-chart` in `src/lib/builders/hierarchy.ts`.
- **Confirmed:** yes
- **Topic:** Where Apollo 11's 195 hours 18 minutes went, from launch on 16 July 1969 to splashdown on 24 July, split into nested mission phases. A flame chart shows how one span of time breaks into nested parts, so the long coasts and the short moonwalk read at a glance.
- **Suggested copy:**
  - Caption: Where Apollo 11's 195 hours went
  - Subtitle: `Source: NASA, The Planetary Society, LPI`
  - Axes: time from launch along the top, in hours (ground elapsed time), with a tick every 24 hours. Block width encodes time. Each row is one level of the breakdown. Colour only separates neighbouring blocks.
  - Number format: values are whole minutes; show them as hours with one decimal (value / 60), prefix `none`, suffix ` h`

**Data**

```json
{
  "name": "Apollo 11",
  "children": [
    { "name": "Outbound", "children": [
      { "name": "Earth orbit", "value": 170 },
      { "name": "To the Moon", "value": 4380 }
    ]},
    { "name": "At the Moon", "children": [
      { "name": "Moon orbit", "value": 1462 },
      { "name": "Descent", "value": 154 },
      { "name": "Surface", "children": [
        { "name": "Prep", "value": 382 },
        { "name": "Moonwalk", "value": 151 },
        { "name": "Rest", "value": 763 }
      ]},
      { "name": "Rendezvous", "value": 221 },
      { "name": "Docked", "value": 441 }
    ]},
    { "name": "Homeward", "children": [
      { "name": "To Earth", "value": 3579 },
      { "name": "Re-entry", "value": 16 }
    ]}
  ]
}
```

Parent totals: Outbound 4,550 min (75.8 h), At the Moon 3,574 min (59.6 h), Surface 1,296 min (21.6 h), Homeward 3,595 min (59.9 h). Root 11,719 min (195.3 h). 4 levels, 11 leaves.

**Sources**

1. https://www.nasa.gov/wp-content/uploads/static/apollo50th/pdf/A11_MissionReport.pdf — Apollo 11 Mission Report, NASA MSC-00171 (Manned Spacecraft Center, 1969), Table 3-I "Sequence of events": lunar orbit insertion 75:49:50.4, undocking 100:12:00, lunar landing 102:45:39.9, egress (hatch opening) 109:07:33, ingress (hatch closing) 111:39:13, lunar lift-off 124:22:00.8, docking 128:03:00, transearth injection 135:23:42.3, entry interface 195:03:05.7, landing 195:18:35. Read 2026-12-23.
2. https://www.nasa.gov/wp-content/uploads/2023/04/sp-4029.pdf — Richard Orloff, "Apollo by the Numbers" (NASA SP-2000-4029, NASA History Office), Apollo 11 timeline: the same event times to the hundredth of a second, plus "Translunar injection 002:50:13.03", "Preparation for EVA started 106:11:00" and "LM ascent stage jettisoned 130:09:31.20". The old history.nasa.gov timeline page now redirects to this PDF. Read 2026-12-23.
3. https://www.planetary.org/space-missions/apollo-11 — The Planetary Society (not NASA), mission timeline in UTC: liftoff 13:32:00 on 16 July, translunar injection 16:22:13, LOI burn 17:21:50 on 19 July, LM undocking 17:44:00 and touchdown 20:17:39 on 20 July, hatch open 02:39:33 and hatch closed 05:11:13 on 21 July, ascent 17:54:00 and docking 21:35:00 on 21 July, transearth injection 04:55:42 on 22 July, entry interface 16:35:05 and splashdown 16:50:35 on 24 July. Read 2026-12-23.
4. https://www.lpi.usra.edu/lunar/missions/apollo/apollo_11/ — Lunar and Planetary Institute (USRA, not NASA): launch 8:32 am CDT on 16 July, landing 3:17 pm CDT, moonwalk "2 hours and 31 minutes", "21.6 hours on the Moon", 2.5 days in lunar orbit, a flight of 8 days and 3 hours. Read 2026-12-23.
5. https://airandspace.si.edu/apollo-11-timeline — Smithsonian National Air and Space Museum: liftoff 13:32:00 UTC, undocking 17:44 UTC, landing 20:17 UTC, ascent 17:54 UTC, leaving lunar orbit 4:55 UTC on 22 July. Read 2026-12-23.

**Notes**

- Unit: whole minutes. Each leaf is the gap between two event times that were first rounded to the nearest minute. So leaves add up exactly to their parents, and the root is 11,719 min (195:18:35). Every leaf is within one minute of the exact gap. For example, the moonwalk is 151 min against an exact 151.7.
- Event boundaries used, in ground elapsed time (GET):

  | Boundary | GET | Sources |
  |---|---|---|
  | Launch | 000:00:00 | 1, 2, 3, 4, 5 |
  | Translunar injection (end of burn) | 002:50:13 | 2, 3 |
  | Lunar orbit insertion | 075:49:50 | 1, 2, 3 |
  | Undocking | 100:12:00 | 1, 2, 3, 5 |
  | Landing | 102:45:40 | 1, 2, 3, 4, 5 |
  | Hatch open | 109:07:33 | 1, 2, 3 |
  | Hatch closed | 111:39:13 | 1, 2, 3 |
  | Lunar liftoff | 124:22:01 | 1, 2, 3, 5 |
  | Docking | 128:03:00 | 1, 2, 3 |
  | Transearth injection | 135:23:42 | 1, 2, 3, 5 |
  | Entry interface | 195:03:06 | 1, 2, 3 |
  | Splashdown | 195:18:35 | 1, 2, 3 |

- Sources 1 and 2 are both NASA, and Orloff built his timeline from the mission reports, so they count as one family. Source 3 is independent of NASA and matches every boundary to the second once UTC is converted to GET (launch was 13:32:00 UTC). Sources 4 and 5 confirm several times to the minute. Source 4 also confirms the moonwalk and surface durations.
- Table 3-I in the mission report gives the start of the translunar burn (2:44:16), not its end. The boundary uses the injection time 2:50:13 from sources 2 and 3. So "Earth orbit" covers everything from liftoff to the end of that burn.
- The Smithsonian timeline prints splashdown as "4:51 UTC". That is a typo for 16:51 UTC, because its own Eastern time, 12:51 pm, matches 16:51.
- What the less obvious blocks cover:
  - Prep: post-landing checks and EVA preparation, up to the hatch opening.
  - Rest: from the hatch closing to liftoff, including the sleep period.
  - Docked: from docking to the burn home, including the crew's move back to Columbia and the release of Eagle's ascent stage.
- Fit: at 700 px the moonwalk is only 9 px wide, about 1.3% of the mission. Seven of the 11 leaves are too narrow for their label and show their name only in the tooltip. That contrast is the story. If labels matter more, a zoomed variant rooted at "At the Moon" (3,574 min) gives Moon orbit 286 px and Surface 254 px, so most labels fit.
- Builder changes the data needs:
  - Replace "ms" with hours: show `(value / 60).toFixed(1) + " h"` in tooltips, the table and the total.
  - The tick loop puts a tick every 10 units, which would be 1,172 ticks. Tick every 1,440 min instead, labelled 0 h, 24 h and so on.
  - Stop `varyTree` nudging the leaves on reseed, since the values are real.
  - Rename the title "Time by function" to "Mission time by phase", and the first table header to "Phase".

---

### Partition Chart (`partition-chart`)

- **Identity:** slug `partition-chart`; custom drawing (annotations on a hidden `scatter` chart, d3-hierarchy partition layout); variant `partition-chart` in `src/lib/builders/hierarchy.ts`.
- **Confirmed:** yes. Third pass: replaces land use, where pasture and other land were FAO only.
- **Topic:** Earth's 4,567 million years, split into its four eons and then into eras. Read from left to right, the partition shows how short the Phanerozoic is, the eon of visible life: the last eighth of the story.
- **Copy:** caption "Earth's 4,567 million years, by eon and era"; source line `ICS and Geologic TimeScale Foundation`; suffix " M years".

**Data**

```json
{"name": "Earth's history", "children": [
  {"name": "Hadean", "value": 536},
  {"name": "Archean", "children": [
    {"name": "Eoarchean", "value": 431}, {"name": "Paleoarchean", "value": 400},
    {"name": "Mesoarchean", "value": 400}, {"name": "Neoarchean", "value": 300}]},
  {"name": "Proterozoic", "children": [
    {"name": "Paleoproterozoic", "value": 900}, {"name": "Mesoproterozoic", "value": 600}, {"name": "Neoproterozoic", "value": 461.2}]},
  {"name": "Phanerozoic", "children": [
    {"name": "Paleozoic", "value": 286.9}, {"name": "Mesozoic", "value": 185.9}, {"name": "Cenozoic", "value": 66}]}
]}
```

**Sources**

1. https://stratigraphy.org/ICSchart/ChronostratChart2026-06.pdf — International Commission on Stratigraphy, chart v2026/06, the current definition. Bases in million years: Hadean 4,567, Eoarchean 4,031, Paleoarchean 3,600, Mesoarchean 3,200, Neoarchean 2,800, Paleoproterozoic 2,500, Mesoproterozoic 1,600, Neoproterozoic 1,000, Paleozoic 538.8, Mesozoic 251.902, Cenozoic 66.0. Read 2026-12-23 (PDF read as text).
2. https://stratigraphy.org/ICSchart/ChangeLog2012-2026.txt — the chart's change log: the Hadean's base was ratified at 4,567 million years in 2022, and the Eoarchean's at 4,031 in 2023, replacing 4,000. Read 2026-12-23.
3. https://www.timescalefoundation.org/charts/GTS2020.pdf — the Geologic Time Scale 2020 chart (Gradstein, Ogg, Schmitz and others), a separate compilation. It gives the same bases from 3,600 down to 66.0 million years. Read 2026-12-23.
4. https://geol.umd.edu/~tholtz/G102/geocolumn2025.pdf — University of Maryland, "The Geologic Timescale 2024" (10 January 2025): every base above, including 4,567 and 4,031. Read 2026-12-23.

**Notes**

- Lengths are the gaps between bases. The Paleozoic and Mesozoic are rounded to one decimal, 286.9 and 185.9, so the Phanerozoic adds up to 538.8 and the whole to 4,567.
- GTS2020 predates the 2023 ruling and still starts the Archean at 4,000 million years ago. The current definition, which the University of Maryland table also uses, is 4,031. GTS2020 does not date the Hadean's start.
- The Geological Society of America's v6.0 chart (2022) was also read and was not used: it keeps two older bases, 541.0 and 4,000.
- Builder changes: four families of colour instead of three. Blocks thinner than 16 units show their label on hover only, so the Cenozoic and Mesozoic labels hide. Labels and tooltips print million years with a thousands comma.

---

### Violin Plot (`violin-plot`)

- **Identity:** slug `violin-plot`; custom drawing (annotations on a hidden `scatter` chart, Gaussian kernel density); variant `violin-plot` in `src/lib/builders/shapes-violin.ts`.
- **Confirmed:** yes (the EDI originals were read through DataONE)
- **Topic:** Body mass of 342 adult penguins weighed at Palmer Station, Antarctica, 2007–2009, by species. Gentoo females and males sit about 800 g apart, so the Gentoo violin shows two bulges that a box plot would hide.
- **Suggested copy:**
  - Caption: Gentoo penguins come in two typical sizes
  - Subtitle: `Source: Palmer Station LTER, palmerpenguins`
  - Axes: x is the species; y is "Body mass (g)", 2,500 to 6,500. Violin width encodes how many penguins share that mass.
  - Number format: prefix `none`, suffix ` g`

**Data**

```json
{"groups":["Adélie","Chinstrap","Gentoo"],
"unit":"g",
"stats":[
 {"n":151,"q1":3350,"median":3700,"q3":4000,"mean":3701,"min":2850,"max":4775},
 {"n":68,"q1":3487.5,"median":3700,"q3":3950,"mean":3733,"min":2700,"max":4800},
 {"n":123,"q1":4700,"median":5000,"q3":5500,"mean":5076,"min":3950,"max":6300}],
"values":[
 [3750,3800,3250,3450,3650,3625,4675,3475,4250,3300,3700,3200,3800,4400,3700,3450,4500,3325,4200,3400,3600,3800,3950,3800,3800,
  3550,3200,3150,3950,3250,3900,3300,3900,3325,4150,3950,3550,3300,4650,3150,3900,3100,4400,3000,4600,3425,2975,3450,4150,3500,
  4300,3450,4050,2900,3700,3550,3800,2850,3750,3150,4400,3600,4050,2850,3950,3350,4100,3050,4450,3600,3900,3550,4150,3700,4250,
  3700,3900,3550,4000,3200,4700,3800,4200,3350,3550,3800,3500,3950,3600,3550,4300,3400,4450,3300,4300,3700,4350,2900,4100,3725,
  4725,3075,4250,2925,3550,3750,3900,3175,4775,3825,4600,3200,4275,3900,4075,2900,3775,3350,3325,3150,3500,3450,3875,3050,4000,
  3275,4300,3050,4000,3325,3500,3500,4475,3425,3900,3175,3975,3400,4250,3400,3475,3050,3725,3000,3650,4250,3475,3450,3750,3700,
  4000],
 [3500,3900,3650,3525,3725,3950,3250,3750,4150,3700,3800,3775,3700,4050,3575,4050,3300,3700,3450,4400,3600,3400,2900,3800,3300,
  4150,3400,3800,3700,4550,3200,4300,3350,4100,3600,3900,3850,4800,2700,4500,3950,3650,3550,3500,3675,4450,3400,4300,3250,3675,
  3325,3950,3600,4050,3350,3450,3250,4050,3800,3525,3950,3650,3650,4000,3400,3775,4100,3775],
 [4500,5700,4450,5700,5400,4550,4800,5200,4400,5150,4650,5550,4650,5850,4200,5850,4150,6300,4800,5350,5700,5000,4400,5050,5000,
  5100,4100,5650,4600,5550,5250,4700,5050,6050,5150,5400,4950,5250,4350,5350,3950,5700,4300,4750,5550,4900,4200,5400,5100,5300,
  4850,5300,4400,5000,4900,5050,4300,5000,4450,5550,4200,5300,4400,5650,4700,5700,4650,5800,4700,5550,4750,5000,5100,5200,4700,
  5800,4600,6000,4750,5950,4625,5450,4725,5350,4750,5600,4600,5300,4875,5550,4950,5400,4750,5650,4850,5200,4925,4875,4625,5250,
  4850,5600,4975,5500,4725,5500,4700,5500,4575,5500,5000,5950,4650,5500,4375,5850,4875,6000,4925,4850,5750,5200,5400]]}
```

**Sources**

1. https://allisonhorst.github.io/palmerpenguins/ — the palmerpenguins package (Horst, Hill & Gorman 2020, CC0): 344 penguins of three species, drawn from Palmer Station LTER EDI packages knb-lter-pal.219 (Adélie), .220 (Gentoo) and .221 (Chinstrap). Raw values taken from its `penguins.csv` and `penguins_raw.csv` on GitHub (raw.githubusercontent.com/allisonhorst/palmerpenguins/main/inst/extdata/). Read 2026-12-23.
2. https://github.com/mwaskom/seaborn-data/blob/master/penguins.csv — separately hosted copy (seaborn sample data, 344 rows). A script found the body-mass values per species identical to source 1 (151, 68 and 123 values). Read 2026-12-23.
3. https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0090081 — Gorman, Williams & Fraser 2014, PLOS ONE 9(3): e90081: 152 Adélie, 68 Chinstrap and 124 Gentoo adults sampled, which matches the 344 rows. Data archived as PAL-LTER datasets 219, 220 and 221. Read 2026-12-23.
4. https://cn.dataone.org/cn/v2/query/solr/ (EML metadata for knb-lter-pal.219.5, .220.7, .221.8) — confirms the three packages, their CSV tables and that body mass is recorded in grams. Read 2026-12-23.
5. https://cn.dataone.org/cn/v2/resolve/https%3A%2F%2Fpasta.lternet.edu%2Fpackage%2Fdata%2Feml%2Fknb-lter-pal%2F219%2F5%2F002f3893385f710df69eeebe893144ff, https://cn.dataone.org/cn/v2/resolve/https%3A%2F%2Fpasta.lternet.edu%2Fpackage%2Fdata%2Feml%2Fknb-lter-pal%2F220%2F7%2Fe03b43c924f226486f2f0ab6709d2381 and https://cn.dataone.org/cn/v2/resolve/https%3A%2F%2Fpasta.lternet.edu%2Fpackage%2Fdata%2Feml%2Fknb-lter-pal%2F221%2F8%2Ffe853aa8f7a59aa84cdd3197619ef462 — the original Palmer Station LTER tables on EDI, for the Adélie, Gentoo and Chinstrap penguins, served through DataONE without a login. The sorted body masses are identical to palmerpenguins for every species. Read 2026-12-23.

**Notes**

- The EDI portal puts a login in front of its downloads, but DataONE serves the same tables (source 5). They match palmerpenguins exactly: Adélie 151 masses, mean 3,700.7 g; Gentoo 123, mean 5,076.0 g; Chinstrap 68, mean 3,733.1 g.
- The paper (source 3) gives no table of mean masses, but its Table 2 gives each species' size difference between the sexes by body mass: Adélie −0.20, Chinstrap −0.10, Gentoo −0.17. The data reproduce these, so the published study and the archived data agree.
- Two penguins have no body mass (one Adélie, one Gentoo). They are left out; the counts per species are in the stats block.
- Quartiles use linear interpolation (the R and NumPy default). Adélie and Chinstrap share a median of 3,700 g. The Gentoo median is 5,000 g.
- Gentoo means by sex:
  - females 4,680 g (58 birds)
  - males 5,485 g (61 birds)
  - 4 birds unsexed
- Adélie females average 3,369 g and males 4,043 g. Their bulges overlap into one hump.
- Builder changes:
  - 3 groups instead of 4
  - raw arrays of different lengths instead of 300 values each
  - a 2,500–6,500 g axis
- Bandwidth: the current 3.2-unit bandwidth on a 0–100 axis is 3.2% of the range; the same share here is about 128 g. With a 128–160 g kernel, Gentoo shows two peaks near 4,790 g and 5,480 g. At 200 g or more the two peaks merge, so keep the bandwidth at or below 160 g.
- Values are integers in grams, in dataset row order. No unit mixing.

---

### Word cloud (`word-cloud`)

- **Identity:** slug `word-cloud`; custom drawing (text annotations on a hidden `scatter` chart, spiral placement); variant `word-cloud` in `src/lib/builders/shapes-words.ts`.
- **Confirmed:** yes
- **Topic:** The 50 most used meaningful words in the Universal Declaration of Human Rights, proclaimed by the UN General Assembly in Paris on 10 December 1948. "Right" and "everyone" lead, which sums up the text in two words.
- **Suggested copy:**
  - Caption: Most used words in the Universal Declaration of Human Rights
  - Subtitle: `Source: United Nations, OHCHR`
  - Axes: none. Font size shows how many times each word appears.
  - Number format: prefix `none`, suffix `none` (tooltips read "33 uses")

**Data**

```json
{
  "words": ["right", "everyone", "rights", "human", "equal", "freedom", "freedoms", "law", "entitled", "protection",
            "nations", "social", "education", "free", "family", "fundamental", "full", "declaration", "dignity", "united",
            "person", "society", "national", "international", "religion", "country", "public", "recognition", "enjoy", "promote",
            "development", "peoples", "universal", "respect", "discrimination", "penal", "offence", "state", "nationality", "acts",
            "conscience", "belief", "common", "life", "member", "observance", "act", "property", "basis", "limitation"],
  "counts": [33, 30, 21, 12, 11, 11, 10, 9, 9, 9,
             8, 8, 8, 7, 6, 6, 6, 6, 5, 5,
             5, 5, 5, 5, 5, 5, 5, 4, 4, 4,
             4, 4, 4, 4, 4, 4, 4, 4, 4, 3,
             3, 3, 3, 3, 3, 3, 3, 3, 3, 3]
}
```

**Sources**

1. https://www.un.org/en/about-us/universal-declaration-of-human-rights — the UN's English text of the preamble and all 30 articles. It also gives the date and General Assembly resolution 217 A. Read 2026-12-23.
2. https://www.ohchr.org/en/human-rights/universal-declaration/translations/english — the English text published by the UN Human Rights Office (OHCHR), a separate copy. Read 2026-12-23.

**Notes**

- Both copies give exactly the same count for every word that isn't a stop word. The texts differ in only two small ways, and neither changes a count:
  - OHCHR has an extra "the" in Article 3.
  - The UN page spells "co-operation" and OHCHR spells "cooperation". Hyphens were removed before counting.
- Method, run with a `python3 -I` script:
  - Text from "Whereas recognition…" to the end of Article 30.
  - The 30 "Article N" headings removed.
  - Lowercased, with hyphens removed.
  - Split on anything that isn't a letter. That gives 1,680 words in the UN copy and 1,681 in OHCHR's.
- Stop words: the NLTK English list of 179 words, plus 14 legal and function words that carry no meaning alone. "One" is there because of "no one", and "set" because of "set forth":

  ```
  shall may one whereas without among upon within set forth therefore also whether including
  ```

- Singular and plural are not merged. "Right" (33) and "rights" (21) stay separate, and so do other pairs such as "freedom" and "freedoms". Merged, "right" and "rights" would give 54.
- Ties: 39 words appear 4 or more times. The last 11 places go to words used 3 times, taken in order of first appearance in the text. 24 words are used 3 times, so the dropped ones include "security" and "work".
- A few words such as "discrimination" and "offence" come from articles that protect people. They are part of the real text and appear only 4 times each.
- Builder changes: replace the generated `mentions` with these counts. Update the alt text, which still describes "sample product reviews". The tooltip word "mentions" could become "uses".
- Neither page could be read with WebFetch (HTTP 403), so I fetched both with `curl` and a generic user agent.

---

### Wind Rose (`wind-rose`)

- **Identity:** slug `wind-rose`; custom drawing (annotations on a hidden `scatter` chart); variant `wind-rose` in `src/lib/builders/shapes-polar.ts`.
- **Confirmed:** yes
- **Topic:** Where the wind comes from at Gibraltar airport, from five years of hourly reports. The Strait of Gibraltar funnels the air, so the rose has two long petals, east and west, and almost nothing in between.
- **Suggested copy:**
  - Caption: Gibraltar's wind comes from the east or the west
  - Subtitle: `Source: Iowa Environmental Mesonet, NOAA NCEI`
  - Axes: none. Angle is the direction the wind comes from (16 points). Petal length is the share of hours, with rings in %. Colour is the speed band in m/s.
  - Number format: prefix none, suffix `%`

**Data**

```json
{"station":"Gibraltar airport (LXGB)","period":"2021–2025",
  "directions":["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSW","SW","WSW","W","WNW","NW","NNW"],
  "speeds":["0 to 5","5 to 10","10 to 15","15+"],
  "shares":[
    [0.4, 0.0, 0.0, 0.0],
    [1.0, 0.1, 0.0, 0.0],
    [2.9, 0.7, 0.0, 0.0],
    [5.4, 4.8, 0.2, 0.0],
    [11.0, 11.5, 3.3, 0.4],
    [2.5, 1.6, 0.1, 0.0],
    [0.6, 0.1, 0.0, 0.0],
    [0.3, 0.0, 0.0, 0.0],
    [0.9, 0.6, 0.0, 0.0],
    [2.7, 3.0, 0.0, 0.0],
    [4.8, 3.8, 0.1, 0.0],
    [7.8, 4.8, 0.2, 0.0],
    [7.9, 13.0, 0.6, 0.0],
    [1.4, 0.9, 0.0, 0.0],
    [0.4, 0.0, 0.0, 0.0],
    [0.2, 0.0, 0.0, 0.0]
  ]}
```

**Sources**

1. https://mesonet.agron.iastate.edu/request/download.phtml?network=GI__ASOS — Iowa Environmental Mesonet METAR archive for Gibraltar (LXGB, WIGOS 0-20000-0-08495). Hourly wind direction and speed for 2021–2025 were downloaded from its `asos.py` service and the table was computed from them. Read 2026-12-23.
2. https://www.ncei.noaa.gov/products/land-based-station/integrated-surface-database — NOAA NCEI Integrated Surface Database (Global Hourly), an independent compilation. Its files for station 08495099999 (2021–2025, from the `noaa-global-hourly-pds` bucket) were run through the same script. Every cell matches within 0.32 points (mean gap 0.04), and every direction total within 0.63 points. Read 2026-12-23.
3. https://www.redalyc.org/journal/565/56562233002/html/ — Hidalgo and Gallego (2019), "A historical climatology of the easterly winds in the strait of Gibraltar", Atmósfera 32(3). It says easterlies (levanters) blow on about 40 to 50% of days in every month. That fits the 45% of hours from NE to SE here. Read 2026-12-23.

**Notes**

- Period: 1 Jan 2021 to 31 Dec 2025. One report per hour (the :50 routine METAR, or :20 when :50 is missing): 43,715 hours out of 43,824.
- Calm or variable hours (69, which is 0.16%) are spread evenly over the 16 directions in the "0 to 5" band.
- METARs give whole knots. They were converted at 1 kt = 0.5144 m/s. So the 5 m/s edge sits at 9.7 kt, and the 15 m/s edge at 29.2 kt.
- Cells were rounded with the largest-remainder method so all 64 add up to exactly 100.0.
- Main facts for the alt text: east 26.2% and west 21.5% of hours. The sector from NE to SE gets 45.1% and the sector from SW to NW gets 45.7%. Winds of 15 m/s or more occur 0.4% of the time, all from the east, which is the Levante.
- NOAA ISD has a few gaps in 2025 (38,959 hours against 43,715). The cross-check used every hour it has.
- A third, partly independent check used the SYNOP reports in the same NOAA files, which give speed in tenths of m/s. Direction totals agree within 0.6 points. That run puts a little more time in the 5 to 10 m/s band than the METARs do, which is expected from the different averaging.
- Builder change needed: the current rings run from 2 to 10% at 17 px per %. The east petal reaches 26.2%, so the ring scale needs to reach about 30%. Rings every 5% at about 6 px per % would fit. The "15+" band is nearly empty, which is real.
- Fallback if needed: the brief allowed Wellington (NZWN). It was not needed, as Gibraltar's record is almost complete.

---

### Radar Heat Map (`radar-heat-map`)

- **Identity:** slug `radar-heat-map`; custom drawing (annotations on a hidden `scatter` chart, polar heat map); variant `radar-heat-map` in `src/lib/builders/shapes-polar.ts`.
- **Confirmed:** yes. Third pass: replaces the Fremont Bridge bike counts, which have one publisher.
- **Topic:** when thunder rolls over Singapore, one of the stormiest places on Earth. The circle is a 24-hour clock in local time and each ring a month, so the afternoon storms show as a bright arc that swells in April and November.
- **Copy:** caption "When thunder rolls over Singapore, by month and hour"; source line `Iowa Environmental Mesonet and NOAA NCEI`; suffix "%". Each cell is the share of routine half-hourly reports at Changi Airport that report thunder (any present-weather group with TS, including VCTS), 2015 to 2024.

**Data**

The 12 by 24 grid is in `src/lib/real-data/custom-shapes.ts`. It runs from 0% to 17.2%, at 16:00 in April.

**Sources**

1. https://mesonet.agron.iastate.edu/sites/site.php?station=WSSS&network=SG__ASOS — Iowa Environmental Mesonet's archive of Changi's METARs. 175,808 reports from 2015 to 2024 were downloaded and counted by local month and hour. These are the values used. Read 2026-12-23.
2. https://www.ncei.noaa.gov/products/land-based-station/integrated-surface-database — NOAA NCEI's Integrated Surface Database, station 48698099999, from https://noaa-global-hourly-pds.s3.amazonaws.com/index.html. The same count from its copy of the reports agrees within 1.6 points in every cell, and within 0.14 points on average. Read 2026-12-23.

**Notes**

- A script (`python3 -I`) read the present weather before any trend group, so "TEMPO TSRA" forecasts are not counted.
- Days with thunder also agree: about 150 a year in both archives, with April at 18.4 and November at 19.1 days.
- NOAA's file for 2025 stops in August, so the ten years end in 2024. Local time is UTC+8.
- Builder changes: rings are months, 10 units apart, so twelve fit inside the hour labels. The key runs from 0% to the stormiest cell rounded up to 5%, here 20%.

---

### Voronoi treemap (`voronoi-treemap`)

- **Identity:** slug `voronoi-treemap`; custom drawing (annotations on a hidden `scatter` chart, d3-voronoi-treemap); variant `voronoi-treemap` in `src/lib/builders/voronoi.ts`.
- **Confirmed:** partly: the ICO country table isn't public, and Brazil's estimates differ
- **Topic:** Where the world's coffee grew in 2024/25, by producing region and country, in million 60-kg bags. Nested cells show at a glance how one country, Brazil, grows over a third of the world's coffee.
- **Suggested copy:**
  - Caption: Where the world's coffee grew, 2024/25
  - Subtitle: `Source: USDA Foreign Agricultural Service, International Coffee Organization`
  - Axes: none. Cell area is coffee production in million 60-kg bags, and colour shows the producing region.
  - Number format: prefix `none`, suffix ` M bags` (one decimal)

**Data**

```json
[
  {"name": "South America", "children": [["Brazil", 65.5], ["Colombia", 14.8], ["Peru", 4.1], ["Other South America", 0.9]]},
  {"name": "Asia and Oceania", "children": [["Vietnam", 29.0], ["Indonesia", 10.7], ["India", 6.1], ["Other Asia and Oceania", 6.2]]},
  {"name": "Africa", "children": [["Ethiopia", 11.5], ["Uganda", 6.7], ["Other Africa", 4.5]]},
  {"name": "Central America and Mexico", "children": [["Honduras", 5.2], ["Mexico", 3.9], ["Guatemala", 3.3], ["Other Central America", 4.8]]}
]
```

**Sources**

1. https://apps.fas.usda.gov/psdonline/circulars/coffee.pdf — USDA FAS, Coffee: World Markets and Trade, December 2026. The Coffee Summary table gives 2024/25 production in thousand 60-kg bags for every country named above, and a world total of 177,305. Read 2026-12-23.
2. https://apps.fas.usda.gov/psdonline/downloads/psd_coffee_csv.zip — USDA PSD coffee data, same numbers for all 93 producing countries. Used to add up the "Other" cells and the regional totals. Read 2026-12-23.
3. https://www.ico.org/documents/cy2025-26/cmr-1025-e.pdf — ICO Coffee Market Report, October 2025. Table 3 gives coffee year 2024/25 production by region in thousand bags: South America 86,790, Asia and Oceania 49,637, Africa 22,782, Mexico and Central America 18,304, world 177,513. The text estimates Vietnam at 29.19 million, Indonesia at 11.27 million, Ethiopia at 9.91 million and Uganda at 7.05 million. Read 2026-12-23.
4. https://ico.org/documents/cy2024-25/cmr-0825-e.pdf — ICO Coffee Market Report, August 2025: 2024/25 outlooks of 5.45 million bags for Honduras and 2.69 million for Nicaragua. Read 2026-12-23.
5. https://www.bloomberglinea.com/latinoamerica/colombia/colombia-cerro-el-ano-cafetero-con-la-mejor-produccion-en-mas-de-tres-decadas/ — Colombian Coffee Growers Federation figures (7 October 2025): 14.87 million bags from October 2024 to September 2025, the best in 33 years. Read 2026-12-23.
6. https://www.itatiaia.com.br/agro/safra-de-cafe-tem-queda-de-1-6-e-encerra-2024-com-54-2-milhoes-de-sacas-aponta-conab — Conab, Brazil's national crop agency, final survey (21 January 2025): Brazil's 2024 crop was 54.2 million bags. Read 2026-12-23.

**Notes**

- Values are USDA's, rounded to one decimal. USDA is the only free source with a full table by country. The ICO's own table by country is only available to subscribers.
- The regional totals agree with the ICO's independent estimates to within 6%:
  - South America: USDA 85.4, ICO 86.8.
  - Asia and Oceania: USDA 52.0, ICO 49.6. The ICO is higher for Vietnam and Indonesia, so the gap is among the smaller producers.
  - Africa: USDA 22.7, ICO 22.8.
  - Central America and Mexico: USDA 17.2, ICO 18.3.
  - World: USDA 177.3, ICO 177.5.
- Country checks against a second publisher:
  - Vietnam 29.0 (ICO 29.19).
  - Colombia 14.8 (growers' federation 14.87).
  - Uganda 6.7 (ICO 7.05).
  - Honduras 5.2 (ICO 5.45).
  - Indonesia 10.7 (ICO 11.27, 5% higher).
  - Ethiopia 11.5 (ICO 9.91, 14% lower).
- Brazil is the big gap. USDA has 65.5 million bags for July 2024 to June 2025. Conab has 54.2 million for its 2024 harvest. The ICO's South America total of 86.8 million only works with a Brazil figure in the mid-60s, so the ICO sits closer to USDA. Either way Brazil is by far the largest cell.
- Four named countries have no second figure of their own here. They are checked only through their regional totals:
  - Peru 4.1 and India 6.1.
  - Mexico 3.9 and Guatemala 3.3.
- Seasons differ. USDA's marketing year starts in a different month for each country: July for Brazil, October for Colombia. So 2024/25 covers slightly different 12-month spans. The ICO converts everything to an October to September coffee year.
- What the "Other" cells hold:
  - Other South America (0.9): mostly Venezuela and Ecuador.
  - Other Asia and Oceania (6.2): led by China (1.9) and Malaysia (1.4).
  - Other Africa (4.5): led by Tanzania (1.35) and Kenya (0.95).
  - Other Central America (4.8): led by Nicaragua (2.7) and Costa Rica (1.3). It also holds the Caribbean producers.
- Builder changes:
  - The builder clamps values to at least 4 and nudges them at random. Both need to go, or "Other South America" (0.9) and the shares will be wrong.
  - Hide the label in cells under about 2 million bags. The tooltip still shows it.
  - Change "$…K" to "… M bags" wherever it appears.
  - Change "of all spending" to "of world production" in tooltips.
  - The legend title becomes "Production by region".
- Third pass, 23 December 2026: still partly. Within the topic, Brazil's gap cannot be closed with open data. The swaps tried each had one open publisher, or repeated another demo's topic, such as land areas or the planets' masses.

---

### Curved Columns (`curved-columns`)

- **Identity:** slug `curved-columns`; custom drawing (annotations on a hidden `scatter` chart, columns shaped like soft peaks); variant `curved-columns` in `src/lib/builders/shapes-columns.ts`.
- **Confirmed:** yes
- **Topic:** The Seven Summits, the highest mountain on each continent, by height above sea level. Columns shaped like soft peaks turn straight into mountains, so the chart reads at a glance.
- **Suggested copy:**
  - Caption: The highest peak on each of the seven continents
  - Subtitle: `Source: Nepal–China survey, USGS, IGN Argentina, NASA, National Geographic`
  - Axes: x axis "Mountain" (one per continent); y axis "Height above sea level (m)", 0 to 9,000, ticks every 1,000. Column height shows the summit's height.
  - Number format: prefix none, suffix ` m`

**Data**

```json
{
  "categories":["Everest","Aconcagua","Denali","Kilimanjaro","Elbrus","Vinson","Puncak Jaya"],
  "continents":["Asia","South America","North America","Africa","Europe","Antarctica","Oceania"],
  "series":[{"name":"Height","values":[8849,6961,6190,5895,5642,4892,4884]}]
}
```

**Sources**

1. https://www.aljazeera.com/news/2020/12/8/mt-everest-nepal-china-announce-revised-height-at-8848-metres — China and Nepal's joint announcement, 8 December 2020: Everest is 8,848.86 m. Read 2026-12-23.
2. https://govt.chinadaily.com.cn/s/202012/09/WS5fd09fc4498eaba5051bd741/qomolangma-remeasured-at-8-848-86-m.html — China Daily, 9 December 2020: 8,848.86 m. Read 2026-12-23.
3. https://rpp.pe/lima/actualidad/nueva-altura-oficial-del-cerro-aconcagua-es-de-69608-metros-noticia-518097 — RPP, 3 September 2012: Argentina's Instituto Geográfico Nacional sets Aconcagua's official height at 6,960.8 m. Read 2026-12-23.
4. https://www.theuiaa.org/aconcagua — UIAA (International Climbing and Mountaineering Federation): 6,960.8 m. Read 2026-12-23.
5. https://www.usgs.gov/news/national-news-release/new-elevation-nations-highest-peak — USGS, 2 September 2015: Denali's official elevation is 20,310 ft. Read 2026-12-23.
6. https://www.nps.gov/articles/denali-crp-summit-survey.htm — US National Park Service: 20,310 ft from the 2015 summit survey. Read 2026-12-23.
7. https://worldheritageoutlook.iucn.org/node/1030 — IUCN World Heritage Outlook: Uhuru Peak, 5,895 m. Read 2026-12-23.
8. https://education.nationalgeographic.org/resource/kilimanjaro/ — National Geographic: about 5,895 m. Read 2026-12-23.
9. https://science.nasa.gov/earth/earth-observatory/mt-elbrus-3603 — NASA Earth Observatory: Elbrus 5,642 m (west summit; east summit 5,621 m). Read 2026-12-23.
10. https://www.worldatlas.com/articles/where-does-mount-elbrus-rise.html — WorldAtlas: 5,642 m. Read 2026-12-23.
11. https://www.usgs.gov/publications/craddock-massif-and-vinson-massif-remeasured — USGS publication (Gildea and Splettstoesser, 2007): Vinson 4,892 m, determined in 2004. Read 2026-12-23.
12. https://education.nationalgeographic.org/resource/mount-vinson/ — National Geographic: 4,892 m. Read 2026-12-23.
13. https://science.nasa.gov/earth/earth-observatory/puncak-jaya-indonesia-4781/ — NASA Earth Observatory: Puncak Jaya 4,884 m. Read 2026-12-23.
14. https://education.nationalgeographic.org/resource/puncak-jaya/ — National Geographic: 4,884 m, tallest in the southwestern Pacific. Read 2026-12-23.
15. https://www.ga.gov.au/scientific-topics/national-location-information/landforms/highest-mountains — Geoscience Australia: Kosciuszko 2,228 m, highest on the mainland. Read 2026-12-23.
16. https://education.nationalgeographic.org/resource/mount-kosciuszko/ — National Geographic: Kosciuszko 2,228 m; Puncak Jaya is "technically the higher mountain". Read 2026-12-23.

**Notes**

- Rounding to whole metres:
  - Everest 8,848.86 m becomes 8,849.
  - Aconcagua 6,960.8 m becomes 6,961.
  - Denali 20,310 ft is 6,190.5 m, given as 6,190 (the usual metric figure).
- Oceania: I chose Puncak Jaya (Carstensz Pyramid, New Guinea). New Guinea sits on the same continental shelf as Australia, so it is the continent's true high point. National Geographic calls it "technically the higher mountain". Kosciuszko (2,228 m, confirmed by sources 15 and 16) is the mainland-only choice. It would add a striking short column; swap it in if the copy says "Australia" instead of "Oceania".
- Vinson: NASA Earth Observatory still shows an older 4,897 m. The 2004 GPS survey gave 4,892 m, which USGS and National Geographic use.
- Kilimanjaro: some later surveys give a few metres more or less. 5,895 m is the long-standing figure, used by both IUCN and National Geographic.
- Elbrus: if the Caucasus is counted as Asia, Europe's top would be Mont Blanc instead. The usual Seven Summits list uses Elbrus.
- Order is tallest first, so the soft peaks step down left to right. Keep the source order if the demo should read like a skyline instead.
- Builder changes:
  - Replace `MONTHS` and `MONTH_NAMES` with the mountain names; show the continent under each name or in the tooltip.
  - Set `TICKS` to 0 to 9,000 in steps of 1,000, and change the scale from 0–100.
  - The clamp `Math.max(10, Math.min(100, vary(v, 12)))` must allow 0 to 9,000.
  - Change the alt text from "monthly visitors" to heights.

---

### Pictorial Stacked (`pictorial-stacked`)

- **Identity:** slug `pictorial-stacked`; custom drawing (annotations on a hidden `scatter` chart, two human silhouettes filled with bands); variant `pictorial-stacked` in `src/lib/builders/pictorial-body.ts`.
- **Confirmed:** yes (the weights now follow the table Pareto 3D uses, which two publishers give)
- **Topic:** The same adult body split by element twice: by weight, oxygen leads; counted atom by atom, hydrogen makes up more than three in five. Two figures with the same five bands make that flip obvious at a glance.
- **Suggested copy:**
  - Caption: By weight we're mostly oxygen, by atoms hydrogen
  - Subtitle: `Source: OpenStax, HyperPhysics`
  - Axes: none. Band height encodes the share of the figure: share of body weight in the first figure, share of all atoms in the second. Colour shows the element.
  - Number format: prefix `none`, suffix `%`

**Data**

```json
{"parts":["Oxygen","Carbon","Hydrogen","Nitrogen","Everything else"],
"people":[
 {"name":"By weight","unit":"% of body weight","shares":[65,18.5,9.5,3.2,3.8]},
 {"name":"By number of atoms","unit":"% of atoms","shares":[26.4,10.0,61.3,1.5,0.7]}]}
```

**Sources**

1. https://openstax.org/books/anatomy-and-physiology-2e/pages/2-1-elements-and-atoms-the-building-blocks-of-matter — OpenStax Anatomy and Physiology 2e (Rice University), Figure 2.2: oxygen 65.0%, carbon 18.5%, hydrogen 9.5% and nitrogen 3.2% of body mass, then calcium 1.5, phosphorus 1.0, potassium 0.4, sulfur 0.3, sodium 0.2, chlorine 0.2 and magnesium 0.1. Read 2026-12-23.
2. http://hyperphysics.phy-astr.gsu.edu/hbase/Tables/elabund.html — HyperPhysics (Georgia State University), Audesirk and Audesirk's table: the same values, with nitrogen at 3.3. Read 2026-12-23.
3. https://askabiologist.asu.edu/content/atoms-life — Arizona State University, Ask A Biologist: the four main elements make up 96.2% of body weight, which with the oxygen, carbon and hydrogen above gives nitrogen 3.2%. Read 2026-12-23.
4. http://www.nanomedicine.com/NMI/3.1.htm and its Table 3.1 (http://www.nanomedicine.com/NMI/Tables/3.1.jpg) — Robert A. Freitas Jr., Nanomedicine Vol. I (1999): 62.9% of the atoms in a lean 70-kg man are hydrogen. Read 2026-12-23.

**Notes**

- By weight: OpenStax and HyperPhysics agree on oxygen, carbon and hydrogen. For nitrogen, OpenStax gives 3.2 and HyperPhysics 3.3; Arizona State's 96.2% for the four together settles it at 3.2. "Everything else" (3.8%) is the remainder, mostly calcium and phosphorus.
- By atoms: worked out from the weights with standard atomic weights, splitting "everything else" in OpenStax's proportions. The results round to 26.4, 10.0, 61.3, 1.5 and 0.7%, which add to 99.9%.
- Freitas uses the ICRP "Reference Man", with less oxygen and more carbon by weight, and finds 62.9% hydrogen by atoms. Both agree that oxygen leads by weight and hydrogen by atoms.
- The first version used OpenStax Biology 2e's rounder 65, 18, 10 and 3, whose only second source was Wikipedia. It is now aligned with Pareto 3D in the Column & Bar group.

---

### Isotype chart (`isotype-chart`)

- **Identity:** slug `isotype-chart`; custom drawing (annotations on a hidden `scatter` chart, rows of ten person icons); variant `isotype-chart` in `src/lib/builders/pictorial-icons.ts`.
- **Confirmed:** yes (four rows; the three rows that rested on one UN agency each were replaced)
- **Topic:** If the world were 10 people, how many would have each of four everyday gains, in the latest year measured. Rows of ten people turn global shares into something you can count on your fingers.
- **Suggested copy:**
  - Caption: If the world were 10 people
  - Subtitle: `Source: UN agencies, IEA`
  - Axes: none. Each figure is 1 in 10 people, and the coloured part of the row is the share.
  - Number format: prefix `none`, suffix `%`

**Data**

```json
{"categories": ["Live within 4G coverage", "Have electricity at home", "Cook with clean fuels", "Use the internet"],
 "series": [{"name": "Share of people", "values": [93, 92, 75, 74]}],
 "years": [2025, 2024, 2024, 2025]}
```

**Sources**

1. https://www.itu.int/itu-d/reports/statistics/2025/10/15/ff25-mobile-network-coverage/ — ITU Facts and Figures 2025: 4G is "currently available to 93 per cent of the world's population". Read 2026-12-23.
2. https://www.gsma.com/somic/wp-content/uploads/2026/09/The-State-of-Mobile-Internet-Connectivity-2026.pdf — GSMA Intelligence, State of Mobile Internet Connectivity 2026: 4G "coverage now at 94%" at the end of 2025, from its own operator data and coverage maps. Read 2026-12-23.
3. https://www.worldbank.org/en/news/press-release/2026/06/16/accelerating-universal-energy-access — Tracking SDG7 2026 (World Bank and its partner agencies): electricity access 92% in 2024, and "approximately two billion people — roughly one quarter of the world's population" without clean cooking. Read 2026-12-23.
4. https://www.iea.org/commentaries/access-to-electricity-stagnates-leaving-globally-730-million-in-the-dark — the IEA's own World Energy Outlook count: 730 million people without electricity in 2024, about 91% with it. Read 2026-12-23.
5. https://unstats.un.org/sdgs/report/2026/Goal-07/ — UN Sustainable Development Goals Report 2026, Goal 7: clean cooking "reaching 75 per cent globally in 2024", the WHO's estimate. Read 2026-12-23.
6. https://unstats.un.org/sdgs/report/2026/extended-report/Extended-Report-2026_Goal-7.pdf — UN SDG Extended Report 2026, Goal 7: electricity access 92% in 2024, and the clean cooking figure. Read 2026-12-23.
7. https://www.iea.org/reports/world-energy-outlook-2025/achieving-access-for-all — IEA World Energy Outlook 2025: "around 2 billion people lack access to clean cooking", with 2024 as the base year. Against a world population of about 8.16 billion that leaves about 75% with access. Read 2026-12-23.
8. https://www.itu.int/en/mediacentre/Pages/PR-2026-11-03-Facts-and-Figures.aspx — ITU Facts and Figures 2026: 6.1 billion people, 74%, used the internet in 2025 (revised). Read 2026-12-23.
9. https://datareportal.com/reports/digital-2026-six-billion-internet-users — Kepios: 6.04 billion internet users, 73.2% of the world, in October 2025. Read 2026-12-23.

**Notes**

- Each row pairs a UN agency's estimate with a separate one that agrees within a point:
  - 4G coverage: ITU 93% and GSMA Intelligence 94%, both for 2025. ITU collects coverage from operators, regulators and ministries; GSMA uses its own data.
  - Electricity: Tracking SDG7 92% and the IEA's own count, about 91%.
  - Clean cooking: the WHO's 75% and the IEA's about 75%. The IEA builds its years since 2020 with its own model, though its history up to 2019 comes from the WHO.
  - Internet: ITU 74% and Kepios 73.2%.
- The first version had five rows. Drinking water (91%), adult literacy (88%) and upper secondary completion (61%) each rest on one UN agency, and every other publisher repeats it, so they were dropped. Clean cooking and 4G coverage replace them.
- Rounding: whole percentages, from the UN agency's figure.
- Years: the latest year each pair covers, 2024 or 2025.
- The longest label, "Have electricity at home", is 24 characters and fits the 228 px before the icons start. Four rows leave a little room under the last one.

---

### Pictorial bar (`pictorial-bar`)

- **Identity:** slug `pictorial-bar`; custom drawing (annotations on a hidden `scatter` chart, battery icons filled to a level); variant `pictorial-bar` in `src/lib/builders/pictorial-icons.ts`.
- **Confirmed:** yes
- **Topic:** Share of new passenger cars registered in 2025 that were battery-electric, in six countries. A battery filled to its level is a natural picture of how far each country's new-car market has gone electric.
- **Suggested copy:**
  - Caption: Battery-electric share of new cars, 2025
  - Subtitle: `Source: OFV, Mobility Denmark, RAI/BOVAG, Statistics Finland, Mobility Sweden, SMMT`
  - Axes: none. Each battery is one country and its fill level is the battery-electric share of new cars (0 to 100%).
  - Number format: prefix `none`, suffix `%` (one decimal)

**Data**

```json
{"categories": ["Norway", "Denmark", "Netherlands", "Finland", "Sweden", "United Kingdom"],
 "series": [{"name": "Battery-electric share of new cars", "values": [95.9, 68.5, 40.2, 37.2, 36.5, 23.4]}]}
```

**Sources**

1. https://ofv.no/aktuelt/2026/2025-ble-tidenes-rekord%C3%A5r-for-bilsalget — OFV (Norwegian Road Federation, 2 January 2026): 179,550 new passenger cars in 2025 and an electric share of 95.9%. Read 2026-12-23.
2. https://www.ssb.no/en/statbank/table/14020 — Statistics Norway table 14020, read through its API (data.ssb.no/api/v0/en/table/14020). New private cars in 2025: 169,569 electric out of 176,847, which is 95.9%. Read 2026-12-23.
3. https://via.ritzau.dk/pressemeddelelse/14736956/bilaret-2025-satte-gronne-rekorder?publisherId=13559753 — Mobility Denmark (3 January 2026): 126,505 electric cars out of 184,602 new cars, 68.5%. Read 2026-12-23.
4. https://www.dst.dk/da/Statistik/nyheder-analyser-publ/nyt/NytHtml?cid=51749 — Statistics Denmark (13 January 2026): electric cars were 68.2% of new cars (126,400 of 185,400), with plug-in hybrids counted separately. Read 2026-12-23.
5. https://www.bovag.nl/pers/persberichten/autoverkoop-stabiel-in-2025 — BOVAG and RAI Vereniging (1 January 2026): 156,139 fully electric cars out of 388,024, a 40.2% share. Read 2026-12-23.
6. https://www.cbs.nl/en-gb/news/2026/15/almost-a-quarter-more-cars-with-an-electric-motor — Statistics Netherlands (10 April 2026): 39.4% of new passenger cars sold in 2025 were fully electric. Read 2026-12-23.
7. https://stat.fi/julkaisu/cmfqj2tup86x007w3rjuj9esz — Statistics Finland (20 February 2026): 26,748 fully electric cars, 37% of 71,890 new cars. Read 2026-12-23.
8. https://www.acea.auto/files/Press_release_car_registrations_December_2025.pdf — ACEA (27 January 2026), January to December 2025 by market and power source. Finland: 26,745 battery-electric out of 71,881 (37.2%). It also matches the other five countries to within 0.05 points. Read 2026-12-23.
9. https://via.tt.se/pressmeddelande/4201384/svagt-fordonsar-2025-rekordar-for-laddhybrider?publisherId=3236140&lang=sv — Mobility Sweden (2 January 2026): 272,987 new cars, 36.5% battery-electric and 26.7% plug-in hybrid. Read 2026-12-23.
10. https://www.trafa.se/globalassets/statistik/vagtrafik/fordon/2026/fordon-i-lan-och-kommuner-2025.pdf — Trafikanalys, Sweden's official transport statistics: 283,276 new cars in 2025, of which 35.4% electric (Figure 2). Read 2026-12-23.
11. https://www.smmt.co.uk/uk-new-car-market-breaches-two-million-as-almost-one-in-four-buyers-go-electric/ — SMMT (6 January 2026): 473,348 battery-electric cars out of 2,020,520, a 23.4% share. Read 2026-12-23.
12. https://www.gov.uk/government/statistics/vehicle-licensing-statistics-2025/vehicle-licensing-statistics-united-kingdom-2025 — Department for Transport (29 April 2026): 473,000 zero-emission cars, 23% of new car registrations. Read 2026-12-23.

**Notes**

- Definition: battery-electric cars only. Hybrids of every kind are left out, plug-in hybrids included. The DfT's "zero emission" also counts hydrogen fuel-cell cars, but there are only a few hundred.
- Values are from each country's car registration body. The official statistics office agrees within 1.1 points in every country:
  - Norway 95.9 vs 95.9 (SSB).
  - Denmark 68.5 vs 68.2 (DST).
  - Netherlands 40.2 vs 39.4 (CBS).
  - Finland 37.2 vs 37.2 (ACEA, from the Finnish car industry's own count).
  - Sweden 36.5 vs 35.4 (Trafikanalys counts direct imports and older model years, Mobility Sweden does not).
  - United Kingdom 23.4 vs about 23 (DfT, 473,000 of 2,071,000).
- For Finland, Statistics Finland gives the share rounded to 37%. 37.2% is 26,748 divided by 71,890, which matches ACEA's 37.2%.
- These six are not a top six. Iceland (41.2%) and Belgium (34.7%) would also beat the UK in ACEA's table, so the copy should not call this a ranking.
- China was left out. Chinese sources report "new energy vehicles", a group that also counts plug-in hybrids and range extenders. Search results suggest a battery-electric share of about a third of 2025 retail sales, but I could not confirm a battery-electric-only figure in two sources on the same basis, so China is not used.
- Builder changes:
  - Replace DEVICES and LEVELS with the countries and shares above. Keep one decimal, because Finland and Sweden would both round to 37.
  - Change the wording from "charge" to "share of new cars" in tooltips, the table and the alt text.
  - Drop any random nudge on the levels, so the real values show.
- Car brands do not appear anywhere in the data or copy.

---

### Nightingale Rose (`nightingale-rose`)

- **Identity:** slug `nightingale-rose`; FusionCharts `radar` chart drawn as a polar-area rose; variant `rose` in `src/lib/builders/creative-pies.ts`.
- **Confirmed:** yes (Abisko replaces Tromsø, which has no confirmable sunshine normals)
- **Topic:** Average sunshine hours each month in Abisko, a village north of the Arctic Circle in Sweden, 1991–2020. The rose goes almost empty in winter and swells in the light of early summer, so the year's shape reads at a glance.
- **Suggested copy:**
  - Caption: Sunshine hours in Abisko, Arctic Sweden
  - Subtitle: `Source: SMHI, NOAA NCEI (WMO normals 1991–2020)`
  - Axes: none (polar). Each wedge is a month, clockwise from January. Wedge length is the average sunshine in hours, and the shade gets stronger with more sun.
  - Number format: prefix none, suffix ` h`

**Data**

```json
{"categories":["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],
  "series":[{"name":"Sunshine","values":[0, 38, 124, 173, 226, 232, 217, 161, 102, 64, 3, 0]}]}
```

**Sources**

1. https://www.smhi.se/pd/klimat/pdf_stats/month/SMHI_vov_precipitation_sunshine_jan25.pdf (and the matching `feb25` to `dec25` files) — SMHI's monthly climate reports. Each lists Abisko's sunshine normal for 1991–2020 in whole hours. Together they give the 12 values used. Read 2026-12-23.
2. https://www.smhi.se/pd/klimat/pdf_stats/year/SMHI_vov_precipitation_sunshine_25.pdf — SMHI's 2025 annual report. Abisko's annual normal is 1,340 hours. Read 2026-12-23.
3. https://www.ncei.noaa.gov/data/oceans/archive/arc0216/0253808/1.1/data/0-data/Region-6-WMO-Normals-9120/Sweden/CSV/Abisko_Aut_02022.csv — NOAA NCEI archive of the WMO 1991–2020 climate normals, station Abisko Aut (WMO 02022). It gives the same months to one decimal, with 30 years in every month and an annual total of 1,339.7 hours. Read 2026-12-23.
4. https://opendata.dwd.de/climate_environment/CDC/observations_global/CLIMAT/multi_annual/sunshine_duration/1991_2020.txt — Deutscher Wetterdienst's global sunshine normals for 1991–2020. Its row for station 02022 matches NOAA's to the decimal. Read 2026-12-23.

**Notes**

- Why not Tromsø: MET Norway's report on the 1991–2020 normals (METreport 05/2021) covers temperature and precipitation only. Norway sent no sunshine normals to the WMO 1991–2020 set held by NOAA. The only Tromsø sunshine normals found were for 1961–1990, in DWD's file, with no second source to confirm them. Wikipedia's 1991–2020 sunshine row for Tromsø gives no traceable primary source.
- Abisko is a good swap. It lies at 68.35°N, about 140 km south of Tromsø (from the station coordinates). SMHI's sunshine record there starts in 1913.
- Values are SMHI's whole hours. NOAA and DWD give one decimal, for example 232.3 for June, and every month rounds to SMHI's number.
- NOAA and DWD most likely both took their values from Sweden's own submission, so SMHI is the primary source. The three publishers still agree on every month.
- Fun fact (single source, SMHI's December 2025 report): the highest December total in Abisko since 1913 is 0 hours. Keep it out of the copy unless a second source is found.
- Builder changes needed:
  - suffix " mm" becomes " h"
  - tooltip "Rainfall" becomes "Sunshine"
  - the table caption changes to match
- Two months are 0 and November is 3, so those wedges will be empty or nearly so. That is the point of the chart. Check that the colour scale handles a minimum of 0.

---

### Parliament chart (`parliament-chart`)

- **Identity:** slug `parliament-chart`; FusionCharts `scatter` chart; variant `parliament` in `src/lib/builders/creative-xy.ts`.
- **Confirmed:** yes
- **Topic:** Every National Olympic Committee recognised by the IOC, grouped by its continental association. A hemicycle of 206 seats, one dot per committee, reads like an assembly of the Olympic world with no politics involved.
- **Suggested copy:**
  - Caption: Every National Olympic Committee, by continent
  - Subtitle: `Source: IOC, continental Olympic associations`
  - Axes: none. Each dot is one National Olympic Committee and colour shows its continental association.
  - Number format: prefix `none`, suffix `none` (tooltips read "54 committees")

**Data**

```json
{"groups": ["Africa", "Americas", "Asia", "Europe", "Oceania"], "seats": [54, 41, 44, 50, 17]}
```

**Sources**

1. https://www.olympics.com/ioc/national-olympic-committees — IOC: "There are 206 NOCs", with all 206 listed. The live page timed out, so I read the Wayback Machine copy of 27 October 2026 (web.archive.org/web/20261027001741/https://www.olympics.com/ioc/national-olympic-committees). Read 2026-12-23.
2. https://www.eurolympic.org/enocs/ — European Olympic Committees: 50 member committees listed. Read 2026-12-23.
3. https://www.panamsports.org/comites-olimpicos-nacionales/miembros/ — Panam Sports: "se compone de 41 países miembros". Read 2026-12-23.
4. https://oca.asia/ — Olympic Council of Asia: 45 member committees. Read 2026-12-23.
5. https://www.oceanianoc.org/ — Oceania National Olympic Committees: 17 full members, plus 6 associate members. Read 2026-12-23.
6. https://africaolympic.com/?p=6462 — ANOCA: "ANOCA has 54 national Olympic committees". Olympedia agrees: https://www.olympedia.org/organizations/290. Read 2026-12-23.
7. https://en.wikipedia.org/wiki/National_Olympic_Committee — committee lists grouped by continent, used only for the script cross-check below. Read 2026-12-23.

**Notes**

- Check by script: every name on the IOC's list of 206 was matched to its continent in the Wikipedia lists. The script's counts match the data above and sum to 206. Each one also matches the association's own count.
- Asia is 44, not the 45 that the Olympic Council of Asia gives. The council also counts Macau, China, which the IOC does not recognise, and Macau is not on the IOC's list. In the same way, only Oceania's 17 full members are on the IOC's list.
- The count follows the IOC's list as published. That list counts every recognised committee, including any under a temporary suspension.
- "Americas" is Panam Sports, which names its region America. The Refugee Olympic Team is not a National Olympic Committee, so it has no seat.
- The majority line means nothing here. Drop it, or replace the label with "206 National Olympic Committees" at the centre.
- Builder changes:
  - 5 groups instead of 6, so the colour list needs 5 entries.
  - 206 seats instead of 151. With 8 rows the dots get crowded, so 10 rows or a smaller `anchorRadius` will read better.
  - Legend names such as "Africa (54)" work as they are. Tooltips should say "committees" instead of "seats".
- Use palette colours rather than Olympic ring colours, so the chart doesn't suggest that each ring stands for one continent.

---

### Beeswarm Plot (`beeswarm-plot`)

- **Identity:** slug `beeswarm-plot`; FusionCharts `scatter` chart; variant `beeswarm` in `src/lib/builders/creative-xy.ts`.
- **Confirmed:** yes
- **Topic:** The age of every laureate of the three science Nobel Prizes and the economics prize on the day of the award, 2010–2026. One dot per laureate shows both the typical age and the rare very young or very old winners.
- **Suggested copy:**
  - Caption: How old Nobel laureates are on award day
  - Subtitle: `Source: Nobel Prize API, Wikidata`
  - Axes: x is "Prize category"; y is "Age on 10 December (years)", 30 to 100. Colour shows the category.
  - Number format: prefix `none`, suffix `none` (tooltip: "Konstantin Novoselov, Physics 2010: 36 years")

**Data**

```json
{"groups":["Physics", "Chemistry", "Medicine", "Economics"],
"span":"2010–2026",
"ages":[
 [52, 36, 52, 44, 41, 68, 68, 81, 84, 85, 54, 60, 56, 72, 82, 65, 73, 85, 81, 77, 96, 74, 59, 84, 77, 53, 89, 68, 55, 90, 90, 73, 75, 80, 77, 82, 61, 65, 91, 77, 83, 72, 67, 82],
 [79, 75, 80, 70, 69, 57, 83, 66, 73, 54, 51, 61, 77, 69, 69, 72, 74, 65, 75, 77, 72, 62, 77, 67, 97, 77, 71, 51, 56, 53, 53, 56, 68, 81, 62, 80, 78, 62, 48, 39, 74, 88, 60, 95, 76],
 [85, 53, 70, 68, 79, 50, 63, 64, 57, 75, 51, 52, 85, 80, 84, 71, 72, 73, 68, 70, 76, 62, 65, 63, 85, 71, 68, 66, 54, 67, 68, 64, 71, 72, 64, 65, 74, 55, 71, 73],
 [70, 71, 62, 68, 69, 60, 89, 74, 61, 67, 61, 70, 68, 67, 72, 77, 63, 58, 47, 55, 72, 83, 65, 61, 58, 68, 69, 67, 77, 57, 61, 64, 79, 69, 79, 83, 71]
],
"names":[
 ["Andre Geim", "Konstantin Novoselov", "Saul Perlmutter", "Brian P. Schmidt", "Adam G. Riess", "Serge Haroche", "David J. Wineland", "François Englert", "Peter Higgs", "Isamu Akasaki", "Hiroshi Amano", "Shuji Nakamura", "Takaaki Kajita", "Arthur B. McDonald", "David J. Thouless", "F. Duncan M. Haldane", "J. Michael Kosterlitz", "Rainer Weiss", "Barry C. Barish", "Kip S. Thorne", "Arthur Ashkin", "Gérard Mourou", "Donna Strickland", "James Peebles", "Michel Mayor", "Didier Queloz", "Roger Penrose", "Reinhard Genzel", "Andrea Ghez", "Syukuro Manabe", "Klaus Hasselmann", "Giorgio Parisi", "Alain Aspect", "John Clauser", "Anton Zeilinger", "Pierre Agostini", "Ferenc Krausz", "Anne L’Huillier", "John J. Hopfield", "Geoffrey Hinton", "John Clarke", "Michel H. Devoret", "John M. Martinis", "Francis Halzen"],
 ["Richard F. Heck", "Ei-ichi Negishi", "Akira Suzuki", "Dan Shechtman", "Robert J. Lefkowitz", "Brian Kobilka", "Martin Karplus", "Michael Levitt", "Arieh Warshel", "Eric Betzig", "Stefan W. Hell", "William E. Moerner", "Tomas Lindahl", "Paul Modrich", "Aziz Sancar", "Jean-Pierre Sauvage", "Sir J. Fraser Stoddart", "Bernard L. Feringa", "Jacques Dubochet", "Joachim Frank", "Richard Henderson", "Frances H. Arnold", "George P. Smith", "Sir Gregory P. Winter", "John B. Goodenough", "M. Stanley Whittingham", "Akira Yoshino", "Emmanuelle Charpentier", "Jennifer A. Doudna", "Benjamin List", "David W.C. MacMillan", "Carolyn Bertozzi", "Morten Meldal", "K. Barry Sharpless", "Moungi Bawendi", "Louis Brus", "Aleksey Yekimov", "David Baker", "Demis Hassabis", "John Jumper", "Susumu Kitagawa", "Richard Robson", "Omar M. Yaghi", "Henri B. Kagan", "Kenso Soai"],
 ["Robert G. Edwards", "Bruce A. Beutler", "Jules A. Hoffmann", "Ralph M. Steinman", "Sir John B. Gurdon", "Shinya Yamanaka", "James E. Rothman", "Randy W. Schekman", "Thomas C. Südhof", "John O'Keefe", "May-Britt Moser", "Edvard I. Moser", "William C. Campbell", "Satoshi Ōmura", "Tu Youyou", "Yoshinori Ohsumi", "Jeffrey C. Hall", "Michael Rosbash", "Michael W. Young", "James P. Allison", "Tasuku Honjo", "William G. Kaelin Jr", "Sir Peter J. Ratcliffe", "Gregg L. Semenza", "Harvey J. Alter", "Michael Houghton", "Charles M. Rice", "David Julius", "Ardem Patapoutian", "Svante Pääbo", "Katalin Karikó", "Drew Weissman", "Victor Ambros", "Gary Ruvkun", "Mary E. Brunkow", "Fred Ramsdell", "Shimon Sakaguchi", "Karl Deisseroth", "Peter Hegemann", "Georg Nagel"],
 ["Peter A. Diamond", "Dale T. Mortensen", "Christopher A. Pissarides", "Thomas J. Sargent", "Christopher A. Sims", "Alvin E. Roth", "Lloyd S. Shapley", "Eugene F. Fama", "Lars Peter Hansen", "Robert J. Shiller", "Jean Tirole", "Angus Deaton", "Oliver Hart", "Bengt Holmström", "Richard H. Thaler", "William D. Nordhaus", "Paul M. Romer", "Abhijit Banerjee", "Esther Duflo", "Michael Kremer", "Paul R. Milgrom", "Robert B. Wilson", "David Card", "Joshua D. Angrist", "Guido W. Imbens", "Ben Bernanke", "Douglas Diamond", "Philip Dybvig", "Claudia Goldin", "Daron Acemoglu", "Simon Johnson", "James A. Robinson", "Joel Mokyr", "Philippe Aghion", "Peter Howitt", "Robert E. Hall", "Michael Woodford"]
]}
```

**Sources**

1. https://api.nobelprize.org/2.1/laureates?nobelPrizeYear=2010&yearTo=2026&nobelPrizeCategory=phy&limit=300 (and the same query with `che`, `med` and `eco`) — the Nobel Prize API 2.1: laureates, award years and birth dates. Read 2026-12-23.
2. https://query.wikidata.org/sparql (date of birth, P569, for each laureate's Wikidata item, plus wbgetentities for four items the query missed) — Wikidata birth dates, compared with source 1 by script. Read 2026-12-23.
3. https://www.nobelprize.org/prizes/chemistry/2019/goodenough/facts/ — John B. Goodenough, born 25 July 1922, Chemistry 2019 (age 97, the oldest here). Read 2026-12-23.
4. https://www.nobelprize.org/prizes/physics/2010/novoselov/facts/ — Konstantin Novoselov, born 23 August 1974, Physics 2010 (age 36, the youngest here). Read 2026-12-23.

**Notes**

- Counts per group (166 dots in all):
  - Physics 44
  - Chemistry 45
  - Medicine 40
  - Economics 37
- No single span gives 40 everywhere; 2010–2026 is the closest. The builder needs to handle groups of different sizes; today's median uses fixed indexes 19 and 20.
- The 2026 prizes are included, since they were awarded on 10 December 2026. If the demo should avoid the newest year, 2009–2025 gives 46, 46, 40 and 37 in the same group order.
- Age is age on 10 December of the award year. Henri Kagan (born 15 December 1930) is 95, not 96, and Peter Hegemann (born 11 December 1954) is 71.
- Youngest: Konstantin Novoselov, 36 (Physics 2010). Oldest: John B. Goodenough, 97 (Chemistry 2019).
- Median ages:
  - Physics 73.5
  - Chemistry 70
  - Medicine 68
  - Economics 68
- Birth-date check: every full date in the Nobel API matched Wikidata except Ardem Patapoutian (1 or 2 October 1967); his age is 54 either way. Wikidata holds two dates for Isamu Akasaki and for Alvin Roth; both give the same age.
- 17 laureates have only a birth year in the Nobel API. For 15 of them, Wikidata gives a full date in the same year, and that date sets the age. John Jumper's Wikidata date is 1 January 1985, which may be a placeholder; his age is 39 unless he was born after 10 December.
- Michael Houghton (1949) and David Card (1956) have only a year in both sources. Their ages assume a birthday before 10 December, so each could be one year too high.
- Michael Woodford has a full date only in the Nobel API (4 November 1955); Wikidata gives the year, which matches.
- Names are the Nobel API "knownName" values, in award-year order, matching the ages index for index.
- The y-axis should run 30–100 instead of $30K–$150K. Ages are whole numbers, so many dots tie; the swarm spreads wider than with salaries.

---

### Polar Scatter (`polar-scatter`)

- **Identity:** slug `polar-scatter`; FusionCharts `scatter` chart drawn as polar coordinates; variant `polar` in `src/lib/builders/creative-xy.ts`.
- **Confirmed:** yes (December replaces January, whose many calm hours the two sources count differently)
- **Topic:** The daily wind at Mumbai airport in December and July 2025. In the dry season a light breeze blows from the east. In July the monsoon wind blows steadily from the west and south-west at almost twice the speed. One dot per day makes the two clusters point opposite ways.
- **Suggested copy:**
  - Caption: Mumbai's winds, December versus July 2025
  - Subtitle: `Source: Iowa Environmental Mesonet, Meteostat`
  - Axes: none (polar). Angle is the daily mean direction the wind came from, in degrees from north. Distance from the centre is the daily mean speed in km/h, with rings at 10, 20 and 30. Colour is the month.
  - Number format: prefix none, suffix ` km/h`

**Data**

```json
{"seasons":[
  {"name":"December 2025","readings":[
    [68,10],[67,9],[65,10],[65,11],[65,10],[66,12],[76,10],[75,10],[73,9],[65,9],[80,10],[116,11],[111,10],[102,11],[90,10],[96,13],
    [94,11],[108,9],[96,11],[85,11],[111,13],[91,11],[75,11],[91,14],[107,11],[91,9],[105,10],[110,10],[97,10],[131,10],[344,10]]},
  {"name":"July 2025","readings":[
    [253,19],[257,19],[246,21],[242,21],[249,22],[245,24],[239,21],[237,20],[246,18],[242,19],[249,19],[255,20],[260,18],[247,18],[268,16],[260,18],
    [267,15],[262,16],[255,17],[229,12],[190,9],[241,12],[250,13],[242,17],[261,20],[262,25],[252,27],[243,25],[246,24],[238,20],[236,22]]}
]}
```

**Sources**

1. https://mesonet.agron.iastate.edu/request/download.phtml?network=IN__ASOS — Iowa Environmental Mesonet METAR archive. Half-hourly reports for Mumbai Santacruz (VABB) in December and July 2025, in India time, were downloaded from its `asos.py` service. Daily values were computed from them. Read 2026-12-23.
2. https://meteostat.net/en/station/43003 — Meteostat, station Bombay / Santacruz (WMO 43003, ICAO VABB). Its daily file (`bulk.meteostat.net/v2/daily/43003.csv.gz`) is a separate compilation built from NOAA and DWD feeds. December: directions agree on all 27 days it gives within 25°, mean gap 5.8°, and speeds within 1.0 km/h. July: directions agree on all 31 days within 7.5°, and speeds within 2.9 km/h. Read 2026-12-23.
3. https://www.ncei.noaa.gov/oa/global-historical-climatology-network/hourly/access/by-year/2025/psv/GHCNh_INI0000VABB_2025.psv — NOAA NCEI, hourly observations at Mumbai airport (GHCNh). Meteostat has no direction for 3, 20, 21 and 22 December; NOAA's directions for those days agree within 3.1°. Read 2026-12-23.
4. https://mausam.imd.gov.in/responsive/pdf_viewer_css/met1/Chapter-1%20page%205-9/Chapter-1%20page%205-9.pdf — India Meteorological Department, monograph on the northeast monsoon, chapter 1. It describes southwesterly monsoon winds from June to September and the seasonal reversal to northeasterlies after it. Read 2026-12-23.

**Notes**

- Method: each day runs midnight to midnight, India time. Direction is the mean of the half-hourly directions as unit vectors, leaving out calm and variable reports. Speed is the plain mean of all reports, calms included, converted from knots at 1.852.
- Why December: January has 409 calm reports, and Meteostat counts a calm as a wind from 0°, so its January directions sit closer to north. December has 98 calms, and every month from June to December agrees well. December agrees best of the dry-season months.
- Summary for the table: December's most common direction is E (22 of 31 days on the 8-point compass, NE on 6) and its mean speed is 10.5 km/h. July's are W and SW (15 days each), at 18.9 km/h.
- The unit-vector mean matches Meteostat better than a speed-weighted mean. July's directions moved by up to 4° from the first version for that reason.
- All three sources compile the same airport reports, but they are separate publishers, and none copies another.

---

### Spiral Plot (`spiral-plot`)

- **Identity:** slug `spiral-plot`; FusionCharts `scatter` chart drawn as a spiral; variant `spiral` in `src/lib/builders/creative-xy.ts`.
- **Confirmed:** yes
- **Topic:** Weekly mean temperature at De Bilt, the Netherlands, for every week from 2021 to 2025. One turn per year lines the same weeks up, so each winter and summer sits next to the one before.
- **Suggested copy:**
  - Caption: Five years of weekly temperatures in De Bilt
  - Subtitle: `Source: KNMI, NOAA NCEI`
  - Axes: none (polar). Angle is the week of the year, with one turn a year starting at the top. Distance from the centre grows week by week, so 2021 is the inner ring and 2025 the outer one. Colour and dot size show the temperature band in °C.
  - Number format: prefix none, suffix `°C`

**Data**

```json
{"station":"De Bilt, Netherlands (KNMI 260)","start":2021,"weeks":[
    1.8, 3.0, 5.4, 3.3, 3.8, -4.3, 8.2, 9.4, 3.5, 6.6, 5.2, 7.6, 9.4,
    4.7, 5.6, 8.0, 8.2, 9.6, 12.3, 11.5, 11.8, 18.4, 18.0, 20.5, 16.2, 17.1,
    17.8, 19.0, 18.2, 17.2, 16.6, 17.7, 16.9, 16.7, 16.3, 18.2, 15.9, 15.0, 13.5,
    11.4, 11.1, 11.0, 12.1, 7.8, 9.0, 8.6, 4.5, 5.1, 4.6, 8.0, 1.0, 10.5,
    5.2, 3.5, 4.8, 5.8, 7.1, 6.4, 8.5, 5.6, 4.2, 7.9, 7.7, 9.5, 4.6,
    7.6, 11.3, 12.5, 8.6, 11.9, 15.8, 16.5, 13.6, 14.2, 16.1, 17.6, 18.1, 17.6,
    16.8, 18.5, 21.3, 18.3, 19.0, 21.9, 19.8, 20.1, 18.7, 18.1, 14.6, 11.9, 11.0,
    12.5, 11.4, 13.1, 15.1, 11.5, 10.5, 6.3, 7.2, 4.3, 2.5, -2.7, 8.8, 9.4,
    9.6, 8.2, 1.4, 2.7, 7.5, 3.3, 7.5, 5.7, 3.3, 2.6, 9.4, 10.0, 8.3,
    7.1, 9.3, 10.1, 8.7, 12.7, 14.5, 12.8, 13.8, 14.3, 19.1, 21.2, 21.3, 18.1,
    18.9, 19.7, 17.0, 17.2, 16.4, 17.7, 19.6, 18.2, 15.4, 21.0, 17.4, 15.8, 16.3,
    16.2, 14.9, 11.1, 10.8, 10.6, 8.3, 9.4, 7.0, 1.1, 4.2, 8.1, 9.2, 9.0,
    6.4, -0.1, 0.6, 7.3, 8.0, 8.1, 9.8, 7.7, 7.5, 6.8, 9.9, 9.5, 9.2,
    13.0, 13.8, 7.3, 8.0, 14.3, 15.3, 17.4, 15.4, 14.6, 13.6, 13.3, 16.3, 20.4,
    15.4, 17.2, 19.8, 18.6, 20.2, 20.4, 20.7, 17.8, 18.8, 20.5, 12.3, 16.5, 13.4,
    10.2, 11.9, 13.5, 12.3, 10.8, 6.7, 8.7, 4.9, 6.7, 7.0, 4.5, 8.0, 4.9,
    4.5, 3.0, 1.6, 3.3, 4.3, 3.2, 1.6, 5.7, 6.1, 6.7, 4.5, 10.2, 8.2,
    10.7, 10.5, 11.2, 11.5, 15.0, 12.8, 14.5, 12.9, 16.1, 14.9, 18.6, 19.4, 19.9,
    20.7, 18.2, 19.6, 18.7, 17.6, 18.0, 20.6, 16.8, 17.9, 17.7, 15.0, 16.7, 11.7,
    11.6, 14.1, 12.0, 11.4, 10.5, 11.1, 9.6, 3.2, 6.2, 7.2, 9.6, 7.9, 1.3
  ]}
```

**Sources**

1. https://www.knmi.nl/nederland-nu/klimatologie/daggegevens — KNMI daily data for De Bilt (station 260), file `etmgeg_260.zip`. The weekly values are means of its daily mean temperature (TG, from 24 hourly readings). All 1,820 days are present. Read 2026-12-23.
2. https://registry.opendata.aws/noaa-gsod/ — NOAA Global Surface Summary of the Day, station 06260099999 (De Bilt), from the `noaa-gsod-pds` bucket. It is an independent compilation built from the synoptic reports. For the 239 weeks it covers with at least 6 days, the weekly means match KNMI's with a mean gap of 0.08°C. 229 weeks are within 0.3°C, and the largest gap is 0.9°C. Read 2026-12-23.
3. https://opendata.dwd.de/climate_environment/CDC/observations_global/CLIMAT/monthly/qc/air_temperature_mean/recent/06260.txt — Deutscher Wetterdienst's archive of CLIMAT monthly means for De Bilt. Its 2025 monthly means equal the KNMI daily data averaged by month for all 12 months. This covers the late-2025 weeks that GSOD lacks. Read 2026-12-23.
4. https://www.ncei.noaa.gov/oa/global-historical-climatology-network/hourly/access/by-year/2025/psv/GHCNh_NLI0000EHDB_2025.psv — NOAA NCEI, hourly observations at De Bilt (GHCNh, the successor to ISD), built from the station's synoptic reports, raw text included, to 31 Dec 2025. Daily means of its 24 hourly readings match KNMI's TG within 0.05°C on all 113 complete days. Read 2026-12-23.
5. https://www.ogimet.com/cgi-bin/getsynop?block=06260&begin=202508300000&end=202509022300 — Ogimet's archive of the same synoptic reports, for 30 Aug to 2 Sep 2025, which GHCNh lacks. On the 37 hours both hold a reading, they match exactly. Read 2026-12-23.

**Notes**

- Week mapping: the 260 points are ISO weeks 2021-W01 to 2025-W52, Monday 4 Jan 2021 to Sunday 28 Dec 2025. None of the ISO years 2021 to 2025 has a week 53, so nothing is merged or dropped. 1–3 Jan 2021 belong to ISO week 2020-W53 and are left out. 29–31 Dec 2025 belong to 2026-W01 and are left out too.
- Each value is the plain mean of 7 daily means, rounded to 0.1°C.
- NOAA GSOD stops on 24 Aug 2025 for this station. The last 18 weeks, W35 to W52, are confirmed by weekly means built from NOAA's hourly synoptic reports (source 4), filled from Ogimet (source 5) for four days. 14 of the 18 weeks match KNMI exactly, and all are within 0.1°C. The DWD's monthly means agree as well.
- Meteostat is not used for these weeks. Its De Bilt temperatures after August 2025 come from a DWD forecast model, not from observations.
- Why De Bilt and not Berlin: DWD's Berlin-Tempelhof record is complete, but NOAA has no GSOD record for Tempelhof in these years. Its GHCN-Daily record for 2021–2025 is relayed from DWD through ECA&D, so it is not independent. De Bilt has a separate NOAA record.
- Band counts: 39 weeks below 5°C, 105 from 5 to 12°C, 92 from 12 to 19°C, and 24 at 19°C or more.
- Year summary for the table:
  - 2021: coldest week −4.3°C (week 6, February), warmest 20.5°C (week 24), mean 10.5°C
  - 2022: coldest −2.7°C (week 50), warmest 21.9°C (week 32), mean 11.6°C
  - 2023: coldest 1.1°C (week 48), warmest 21.3°C (week 25), mean 11.8°C
  - 2024: coldest −0.1°C (week 2), warmest 20.7°C (week 33), mean 11.8°C
  - 2025: coldest 1.3°C (week 52), warmest 20.7°C (week 27), mean 11.5°C
- No builder change needed beyond swapping the generated temperatures for this list. The month labels around the rim still fit, as ISO week 1 starts within a few days of 1 January.

---

### Pictogram (`pictogram`)

- **Identity:** slug `pictogram`; FusionCharts `dragnode` chart with image nodes; variant `pictogram` in `src/lib/builders/creative-kpi.ts`.
- **Confirmed:** yes. Third pass: replaces Copenhagen's bike trips, which only the City publishes.
- **Topic:** about 1 in 10 people is left-handed. Forty person icons, four of them coloured, make the share easy to see, and the icons are people again rather than trips.
- **Copy:** caption "About 1 in 10 people is left-handed"; source line `Psychological Bulletin and Scientific Reports`; headline "4 of 40 people are left-handed".

**Data**

```json
{"total": 40, "highlighted": 4, "share": 10, "label": "Left-handed", "rest": "Right-handed or both", "unit": "people", "trait": "are left-handed"}
```

**Sources**

1. https://research-repository.st-andrews.ac.uk/bitstream/handle/10023/19889/Papadatou_Pastou_2020_Prevalence_of_left_handedness_PB_AAM.pdf?sequence=1 — Papadatou-Pastou and others, "Human handedness: a meta-analysis", Psychological Bulletin (2020): 200 studies and 2,396,170 people give a best estimate of 10.6%, between 9.3% and 18.1% with the strictest and loosest definitions. Read 2026-12-23.
2. https://pmc.ncbi.nlm.nih.gov/articles/PMC6461639/ — de Kovel and Francks, "The molecular genetics of hand preference revisited", Scientific Reports (2019): of 331,037 UK Biobank adults, 31,856 are left-handed, 9.6%. Read 2026-12-23.

**Notes**

- Both round to 4 of 40 icons (10%). The two studies come from different research groups and mostly different people. One study in the meta-analysis drew on UK Biobank records.
- Builder changes: the headline, legend and tooltips come from the data (`label`, `rest`, `unit` and `trait`), not from words about trips.

---

### Packed bubble chart (`packed-bubble`)

- **Identity:** slug `packed-bubble`; FusionCharts `bubble` chart with packed circles; variant `packed` in `src/lib/builders/creative-relations.ts`.
- **Confirmed:** yes
- **Topic:** Total medals won at the Paris 2024 Olympic Games by the 22 teams with the most medals. Circle area shows medal totals at a glance. Each circle is drawn in its team's flag, with the continent in the tooltip.
- **Suggested copy:**
  - Caption: Paris 2024: medals won by the top 22 teams
  - Subtitle: `Source: olympics.com, Olympedia`
  - Axes: none. Circle area is total medals. Flags are drawn as annotation layers pinned to each bubble, since FusionCharts' bubble takes one colour per point.
  - Number format: prefix `none`, suffix ` medals`

**Data**

```json
[
  {"name": "United States", "group": "Americas", "value": 126},
  {"name": "China", "group": "Asia", "value": 91},
  {"name": "Great Britain", "group": "Europe", "value": 65},
  {"name": "France", "group": "Europe", "value": 64},
  {"name": "Australia", "group": "Oceania", "value": 53},
  {"name": "Japan", "group": "Asia", "value": 45},
  {"name": "Italy", "group": "Europe", "value": 40},
  {"name": "Netherlands", "group": "Europe", "value": 34},
  {"name": "Germany", "group": "Europe", "value": 33},
  {"name": "South Korea", "group": "Asia", "value": 32},
  {"name": "Canada", "group": "Americas", "value": 27},
  {"name": "New Zealand", "group": "Oceania", "value": 20},
  {"name": "Brazil", "group": "Americas", "value": 20},
  {"name": "Hungary", "group": "Europe", "value": 19},
  {"name": "Spain", "group": "Europe", "value": 18},
  {"name": "Uzbekistan", "group": "Asia", "value": 13},
  {"name": "Iran", "group": "Asia", "value": 12},
  {"name": "Ukraine", "group": "Europe", "value": 12},
  {"name": "Sweden", "group": "Europe", "value": 11},
  {"name": "Kenya", "group": "Africa", "value": 11},
  {"name": "Belgium", "group": "Europe", "value": 10},
  {"name": "Poland", "group": "Europe", "value": 10}
]
```

**Sources**

1. https://www.olympics.com/en/olympic-games/paris-2024/medals — the IOC's official Paris 2024 medal table. The live page timed out, so I read three Wayback Machine copies, the latest from 24 September 2026. All three give identical counts. Read 2026-12-23.
2. https://www.olympedia.org/editions/63/medal — Olympedia's list of medal winners for all 329 Paris 2024 events. A script tallied each team's medals. Read 2026-12-23.
3. https://www.thenewsmarket.com/news/ioc-executive-board-approves-medal-and-diploma-reallocation-for-london-2012-and-paris-2024-olympic-g/s/ed11a16e-c089-4dd6-8387-4a1bba62bdec — IOC press release of 26 June 2025: for Paris 2024 it reallocated only diplomas, in the equestrian team final. Read 2026-12-23.

**Notes**

- The two sources agree on every team's medal split, not only the top 22. Both give 1,044 medals in all.
- Teams are ranked by total medals. Ties are broken by golds and then silvers, as in the IOC table. The 22nd place is clean: Belgium and Poland have 10 and the next team, Romania, has 9.
- Medal split for tooltips (gold, silver, bronze):
  - United States 40, 44, 42
  - China 40, 27, 24
  - Great Britain 14, 22, 29
  - France 16, 26, 22
  - Australia 18, 19, 16
  - Japan 20, 12, 13
  - Italy 12, 13, 15
  - Netherlands 15, 7, 12
  - Germany 12, 13, 8
  - South Korea 13, 9, 10
  - Canada 9, 7, 11
  - New Zealand 10, 7, 3
  - Brazil 3, 7, 10
  - Hungary 6, 7, 6
  - Spain 5, 4, 9
  - Uzbekistan 8, 2, 3
  - Iran 3, 6, 3
  - Ukraine 3, 5, 4
  - Sweden 4, 4, 3
  - Kenya 4, 2, 5
  - Belgium 3, 1, 6
  - Poland 1, 4, 5
- Reallocations: the women's floor exercise bronze was reallocated to Ana Bărbosu of Romania in 2024. Both sources already show it that way. The IOC's June 2025 reallocation for Paris covered only diplomas in the equestrian team event, so no medal totals changed.
- Continents follow each team's continental Olympic association, as in the parliament demo. Iran and Uzbekistan are therefore in Asia.
- Kenya is 20th, so there are 5 groups, not 4. Europe has 11 of the 22 circles.
- Names are short English forms. The IOC uses Great Britain, Republic of Korea and Islamic Republic of Iran.
- Builder changes:
  - 5 groups instead of 4, so `PRODUCT_GROUPS` and the colour list need a fifth entry.
  - Values run from 10 to 126. Remove the `Math.max(60, …)` floor and the random nudge, or small teams will be distorted.
  - The tooltip "$…K in sales" should become "… medals".

---

### Venn diagram (`venn-diagram`)

- **Identity:** slug `venn-diagram`; FusionCharts `bubble` chart; variant `venn` in `src/lib/builders/creative-relations.ts`.
- **Confirmed:** yes
- **Topic:** Countries that have hosted the Olympic Games or the men's FIFA World Cup up to and including 2026, sorted by which of the three events they hosted. Three well-known sets with real, uneven overlaps, and 8 countries sit in the middle.
- **Suggested copy:**
  - Caption: Countries that hosted the Olympics and the World Cup
  - Subtitle: `Source: olympics.com, FIFA`
  - Axes: none. Each circle is one event and each region shows a count of countries. Circle size is not to scale.
  - Number format: prefix `none`, suffix `none` (tooltips read "8 countries")

**Data**

```json
{
  "sets": ["Summer Olympics", "Winter Olympics", "World Cup"],
  "regions": [
    {"name": "Summer Olympics only", "count": 5, "members": ["Australia", "Belgium", "Finland", "Greece", "Netherlands"]},
    {"name": "Winter Olympics only", "count": 3, "members": ["Austria", "Bosnia and Herzegovina", "Norway"]},
    {"name": "World Cup only", "count": 5, "members": ["Argentina", "Chile", "Qatar", "South Africa", "Uruguay"]},
    {"name": "Summer and Winter Olympics only", "count": 1, "members": ["China"]},
    {"name": "Summer Olympics and World Cup only", "count": 5, "members": ["Brazil", "Mexico", "Spain", "Sweden", "United Kingdom"]},
    {"name": "Winter Olympics and World Cup only", "count": 1, "members": ["Switzerland"]},
    {"name": "All three", "count": 8, "members": ["Canada", "France", "Germany", "Italy", "Japan", "Russia", "South Korea", "United States"]}
  ]
}
```

**Sources**

1. https://www.olympics.com/en/olympic-games — the IOC's list of all 59 Summer and Winter Games from Athens 1896 to Milano Cortina 2026, with Milano Cortina 2026 shown as a past Games. Read 2026-12-23.
2. https://www.britannica.com/sports/Olympic-Games — Britannica's "Sites of the modern Olympic Games" table with the host of every Summer and Winter Games. It gives Sarajevo 1984 as Yugoslavia, now in Bosnia and Herzegovina. Read 2026-12-23.
3. https://www.fifa.com/en/tournaments/mens/worldcup/canadamexicousa2026/articles/fontaine-mbappe-ronaldo-and-more-every-world-cup-top-scorer — FIFA article with one heading per edition, naming the host of all 23 World Cups from 1930 to 2026. Read 2026-12-23.
4. https://inside.fifa.com/tournament-organisation/fifa-world-cup-2026-by-the-numbers/host-cities — FIFA's 2026 review: 16 host cities across the three co-host countries. Read 2026-12-23.
5. https://www.britannica.com/sports/World-Cup-football — Britannica's results table with the host or hosts of every World Cup, including both co-hosted editions. Read 2026-12-23.

**Notes**

- Set totals, which the seven regions add up to:
  - Summer Olympics: 19 countries
  - Winter Olympics: 13 countries
  - World Cup: 19 countries
  - Any of the three: 28 countries
- Counting rule: each Games or tournament counts for the present-day country where its host city lies, and every co-host counts in full. Edge cases:
  - West Germany (Munich 1972, World Cup 1974) counts as Germany.
  - The Soviet Union (Moscow 1980) counts as Russia. If the Soviet Union were kept separate, Russia would move to "Winter Olympics and World Cup only". "All three" would drop to 7.
  - Yugoslavia (Sarajevo 1984) counts as Bosnia and Herzegovina. It lands in "Winter Olympics only" under either rule.
  - England (World Cup 1966) and Great Britain (London Olympics) both count as the United Kingdom.
  - Both co-hosts count for 2002. All three co-hosts count for 2026.
  - Stockholm held the 1956 equestrian events. Sweden already counts as a Summer host for 1912, so nothing changes.
- Both 2026 events had taken place by the read date. The 2026 World Cup is what moves Canada into "All three".
- Only men's World Cups count. Women's World Cups would add hosts such as China and Australia.
- Builder changes: the builder nudges sample counts at random (`vary(r.count / 10, …) * 10`). Use the exact counts with no nudge. Change "customers" to "countries" in the tooltips and table. Listing each region's members in its tooltip would make the demo richer.

---

### Arc diagram (`arc-diagram`)

- **Identity:** slug `arc-diagram`; FusionCharts `scatter` chart; variant `arc` in `src/lib/builders/creative-relations.ts`.
- **Confirmed:** yes (a third edition settles the two lines MIT prints in another order)
- **Topic:** Who answers whom in Shakespeare's comedy A Midsummer Night's Dream: 12 main characters and the 20 pairs who reply to each other most. The arcs reveal the play's four worlds and the few characters who link them.
- **Suggested copy:**
  - Caption: Who answers whom in A Midsummer Night's Dream
  - Subtitle: `Source: Folger Shakespeare, Project Gutenberg`
  - Axes: none. Characters sit on a line and each arc joins two characters. Arc thickness shows how many times one replies to the other.
  - Number format: prefix `none`, suffix ` replies`

**Data**

```json
{
  "cast": ["Egeus", "Theseus", "Hippolyta", "Hermia", "Lysander", "Demetrius", "Helena", "Puck", "Oberon", "Titania", "Bottom", "Quince"],
  "links": [
    [10, 11, 47], [3, 4, 36], [3, 6, 31], [7, 8, 29], [4, 5, 22],
    [1, 2, 22], [8, 9, 21], [5, 6, 20], [4, 6, 17], [3, 5, 16],
    [9, 10, 16], [1, 5, 15], [1, 4, 10], [0, 1, 9], [5, 7, 8],
    [1, 3, 8], [4, 7, 7], [1, 10, 5], [1, 11, 4], [0, 4, 4]
  ]
}
```

**Sources**

1. https://www.folger.edu/explore/shakespeares-works/a-midsummer-nights-dream/read/ — the Folger Shakespeare edition (eds. Barbara Mowat and Paul Werstine). I counted from its plain-text download, https://folger-main-site-assets.s3.amazonaws.com/uploads/2022/11/a-midsummer-nights-dream_TXT_FolgerShakespeare.txt. Read 2026-12-23.
2. https://shakespeare.mit.edu/midsummer/full.html — MIT's Complete Works of Shakespeare text of the whole play, an independent edition. Read 2026-12-23.
3. https://www.gutenberg.org/cache/epub/1514/pg1514.txt — Project Gutenberg's A Midsummer Night's Dream (ebook 1514), a modern text by its own Shakespeare team. Counted with the same rules, it equals the Folger on every pair, not only the top 20. Read 2026-12-23.
4. https://www.gutenberg.org/ebooks/2242 — Project Gutenberg's First Folio text (ebook 2242), used only for the order of the two disputed lines, which matches the Folger. Read 2026-12-23.

**Notes**

- Measure: a reply is a speech that comes straight after the other character's speech in the same scene. Replies are counted in both directions. Speeches in the play within the play count for the workman giving them, so Prologue counts as Quince and Pyramus as Bottom. Puck is the Folger's "Robin".
- Values are from the Folger, and Project Gutenberg's edition gives the same counts. MIT matches on 18 of the 20 links. Four pairs differ by 1, two of them below the cut, because the editions print two short lines in Act 5, scene 1 in opposite order. In the Folger, Demetrius says "And then came Pyramus" before Lysander says "And so the lion vanished". MIT has them the other way round:
  - Theseus and Demetrius: Folger 15, MIT 14
  - Theseus and Lysander: Folger 10, MIT 11
  - Demetrius and Bottom: Folger 3, MIT 4, which just misses the cut in the Folger
  - Lysander and Bottom: Folger 1, MIT 0, which is below the cut in both
- Selection: 37 pairs reply to each other at least once in the Folger, 36 in MIT. The data keeps the 20 with 4 or more replies, and all 12 characters stay linked. A speech that follows another across an exit still counts. That only creates a few 1s, all far below the cut.
- Cast order keeps each group together, so the strongest arcs are short. From left to right:
  - the court (indices 0 to 2)
  - the lovers (3 to 6)
  - the fairies (7 to 9)
  - the workmen (10 and 11)
- Why not shared scenes: the play has only 9 scenes. 65 of the 66 pairs share at least one scene, and values only run from 1 to 6. With 4 or more shared scenes as the cut, the court has no links at all. Both editions do agree exactly on who is on stage in each scene, counting speech headings plus names in stage directions (x = on stage):

  ```
  scene  Eg Th Hi He Ly De Hl Pu Ob Ti Bo Qu
  1.1     x  x  x  x  x  x  x  .  .  .  .  .
  1.2     .  .  .  .  .  .  .  .  .  .  x  x
  2.1     .  .  .  .  .  x  x  x  x  x  .  .
  2.2     .  .  .  x  x  x  x  x  x  x  .  .
  3.1     .  .  .  .  .  .  .  x  .  x  x  x
  3.2     .  .  .  x  x  x  x  x  x  .  .  .
  4.1     x  x  x  x  x  x  x  x  x  x  x  .
  4.2     .  .  .  .  .  .  .  .  .  .  x  x
  5.1     .  x  x  x  x  x  x  x  x  x  x  x
  ```

  Hermia and Helena are on stage in 5.1 but never speak there.
- Builder changes:
  - Tooltips and table should say "replies" instead of "scenes together".
  - Values run from 4 to 47, so `lineThickness: 1 + n / 2` would draw a 24-pixel arc. Something like `1 + n / 6` keeps the widest arc near 9 pixels.
  - The longest arc (Theseus to Quince) has a radius of 5, which fits the current `yAxisMaxValue` of 6.

---

### Network Graph (`network-graph`)

- **Identity:** slug `network-graph`; FusionCharts `dragnode` chart with a force layout; variant `network` in `src/lib/builders/creative-relations.ts`.
- **Confirmed:** yes (the four groups are now the published ones)
- **Topic:** Who spends time with whom among 62 bottlenose dolphins in Doubtful Sound, New Zealand, observed 1994–2001. A force layout pulls the close-knit groups apart on its own, which is the point of a network graph.
- **Suggested copy:**
  - Caption: Who swims with whom in Doubtful Sound
  - Subtitle: `Source: Lusseau et al. 2003, M. Newman, KONECT`
  - Axes: none. Each dot is a dolphin and each line a frequent companionship. Colour shows the dolphin's community.
  - Number format: prefix `none`, suffix `none`

**Data**

```json
{"groups":["Community 1","Community 2","Community 3","Community 4"],
"nodes":[
{"name":"Beak","group":3},{"name":"Beescratch","group":0},{"name":"Bumper","group":3},{"name":"CCL","group":1},{"name":"Cross","group":2},{"name":"DN16","group":0},
{"name":"DN21","group":0},{"name":"DN63","group":0},{"name":"Double","group":1},{"name":"Feather","group":0},{"name":"Fish","group":3},{"name":"Five","group":2},
{"name":"Fork","group":1},{"name":"Gallatin","group":0},{"name":"Grin","group":1},{"name":"Haecksel","group":2},{"name":"Hook","group":1},{"name":"Jet","group":0},
{"name":"Jonah","group":2},{"name":"Knit","group":0},{"name":"Kringel","group":1},{"name":"MN105","group":2},{"name":"MN23","group":0},{"name":"MN60","group":2},
{"name":"MN83","group":2},{"name":"Mus","group":0},{"name":"Notch","group":0},{"name":"Number1","group":0},{"name":"Oscar","group":3},{"name":"Patchback","group":2},
{"name":"PL","group":3},{"name":"Quasi","group":0},{"name":"Ripplefluke","group":0},{"name":"Scabs","group":1},{"name":"Shmuddel","group":1},{"name":"SMN5","group":2},
{"name":"SN100","group":1},{"name":"SN4","group":1},{"name":"SN63","group":1},{"name":"SN89","group":1},{"name":"SN9","group":1},{"name":"SN90","group":0},
{"name":"SN96","group":3},{"name":"Stripes","group":1},{"name":"Thumper","group":1},{"name":"Topless","group":2},{"name":"TR120","group":1},{"name":"TR77","group":3},
{"name":"TR82","group":0},{"name":"TR88","group":1},{"name":"TR99","group":1},{"name":"Trigger","group":2},{"name":"TSN103","group":1},{"name":"TSN83","group":1},
{"name":"Upbang","group":0},{"name":"Vau","group":2},{"name":"Wave","group":0},{"name":"Web","group":0},{"name":"Whitetip","group":1},{"name":"Zap","group":1},
{"name":"Zig","group":0},{"name":"Zipfel","group":1}
],"links":[
[0,10],[0,14],[0,15],[0,40],[0,42],[0,47],[1,17],[1,19],[1,26],[1,27],[1,28],[1,36],[1,41],[1,54],
[2,10],[2,42],[2,44],[2,61],[3,8],[3,14],[3,59],[4,51],[5,9],[5,13],[5,56],[5,57],[6,9],[6,13],
[6,17],[6,54],[6,56],[6,57],[7,19],[7,27],[7,30],[7,40],[7,54],[8,20],[8,28],[8,37],[8,45],[8,59],
[9,13],[9,17],[9,32],[9,41],[9,57],[10,29],[10,42],[10,47],[11,51],[12,33],[13,17],[13,32],[13,41],[13,54],
[13,57],[14,16],[14,24],[14,33],[14,34],[14,37],[14,38],[14,40],[14,43],[14,50],[14,52],[15,18],[15,24],[15,40],
[15,45],[15,55],[15,59],[16,20],[16,33],[16,37],[16,38],[16,50],[17,22],[17,25],[17,27],[17,31],[17,57],[18,20],
[18,21],[18,24],[18,29],[18,45],[18,51],[19,30],[19,54],[20,28],[20,36],[20,38],[20,44],[20,47],[20,50],[21,29],
[21,33],[21,37],[21,45],[21,51],[23,36],[23,45],[23,51],[24,29],[24,45],[24,51],[25,26],[25,27],[26,27],[28,30],
[28,47],[29,35],[29,43],[29,45],[29,51],[29,52],[30,42],[30,47],[32,60],[33,34],[33,37],[33,38],[33,40],[33,43],
[33,50],[34,37],[34,44],[34,49],[36,37],[36,39],[36,40],[36,59],[37,40],[37,43],[37,45],[37,61],[38,43],[38,44],
[38,52],[38,58],[39,57],[40,52],[41,54],[41,57],[42,47],[42,50],[43,46],[43,53],[45,50],[45,51],[45,59],[46,49],
[48,57],[50,51],[51,55],[53,61],[54,57]
]}
```

**Sources**

1. https://public.websites.umich.edu/~mejn/netdata/dolphins.zip — Mark Newman's network data: `dolphins.gml` with 62 named dolphins and 159 undirected links, citing Lusseau et al. 2003, Behavioral Ecology and Sociobiology 54: 396–405. Read 2026-12-23.
2. https://konect.unamur.be/networks/dolphins/ — KONECT (Koblenz Network Collection): 62 nodes, 159 edges, observed 1994–2001; edge list downloaded from konect.cc/files/download.tsv.dolphins.tar.bz2. Read 2026-12-23.
3. https://nrvis.com/download/data/soc/soc-dolphins.zip — Network Repository / SuiteSparse copy (`soc-dolphins.mtx`, header 62 62 159). Read 2026-12-23.
4. https://arxiv.org/abs/q-bio/0403029 — Lusseau & Newman 2004, "Identifying the role that animals play in their social networks" (Proc. R. Soc. B 271, S477): "a community of 62 bottlenose dolphins" and "a total of 159 ties". It reports two communities and four sub-communities found with the Girvan–Newman method, and names SN100 as the key broker whose absence came with a split of the group. Read 2026-12-23 (PDF text).
5. https://arxiv.org/abs/cond-mat/0308217 — Newman & Girvan 2004, "Finding and evaluating community structure in networks" (Phys Rev E 69 026113): the dolphin network's two-way split has modularity 0.38 ± 0.08, and its best split 0.52 ± 0.03. Read 2026-12-23.
6. https://arxiv.org/abs/physics/0605087 — Newman 2006, "Finding community structure in networks using the eigenvectors of matrices" (Phys Rev E 74 036104), Fig. 2: the group's observed split after one dolphin left, 20 against 41. Read 2026-12-23.

**Notes**

- A script compared the three edge lists after shifting KONECT and Network Repository to 0-based indices. All three hold the same 159 links.
- Node order and names follow `dolphins.gml` (ids 0–61). Links are index pairs into that list, lower index first.
- The groups are the published ones. Lusseau and Newman (2004) show them in their Figure 1: black for the main two-way division, and three shades of grey within the other side. The figure is an image, and its 62 labels were read from it. Every name matches `dolphins.gml` exactly once.
- Checks on the published groups:
  - The two-way split, Community 1 against the rest, has 20 and 42 dolphins. Newman (2006, Phys Rev E 74 036104, Fig. 2) shows the split the group really made after SN100 left: 20 on one side and 41 plus SN100 on the other.
  - Its modularity on the 159 links is 0.373, and the four groups' is 0.519. Newman and Girvan (2004) report 0.38 ± 0.08 and a peak of 0.52 ± 0.03.
  - Only 6 links cross the main split.
- The first version computed its own four groups, with modularity 0.527. They differed from the published ones for only four dolphins.
- Suggested series names are neutral ("Community 1" to "Community 4") because the paper does not name its groups.
- Group sizes:
  - Community 1: 20 dolphins (black in the paper)
  - Community 2: 23 dolphins (white), with SN100
  - Community 3: 12 dolphins (dark grey)
  - Community 4: 7 dolphins (light grey)
- Builder changes:
  - 62 nodes instead of 34, with real names
  - group names instead of team names
  - uneven group sizes, so no fixed team boundaries
  - a tooltip such as "Grin, Community 2, 12 companions" (Grin has the most links)
- Springer's page for the 2003 paper redirects to a login, so its abstract was not read. The 2004 paper by the same lead author states the 62 and 159 directly.

---

### Radial Tree (`radial-tree`)

- **Identity:** slug `radial-tree`; FusionCharts `dragnode` chart; variant `radialtree` in `src/lib/builders/creative-relations.ts`.
- **Confirmed:** yes
- **Topic:** The Solar System as a family tree that grows from the Sun out to every moon over 1,000 km across. A radial tree suits one parent with several generations, and the Sun belongs at the centre.
- **Suggested copy:**
  - Caption: The Sun's family, out to its biggest moons
  - Subtitle: `Source: NASA, OpenStax, Royal Museums Greenwich, Planetary Society`
  - Axes: none. Each ring is one generation, from the Sun out to the moons. Colour shows the group a world belongs to. Size and angle carry no data: every end point gets an equal slice of the circle.
  - Number format: prefix `none`, suffix ` km` (moon diameters in tooltips)

**Data**

```json
[
  {"name": "Sun", "parent": -1},
  {"name": "Rocky planets", "parent": 0},
  {"name": "Mercury", "parent": 1},
  {"name": "Venus", "parent": 1},
  {"name": "Earth", "parent": 1},
  {"name": "Moon", "parent": 4, "km": 3475},
  {"name": "Mars", "parent": 1},
  {"name": "Gas giants", "parent": 0},
  {"name": "Jupiter", "parent": 7},
  {"name": "Io", "parent": 8, "km": 3643},
  {"name": "Europa", "parent": 8, "km": 3122},
  {"name": "Ganymede", "parent": 8, "km": 5262},
  {"name": "Callisto", "parent": 8, "km": 4821},
  {"name": "Saturn", "parent": 7},
  {"name": "Tethys", "parent": 13, "km": 1062},
  {"name": "Dione", "parent": 13, "km": 1123},
  {"name": "Rhea", "parent": 13, "km": 1527},
  {"name": "Titan", "parent": 13, "km": 5150},
  {"name": "Iapetus", "parent": 13, "km": 1469},
  {"name": "Ice giants", "parent": 0},
  {"name": "Uranus", "parent": 19},
  {"name": "Ariel", "parent": 20, "km": 1158},
  {"name": "Umbriel", "parent": 20, "km": 1169},
  {"name": "Titania", "parent": 20, "km": 1578},
  {"name": "Oberon", "parent": 20, "km": 1523},
  {"name": "Neptune", "parent": 19},
  {"name": "Triton", "parent": 25, "km": 2705},
  {"name": "Dwarf planets", "parent": 0},
  {"name": "Ceres", "parent": 27},
  {"name": "Pluto", "parent": 27},
  {"name": "Charon", "parent": 29, "km": 1212},
  {"name": "Haumea", "parent": 27},
  {"name": "Makemake", "parent": 27},
  {"name": "Eris", "parent": 27}
]
```

34 nodes, 4 levels (Sun, group, planet or dwarf planet, moon), 23 end points. Every parent comes before its children, as the builder's loop needs. The optional `km` field is each moon's mean diameter.

**Sources**

1. https://ssd.jpl.nasa.gov/sats/phys_par/ — NASA JPL Solar System Dynamics, planetary satellite physical parameters. Exactly 16 moons have a mean radius over 500 km (a diameter over 1,000 km): the Moon 1,737.4; Io 1,821.49; Europa 1,560.80; Ganymede 2,631.20; Callisto 2,410.30; Tethys 531.10; Dione 561.40; Rhea 763.50; Titan 2,574.76; Iapetus 734.30; Ariel 578.9; Umbriel 584.7; Titania 788.9; Oberon 761.4; Triton 1,352.60; Charon 606.0. Pluto's other moons are all under 20 km in radius. Read 2026-12-23.
2. https://openstax.org/books/astronomy/pages/g-selected-moons-of-the-planets — OpenStax Astronomy (Rice University), Appendix G "Selected Moons of the Planets": diameters that put the same 16 moons over 1,000 km (from Tethys at 1,048 km up to Ganymede at 5,262 km). The next largest are all under 1,000 km: Dysnomia (Eris) 684, Enceladus 502, Miranda 485, Proteus 420, Hi'iaka (Haumea) 400, Mimas 394. The moons of Mars are 23 and 13 km. Read 2026-12-23.
3. https://science.nasa.gov/dwarf-planets/ — NASA Science: the IAU has recognised only five dwarf planets, "in order of distance from the Sun they are: Ceres, Pluto, Haumea, Makemake, and Eris". Read 2026-12-23.
4. https://www.rmg.co.uk/stories/space-astronomy/dwarf-planets-pluto-ceres-haumea-makemake-eris — Royal Museums Greenwich: "only five dwarf planets confirmed and recognised by the IAU", the same five. Read 2026-12-23.
5. https://science.nasa.gov/solar-system/planets/ — NASA Science: the first four planets are terrestrial, "Jupiter and Saturn are gas giants", "Uranus and Neptune are ice giants". Read 2026-12-23.
6. https://www.planetary.org/articles/what-are-planets-made-of — The Planetary Society: the same three groups, with the terrestrial planets described as rocky. Read 2026-12-23.

**Notes**

- Which moons: "round" (planetary-mass) moons could not be confirmed twice from sources I could open, so I used the fallback size rule from the brief. Every moon over 1,000 km in mean diameter is included. Both size sources agree on the same 16 moons and nothing else.
- The rule leaves out three smaller moons that are often described as round. Adding them would give 37 nodes and 26 end points, but their roundness is not confirmed twice here:
  - Enceladus, 502 km (OpenStax)
  - Miranda, 485 km (OpenStax)
  - Mimas, 394 km (OpenStax)
- Diameters in `km` are JPL mean radius × 2, rounded. OpenStax values differ by up to 2% (for example Titania 1,610 against 1,578), but every moon stays well clear of the 1,000 km line. The closest is Tethys at 1,062 (JPL) or 1,048 (OpenStax).
- "Rocky planets" is the plain-English name for NASA's "terrestrial planets"; The Planetary Society uses both words.
- Order: planets and dwarf planets run outward from the Sun, and moons run outward from their planet, so the tree reads clockwise from the inner Solar System.
- Mixed depths: seven worlds have no moon over the line, so they end on the planet ring. The ORG demo has every end point on the outer ring. The builder already places nodes by depth, so this works, but the outer ring is now sparser.
- Builder changes the data needs:
  - Replace `ORG` with this list (the extra `km` field can feed moon tooltips, for example "Titan, 5,150 km across").
  - Colours already follow the four depth-1 groups, which suits the four groups here.
  - Update the alt text and table caption from a company structure to the Solar System.

---

### Honeycomb Tile Map (`honeycomb-tile-map`)

- **Identity:** slug `honeycomb-tile-map`; FusionCharts `dragnode` chart with hexagon nodes; variant `honeycomb` in `src/lib/builders/creative-maps.ts`.
- **Confirmed:** yes. Third pass: replaces Germany's forest shares, where the land survey and the forest inventory disagree.
- **Topic:** the year each of the 27 countries joined the European Union. Equal hexagons let Malta and Luxembourg count as much as France, and the colours spread from the six founders in the west to the newest members in the east.
- **Copy:** caption "When each country joined the European Union"; source line `European Union and Banco de España`; tooltip "Joined: 2004".

**Data**

27 tiles in seven rows, north to south, with odd rows offset half a tile to the right. The rows, west to east: Sweden, Finland and Estonia; Ireland, Denmark and Latvia; then the Netherlands to Lithuania; Belgium to Slovakia; France to Romania; Portugal to Bulgaria; and Malta, Greece and Cyprus. Each tile's year is in `src/lib/real-data/custom-relations.ts`.

Bins: Founders, 1958; 1973 to 1995; 2004; 2007 to 2013.

**Sources**

1. https://european-union.europa.eu/principles-countries-history/eu-countries_en — the EU's list of member countries, with the year each has been a member "since". Both pages of the list were read. Read 2026-12-23.
2. https://www.bde.es/wbe/en/sobre-banco/actividad-europea/eurosistema-sebc/historia-eurosistema/proceso-integracion/ampliaciones-ue/ — Banco de España, "The successive enlargement of the EU": the same countries in each wave of 1973, 1981, 1986, 1995, 2004, 2007 and 2013. Read 2026-12-23.

**Notes**

- The one difference is the founders' year. The EU lists them from 1958, when the European Economic Community began. Banco de España dates them from the Coal and Steel Community of 1952. The chart follows the EU's list and says so in its note.
- The UK, a member from 1973 to 2020, is not shown.
- Britannica and the CIA World Factbook, retired in February 2026, could not be read.
- Builder changes: the tile radius now comes from the number of rows, 32 pixels here and 44 at most. The tooltip and data summary name the measure from the copy's `category`, and the table runs from the earliest member.

---

### Serpentine Timeline (`serpentine-timeline`)

- **Identity:** slug `serpentine-timeline`; FusionCharts `scatter` chart; variant `serpentine` in `src/lib/builders/creative-project.ts`.
- **Confirmed:** yes
- **Topic:** Thirteen firsts on Mount Everest, from the first ascent in May 1953 to the first blind climber in May 2001, in three kinds. A winding path gives half a century of uneven, clustered milestones room to breathe.
- **Suggested copy:**
  - Caption: Firsts on Mount Everest, 1953 to 2001
  - Subtitle: `Source: Himalayan Database, American Alpine Journal, Guinness World Records`
  - Axes: none. Position along the path encodes the date. Colour shows the kind of first:
    - Routes: a new way to the top
    - People: a first by a person
    - Style: a new way of climbing or coming down
  - Number format: prefix `none`, suffix `none`

**Data**

```json
[
  {"year": 1953, "month": 5, "kind": "Routes", "title": "First ascent", "story": "Hillary and Tenzing reach the top by the South Col"},
  {"year": 1960, "month": 5, "kind": "Routes", "title": "North side", "story": "A Chinese and Tibetan team of three reach the top from the north"},
  {"year": 1963, "month": 5, "kind": "Routes", "title": "West Ridge", "story": "Hornbein and Unsoeld go up the West Ridge and down the South Col"},
  {"year": 1965, "month": 5, "kind": "People", "title": "Twice on top", "story": "Nawang Gombu becomes the first person to reach the summit twice"},
  {"year": 1975, "month": 5, "kind": "People", "title": "First woman", "story": "Junko Tabei of Japan becomes the first woman on the summit"},
  {"year": 1978, "month": 5, "kind": "Style", "title": "No bottled oxygen", "story": "Messner and Habeler reach the top without bottled oxygen"},
  {"year": 1980, "month": 2, "kind": "Style", "title": "Winter ascent", "story": "Cichy and Wielicki of Poland reach the top in winter"},
  {"year": 1980, "month": 8, "kind": "Style", "title": "Solo ascent", "story": "Reinhold Messner climbs alone from Tibet, without bottled oxygen"},
  {"year": 1983, "month": 10, "kind": "Routes", "title": "East Face", "story": "An American team climbs the Kangshung Face, the last unclimbed face"},
  {"year": 1988, "month": 9, "kind": "Style", "title": "Paraglider flight", "story": "Jean-Marc Boivin flies a paraglider down from near the summit"},
  {"year": 1998, "month": 5, "kind": "People", "title": "First amputee", "story": "Tom Whittaker reaches the top on an artificial leg"},
  {"year": 2000, "month": 10, "kind": "Style", "title": "Ski descent", "story": "Davo Karničar skis from the summit all the way to base camp"},
  {"year": 2001, "month": 5, "kind": "People", "title": "Blind climber", "story": "Erik Weihenmayer becomes the first blind person on the summit"}
]
```

13 events: Routes 4, People 4, Style 5. Titles are 2 or 3 words; stories are 50 to 67 characters.

**Sources**

Each event has a record in the Himalayan Database (HDB), the archive begun by Elizabeth Hawley, read on its web edition (2026-12-08 release). Each also has at least one source independent of the HDB.

1. https://himalayan-database.climbing-history.org/expedition/EVER53101/1953 — HDB: UK expedition, route S Col-SE Ridge, Hillary and Tenzing Norgay on the summit 1953-05-29. Read 2026-12-23.
2. https://www.nationalgeographic.com/adventure/article/sir-edmund-hillary-tenzing-norgay-1953 — National Geographic: they reached the summit "on May 29, 1953". Read 2026-12-23.
3. https://himalayan-database.climbing-history.org/expedition/EVER60102/1960 — HDB: China, route N Col-NE Ridge, three summiters on 1960-05-25. Read 2026-12-23.
4. https://americanalpineclub.org/publications/aaj/asia-tibet-mount-everest-from-the-north/ — American Alpine Journal 1961: "On May 25" the three reached the summit from the north side. Read 2026-12-23.
5. https://himalayan-database.climbing-history.org/expedition/EVER63101/1963 — HDB: USA 1963; Hornbein summited on 22 May by "W Cwm-W Ridge-N Face (up); SE Ridge-S Col (down)", marked as a traverse; Whittaker and Gombu summited on 1 May. Read 2026-12-23.
6. https://americanalpineclub.org/publications/aaj/1963-everest-west-ridge-traverse/ — American Alpine Journal 2002 (Ed Webster): "May 22, 1963", and "they would make the first traverse of Everest". Read 2026-12-23.
7. https://himalayan-database.climbing-history.org/expedition/EVER65101/1965 — HDB: India 1965, Nawang Gombu Sherpa on the summit 1965-05-20. Read 2026-12-23.
8. https://www.himalayanclub.org/hj/26/2/nine-atop-everest/ — Himalayan Journal vol. 26 (M. S. Kohli, "Nine Atop Everest"): Gombu and Cheema summited on May 20, 1965; it also names "James Whittaker and Nawang Gombu on May 1, 1963". Read 2026-12-23.
9. https://mountainfilm.org/news/sherpa-who-accompanied-jim-whittaker-on-first-american-everest-dies-at-79 — Mountainfilm, quoting Climbing magazine: "In 1965, Gombu became the first man ever to climb Everest twice". Read 2026-12-23.
10. https://himalayan-database.climbing-history.org/expedition/EVER75101/1975 — HDB: Japan 1975, Junko Tabei on the summit 1975-05-16, achievement "1st ascent by a woman". Read 2026-12-23.
11. https://www.nationalgeographic.com/adventure/article/first-woman-to-climb-everest-junko-tabei-dies — National Geographic: Tabei became the first woman on the summit "on May 16, 1975". Read 2026-12-23.
12. https://himalayan-database.climbing-history.org/expedition/EVER78102/1978 — HDB: Austria 1978, Messner and Habeler on the summit 1978-05-08 with no oxygen, noted "First ascent without oxygen". Read 2026-12-23.
13. https://americanalpineclub.org/publications/aaj/asia-nepal-mount-everest-austrian-expedition/ — American Alpine Journal 1979 (Wolfgang Nairz): they "continued on May 8, also without supplementary oxygen". Read 2026-12-23.
14. https://himalayan-database.climbing-history.org/expedition/EVER79401/1979 — HDB: Poland, winter 1979-80, Leszek Cichy and Krzysztof Wielicki on the summit 1980-02-17. Read 2026-12-23.
15. https://americanalpineclub.org/publications/aaj/two-polish-ascents-of-everest/ — American Alpine Journal 1981 (Brniak and Nyka): the pair left the top camp "on the morning of February 17" and radioed from the summit that afternoon. Read 2026-12-23.
16. https://www.guinnessworldrecords.com/world-records/550487-first-winter-climb-of-everest — Guinness World Records: first winter climb, Wielicki and Cichy, 17 February 1980. Read 2026-12-23.
17. https://himalayan-database.climbing-history.org/expedition/EVER80201/1980 — HDB: Messner alone on the summit 1980-08-20, solo, no oxygen, "1st solo ascent". Read 2026-12-23.
18. https://americanalpineclub.org/publications/aaj/asia-china-mount-everest-solo-by-the-great-couloir/ — American Alpine Journal 1981: "From the Tibetan side on August 20", without oxygen. Read 2026-12-23.
19. https://www.guinnessworldrecords.com/world-records/first-solo-summit-of-mt-everest — Guinness World Records: Messner reached the summit solo "on 20 August 1980" without bottled oxygen. Read 2026-12-23.
20. https://himalayan-database.climbing-history.org/expedition/EVER83304/1983 — HDB: USA 1983, route E Face, first summiters on 8 October 1983. Read 2026-12-23.
21. https://americanalpineclub.org/publications/aaj/kangshung-face-of-everest/ — American Alpine Journal 1984 (James D. Morrissey): summit reached on October 8, 1983; "the last unascended face of Everest, had been climbed". Read 2026-12-23.
22. https://himalayan-database.climbing-history.org/expedition/EVER88306/1988 — HDB: France 1988, Jean-Marc Boivin on the summit 26 September 1988, "Parapente flight of 12 mins from summit to C2", achievement "1st parapente descent". Read 2026-12-23.
23. https://explorersweb.com/40th-anniversary-first-paragliding-descent-from-an-8000m-summit/ — Explorersweb: "on Sept. 26, 1988, Boivin achieved the first paragliding descent from just below the summit of Everest". Read 2026-12-23.
24. https://himalayan-database.climbing-history.org/expedition/EVER98108/1998 — HDB: Tom Whittaker on the summit 1998-05-27, member note "Artificial leg", achievement "1st one legged man to Everest summit". Read 2026-12-23.
25. https://www.guinnessworldrecords.com/world-records/688036-first-amputee-to-climb-everest — Guinness World Records: first amputee to climb Everest, Tom Whittaker, 27 May 1998. Read 2026-12-23.
26. https://himalayan-database.climbing-history.org/expedition/EVER00301/2000 — HDB: Davo Karničar on the summit 7 October 2000, "Skied from summit to BC", "1st complete ski descent". Read 2026-12-23.
27. https://americanalpineclub.org/publications/aaj/asia-nepal-western-nepal-janak-himal-everest-first-complete-ski-descent/ — American Alpine Journal 2001: Karničar "was the first person ever to descend by skis from the very top of Mount Everest to base camp", on October 7. Read 2026-12-23.
28. https://www.guinnessworldrecords.com/world-records/76183-shortest-time-to-ski-down-everest — Guinness World Records: he skied from the summit to Base Camp "on 7 October 2000". Read 2026-12-23.
29. https://himalayan-database.climbing-history.org/expedition/EVER01109/2001 — HDB: Erik Weihenmayer on the summit 2001-05-25, member note "Blind", achievement "1st blind summiter". Read 2026-12-23.
30. https://www.guinnessworldrecords.com/world-records/first-blind-man-to-conquer-everest — Guinness World Records: Weihenmayer reached the summit on 25 May 2001, "the first blind man ever to have done so". Read 2026-12-23.
31. https://raw.githubusercontent.com/rfordatascience/tidytuesday/master/data/2020/2020-09-22/members.csv and expeditions.csv in the same folder — an HDB extract (TidyTuesday, 2020). A script check of the earliest successful Everest members confirms several firsts independently of the web pages above: the first woman (Japan, spring 1975), the first ascent without oxygen (Italy and Austria, May 1978), the first solo (Italy, August 1980) and the first winter success (Poland, 1980-02-17). Read 2026-12-23.

**Notes**

- Every event's year and month is confirmed by the HDB and at least one independent source. Most also agree on the exact day.
- The American Alpine Journal prints each season's climbs in the next year's volume, and some of its reports give the day and month without the year. In those cases the year comes from the HDB and the other source, and it matches the volume year minus one.
- 1960, north side: the HDB lists this Chinese ascent as a success. Some Western climbers doubted it at the time, as the 1961 AAJ note says, and the HDB quotes Messner's doubt. The story stays neutral. If you want no doubt at all on the path, swap it for another route first, but that would need fresh checking.
- 1965: Gombu's two ascents are on record separately in the HDB (1 May 1963 and 20 May 1965) and in the Himalayan Journal. "First person to summit twice" comes from Climbing magazine via Mountainfilm.
- 1978: the HDB dates this Austrian expedition's first summit to 3 May; Messner and Habeler's own summit was 8 May.
- 1988: the HDB has Boivin flying "from summit to C2", while Explorersweb says "from just below the summit". The story says "from near the summit" to fit both.
- 1998: the HDB lists Whittaker as American, while Guinness says he is from the UK. The story leaves out nationality.
- Left out on purpose:
  - the first ascent of the Southwest Face (September 1975), because a team member died on the second summit push
  - commercial firsts and age records
  - the first woman from the north, also in May 1975, because she would sit almost on top of Tabei's marker
- Builder changes the data needs:
  - `first = 2008` and `span = 2026.25 - first` are hard-coded. Use `first = 1953` and an end of about 2001.6, so the path spans 48.6 years.
  - Replace `KINDS` with the three kinds above.
  - The seeded variant randomises each month. Turn that off for real dates.
  - Events cluster between 1975 and 1983, and the two 1980 markers are only six months apart (about 20 px). Their two "1980" year labels will collide, so print the year once or move one label below the path.
  - Change the table caption from "Company history, 2008 to 2026" to "Firsts on Mount Everest, 1953 to 2001".

---

### CandleVolume (`candlevolume`)

> **Decision, 23 December 2026:** the Nikkei 225 topic of the first research is not used. The index is a company's product, and its official file carries a notice against copying. CandleVolume shows a city's spring days as candles instead.

- **Identity:** slug `candlevolume`; custom drawing (annotations on a hidden `scatter` chart); variant `candlevolume` in `src/lib/builders/market-candles.ts`. The data lives in `src/lib/real-data/custom-market.ts`.
- **Confirmed:** yes
- **Topic:** Rotterdam's weather from 1 March to 30 April 2023, one candle a day. The 06:00 and 18:00 UTC readings are the open and close, the day's highest and lowest hourly readings are the wicks, and the rain sets each candle's width. Orange candles were warmer in the evening than in the morning, and blue ones cooler.
- **Suggested copy:**
  - Caption: Rotterdam's spring days, March and April 2023
  - Subtitle: `Source: KNMI, NOAA`
  - Axes: y is temperature in °C. x is the days, uneven because each candle is as wide as its rain, at least 2 mm.
  - Number format: prefix none, suffix ` °C`; rain in mm

**Data**

Rows are `[date, 06:00 UTC, highest hourly, lowest hourly, 18:00 UTC, rain in mm]`, 61 days. The full list is in `src/lib/real-data/custom-market.ts`. The first and last rows:

```json
[["2023-03-01",-4.2,7.1,-5.1,3.8,0.0],["2023-03-02",0.3,7.8,0.2,5.3,0.0],["2023-03-03",2.2,7.7,1.0,5.8,0.0],
 ["2023-04-28",8.2,13.2,8.2,10.9,2.4],["2023-04-29",9.6,15.2,6.1,11.5,0.0],["2023-04-30",8.9,17.3,4.7,16.0,0.0]]
```

**Sources**

1. https://www.daggegevens.knmi.nl/klimatologie/uurgegevens?stns=344&vars=T:RH&start=2023030101&end=2023050124 — KNMI hourly data for Rotterdam (station 344): temperature and rain for every hour. Source of every value. Read 2026-12-23.
2. https://www.ncei.noaa.gov/access/services/data/v1?dataset=global-hourly&stations=06344099999&startDate=2023-03-01T00:00:00&endDate=2023-05-01T23:59:59&dataTypes=TMP,AA1,AA2,AA3&format=json — NOAA NCEI global-hourly, built from the weather reports the station sends out. Its hourly synop temperatures equal KNMI's on all 1,448 hours they share. Its highest hourly reading equals KNMI's on all 61 days and its lowest on 60. Its 24-hour rain group at 06:00 UTC agrees with KNMI's 06:00 to 06:00 sum within 0.2 mm on all 60 days it covers, exactly on 39. Read 2026-12-23.
3. https://www.ncei.noaa.gov/data/global-summary-of-the-day/access/2023/06344099999.csv — NOAA's Global Summary of the Day: its rain for the next date covers the same 06:00 to 06:00 window and agrees within 0.32 mm on all 61 days, as it rounds to hundredths of an inch. Read 2026-12-23.
4. https://www.ogimet.com/cgi-bin/getsynop?block=06344&begin=202303030000&end=202303030600 — Ogimet's archive of the station's reports: the 01:00 UTC reading of 1.0 °C on 3 March, the day's low, which NOAA's file lacks. Read 2026-12-23.

**Notes**

- The wicks are the highest and lowest of the day's 24 hourly readings, 01:00 to 24:00 UTC, as KNMI counts its day. KNMI's own daily extremes, from 10-minute data, could not be confirmed: NOAA's reports carry their extremes over 12-hour periods that cross midnight.
- Rain runs from 06:00 UTC on the day to 06:00 UTC the next. That is the window the station's 24-hour reports use, so a second source can confirm it.
- NOAA's GHCN-Daily series for Rotterdam comes from ECA&D, which takes it from KNMI, so it is not used.
- Spring 2025 was too dry for the rain widths to show, and NOAA's hourly file for spring 2024 has a gap, so 2023 is used.

---

## Appendix: Advanced Heat Map

> **Decision, 23 December 2026: this topic is used.** `relationship-gauges-interactive.md` proposes exoplanets by discovery method for the same demo. Solar's share of electricity in 40 countries from 2000 to 2024 is used instead, because it fits the chart's grid of regions by year and its log colour scale.

This demo belongs to the Relationship group, not Custom. Its notes asked for a positive regions × years topic in place of the invented measles-like counts, so it is researched here.

### Advanced Heat Map (`advanced-heat-map`)

- **Identity:** slug `advanced-heat-map`; FusionCharts `heatmap` chart; variant `advanced-heat-map` in `src/lib/builders/heatmap-advanced.ts`.
- **Confirmed:** yes, since the third pass: 25 countries from 2010 to 2024, where the two sources agree in every cell
- **Topic:** Solar power's share of electricity generation in 40 countries, year by year from 2000 to 2024. Shares climb from thousandths of a percent to over 20%, so only a log colour scale shows both the first panels and today's boom.
- **Suggested copy:**
  - Caption: Solar's share of electricity, 2000 to 2024
  - Subtitle: `Source: Ember, IRENA`
  - Axes: x is the year (2000 to 2024), y is the country. Colour encodes solar's share of the country's electricity generation in %, on a log scale.
  - Number format: prefix `none`, suffix `%`

**Data**

```json
{
  "years": [2000,2001,2002,2003,2004,2005,2006,2007,2008,2009,2010,2011,2012,2013,2014,2015,2016,2017,2018,2019,2020,2021,2022,2023,2024],
  "rows": [
    {"name":"Spain","values":[0.005,0.009,0.008,0.008,0.007,0.017,0.041,0.172,0.833,2.08,2.41,3.22,4.07,4.65,4.98,5.0,5.04,5.29,4.69,5.58,7.97,10.0,12.4,17.4,20.8]},
    {"name":"Germany","values":[0,0.017,0.034,0.051,0.092,0.214,0.36,0.498,0.713,1.14,1.92,3.3,4.31,4.86,5.73,5.96,5.86,6.01,7.01,7.54,8.73,8.52,10.6,12.6,15.1]},
    {"name":"Greece","values":[0,0,0,0,0,0,0,0,0.016,0.083,0.283,1.04,2.82,6.47,7.64,7.64,7.3,7.28,7.2,9.24,9.37,9.68,13.8,18.2,19.7]},
    {"name":"Italy","values":[0.007,0.007,0.007,0.007,0.01,0.01,0.013,0.013,0.061,0.237,0.644,3.62,6.39,7.55,8.07,8.2,7.73,8.35,7.92,8.17,9.01,8.77,10.0,11.7,13.5]},
    {"name":"Belgium","values":[0,0,0,0,0,0,0,0.012,0.048,0.189,0.623,1.35,2.64,3.22,4.06,4.47,3.68,3.88,5.28,4.58,5.79,5.65,7.29,9.53,11.3]},
    {"name":"Czechia","values":[0,0,0,0,0,0,0,0,0.012,0.11,0.728,2.52,2.48,2.36,2.5,2.74,2.6,2.56,2.72,2.71,2.86,2.69,3.14,3.81,4.93]},
    {"name":"Bulgaria","values":[0,0,0,0,0,0,0,0,0,0,0.022,0.2,1.68,3.23,2.69,2.83,3.12,3.12,2.88,3.25,3.66,3.11,4.16,8.78,14.3]},
    {"name":"Australia","values":[0.022,0.024,0.026,0.028,0.032,0.036,0.041,0.047,0.057,0.116,0.39,0.798,0.962,1.54,2.0,2.44,2.88,3.44,4.7,6.88,8.99,11.7,13.8,16.7,18.3]},
    {"name":"Denmark","values":[0,0,0,0,0,0,0,0,0,0,0.026,0.028,0.327,1.5,1.87,2.08,2.43,2.43,3.15,3.27,4.13,3.98,6.77,10.8,10.7]},
    {"name":"Japan","values":[0.031,0.046,0.063,0.087,0.113,0.141,0.171,0.196,0.219,0.273,0.344,0.493,0.666,1.19,2.22,3.35,4.07,4.97,5.65,6.43,7.49,8.14,8.75,9.57,9.54]},
    {"name":"Portugal","values":[0,0,0,0,0,0,0,0.043,0.088,0.324,0.393,0.541,0.858,0.953,1.22,1.56,1.47,1.72,1.73,2.6,3.35,4.55,7.6,11.2,15.0]},
    {"name":"Israel","values":[0,0,0,0,0,0,0,0,0,0.037,0.12,0.319,0.587,0.799,1.45,1.74,2.3,2.24,2.27,4.42,5.64,7.45,9.17,11.1,13.1]},
    {"name":"Austria","values":[0,0.016,0.016,0.017,0.032,0.031,0.032,0.032,0.047,0.076,0.133,0.273,0.495,0.976,1.28,1.52,1.7,1.89,2.26,2.4,2.96,4.17,5.88,9.71,10.4]},
    {"name":"Switzerland","values":[0.015,0.014,0.015,0.031,0.031,0.035,0.032,0.045,0.06,0.075,0.136,0.27,0.44,0.728,1.2,1.7,2.18,2.79,2.94,3.09,3.8,4.5,6.25,6.59,7.23]},
    {"name":"Romania","values":[0,0,0,0,0,0,0,0,0,0,0,0,0.017,0.722,2.5,3.02,2.83,2.93,2.76,3.03,3.13,2.9,3.63,3.92,6.49]},
    {"name":"United Kingdom","values":[0,0,0,0,0,0.003,0.003,0.003,0.005,0.005,0.01,0.065,0.371,0.561,1.2,2.22,3.07,3.39,3.8,3.8,4.04,3.94,4.11,4.74,5.2]},
    {"name":"France","values":[0.002,0.002,0.002,0.002,0.002,0.002,0.002,0.004,0.007,0.032,0.11,0.41,0.78,0.9,1.13,1.35,1.55,1.6,1.94,2.12,2.48,2.78,4.13,4.36,4.44]},
    {"name":"Thailand","values":[0,0,0,0,0,0,0.026,0.027,0.027,0.03,0.037,0.061,0.295,0.745,1.11,1.29,1.89,2.45,2.42,2.61,2.71,2.69,2.69,2.65,4.19]},
    {"name":"Chile","values":[0,0,0,0,0,0,0,0,0,0,0,0,0,0.014,0.684,1.66,3.29,4.87,6.26,7.5,9.01,12.0,17.3,20.1,22.8]},
    {"name":"Netherlands","values":[0.011,0.011,0.021,0.031,0.03,0.041,0.041,0.039,0.038,0.036,0.051,0.089,0.186,0.408,0.715,1.02,1.4,1.9,3.28,4.5,7.03,9.35,13.9,16.3,17.8]},
    {"name":"China","values":[0.002,0.002,0.003,0.003,0.003,0.003,0.003,0.003,0.004,0.008,0.017,0.056,0.072,0.154,0.407,0.681,1.09,1.79,2.48,3.0,3.37,3.85,4.86,6.21,8.37]},
    {"name":"United States","values":[0.013,0.014,0.014,0.014,0.015,0.014,0.013,0.015,0.021,0.023,0.029,0.045,0.107,0.223,0.706,0.956,1.34,1.91,2.22,2.57,3.23,3.96,4.78,5.62,6.92]},
    {"name":"Hungary","values":[0,0,0,0,0,0,0,0,0,0,0,0,0.029,0.066,0.238,0.462,0.753,1.06,1.97,4.38,7.04,10.5,13.2,19.5,24.2]},
    {"name":"India","values":[0.001,0.002,0.002,0.003,0.003,0.003,0.001,0.007,0.008,0.009,0.012,0.08,0.193,0.301,0.39,0.541,0.875,1.53,2.38,3.04,4.01,4.47,5.83,6.48,7.46]},
    {"name":"South Korea","values":[0.002,0.002,0.002,0.002,0.003,0.004,0.008,0.017,0.064,0.125,0.156,0.178,0.212,0.311,0.499,0.772,0.983,1.34,1.72,2.42,3.35,4.07,4.93,5.35,5.96]},
    {"name":"Türkiye","values":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.008,0.073,0.379,0.972,2.6,3.19,3.71,4.05,4.73,5.75,7.52]},
    {"name":"Vietnam","values":[0,0,0,0,0,0,0,0,0,0,0.007,0.006,0.005,0.005,0.005,0.004,0.003,0.004,0.01,2.03,4.58,10.8,10.5,11.0,10.6]},
    {"name":"Brazil","values":[0,0,0,0,0,0,0,0,0,0,0,0,0,0.001,0.003,0.01,0.015,0.141,0.575,1.05,1.71,2.55,4.45,7.15,9.4]},
    {"name":"United Arab Emirates","values":[0,0,0,0,0,0,0,0,0,0.007,0.019,0.021,0.023,0.077,0.264,0.235,0.244,0.554,0.881,2.64,3.77,4.19,4.98,8.6,8.05]},
    {"name":"Mexico","values":[0.003,0.004,0.004,0.004,0.004,0.004,0.004,0.003,0.007,0.01,0.011,0.014,0.023,0.034,0.07,0.063,0.077,0.358,0.946,2.85,4.48,5.64,5.53,6.06,6.78]},
    {"name":"Taiwan","values":[0,0,0,0,0,0,0,0.001,0.002,0.004,0.009,0.025,0.064,0.127,0.203,0.329,0.42,0.617,0.966,1.45,2.23,2.87,3.78,4.7,5.27]},
    {"name":"Poland","values":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.006,0.037,0.072,0.1,0.177,0.435,1.25,2.2,4.65,6.71,10.3]},
    {"name":"Egypt","values":[0,0.001,0.001,0.001,0.001,0.001,0.001,0.001,0.002,0.001,0.017,0.164,0.31,0.015,0.082,0.023,0.137,0.34,0.545,0.876,2.76,2.75,2.73,2.8,2.89]},
    {"name":"Argentina","values":[0,0,0,0,0,0,0,0,0,0,0,0.002,0.006,0.011,0.012,0.01,0.01,0.011,0.08,0.721,1.22,1.71,2.31,2.47,2.84]},
    {"name":"Zambia","values":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.008,0.014,0.025,0.603,1.11,0.953,0.872,1.04,1.48]},
    {"name":"Sweden","values":[0,0,0,0,0,0,0,0,0,0.007,0.007,0.007,0.012,0.026,0.033,0.062,0.09,0.14,0.251,0.404,0.641,0.891,1.14,1.87,2.42]},
    {"name":"Canada","values":[0.003,0.003,0.004,0.004,0.002,0.003,0.003,0.004,0.006,0.018,0.042,0.09,0.138,0.229,0.325,0.438,0.45,0.494,0.528,0.572,0.621,0.784,0.863,1.1,1.23]},
    {"name":"Saudi Arabia","values":[0,0,0,0,0,0,0,0,0,0,0.002,0.002,0.009,0.014,0.014,0.012,0.012,0.014,0.057,0.063,0.161,0.253,0.25,0.779,2.22]},
    {"name":"Finland","values":[0,0,0,0,0,0,0,0,0,0,0,0.014,0.014,0.014,0.015,0.015,0.029,0.074,0.128,0.219,0.318,0.416,0.54,0.883,1.14]},
    {"name":"Norway","values":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.008,0.011,0.02,0.038,0.066,0.08,0.088,0.133,0.258,0.378]}
  ],
  "events": [{"year": 2005, "label": "Kyoto Protocol in force"}, {"year": 2015, "label": "Paris Agreement adopted"}],
  "stops": [0, 0.01, 0.03, 0.1, 0.3, 1, 3, 10, 30]
}
```

**Sources**

1. https://ember-energy.org/data/yearly-electricity-data/ — Ember yearly electricity data, global CSV last updated 1 Dec 2026 (downloaded from https://files.ember-energy.org/public-downloads/generation/outputs/release_generation_yearly_global.csv). Field "Share of generation (%)" for source "Solar", 2000 to 2024. Every value above comes from here. Read 2026-12-23.
2. https://pxweb.irena.org/pxweb/en/IRENASTAT/IRENASTAT__Power%20Capacity%20and%20Generation/Country_ELECSTAT_2026_H2_PX.px/ — IRENA, Renewable Energy Statistics 2026, generation in GWh by technology, updated 28 Sep 2026 (pulled through the IRENASTAT PX-Web API). Solar share = (solar PV + solar thermal) / (total renewable + total non-renewable). Read 2026-12-23.
3. https://www.destatis.de/DE/Presse/Pressemitteilungen/2025/07/PD25_N034_43.html — Destatis: solar gave 13.8% of Germany's domestic production in 2024, a record. Ember has 15.1% and IRENA 14.7%; Destatis counts only power fed into the grid, so the gap is expected. Read 2026-12-23.
4. https://treaties.un.org/Pages/ViewDetails.aspx?src=TREATY&mtdsg_no=XXVII-7-a&chapter=27&clang=_en — UN Treaty Collection: Kyoto Protocol adopted in Kyoto on 11 December 1997, entered into force on 16 February 2005. Read 2026-12-23.
5. https://www.nature.com/news/2005/050214/full/news050214-7.html — Nature news: the Kyoto Protocol came into force on Wednesday 16 February 2005. Read 2026-12-23.
6. https://treaties.un.org/Pages/ViewDetails.aspx?src=TREATY&mtdsg_no=XXVII-7-d&chapter=27&clang=_en — UN Treaty Collection: Paris Agreement adopted in Paris on 12 December 2015, in force from 4 November 2016. Read 2026-12-23.
7. https://www.cleanenergywire.org/news/cop21-day-13 — Clean Energy Wire, 12 December 2015: nations approved the new climate agreement at 19:25 CET that day. Read 2026-12-23.

**Notes**

- Status: partly. Every value comes from Ember. A script (`python3 -I`) compared all 1,000 cells with IRENA's figures. 944 fall in the same log band. All 1,000 are within one band, and within 0.5 points or 20% of each other. The largest gap is Chile in 2024 (Ember 22.8, IRENA 20.4). IRENA marks its 2024 generation as preliminary.
- How the 40 countries were picked:
  - at least 10 TWh of generation in 2024
  - a solar share of at least 0.3% in 2024
  - close agreement between Ember and IRENA in every year
- Countries where the sources disagree a lot were left out. Pakistan is the clearest case (Ember 13.3%, IRENA 3.1%), and South Africa and Morocco were dropped for the same reason. The 40 still cover every inhabited continent.
- Rows are sorted by the first year solar passed 1% of generation, earliest first, so the take-off runs as a diagonal. Spain and Germany lead (2009), and Saudi Arabia and Finland come last to pass 1% (2024). Ties are sorted by the 2024 share. Norway never reached 1% and sits at the bottom. Names are 20 characters or fewer, so `short()` leaves them alone.
- No nulls: Ember has all 25 years for these countries. 249 cells are 0 because Ember rounds shares to three decimals, so anything under 0.0005% prints as 0. The "No data" key swatch can go.
- Values keep three significant figures. The highest is Hungary in 2024 at 24.2%. The lowest above zero is 0.001%.
- Suggested log stops in %: `[0, 0.01, 0.03, 0.1, 0.3, 1, 3, 10, 30]`. Map values with `level = Math.log10(1 + value * 100)`, which handles zeros. From 0.1 up, the stops land at nearly even steps: 1 maps to 2.00, 10 to 3.00 and 30 to 3.48. The key gets eight bands instead of seven, 288 px wide at 36 px each.
- Event lines: the Kyoto Protocol entered into force on 16 February 2005, and the Paris Agreement was adopted on 12 December 2015. The builder draws each line at the left edge of its year (`year - FIRST - 0.5`). That suits Kyoto. Paris came in the last weeks of 2015, so draw it at the right edge of 2015 (`2015 - FIRST + 0.5`).
- Builder changes:
  - `FIRST = 2000` and `YEAR_COUNT = 25`, with rows and values from the data
  - a key title such as "Solar, % of electricity", and tooltips like "Spain, 2024: 20.8% of electricity"
  - new alt text
  - a new table, for example each country's 2024 share next to its first year above 1%
- Why this topic: solar's rise is a cheerful, real story that needs a log scale, and it is far from Highcharts' measles demo. I found no better regions × years fit with two open sources.
- I could not use the Energy Institute Statistical Review: its consolidated dataset sits behind an email form, and the site refused automated downloads (HTTP 403). IRENA replaced it as the second compilation.
- Third pass, 23 December 2026: narrowed to what both sources agree on. A script (`python3 -I`) compared every country with at least 10 TWh of generation and 0.3% solar in 2024. A cell agrees when IRENA is within 10% of Ember, or when both are under 0.1% and in the same band of the key.
  - From 2000, only 17 countries agree in every year, because the first tiny shares differ most. From 2010 to 2024, 25 do. The chart uses those 25 and 15 years, with Ember's values as before.
  - The largest gap left is Canada in 2024: Ember 1.23%, IRENA 1.12%.
  - Kept: Spain, Germany, Greece, Italy, Belgium, Czechia, Slovakia, Slovenia, Portugal, Austria, Switzerland, Romania, the United Kingdom, France, Thailand, the Netherlands, China, Hungary, Brazil, the United Arab Emirates, Taiwan, Poland, Sweden, Canada and Norway. Slovakia and Slovenia are new.
  - Dropped, among others: Australia, the United States, Japan, India and Chile, each with at least one year where the sources differ by more than 10%.
  - The Kyoto line falls outside the years, so only the Paris Agreement is marked. Spain and Germany passed 1% in 2009, so the data summary reads "2010 or earlier" for them.

---

## Implementation notes

Built on 23 December 2026. The data lives in `src/lib/real-data/`, in modules that load only with their builder families:

| Module | Demos |
| --- | --- |
| `custom-globe.ts` | The nine globes and maps |
| `custom-shapes.ts` | Hierarchies, shapes and the Voronoi treemap |
| `custom-pictorial.ts` | The three pictorial drawings |
| `custom-creative.ts` | The rose, the XY drawings and the pictogram |
| `custom-relations.ts` | The relation drawings, the honeycomb and the serpentine |
| `custom-market.ts` | CandleVolume |
| `relationship-heatmaps.ts` | Advanced Heat Map |

Where the code differs from the sections above:

**Throughout**

- Source lines name two publishers at most, such as "Ember and IRENA", and no name contains "and". The demo page lists every source.
- Each drawing leaves 56 units at the top for the caption (`CAPTION_ROOM` in `globe-shared.ts` and `shapes-shared.ts`). Captions that drawings printed themselves, such as the isotype's title, are gone.
- No demo reads the seed, and every "Sample data" label is gone.

**CandleVolume**

- Rotterdam, 1 March to 30 April 2023, 61 days. Spring 2025 was too dry for rain widths to show, and NOAA's hourly file for spring 2024 has a gap.
- Stations: KNMI 344 and NOAA 06344099999. The section above gives the sources.
- Open and close are the 06:00 and 18:00 UTC readings. The wicks are the highest and lowest hourly readings, and the width is the rain from 06:00 to 06:00 UTC, at least 2 mm.
- Orange candles were warmer at 18:00 than at 06:00, and blue ones cooler.

**Globes and maps**

- Flight arcs: 17 stops, orange for 2015 and blue for 2016. Line width shows hours in the air.
- Bubbles: visitors in millions, with size keys at 1, 3 and 6 million. The view centres on 40°E 30°N.
- Day and night: both drawings show the solstice instants and no longer follow the clock. The map is static.
- Choropleth: Costa Rica uses IRENA's 89.4%. Countries the sources disagree on are a lighter grey, with a "Sources differ" key, and countries without data are grey, with a "No data" key.
- Projections: the map opens in Natural Earth, and the table gives the two areas and Mercator's scale.

**Shapes and hierarchies**

- Flame chart: times print as hours and minutes, such as "2 h 31 min".
- Word cloud: font size follows each word's count, not its rank.
- Wind rose: rings run from 5% to 30%, and empty speed bands are left out.
- Voronoi treemap: the "Other" cells are named "Others", and cells under 2 million bags hide their labels.
- Advanced Heat Map: eight colour bands on the log scale. Its data summary gives the shares in 2010, 2020 and 2024, and the year each country reached 1%, rather than all 375 cells.

**Pictorial and XY**

- Nightingale rose: wedges shade from blue for little sun to orange for the most.
- Parliament chart: palette colours, not the Olympic ring colours.
- Beeswarm: the research has no award years, so each tooltip names the laureate and gives their age at the award.
- Polar scatter: rings at 10, 20 and 30 km/h. December is blue and July orange.
- Pictogram: the headline reads "4 of 40 people are left-handed".

**Relations**

- Arc diagram: dots are coloured by the play's four worlds.
- Network graph: each community starts the layout in its own area, and names are labels under the dots.
- Honeycomb: tooltips use English country names, and tiles keep the two-letter codes.
