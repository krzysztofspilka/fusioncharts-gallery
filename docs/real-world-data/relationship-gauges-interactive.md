# Real-world data: relationship, gauges and interactive demos

This file proposes real data for 35 chart demos, to replace the invented sample data. Each demo shows something real, positive and often a little peculiar. Every number was checked in at least two independent sources, or the demo says why not. Every page was opened and read on 23 December 2026.

Nothing in `src/` was changed. Each demo lists the builder changes its data needs.

## Summary

33 demos are fully confirmed and 1 is partly confirmed. The exoplanet research for `advanced-heat-map` is superseded: that demo uses solar's share of electricity, from the appendix of `custom.md`.

On 23 December 2026 the partly confirmed demos were checked again. Six gained a second source or a new topic; each section says what changed. A third pass the same day gave `sankey-diagram` a new topic and checked `advanced-sankey-diagram` once more.

| Slug | Topic | Confirmed |
| --- | --- | --- |
| `heat-map` | Chemical elements by periodic-table block and era of discovery | yes |
| `advanced-heat-map` | Superseded: solar's share of electricity, 2000 to 2024, from the appendix of `custom.md` | superseded: the exoplanet research below is kept for reference only |
| `tree-map` | Known moons of the planets, by planet type | yes |
| `sunburst` | The 206 bones of the adult skeleton, by division and region | yes |
| `sankey-diagram` | How all 28 men of Shackleton's Endurance survived, 1915–1916 | yes (new topic: the marathon's non-binary count had only the organiser) |
| `advanced-sankey-diagram` | Sweden's energy flows in 2024, from source to use | partly, approach kept: national energy flows have one compiler, and Eurostat recasts Sweden's own figures, so the 32 links have no independent second source. 10 of 14 totals match Eurostat within 5%. |
| `chord-diagram` | Electricity traded between the Nordic countries in 2025, each direction | yes: every flow matches a second publisher within 3% |
| `radar` | Points per event in the last two decathlon world records | yes |
| `marimekko` | World Heritage sites by type in the four leading countries, 2026 | yes: the topic was swapped, because only USDA splits coffee by species |
| `calendar-heat-map` | US births per day for 26 weeks from Monday 30 June 2003 | yes |
| `correlation-matrix` | Palmer penguins: four body measurements of 342 birds | yes |
| `confusion-matrix` | Punxsutawney Phil's forecasts against NOAA's verdict, 2016 to 2025 | yes |
| `vertical-sankey` | Where the sunlight reaching Earth goes | yes |
| `org-chart` | How cats and dogs are related in the order Carnivora | yes |
| `risk-matrix` | COSPAR planetary protection categories by target and mission type | yes |
| `angular-gauge` | Parker Solar Probe's record speed, 192.2 km/s | yes |
| `linear-gauge` | A bar-tailed godwit's 13,560 km non-stop flight | yes |
| `thermometer` | The hottest temperature at which life is known to grow, 122 °C | yes |
| `bullet-graph` | Land protected worldwide, 18.7% against the 30% goal | yes |
| `vertical-bullet` | Ocean protected worldwide, 10.0% against the 30% goal | yes |
| `horizontal-led` | The Kp index reached 9 in May 2024 | yes |
| `vertical-led` | The world's largest tidal range, Bay of Fundy | yes |
| `radial-bar` | Daylight on the June 2026 solstice in four cities | yes: the topic was swapped, because Great Lakes ice cover per lake has only one source |
| `sparkline` | Iberian lynx census, 2020 to 2025 | yes: the years before 2020 were dropped, because each had one source |
| `spark-column` | Orbital launch attempts per year, 2014 to 2025 | yes |
| `win-loss` | The men's Boat Race, last 14 races, from Cambridge's side | yes |
| `multi-needle-gauge` | Land speed record: Thrust SSC (1997) against Thrust2 (1983) | yes |
| `clock` | Time at the prime meridian, Greenwich (UTC) | yes |
| `compass` | Stonehenge's solstice axis, about 50° | yes |
| `drag-column` | ESA's 2026 budget for five domains, as a what-if planner | yes: Connectivity was dropped, because ESA's own figures disagree (966 or 996) |
| `drag-line` | Wind and solar's share of world electricity, 2015 to 2024 | yes: the topic was swapped, because only SILSO produces the sunspot number |
| `drag-area` | Seabed 2030: share of the seafloor mapped, with an even path to 2030 | yes (the path is derived) |
| `drag-node` | The Seven Bridges of Königsberg (Euler, 1736) | yes |
| `select-scatter` | Meteor showers: entry speed against peak rate, by parent body | yes |
| `drill-down-column` | Solar eclipses per century by type, 20th to 23rd century | yes: annular and hybrid are merged, because canons split them differently |

## Wired in, 23 December 2026

Each group has its own module in `src/lib/real-data/`, named after it. The clock and the compass keep theirs in `gauges-creative.ts`, which loads with the creative builders. A few choices differ from the notes below.

- **Sunburst:** the two groups read "Head and trunk" and "Limbs and girdles", plain names for the axial and appendicular skeleton.
- **Correlation matrix:** the builder takes the precomputed matrix, so the Code tab prints 16 values rather than 1,368. There is no species shuffle, since Shuffle is gone.
- **Confusion matrix:** the data lists each year's call and outcome, and the builder counts the cells, so each tooltip names its years.
- **Thermometer:** the 100 °C marker is left out, because the thermometer cannot draw trend points.
- **Win/loss:** 2020 shows as a small mark on the line, for the year without a race.
- **Clock:** it starts at 10:10:30 UTC, and the live feed and the Code tab read UTC.
- **Radar:** it has its own builder and keeps its data in `RELATIONSHIP_SHAPES`, with each athlete's ten marks beside the points, for the tooltips and the data summary. The caption is "Decathlon world records, event by event", short enough for one line on a phone. Mayer's shot put, 16.00 m, is printed by Track & Field News and Wikipedia; World Athletics gives no shot put mark, but its total of 2,824 after three events leaves 851 points for it, which fits 16.00 m. Every other mark is in a World Athletics or IAAF page and one independent source. Re-read 2026-12-23.

## Before wiring this in

- **Units and wording.** Most builders hard-code business units. Gauges print `%`, and other builders add `$` or `K`. Tooltips and table captions use business words such as "revenue". Each demo's notes list what to change.
- **Shuffle.** `datasets(seed)` moves every value by up to 40% when a visitor presses Shuffle. Real values must skip that jitter.
  - Where a real alternative exists, the notes give one to shuffle to. Examples are a Gentoo-only penguin matrix and a second Carnivora tree.
  - Otherwise, turn Shuffle off for that demo.
- **Shared data.** The radar and the marimekko both read `d.multi` today. Each needs its own data key.
- **Structure read from data.** A few builders hard-code their shape and need to read it from the data instead:
  - the risk matrix's grid and its cells;
  - the select scatter's groups and point labels;
  - the drill-down's child labels and linked-chart ids;
  - the advanced heat map's rows and years;
  - the drag area's gaps, written as `null`.
- **Values that change.** Some values move over time, such as moon counts and the marathon record. All are correct as of 23 December 2026. The notes say when an update is due, where that is known.

## Relationship and hierarchy

### `heat-map`
- **Identity:** chart type `heatmap`, builder `heatmap`.
- **Topic:** How many of the 118 elements were discovered in each era, split by periodic-table block. It suits a heat map because both axes are categories and colour picks out the busy cells, such as the 1800s.
- **Suggested copy:**
  - Caption: "The 1800s found more elements than any other era" (48 characters).
  - Subtitle: `Source: RSC, PubChem, Elementymology`
  - X axis: "Era of discovery". Y axis: "Periodic-table block".
  - Numbers have no prefix and the suffix " elements". Tooltip: "$rowLabel, $columnLabel: $dataValue elements".
- **Data:**

```json
{
  "rows": ["s-block", "p-block", "d-block", "f-block"],
  "columns": ["Before 1700", "1700s", "1800s", "1900–1949", "1950 onwards"],
  "values": [
    [0, 3, 10, 1, 0],
    [8, 4, 16, 2, 6],
    [5, 11, 12, 3, 9],
    [0, 1, 12, 9, 6]
  ]
}
```

- **Sources** (all read 2026-12-23):
  - Royal Society of Chemistry Periodic Table, one page per element at `https://periodic-table.rsc.org/element/<atomic number>`, for example https://periodic-table.rsc.org/element/12/magnesium. I fetched all 118 pages. They give the discovery date and the block of every element.
  - PubChem (US National Library of Medicine) periodic table data, https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/CSV. This gives a `YearDiscovered` for all 118 elements. It differs from RSC on 23 elements, so it is not a copy of RSC.
  - Elementymology & Elements Multidict (Peter van der Krogt), chronological list, https://www.vanderkrogt.net/elements/chronology_list.php. I used it to settle cases where the first two disagree. It stops before elements 113, 115 and 117, but all three are from after 1950 in both other sources.
- **Notes:**
  - **Method:** A script gave each element the era that at least two of the three sources agree on, then counted by RSC's block. The counts add up to 118: 14 s-block, 36 p-block, 40 d-block and 28 f-block.
  - **Elements whose era differs by source:**
    - Fluorine: RSC and Elementymology say 1886 (Moissan), and PubChem says 1670. Used the 1800s.
    - Magnesium: RSC says 1755 (Black recognised it), and PubChem and Elementymology say 1808 (Davy isolated it). Used the 1800s. With RSC alone, the s-block row would be `[0, 4, 9, 1, 0]`.
    - Aluminium: RSC and Elementymology say 1825, and PubChem says "Ancient". Used the 1800s.
    - Calcium: RSC and Elementymology say 1808, and PubChem says "Ancient". Used the 1800s.
    - Bismuth: RSC says about 1500, Elementymology says the Middle Ages, and PubChem says 1753. Used "Before 1700".
  - **Smaller gaps that leave the era unchanged:** 18 more elements have years that differ but stay in the same era. Examples are helium (1868 or 1895), platinum (1735 or about 1750) and moscovium (2003 or 2010). Zinc has a note on RSC that it was known in Roman times, but all three sources give 1746.
  - **Block convention:** RSC puts lanthanum and actinium in the d-block, and lutetium and lawrencium in the f-block. Many other tables swap them. With the swap, d-block is `[5, 11, 10, 4, 10]` and f-block is `[0, 1, 14, 8, 5]`. Say which layout you use if this goes in copy.
  - **What the data does not support:** The obvious story does not quite hold.
    - The 1800s are the largest d-block cell, with 12 of 40 elements. That is not a majority, because 11 came in the 1700s. With the swapped layout, the 1700s lead.
    - 15 of the 28 f-block elements came after 1900, but only 12 were made in a lab. Those are promethium plus neptunium through lawrencium. The other 12 f-block elements in the 1800s are rare earths and thorium, which were found in minerals.
    - The safe headline is the column total: the 1800s found 50 of the 118 elements.
  - **Elements in each cell**, useful for tooltips:
    - s-block: 1700s H Be Sr. 1800s He Li Na Mg K Ca Rb Cs Ba Ra. 1900–1949 Fr.
    - p-block: Before 1700 C P S As Sn Sb Pb Bi. 1700s N O Cl Te. 1800s B F Ne Al Si Ar Ga Ge Se Br Kr In I Xe Tl Po. 1900–1949 At Rn. 1950 onwards Nh Fl Mc Lv Ts Og.
    - d-block: Before 1700 Fe Cu Ag Au Hg. 1700s Ti Cr Mn Co Ni Zn Y Zr Mo W Pt. 1800s Sc V Nb Ru Rh Pd Cd La Ta Os Ir Ac. 1900–1949 Tc Hf Re. 1950 onwards Rf Db Sg Bh Hs Mt Ds Rg Cn.
    - f-block: 1700s U. 1800s Ce Pr Nd Sm Gd Tb Dy Ho Er Tm Yb Th. 1900–1949 Pm Eu Lu Pa Np Pu Am Cm Bk. 1950 onwards Cf Es Fm Md No Lr.
  - **Era widths:** The eras are not the same length. "Before 1700" covers thousands of years.
  - **Builder changes:**
    - The `colorRange` is fixed at 0 to 100, with stops at 35, 65, 85 and 100. The values here run from 0 to 16, so use stops at about 4, 8, 12 and 16.
    - The axis names are hard-coded as "Time block" and "Weekday". Change them.
    - The tooltip says "sessions", and the table caption is "Sessions by weekday and time block." Both need new wording.
    - Four cells are 0. They print "0" in the lowest colour, which reads fine.

### `advanced-heat-map`

> **Superseded, 23 December 2026: this topic is not used.** The demo shows solar's share of electricity in 40 countries from 2000 to 2024, researched in the appendix of `custom.md`. That topic fits the chart's grid of regions by year and its log colour scale. The exoplanet research below is kept for reference only. Don't wire it in.
- **Identity:** chart type `heatmap`, builder `heatmap`, variant `advanced-heat-map` (`src/lib/builders/heatmap-advanced.ts`).
- **Topic:** Confirmed exoplanets discovered each year by each discovery method, from the first find in 1992 to 2025. It suits this variant because the values run from 1 to 1,431, so a log colour scale is needed. Each method only starts in a certain year, so the years before that are real gaps. The launches of Kepler and TESS line up with the two jumps in transit finds.
- **Suggested copy:**
  - Caption: "Kepler and TESS made transits the top way to find planets" (57 characters).
  - Subtitle: `Source: NASA Exoplanet Archive`
  - X axis: "Year of discovery". Y axis: "Discovery method".
  - Numbers have no prefix and the suffix " planets". Tooltip: "<b>Transit</b><br>2016: 1,431 planets".
  - Key title: "Planets found". Gap swatch: "Before first find".
  - Event lines: "Kepler launch" and "TESS launch".
- **Data:** `null` means the method had not yet found a planet that year, so the cell is drawn as a gap. `0` means the method was in use but found none that year.

```json
{
  "rows": ["Pulsar timing", "Radial velocity", "Transit", "Microlensing", "Imaging", "Pulsation timing", "Eclipse timing", "Transit timing", "Brightness changes", "Astrometry", "Disk kinematics"],
  "columns": ["1992", "1993", "1994", "1995", "1996", "1997", "1998", "1999", "2000", "2001", "2002", "2003", "2004", "2005", "2006", "2007", "2008", "2009", "2010", "2011", "2012", "2013", "2014", "2015", "2016", "2017", "2018", "2019", "2020", "2021", "2022", "2023", "2024", "2025"],
  "values": [
    [2, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 1, 0],
    [null, null, null, 1, 6, 1, 6, 13, 16, 12, 28, 21, 18, 33, 21, 34, 36, 66, 37, 49, 39, 34, 48, 46, 58, 48, 38, 65, 46, 77, 115, 56, 29, 62],
    [null, null, null, null, null, null, null, null, null, null, 1, 0, 5, 0, 5, 16, 15, 18, 46, 80, 94, 79, 810, 99, 1431, 87, 244, 107, 164, 457, 192, 225, 187, 144],
    [null, null, null, null, null, null, null, null, null, null, null, null, 1, 2, 1, 0, 4, 2, 2, 1, 7, 5, 6, 4, 10, 10, 21, 14, 20, 21, 51, 30, 28, 23],
    [null, null, null, null, null, null, null, null, null, null, null, null, 3, 1, 5, 1, 7, 0, 6, 2, 2, 7, 2, 5, 2, 3, 3, 4, 3, 5, 4, 7, 11, 8],
    [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 1, 2, 5, 1, 0, 0, 1, 0, 1, 1, 2, 0, 0, 2, 1, 0, 0],
    [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 1, 1, 1, 3, 0, 1, 1, 1, 1, 1, 1, 2, 3, 4, 6],
    [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 2, 0, 1, 3, 0, 0, 0, 0, 0, 0, 3, 0, 0, 0, 0],
    [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 3],
    [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 1, 0, 0, 0, 0, 0, 0]
  ],
  "events": [{"year": 2009, "label": "Kepler launch"}, {"year": 2018, "label": "TESS launch"}]
}
```

- **Sources** (all read 2026-12-23):
  - NASA Exoplanet Archive, `pscomppars` table (one row per confirmed planet), via its TAP API: https://exoplanetarchive.ipac.caltech.edu/TAP/sync?query=select+discoverymethod,disc_year,count(*)+as+n+from+pscomppars+group+by+discoverymethod,disc_year&format=csv
    - This is the source of every number in the grid. The archive's latest release date is 2026-12-17. It holds 6,488 confirmed planets: 6,089 found from 1992 to 2025, and 399 found in 2026 so far.
    - The `ps` table filtered with `default_flag=1` gives exactly the same counts.
  - Encyclopaedia of Exoplanetary Systems (exoplanet.eu), https://exoplanet.eu/catalog/. I exported all 7,252 objects with status "Confirmed" as CSV. This is the independent check, and the differences are listed below.
  - Kepler launch on 6 March 2009 (US Eastern time):
    - NASA Science Kepler mission page, https://science.nasa.gov/mission/kepler/, says "Launch March 6, 2009".
    - MAST at the Space Telescope Science Institute, https://archive.stsci.edu/missions-and-data/kepler, says "Launch: March 6, 2009".
  - TESS launch on 18 April 2018:
    - NASA Science TESS mission page, https://science.nasa.gov/mission/tess/, says "Launch April 18, 2018".
    - MIT TESS news post, https://tess.mit.edu/news/tess-launches/, says it launched at 6:51 p.m. on 18 April 2018.
- **Notes:**
  - **How far the catalogues differ:** I compared NASA with exoplanet.eu limited to confirmed objects of 30 Jupiter masses or less that orbit a star, which is close to NASA's rule.
    - Totals for 1992–2025: exoplanet.eu has 5,605 and NASA has 6,089, so exoplanet.eu is 8% lower.
    - The two biggest years match closely. For 2014, NASA has 872 and exoplanet.eu has 856. For 2016, NASA has 1,503 and exoplanet.eu has 1,497.
    - Radial velocity totals agree within 1% (1,159 against 1,153). Microlensing is 263 against 281.
    - Transits differ most: 4,506 at NASA against 3,857 at exoplanet.eu. Exoplanet.eu holds fewer of the planets that were validated by statistics, and it often gives a different year.
    - Exoplanet.eu puts 541 planets in 2017, where NASA has 152.
    - In 2021 and from 2023 to 2025, exoplanet.eu is 47% to 69% lower each year. For 2021, NASA counts 564 planets and exoplanet.eu counts 173. In 2022 the gap is 18%.
    - Without any mass cut, exoplanet.eu lists 7,252 confirmed objects. These include many brown dwarfs and objects found by imaging that NASA leaves out.
  - **Method names:** These are NASA's discovery methods with shorter labels. "Brightness changes" is Orbital Brightness Modulation. "Pulsation timing", "Eclipse timing" and "Transit timing" are the three "Timing Variations" methods.
  - **Row order:** Rows are sorted by the year of each method's first find, so the gaps form a staircase.
  - **Grid facts:** There are 155 gap cells and 83 zero cells. The largest value is 1,431, for transits in 2016, when a large batch of Kepler planets was validated at once.
  - **Why 2026 is left out:** Planets found in 2026 are still being added. Leave it out, or add a 2026 column labelled "2026 so far" (Transit 297, Radial velocity 48, Microlensing 33, Astrometry 11, Imaging 8, Transit timing 2). That column has 399 planets as of 17 December 2026.
  - **Fewer rows:** The grid has 11 rows instead of the current 40 and 34 columns instead of 90. The builder would adapt like this:
    - Replace `REGIONS`, `FIRST = 1930` and `YEAR_COUNT = 90` with the 11 methods, `FIRST = 1992` and `YEAR_COUNT = 34`. Each row then gets about three and a half times taller. The chart height could shrink, or the rows can stay tall.
    - `short()` can be dropped, because every label is 18 characters or fewer.
    - Remove the random `caseTable`, the `Math.min(1000, …)` cap and `round()`, because the values are fixed counts.
    - Change `labelStep` from "10" to "5". Another way is to leave column labels empty except 1995, 2000 and so on.
    - Add a stop at 3,000 to `STOPS`, so that 1,431 and 810 get their own colour bands. The key gains one 36 px band, so move the gap swatch from `+276` to `+312`.
    - Map `VACCINE` and `SECOND_DOSE` to 2009 and 2018. The `event()` helper already places each line at the left edge of its year.
    - Rewrite every hard-coded text, such as the tooltip "cases per 100,000" and the "No data" label.
    - For the summary table, use three periods. The counts below are for each period in turn.
      | Method | Before Kepler, 1992–2008 | Kepler years, 2009–2017 | Since TESS, 2018–2025 |
      | --- | --- | --- | --- |
      | Transit | 42 | 2,744 | 1,720 |
      | Radial velocity | 246 | 425 | 488 |
      | Microlensing | 8 | 47 | 208 |
      | All methods | 318 | 3,275 | 2,496 |
  - **Launch dates:** Kepler launched at 03:49 UTC on 7 March 2009, which was the evening of 6 March in Florida. Only the year matters for the line. MIT's TESS science page says 20 April 2018, which is wrong. MIT's own launch-day post and NASA both give 18 April.

### `tree-map`
- **Identity:** chart type `treemap`, builder `treemap`.
- **Topic:** The known moons of the planets, grouped by planet type. It suits a treemap because one planet (Saturn, 293) covers most of the area. That shows the share at a glance, and the tooltip still gives the exact counts for small tiles.
- **Suggested copy:**
  - Caption: "Saturn has more known moons than all other planets combined" (59 characters).
  - Subtitle: `Source: NASA, Carnegie Science`
  - There are no axes.
  - Numbers have no prefix and the suffix " moons". Tooltip: "<b>$label</b><br>$value moons".
- **Data:**

```json
{
  "label": "Known moons",
  "children": [
    {"label": "Rocky planets", "children": [{"label": "Earth", "value": 1}, {"label": "Mars", "value": 2}]},
    {"label": "Gas giants", "children": [{"label": "Jupiter", "value": 115}, {"label": "Saturn", "value": 293}]},
    {"label": "Ice giants", "children": [{"label": "Uranus", "value": 29}, {"label": "Neptune", "value": 16}]}
  ]
}
```

- **Sources** (all read 2026-12-23):
  - NASA Science, Jupiter moons, https://science.nasa.gov/jupiter/jupiter-moons/. It says "Jupiter has 115 moons that have been officially recognized by the International Astronomical Union". Page updated 20 November 2026.
  - NASA Science, Saturn moons, https://science.nasa.gov/saturn/moons/. It says "Saturn has 293 confirmed moons in its orbit as of August 2026", and its table has 293 rows. Page updated 22 September 2026.
  - NASA Science, Uranus moons, https://science.nasa.gov/uranus/moons/. It says "Uranus has 29 officially recognized moons, as of August 2026".
  - NASA Science, Neptune moons, https://science.nasa.gov/neptune/neptune-moons/. It says "Neptune has 16 officially recognized moons".
  - NASA Science, moons overview, https://science.nasa.gov/solar-system/moons/. It says "Mars has two small moons - Phobos and Deimos".
  - NASA Science, moon facts, https://science.nasa.gov/solar-system/moons/facts/. It says there were 461 officially recognised moons of planets as of October 2026, counting Pluto's five. That matches the sum here (456) plus Pluto.
  - Scott S. Sheppard, Carnegie Science, https://sites.google.com/carnegiescience.edu/sheppard/moons. His moon count lists Earth 1, Mars 2, Jupiter 115, Saturn 292, Uranus 29, Neptune 16 and Pluto 5. His Jupiter and Saturn tables are headed "115 Confirmed Moons" and "292 Confirmed Moons".
  - IAU Minor Planet Center, MPEC 2026-M19, https://minorplanetcenter.net/mpec/K26/K26M19.html. Issued 17 June 2026, it announces S/2009 S 2, a small moon inside Saturn's B ring seen in four Cassini images.
- **Notes:**
  - **Saturn:** Used NASA's 293. Every other count matches Sheppard exactly. NASA's table lists S/2009 S 2 with the citation MPEC 2026-M19, and Sheppard's table does not include it. His 292 plus this moon gives 293.
  - **Tile sizes:** Earth and Mars together are 3 of 456 moons, so their tiles are tiny and will not fit a label. The tooltip still works. That is the honest picture, but say so in the description, or add a short line such as "Earth has 1 and Mars has 2".
  - **Optional fourth group:** Dwarf planets are confirmed by NASA's moon facts page and by Johnston's Archive (https://www.johnstonsarchive.net/astro/asteroidmoons.html, updated 22 December 2026). Pluto has 5 moons, Haumea 2, Eris 1, and Makemake 1. NASA calls Makemake's moon provisional. Ceres has none, so it cannot be a tile. The group would add tiles too small to read. Ready to append to `children` if wanted:

```json
{"label": "Dwarf planets", "children": [{"label": "Pluto", "value": 5}, {"label": "Haumea", "value": 2}, {"label": "Eris", "value": 1}, {"label": "Makemake", "value": 1}]}
```

  - **Builder changes:**
    - The builder hard-codes `numberPrefix: "$"`. Remove it and add `numberSuffix: " moons"`.
    - `hierarchyTable` uses `money()` and the caption "Revenue by product and plan.", with columns Product, Plan and Revenue. Use plain numbers, with a "Moons" column.
  - **Counts change:** These were the latest at 23 December 2026. New moons are announced several times a year.

### `sunburst`
- **Identity:** chart type `sunburst`, builder `sunburst`.
- **Topic:** The 206 bones of the adult skeleton. The inner ring shows the two divisions, and the outer ring shows body regions. It suits a sunburst because the skeleton is a true two-level part-to-whole, and the rings show that the limbs hold over half of all bones.
- **Suggested copy:**
  - Caption: "More than half of our 206 bones are in the limbs" (48 characters).
  - Subtitle: `Source: NCI SEER, OpenStax`
  - There are no axes.
  - Numbers have no prefix and the suffix " bones". Tooltip: "<b>$label</b><br>$value bones".
- **Data:**

```json
{
  "label": "Adult skeleton",
  "children": [
    {"label": "Axial skeleton", "children": [
      {"label": "Skull", "value": 22},
      {"label": "Ear bones", "value": 6},
      {"label": "Hyoid", "value": 1},
      {"label": "Spine", "value": 26},
      {"label": "Rib cage", "value": 25}
    ]},
    {"label": "Appendicular skeleton", "children": [
      {"label": "Shoulder girdles", "value": 4},
      {"label": "Arms and hands", "value": 60},
      {"label": "Hip bones", "value": 2},
      {"label": "Legs and feet", "value": 60}
    ]}
  ]
}
```

- **Sources** (all read 2026-12-23):
  - NCI SEER Training Modules, Axial Skeleton (80 bones), https://training.seer.cancer.gov/anatomy/skeletal/divisions/axial.html. It lists the skull as 28 bones: 8 cranial, 14 facial and 6 auditory ossicles. It also lists the hyoid (1), the vertebral column (26: 7 cervical, 12 thoracic, 5 lumbar, the sacrum and the coccyx), the sternum (1) and the ribs (24).
  - NCI SEER Training Modules, Appendicular Skeleton (126 bones), https://training.seer.cancer.gov/anatomy/skeletal/divisions/appendicular.html. It lists the pectoral girdles (2 clavicles and 2 scapulae) and the hip bones (2). Each upper limb has 30 bones: the humerus, radius, ulna, 8 carpals, 5 metacarpals and 14 phalanges. Each lower limb also has 30: the femur, tibia, fibula, patella, 7 tarsals, 5 metatarsals and 14 phalanges.
  - OpenStax Anatomy and Physiology 2e, 7.1 Divisions of the Skeletal System, https://openstax.org/books/anatomy-and-physiology-2e/pages/7-1-divisions-of-the-skeletal-system. It gives 206 bones, 80 axial and 126 appendicular. It also gives the skull as 22 bones, plus 7 for the hyoid and ear ossicles. The vertebral column is 24 vertebrae plus the sacrum and coccyx, and the thoracic cage is 12 pairs of ribs plus the sternum.
  - OpenStax 8.1 to 8.4:
    - https://openstax.org/books/anatomy-and-physiology-2e/pages/8-1-the-pectoral-girdle says each pectoral girdle has 2 bones.
    - https://openstax.org/books/anatomy-and-physiology-2e/pages/8-2-bones-of-the-upper-limb says there are 30 bones in each upper limb.
    - https://openstax.org/books/anatomy-and-physiology-2e/pages/8-3-the-pelvic-girdle-and-pelvis says each side's girdle is a single hip bone.
    - https://openstax.org/books/anatomy-and-physiology-2e/pages/8-4-bones-of-the-lower-limb says the lower limb has 30 bones.
- **Notes:**
  - **Totals:** Axial is 22 + 6 + 1 + 26 + 25 = 80. Appendicular is 4 + 60 + 2 + 60 = 126. Together they make 206.
  - **Skull and ear bones:** SEER counts the ear bones inside "Skull (28)". OpenStax counts the skull as 22 and lists the ear bones separately. The data follows OpenStax, so the small ear bones get their own slice.
  - **206 is the usual adult count:** Both sources say "usually". Extra sesamoid bones or extra small bones in the skull vary from person to person. The caption is safe as written.
  - **Thin slices:** The hyoid (1) and hip bones (2) are very thin, so their labels will hide. The tooltip still shows them.
  - **Builder changes:** The builder hard-codes `numberPrefix: "$"`. Remove it and add a " bones" suffix. The shared `hierarchyTable` needs the same fix as the tree map.

### `sankey-diagram`
- **Identity:** chart type `sankey`, builder `sankey` (`src/lib/builders/relationship.ts`), data in `src/lib/real-data/relationship.ts`.
- **Topic:** The 28 men of Shackleton's Endurance after their ship was crushed by the Weddell Sea ice in 1915. They reached Elephant Island in April 1916. Shackleton and five men sailed the small boat James Caird about 1,300 km to South Georgia. There three crossed the island's mountains to the whaling station at Stromness, while three waited at King Haakon Bay. The 22 left on Elephant Island were rescued on 30 August 1916. The flow splits twice and meets again, because every man survived.
- **Why the topic changed (third pass, 23 December 2026):** the 2026 New York City Marathon split its finishers into men, women and non-binary runners. Only the organiser counts non-binary finishers, and every other outlet repeats its release, so the demo stayed partly confirmed. The fully confirmed Apollo fallback already draws the `funnel` demo. The Endurance crew is a real flow of people with a split and a merge, it is well documented, and no other demo uses it. Every number appears in Shackleton's own account and in independent histories.
- **Copy:**
  - Caption: "How all 28 men of Shackleton's Endurance survived" (49 characters).
  - Subtitle: `Source: Royal Geographical Society and Shackleton's South`
  - There are no axes. Numbers have the suffix " men". Table column: "Men".
- **Data:**

```json
{
  "nodes": ["Endurance crew", "Elephant Island", "James Caird", "Mountain crossing", "King Haakon Bay", "Safe"],
  "links": [
    {"from": "Endurance crew", "to": "Elephant Island", "value": 22},
    {"from": "Endurance crew", "to": "James Caird", "value": 6},
    {"from": "James Caird", "to": "Mountain crossing", "value": 3},
    {"from": "James Caird", "to": "King Haakon Bay", "value": 3},
    {"from": "Elephant Island", "to": "Safe", "value": 22},
    {"from": "Mountain crossing", "to": "Safe", "value": 3},
    {"from": "King Haakon Bay", "to": "Safe", "value": 3}
  ]
}
```

- **Sources** (all read 2026-12-23):
  - Royal Geographical Society, Weddell Sea expedition timeline for schools. https://www.rgs.org/media/ev4lehtv/wseshackletonexpeditiontimeline.pdf
    - Shackleton "returned with his 28 man team – alive".
    - 24 April 1916: he sails the James Caird with "just five men; Worsley, Crean, McNeish, Tim McCarthy and Vincent". It lands on South Georgia on 10 May.
    - 19 May: Shackleton, Worsley and Crean begin the trek across the island. On 20 May they reach Stromness, and Worsley sails round "to pick up the three men left behind".
    - 30 August 1916: aboard the Yelcho, Shackleton "rescues the 22 men on Elephant Island".
  - Ernest Shackleton, South (1919), the expedition leader's own account, public domain at Project Gutenberg. https://www.gutenberg.org/ebooks/5199. It counts "twenty-eight men" on the ice and "twenty-two men" waiting on Elephant Island. It describes picking up "the three men" at Peggotty Camp, and the rescue on 30 August.
  - Live Science, "Endurance Expedition: Shackleton's Antarctic survival story": a crew of 28, five men chosen to sail with Shackleton, and a rescue ship for "the remaining 22 crew stranded on Elephant Island". https://www.livescience.com/shackleton-endurance-expedition
  - ExplorersWeb, "Shackleton 1916: The Rescue Attempts" (14 June 2016): the 22 men on Elephant Island, the three at King Haakon Bay, and "Shackleton brought all 28 men back home alive". https://explorersweb.com/Shackleton-1916-The-Rescue-Attempts-2016-06-14-50375
  - Wikipedia, "Imperial Trans-Antarctic Expedition", checked for the six names in the boat and the dates; not cited on the page. https://en.wikipedia.org/wiki/Imperial_Trans-Antarctic_Expedition
- **Notes:**
  - Confirmed: every link value is in Shackleton's account and in at least two independent histories.
  - The 28 include Perce Blackborow, who stowed away in Buenos Aires and became the steward. A few accounts say "Wild and the 21 men", which is the same 22.
  - The Ross Sea party, the expedition's other half, lost three men. It is a separate group and is left out; the caption names the Endurance.
  - "Safe" gathers the three ways the men reached safety: the walk to Stromness on 20 May, the pick-up from King Haakon Bay the next day, and the Yelcho's rescue on 30 August. The note gives the dates.
  - The links into "Safe" are listed with Elephant Island first, so the wide flow keeps to the top and no links cross.
  - The marathon research is kept below for reference.

#### Earlier topic, kept for reference: the 2026 New York City Marathon

- 61,529 starters and 61,146 finishers, per the organiser's release (https://rrm.com/2026/news/nyrr-2026-tcs-new-york-city-marathon-becomes-the-first-marathon-ever-to-exceed-60000-finisher-mark/) and Guinness World Records (61,139 verified finishers, https://www.guinnessworldrecords.com/world-records/64781-most-runners-in-a-marathon).
- 32,047 men, 28,942 women and 157 non-binary finishers, per the organiser. MarathonGuide's results match the men and women within 0.2% but have no non-binary field, so that count had one publisher.
- The Apollo fallback (24 people flew to the Moon, 12 walked on it) is the topic of the `funnel` demo.

### `advanced-sankey-diagram`
- **Identity:** chart type `sankey`, builder `advancedSankey` (variant `advanced-sankey`).
- **Topic:** How Sweden's energy flowed from source to use in 2024. Fossil fuels supply just over a quarter of the energy in the chart. Many sources merge into a few carriers and fan out to users, and nuclear's waste heat shows up as the biggest single loss, so the flow reads well as a Sankey.
- **Suggested copy:** caption "Sweden's energy in 2024, from source to use" (43 characters); subtitle `Source: Swedish Energy Agency, Eurostat`; no axes; number suffix " TWh".
- **Data:** 21 nodes and 32 links, in TWh with one decimal. Every node sends out exactly what it receives.

```json
{
  "nodes": ["Nuclear fuel", "Hydro", "Wind", "Solar", "Biofuels", "Fossil fuels", "Waste and peat", "Heat pumps", "Electricity imports", "Renewable power plants", "Thermal plants", "Electricity", "District heat", "Fuels", "Industry", "Homes and services", "Transport", "Electricity exports", "Non-energy use", "Energy sector use", "Losses"],
  "links": [
    {"from": "Nuclear fuel", "to": "Thermal plants", "value": 141.7},
    {"from": "Hydro", "to": "Renewable power plants", "value": 64.5},
    {"from": "Wind", "to": "Renewable power plants", "value": 40.4},
    {"from": "Solar", "to": "Renewable power plants", "value": 4.1},
    {"from": "Biofuels", "to": "Thermal plants", "value": 52.5},
    {"from": "Biofuels", "to": "Fuels", "value": 82.4},
    {"from": "Fossil fuels", "to": "Thermal plants", "value": 3.9},
    {"from": "Fossil fuels", "to": "Fuels", "value": 104.2},
    {"from": "Fossil fuels", "to": "Non-energy use", "value": 25.0},
    {"from": "Fossil fuels", "to": "Energy sector use", "value": 15.6},
    {"from": "Fossil fuels", "to": "Losses", "value": 1.3},
    {"from": "Waste and peat", "to": "Thermal plants", "value": 10.4},
    {"from": "Waste and peat", "to": "Fuels", "value": 2.9},
    {"from": "Heat pumps", "to": "Thermal plants", "value": 5.0},
    {"from": "Electricity imports", "to": "Electricity", "value": 5.7},
    {"from": "Renewable power plants", "to": "Electricity", "value": 109.0},
    {"from": "Thermal plants", "to": "Electricity", "value": 62.9},
    {"from": "Thermal plants", "to": "District heat", "value": 53.8},
    {"from": "Thermal plants", "to": "Losses", "value": 96.8},
    {"from": "Electricity", "to": "Industry", "value": 44.3},
    {"from": "Electricity", "to": "Homes and services", "value": 69.0},
    {"from": "Electricity", "to": "Transport", "value": 4.7},
    {"from": "Electricity", "to": "Electricity exports", "value": 39.1},
    {"from": "Electricity", "to": "Energy sector use", "value": 6.9},
    {"from": "Electricity", "to": "Losses", "value": 13.6},
    {"from": "District heat", "to": "Industry", "value": 3.5},
    {"from": "District heat", "to": "Homes and services", "value": 42.5},
    {"from": "District heat", "to": "Losses", "value": 7.8},
    {"from": "Fuels", "to": "Industry", "value": 88.2},
    {"from": "Fuels", "to": "Homes and services", "value": 23.4},
    {"from": "Fuels", "to": "Transport", "value": 77.7},
    {"from": "Fuels", "to": "Losses", "value": 0.2}
  ]
}
```

- **Sources:**
  - https://www.energimyndigheten.se/en/facts-and-figures/swedens-energy-system--an-overview/how-the-energy-system-works/an-energy-system-in-balance/ (Swedish Energy Agency flow chart for 2024, page updated 17 December 2025). Every link value comes from the data the page loads from its own API. Read 2026-12-23.
  - https://pxexternal.energimyndigheten.se/pxweb/en/Energimyndighetens_statistikdatabas/ (the agency's annual energy balance tables, updated 18 November 2026). They confirm the 2024 supply of 512.1 TWh and final use of 353.3 TWh. They also give nuclear losses of 91.0 TWh. Read 2026-12-23.
  - https://ec.europa.eu/eurostat/databrowser/view/nrg_bal_c/default/table (Eurostat complete energy balances, Sweden 2024, updated 17 December 2026, read through the Eurostat API). It confirms the totals by source and by sector in the table below. Read 2026-12-23.
  - https://www.energimyndigheten.se/globalassets/statistik/officiell-statistik/statistikprodukter/arlig-energibalans/ovrigt/dokumentation-och-beskrivning-version-2019_1.pdf (the agency's method notes). They define "primary heat" as heat from heat pumps in the energy sector, and "other fuels" as mainly the fossil part of waste plus peat. Read 2026-12-23.
- **Notes:**
  - The demo's last stage cannot be filled with real data. No publisher splits Sweden's end use into useful energy and waste heat. The real flow has four stages instead of five. "Losses" becomes one node that collects from several stages, as in the agency's own chart. Links still skip stages, for example fuels burned directly by users and oil used as chemical feedstock.
  - Scope: the agency's chart also shows 178.8 TWh of oil refined in Sweden for export and 24.6 TWh of fuel for international ships and flights. Both are left out, as they are in the agency's own supply total. The chart shows energy used in Sweden plus electricity sent abroad.
  - "Thermal plants" merges two agency nodes: nuclear and combined heat and power plants, and heat-only plants. The agency's chart books some fuel to one and the heat output to the other, so neither balances alone. Together they balance within 0.4 TWh.
  - "Fuels" is fuel that users burn themselves, so three sources feed it directly. The fossil link includes 2.6 TWh that the agency books as fossil-based "other fuels".
  - "Heat pumps" is the agency's "primary heat": heat from large heat pumps in district heating. Heat from home heat pumps is outside the Swedish balance. Eurostat counts 33.6 TWh of ambient heat from heat pumps, so that is left out of the comparison below.
  - "Waste and peat" is the agency's "other fuels": mostly the fossil part of household and business waste, plus peat.
  - The agency's chart leaves out its statistical differences, so three loss links absorb them:
    - Thermal plants to losses is 96.8 TWh, against 91.0 TWh of nuclear losses in the agency's table. Most of the extra 5.8 TWh is heat the plants make (59.2 TWh) beyond what users get or networks lose (53.8 TWh). Eurostat counts more of this heat as delivered to users (51.8 TWh against 46.0 TWh).
    - Electricity to losses is 13.6 TWh, against grid losses of 9.4 TWh. The extra 4.2 TWh is a gap in the agency's chart. Eurostat books 1.8 TWh of electricity as input to heat plants, which the agency's chart leaves out, so that may explain part of it.
    - Fuels to losses (0.2 TWh) closes a small gap for waste and peat.
  - Fossil fuels total 150.0 TWh in the chart. The agency's supply table gives 141.5 TWh and Eurostat 141.2 TWh, after taking out fuel for international ships and flights. The 8.5 TWh gap is the agency's statistical difference.
  - Comparison with Eurostat, 2024, TWh:

    | Item | This chart | Eurostat |
    | --- | --- | --- |
    | Nuclear fuel | 141.7 | 140.6 |
    | Hydro | 64.5 | 64.6 |
    | Wind | 40.4 | 40.6 |
    | Solar | 4.1 | 4.2 |
    | Biofuels | 134.9 | 132.8 |
    | Fossil fuels | 150.0 | 141.2 |
    | Waste and peat | 13.3 | 9.5 |
    | Electricity imports | 5.7 | 8.7 |
    | Electricity exports | 39.1 | 42.2 |
    | Industry | 136.0 | 129.6 |
    | Transport | 82.4 | 79.6 |
    | Homes and services (incl. farming and fishing) | 134.9 | 137.3 |
    | Non-energy use | 25.0 | 25.1 |
    | Energy sector use | 22.5 | 22.4 |

  - Electricity trade: the agency and Eurostat count gross imports and exports differently but agree on the net export of 33.4 TWh. The research for `chord-diagram` explains the likely reason. Statistics Sweden's table, which the agency produces, nets opposing flows on borders with several lines each hour, while Eurostat's figures sum each line on its own. So only the net figure is comparable.
  - **Status, 23 December 2026: approach kept, partly confirmed.** The four-stage flow is honest: it is the agency's own chart, balanced, with a stated scope. 10 of the 14 totals in the table above match Eurostat within 5%. The other four differ by stated definitions. Fossil fuels carry the agency's statistical difference, and waste and peat are classified differently. Electricity imports and exports differ by netting, as explained above. The 32 link values themselves come from the agency's chart alone.
  - **Checked again in a third pass, 23 December 2026: still partly confirmed.** No second source for the links exists. Every national energy balance has one compiler. Eurostat's balance, and the IEA's, are built from the questionnaire that Sweden's own agencies fill in, so they recast the same figures under EU rules rather than measure them again. Matching the links one by one against Eurostat would still fail where the definitions differ: grid losses (13.6 against 9.4 TWh), heat delivered to users, and gross electricity trade. A swap was also considered. No unused topic both has independent sources and branches, merges and loses volume over four stages the way an energy balance does. A sports bracket would repeat the World Cup demos, and the Endurance flow now draws `sankey-diagram`.
  - Waste and peat: Eurostat's figure is non-renewable waste plus peat. The agency puts more into "other fuels", and Eurostat counts renewable waste under biofuels.
  - The agency published its 2025 balance on 18 November 2026, with total supply of 492.4 TWh. Its flow chart and Eurostat still stop at 2024, so 2024 is the latest year two publishers confirm.
  - Builder changes:
    - Replace `ENERGY` with the links above and drop the seed shuffle in `energyFlows`, which rescales the sources.
    - Values have one decimal, so `num()` in the tooltip and table must keep one decimal.
    - Replace the colour map: `tone.loss` for "Losses", no node for useful energy.
    - Table caption: "Energy flowing through Sweden in 2024, in terawatt-hours."
    - A suggested `ENERGY_ORDER`, top to bottom in each stage: `["Fossil fuels", "Biofuels", "Waste and peat", "Heat pumps", "Nuclear fuel", "Hydro", "Wind", "Solar", "Electricity imports", "Thermal plants", "Renewable power plants", "Fuels", "District heat", "Electricity", "Non-energy use", "Transport", "Industry", "Homes and services", "Energy sector use", "Electricity exports", "Losses"]`.

### `chord-diagram`
- **Identity:** chart type `chord`, builder `chord`.
- **Topic:** Electricity traded between the four Nordic countries in 2025, in each direction. Every pair trades both ways, and the chord shows Sweden's big exports next to the small flows coming back.
- **Suggested copy:** caption "Electricity traded between Nordic countries, 2025" (49 characters); subtitle `Source: Statistics Sweden, Statistics Norway`; no axes; number suffix " TWh"; tooltip `$fromLabel → $toLabel<br/><b>$value TWh</b>`.
- **Data:** TWh with two decimals. Denmark and Finland have no direct line, so there is no link between them.

```json
{
  "nodes": ["Norway", "Sweden", "Denmark", "Finland"],
  "links": [
    {"from": "Sweden", "to": "Norway", "value": 6.66},
    {"from": "Norway", "to": "Sweden", "value": 3.07},
    {"from": "Sweden", "to": "Denmark", "value": 11.11},
    {"from": "Denmark", "to": "Sweden", "value": 0.38},
    {"from": "Sweden", "to": "Finland", "value": 10.61},
    {"from": "Finland", "to": "Sweden", "value": 0.66},
    {"from": "Norway", "to": "Denmark", "value": 8.32},
    {"from": "Denmark", "to": "Norway", "value": 1.16},
    {"from": "Norway", "to": "Finland", "value": 0.28},
    {"from": "Finland", "to": "Norway", "value": 0.05}
  ]
}
```

- **Sources** (all read 2026-12-23):
  - https://www.statistikdatabasen.scb.se/goto/en/ssd/ElimpexpM (Statistics Sweden, gross electricity transfers to and from other countries, monthly, read through the PxWeb API). Gives all six values on Sweden's borders, summed over the 12 months of 2025. The Swedish Energy Agency produces the table from Svenska kraftnät and eSett data.
  - https://www.ssb.no/en/statbank/table/08801 (Statistics Norway, external trade by commodity and country, code 27160000 "Electrical energy", MWh, 2025 revised 15 May 2026). Gives the four values on the Norway–Denmark and Norway–Finland borders.
  - https://pxdata.stat.fi/PxWeb/pxweb/en/StatFin/StatFin__ehk/statfin_ehk_pxt_13gn.px/ (Statistics Finland, table 13gn, energy imports and exports by country, GWh, quarterly). Unlike table 12sv, it gives both directions. Confirms the four values on Finland's borders. Its 2025 quarters are marked preliminary.
  - https://api.energidataservice.dk/dataset/ProductionConsumptionSettlement?start=2025-01-01T00:00&end=2026-01-01T00:00&columns=HourDK,PriceArea,ExchangeNO_MWh,ExchangeSE_MWh&limit=0 (Energinet, hourly settled exchange for the two Danish price areas, summed by direction with both areas netted each hour). Confirms Sweden→Denmark, Denmark→Sweden and Denmark→Norway, and gives 8.09 for Norway→Denmark.
  - https://api.energy-charts.info/cbpf?country=se&start=2025-01-01T00:00%2B01:00&end=2026-01-01T00:00%2B01:00 (Fraunhofer ISE Energy-Charts, cross-border physical flows by country every 15 minutes, from ENTSO-E data; also `country=no`, `dk` and `fi`, summed by direction). Confirms all ten values, and is the second source for the Sweden–Norway pair.
  - https://www.nve.no/media/19773/kraftsituasjonen_2025q4.pdf and the reports for the first three quarters (NVE, power situation by quarter, with flows on each line). Used only to explain the two ways of adding up a border.
- **Notes:**
  - **Confirmed, 23 December 2026.** Every value matches a second publisher within 3%, or within 0.05 TWh for the small flows:

    | Flow | Used | Second source |
    | --- | --- | --- |
    | Sweden → Norway | 6.66 (Statistics Sweden) | 6.62 (Energy-Charts) |
    | Norway → Sweden | 3.07 (Statistics Sweden) | 3.12 (Energy-Charts) |
    | Sweden → Denmark | 11.11 (Statistics Sweden) | 11.11 (Energinet); 11.01 (Energy-Charts) |
    | Denmark → Sweden | 0.38 (Statistics Sweden) | 0.39 (Energinet); 0.39 (Energy-Charts) |
    | Sweden → Finland | 10.61 (Statistics Sweden) | 10.69 (Statistics Finland); 10.55 (Energy-Charts) |
    | Finland → Sweden | 0.66 (Statistics Sweden) | 0.68 (Statistics Finland); 0.61 (Energy-Charts) |
    | Norway → Denmark | 8.32 (Statistics Norway) | 8.16 (Energy-Charts); 8.09 (Energinet) |
    | Denmark → Norway | 1.16 (Statistics Norway) | 1.18 (Energinet); 1.15 (Energy-Charts) |
    | Norway → Finland | 0.28 (Statistics Norway) | 0.28 (Statistics Finland); 0.28 (Energy-Charts) |
    | Finland → Norway | 0.05 (Statistics Norway) | 0.05 (Statistics Finland); 0.05 (Energy-Charts) |

  - **Why the earlier check disagreed.** There are two ways to add up a border with several lines.
    - The values used here net opposing flows on the lines to the same country every hour or 15 minutes. The three statistics offices and Energy-Charts publish it this way. Energinet's hourly data gives the same result when both Danish areas are added each hour: 11.105 and 0.385 TWh against Statistics Sweden's 11.11 and 0.38.
    - Summing each line on its own gives higher figures in both directions. Statistics Norway does this for Sweden–Norway (8.68 and 5.04), and so did my first Energinet sums for Denmark–Sweden (11.39 and 0.63). NVE's line tables add up to 8.63 for Sweden → Norway.
    - A line-by-line set can't be confirmed for every border, so the netted set is used. Say "net of opposing flows each hour" in the tooltip or note if needed.
  - The nets agree too: Sweden → Denmark 10.73 against 10.72 (Energinet), Sweden → Finland 9.95 against 10.00 (Statistics Finland), and Norway → Finland 0.23 at both ends.
  - Norway → Denmark has the widest gap, 2–3%. Losses on the Skagerrak cables would explain it if Statistics Norway measures at the Norwegian end. That is not checked.
  - All publishers trace back to the grid operators' meters. The publishers and their sums are separate, but the meters are not.
  - The values are rounded from GWh (for example 3,065 GWh becomes 3.07 TWh). Statistics Norway's 2025 figures become final in May 2027.
  - Builder changes:
    - `plotToolText` says "customers"; change it to TWh.
    - The table caption and the "Customers" column need new text, for example "Electricity traded between the Nordic countries in 2025, in terawatt-hours."
    - `planMoves` passes values through `j.int`, which would round 0.05 to 0. The real values must skip the jitter.

### `radar`
- **Identity:** chart type `radar`, builder `regionSeries` (through `radar`).
- **Topic:** Points in each of the 10 events for the decathlon world record (Kevin Mayer, 9,126, Talence, 16 September 2018) and the record it broke (Ashton Eaton, 9,045, Beijing, 29 August 2015). Ten events on one points scale fit a radar, and the shapes differ: Eaton wins the sprints, Mayer the throws.
- **Suggested copy:** caption "Two decathlon world records, event by event" (43 characters); subtitle `Source: World Athletics, Track & Field News`; no axis names; number suffix " pts".
- **Data:** points per event, computed from the marks with the World Athletics formula. They sum to 9,126 and 9,045. Series use `data`, as `d.multi` does.

```json
{
  "categories": ["100 m", "Long jump", "Shot put", "High jump", "400 m", "110 m hurdles", "Discus", "Pole vault", "Javelin", "1500 m"],
  "series": [
    {"name": "Kevin Mayer, 2018", "data": [963, 1010, 851, 850, 889, 1007, 882, 1051, 918, 705]},
    {"name": "Ashton Eaton, 2015", "data": [1040, 1030, 760, 813, 1060, 1015, 733, 972, 793, 829]}
  ]
}
```

- **Sources:**
  - https://worldathletics.org/news/report/mayer-schafer-day-1-leaders-talence (World Athletics, day one in Talence). Mayer's first five marks and his day-one total of 4,563. Read 2026-12-23.
  - https://worldathletics.org/news/report/decastar-talence-2018-mayer-world-record (World Athletics, world record report). Mayer's last five marks and his final 9,126. It also gives his running totals after eight events (7,503) and nine events (8,421). Read 2026-12-23.
  - https://trackandfieldnews.com/2018-mens-decathlon-world-rankings/ (Track & Field News, 2018 world rankings). All ten of Mayer's marks. Read 2026-12-23.
  - https://media.aws.iaaf.org/competitiondocuments/pdf/4875/AT-1500-M-u--0--.RS2.pdf (official IAAF result sheet, Beijing 2015 decathlon final). All ten of Eaton's marks with official points per event. Read 2026-12-23.
  - https://www.si.com/more-sports/2015/08/29/ashton-eaton-decathlon-world-record-track-and-field-world-championships-beijing-results (Sports Illustrated). All ten of Eaton's points. Read 2026-12-23.
  - https://en.wikipedia.org/wiki/Decathlon (scoring formula and coefficients, and both records' marks). Read 2026-12-23.
- **Notes:**
  - Marks and points (times in seconds, distances in metres):

    | Event | Mayer mark | Mayer points | Eaton mark | Eaton points |
    | --- | --- | --- | --- | --- |
    | 100 m | 10.55 | 963 | 10.23 | 1040 |
    | Long jump | 7.80 | 1010 | 7.88 | 1030 |
    | Shot put | 16.00 | 851 | 14.52 | 760 |
    | High jump | 2.05 | 850 | 2.01 | 813 |
    | 400 m | 48.42 | 889 | 45.00 | 1060 |
    | 110 m hurdles | 13.75 | 1007 | 13.69 | 1015 |
    | Discus | 50.54 | 882 | 43.34 | 733 |
    | Pole vault | 5.45 | 1051 | 5.20 | 972 |
    | Javelin | 71.90 | 918 | 63.63 | 793 |
    | 1500 m | 4:36.11 | 705 | 4:17.52 | 829 |
    | Total | | 9126 | | 9045 |

  - Points use `INT(A × (B − T)^C)` for track and `INT(A × (M − B)^C)` for field, with jumps in centimetres. My computed points match the IAAF's official points for all ten of Eaton's events. Mayer's computed points add up to every running total that World Athletics reports.
  - Sports Illustrated prints Eaton's discus as 43.43 m but gives 733 points, which is the score for 43.34 m. The official result sheet says 43.34 m.
  - Builder changes:
    - `regionSeries` hard-codes `numberPrefix: "$"`. Radar needs no prefix and `numberSuffix: " pts"`.
    - Its table says "Revenue by region across quarters." with a "Quarter" column. Use "Decathlon points per event in the two latest world records." with an "Event" column.
    - `d.multi` feeds several other demos, so the radar needs its own data key, without jitter.
    - Optional: `yAxisMinValue: "600"` spreads the two shapes apart, since every score sits between 705 and 1,060.

### `marimekko`
- **Identity:** chart type `marimekko`, builder `regionSeries` (through `marimekko`).
- **Topic:** UNESCO World Heritage sites in the four countries that hold the most, split by type of site, as of December 2026. Column width shows each country's total. The split shows that China has far more natural sites than the others, while Italy leads on the total.
- **Topic changed on 23 December 2026.** The coffee topic used here before had one source for the split by species (USDA). Other publishers' country totals differed from it by up to 12%.
- **Suggested copy:**
  - Caption: "Italy leads on World Heritage sites, China on natural ones" (58 characters).
  - Subtitle: `Source: UNESCO, national heritage bodies`
  - X axis: "Country (width shows total sites)". Y axis: "Share of each country's sites (%)".
  - No prefix. Tooltips and the table use the suffix " sites", for example "China, natural: 15 sites".
- **Data:** sites inscribed on the World Heritage List, counted the way UNESCO counts them. Series use `data`, as `d.multi` does.

```json
{
  "categories": ["Italy", "China", "France", "Germany"],
  "series": [
    {"name": "Cultural", "data": [56, 42, 47, 52]},
    {"name": "Natural", "data": [6, 15, 7, 3]},
    {"name": "Mixed", "data": [0, 4, 2, 0]}
  ]
}
```

- **Sources** (all read 2026-12-23):
  - https://whc.unesco.org/en/list/stat#s2 (UNESCO World Heritage Centre, properties inscribed by State Party). Italy leads with 62 and China follows with 61. France has 56 and Germany 55, ahead of Spain with 50. The world total is 1,273 sites.
  - https://whc.unesco.org/en/statesparties/it, https://whc.unesco.org/en/statesparties/cn, https://whc.unesco.org/en/statesparties/fr and https://whc.unesco.org/en/statesparties/de (UNESCO country pages). Each gives the split by type used above.
  - https://www.unesco.it/it/iniziative-dellunesco/patrimonio-mondiale/ (Italian National Commission for UNESCO, modified 27 July 2026). Italy has 62 sites, and the page names its 6 natural ones. Its numbered list of 62 ends with the 2026 theatres.
  - https://www.esteri.it/en/sala_stampa/archivionotizie/comunicati/2026/07/patrimonio-mondiale-unesco-con-liscrizione-dei-teatri-condominiali-litalia-consolida-il-primato-mondiale-con-62-siti-iscritti-tajani-italia-super-potenza-culturale/ (Italian Foreign Ministry, 26 July 2026). Confirms 62.
  - https://www.chinanews.com.cn/cul/2026/07-25/10666398.shtml (China News Service, 25 July 2026, citing CCTV News). China has 61 sites: 42 cultural, 15 natural and 4 mixed.
  - https://www.news.cn/20260725/08df13ab8e6a4611a1e76cb134957c9c/c.html (Xinhua, 25 July 2026). Confirms the total of 61.
  - https://www.culture.gouv.fr/thematiques/monuments-sites/monuments-historiques-sites-patrimoniaux/les-biens-francais-inscrits-sur-la-liste-du-patrimoine-mondial-de-l-unesco (French Ministry of Culture). France has 56 sites in 2026: 47 cultural, 7 natural and 2 mixed. The page is stamped 2023 but lists both 2026 sites.
  - https://www.unesco.de/orte/welterbe/welterbestaetten-in-deutschland/ (German Commission for UNESCO). Lists 55 sites; its category filter gives 52 cultural and 3 natural.
  - https://whc.unesco.org/en/newproperties/ (UNESCO, sites inscribed at the 2026 session). Confirms the 2026 additions below.
- **Notes:**
  - **Every count matches.** UNESCO and the national source give the same numbers for all four countries.
  - **Shared sites count once for each country,** as UNESCO counts them. Italy and France each share 7 sites with neighbours, Germany 11 and China 1. Four sites are shared among these four countries, such as the Beech Forests and the Great Spa Towns. So the four columns add up to 234 entries but cover 227 distinct sites. Note: "Sites shared across borders count once for each country, as UNESCO counts them."
  - **Added in 2026,** at the session in Busan in July:
    - Italy: the system of Italian-style condominio theatres in Central Italy.
    - China: the Jingdezhen handicraft porcelain industry sites.
    - France: two cultural sites, the D-Day landing beaches in Normandy and the royal Capetian fortresses of Languedoc.
    - Germany: no new site. The Berlin Modernism housing estates gained a seventh estate.
  - Italy and Germany have no mixed sites, so their Mixed values are real zeros.
  - The Italian commission's text says "the remaining 54 sites" beside a list of 62 with 6 natural ones. That is an arithmetic slip; 56 is right. The Foreign Ministry's page on Italy and UNESCO (esteri.it/it/temi/cultura/cooperculturale/litalia-e-lunesco/) is out of date and still says 61, so don't cite it.
  - Counts change each July. Check again after the 2027 session.
  - Builder changes:
    - `marimekko` sets `yAxisName: "Revenue share"` and inherits `numberPrefix: "$"` and `xAxisName: "Quarter"`. Use the copy above and no prefix.
    - The table caption should read "World Heritage sites by type in the four leading countries, December 2026."
    - Like the radar, it needs its own data key instead of `d.multi`, without jitter.

### `calendar-heat-map`
- **Identity:** chart type `heatmap`, builder `calendar` (variant `calendar`).
- **Topic:** Births per day in the United States for 26 weeks, Monday 30 June to Sunday 28 December 2003. Weekends dip every week and holidays dip further. The rows make the weekly rhythm plain and the gaps stand out.
- **Suggested copy:** caption "US births per day, second half of 2003" (38 characters); subtitle `Source: CDC NCHS, via FiveThirtyEight`; x-axis "Week, from 30 June 2003"; legend ends "Fewer births" and "More births"; no prefix or suffix (tooltips read "12,072 births").
- **Data:** 182 CDC/NCHS counts, one per day, starting Monday 30 June 2003.

```json
{
  "start": "2003-06-30",
  "values": [
    12072, 13682, 13577, 13247, 9364, 8209, 7789, 12407, 13626, 13286, 13381, 12878, 8776, 7867,
    12068, 13434, 13224, 13444, 13013, 8787, 7954, 12241, 13522, 13312, 13355, 12825, 8862, 7740,
    12262, 13562, 13295, 13237, 13001, 8740, 7702, 12031, 13437, 13123, 13315, 13145, 9109, 7852,
    12053, 13698, 12955, 13152, 13011, 9189, 8018, 12243, 13561, 13196, 13339, 13222, 9071, 7858,
    12411, 13723, 13594, 13839, 13547, 9225, 7743, 8059, 12389, 14119, 13870, 13616, 9257, 8064,
    12504, 13615, 13908, 12932, 13621, 9444, 8415, 12846, 14145, 13686, 13781, 13325, 9522, 8383,
    12766, 14036, 13578, 13651, 13600, 9039, 8060, 12291, 13122, 13138, 13383, 13013, 8876, 7653,
    11912, 13241, 13237, 13047, 13058, 8620, 7713, 11272, 12995, 12690, 12499, 12404, 8432, 7454,
    11817, 13032, 12780, 12568, 12325, 8444, 7696, 11745, 13173, 12705, 12359, 10767, 8342, 7568,
    12200, 13060, 12761, 12564, 12291, 8575, 7341, 11890, 12917, 12463, 12206, 12219, 8163, 7375,
    11723, 12994, 12658, 12710, 12770, 8473, 7249, 12803, 13399, 11767, 7224, 9271, 7913, 7205,
    11973, 13122, 12884, 12372, 11901, 8132, 7241, 11496, 12699, 12470, 12242, 12237, 8150, 7337,
    12064, 13350, 13106, 13594, 13434, 8795, 7547, 12967, 12598, 9096, 6628, 10218, 8646, 7645
  ]
}
```

- **Sources:**
  - https://github.com/fivethirtyeight/data/tree/master/births (FiveThirtyEight data repository). Two files: `US_births_1994-2003_CDC_NCHS.csv` from the CDC's National Center for Health Statistics, and `US_births_2000-2014_SSA.csv` from the Social Security Administration. Read 2026-12-23.
  - https://www.cdc.gov/nchs/data/nvsr/nvsr54/nvsr54_02.pdf ("Births: Final Data for 2003", National Vital Statistics Reports 54(2), 2005). It gives 4,089,950 births in 2003 and a daily mean of 11,205. Tuesdays average 13,001 and Sundays 7,563. The CDC file reproduces all four numbers exactly. Read 2026-12-23.
- **Notes:**
  - Holidays that show, with CDC counts:
    - Independence Day, Friday 4 July: 9,364.
    - Labor Day, Monday 1 September: 8,059.
    - Halloween, Friday 31 October: 10,767.
    - Thanksgiving, Thursday 27 November: 7,224. The Friday after: 9,271.
    - Christmas Eve, Wednesday 24 December: 9,096.
    - Christmas Day, Thursday 25 December: 6,628, the lowest day.
    - Friday 26 December: 10,218.
  - The busiest day is Tuesday 16 September (14,145). Over the window, Tuesdays average 13,313 and Sundays 7,710.
  - The SSA count is independent and slightly higher. Over the 182 days it is 1.85% above the CDC (2,112,540 against 2,074,131). Day by day it runs 0.7% to 2.7% higher, and every weekend and holiday dip appears in both.
  - A window from Monday 6 January 2003 also works. It shows smaller dips, the deepest being Memorial Day (7,825) and 4 July (9,364).
  - Builder changes:
    - The x-axis name and `Date.UTC(2026, 0, 5)` in the code sample become "Week, from 30 June 2003" and `Date.UTC(2003, 5, 30)`.
    - Tooltips and the table say "orders" and need "births".
    - The legend labels need "Fewer births" and "More births".
    - The data must skip `j.shift` jitter.

### `correlation-matrix`
- **Identity:** chart type `heatmap`, builder `correlationMatrix` (variant `correlation`).
- **Topic:** Four body measurements of 342 adult penguins measured near Palmer Station, Antarctica, from 2007 to 2009. It suits a correlation matrix because every pair has a real link, some positive and some negative, so the whole −1 to +1 scale gets used. It also has a famous twist. Bill length and bill depth correlate negatively over all birds, yet positively within each species (Simpson's paradox).
- **Suggested copy:** caption `How Palmer penguin measurements move together` (45 characters); subtitle `Source: Palmer Station LTER via EDI; Horst, Hill and Gorman 2022`; row and column labels `Bill length (mm)`, `Bill depth (mm)`, `Flipper length (mm)`, `Body mass (g)`; values are Pearson r with two decimals, no prefix or suffix, legend from −1 to +1.
- **Data:**

```json
{
  "measures": ["Bill length (mm)", "Bill depth (mm)", "Flipper length (mm)", "Body mass (g)"],
  "rows": 342,
  "matrix": [
    [1.00, -0.24, 0.66, 0.60],
    [-0.24, 1.00, -0.58, -0.47],
    [0.66, -0.58, 1.00, 0.87],
    [0.60, -0.47, 0.87, 1.00]
  ]
}
```

- **Sources:**
  - Environmental Data Initiative packages from Palmer Station LTER (Gorman), the primary data. I downloaded the three CSVs through the DataONE replica of EDI's own objects. Read 2026-12-23.
    - Adélie `knb-lter-pal.219.5`: https://cn.dataone.org/cn/v2/resolve/https%3A%2F%2Fpasta.lternet.edu%2Fpackage%2Fdata%2Feml%2Fknb-lter-pal%2F219%2F5%2F002f3893385f710df69eeebe893144ff
    - Gentoo `knb-lter-pal.220.7`: https://cn.dataone.org/cn/v2/resolve/https%3A%2F%2Fpasta.lternet.edu%2Fpackage%2Fdata%2Feml%2Fknb-lter-pal%2F220%2F7%2Fe03b43c924f226486f2f0ab6709d2381
    - Chinstrap `knb-lter-pal.221.8`: https://cn.dataone.org/cn/v2/resolve/https%3A%2F%2Fpasta.lternet.edu%2Fpackage%2Fdata%2Feml%2Fknb-lter-pal%2F221%2F8%2Ffe853aa8f7a59aa84cdd3197619ef462
    - Together they hold 344 birds, of which 342 have all four measures. I computed every r in the matrix from these files.
  - palmerpenguins package by Horst, Hill and Gorman: https://raw.githubusercontent.com/allisonhorst/palmerpenguins/main/inst/extdata/penguins.csv and `penguins_raw.csv` in the same folder. All 1,376 values (344 birds × 4 measures) match the EDI files exactly, and the same r values come out. Read 2026-12-23.
  - Horst, Hill and Gorman (2022), "Palmer Archipelago Penguins Data in the palmerpenguins R Package", The R Journal 14(1): https://journal.r-project.org/articles/RJ-2022-020/ (PDF: https://journal.r-project.org/articles/RJ-2022-020/RJ-2022-020.pdf). Figure 1 prints the same overall and per-species r values, for example 0.871 for flipper length against body mass and −0.235 for bill length against depth. The text names the bill reversal as Simpson's paradox. Read 2026-12-23.
- **Notes:**
  - Rows used: 342 complete rows. Two birds have no measurements at all: Adélie N2A2 (2007) and Gentoo N38A2 (2009). Values are rounded to two decimals, as the builder does. For example −0.2351 becomes −0.24.
  - The twist, computed from the same data and matching the R Journal figure. Bill length against bill depth gives:
    - all 342 birds: −0.24
    - Adélie, 151 birds: +0.39
    - Gentoo, 123 birds: +0.64
    - Chinstrap, 68 birds: +0.65
  - Builder change: the builder computes r from raw columns, and its code sample prints those columns. To keep the builder as it is, feed it the four measurement columns from the EDI CSVs, dropping the two empty rows. It will then reproduce this matrix exactly. The tidier option is to accept a precomputed `matrix`, because 342 values per column make a long code sample.
  - The shuffle currently jitters the raw values by up to ±6%, which would fake the data. A better shuffle shows one species, where every pair turns positive. Gentoo, 123 birds, same measure order:

```json
{
  "measures": ["Bill length (mm)", "Bill depth (mm)", "Flipper length (mm)", "Body mass (g)"],
  "rows": 123,
  "matrix": [
    [1.00, 0.64, 0.66, 0.67],
    [0.64, 1.00, 0.71, 0.72],
    [0.66, 0.71, 1.00, 0.70],
    [0.67, 0.72, 0.70, 1.00]
  ]
}
```

  - The palmerpenguins paper cites older revisions of the Gentoo and Chinstrap packages (220.5 and 221.6). I used the newest replicated ones. The measurements are identical, as the value-by-value match shows.
  - Access note: the EDI portal now sits behind a human-verification page, and the PASTA API refuses anonymous data reads, so I did not use either. DataONE serves the same EDI objects by their PASTA identifiers, through the LTER member node.
  - EDI calls the bill "culmen". Use "bill" in the copy, as palmerpenguins does.

### `confusion-matrix`
- **Identity:** chart type `heatmap`, builder `confusion` (variant `confusion`).
- **Topic:** Each Groundhog Day forecast from Punxsutawney Phil, 2016 to 2025, against NOAA's verdict on U.S. temperatures in February and March. It suits a confusion matrix because both the forecast and the outcome are two-way, so correct calls sit on the diagonal. The most common mistake is plain to see: Phil called for more winter six times, and every one of those springs came early.
- **Suggested copy:** caption `Punxsutawney Phil's forecasts against the weather` (49 characters); subtitle `Source: NOAA NCEI; groundhog-day.com`; axes keep the builder's `Predicted` (x) and `Actual` (y), so labels read "Predicted early spring" and "Actual more winter"; values are counts of years, tooltip suffix ` years`.
- **Data:** (rows are actual, columns are predicted, in class order)

```json
{
  "classes": ["Early spring", "More winter"],
  "counts": [
    [3, 6],
    [1, 0]
  ]
}
```

- **Sources:**
  - NOAA NCEI, "What will Punxsutawney Phil's six-week weather prediction be?", last updated 30 January 2026: https://www.ncei.noaa.gov/news/what-will-punxsutawney-phils-six-week-weather-prediction-be. Its infographic (https://www.ncei.noaa.gov/sites/default/files/inline-images/Groundhog-Day-2026.png) gives each year's call and NOAA's verdict for 2016 to 2025. February and March departures appear as symbols. The headline is "right 30% of the time" over those 10 years. This is the current form of "Grading the Groundhogs". Read 2026-12-23.
  - groundhog-day.com, "Phil's Predictions": https://groundhog-day.com/groundhogs/punxsutawney-phil/predictions. It confirms every year's call in the table below independently of NOAA. It also lists 2026 as more winter. Read 2026-12-23.
  - Punxsutawney Groundhog Club, "History & Past Predictions", archived 20 September 2024: http://web.archive.org/web/20240920215117/https://www.groundhog.org/history-past-predictions. It confirms the 2016 to 2018 calls in the club's own words. Its list stops at 2018, and the live page is behind a bot check, so I did not use it. Read 2026-12-23.
  - NOAA NCEI Climate at a Glance, contiguous U.S. February average temperature: https://www.ncei.noaa.gov/access/monitoring/climate-at-a-glance/national/time-series/110/tavg/1/2/1895-2026/data.json (use `/1/3/` for March). I computed departures from the 1901–2000 mean. Every warm or cold symbol on the infographic matches, and so does the +1.0 °F NOAA gives for February 2025. Read 2026-12-23.
  - NOAA, "Grading the groundhogs" (updated 2 February 2026): https://www.noaa.gov/heritage/stories/grading-groundhogs. It confirms the method: forecasts against U.S. February and March temperatures. It gives Phil 35% over 2006 to 2025. Read 2026-12-23.
- **Notes:**
  - NOAA grades a call as right or wrong but does not label the season itself. I took the outcome from NOAA's verdict. A wrong "more winter" call means the season came early, and a wrong "early spring" call means winter dragged on. With that rule, the matrix gives 3 right out of 10, the same 30% NOAA prints.
  - Year by year (departures in °F from the 1901–2000 mean, computed from Climate at a Glance):

| Year | Phil's call | Feb | Mar | NOAA verdict | Outcome used |
| --- | --- | --- | --- | --- | --- |
| 2016 | Early spring | +5.6 | +6.0 | Right | Early spring |
| 2017 | More winter | +7.3 | +4.6 | Wrong | Early spring |
| 2018 | More winter | +1.7 | +1.2 | Wrong | Early spring |
| 2019 | Early spring | −2.0 | −1.2 | Wrong | More winter |
| 2020 | Early spring | +2.3 | +4.6 | Right | Early spring |
| 2021 | More winter | −3.2 | +4.0 | Wrong | Early spring |
| 2022 | More winter | −0.2 | +2.6 | Wrong | Early spring |
| 2023 | More winter | +2.5 | −1.0 | Wrong | Early spring |
| 2024 | Early spring | +7.0 | +3.4 | Right | Early spring |
| 2025 | More winter | +0.9 | +5.3 | Wrong | Early spring |

  - From 2021 to 2023, one month was cold and the other warm. NOAA still graded "more winter" as wrong each time, so I followed NOAA.
  - 2026 is not graded yet, since NOAA's page predates that Groundhog Day. Phil saw his shadow. Climate at a Glance puts February 2026 at +6.4 °F and March 2026 at +9.3 °F, so by NOAA's rule it would be another miss. Add it when NOAA publishes its next grading, in January 2027.
  - Don't merge older NOAA editions. The 2017 infographic covers 2007 to 2016 and gives 50%: https://www.ncei.noaa.gov/sites/default/files/groundhog-day-2017-infographic-final.pdf. It graded some years differently, though. It counts 2008 as right for "more winter" with both months slightly warm. If a second view is wanted, show that window on its own, flagged as an older edition: `{"classes": ["Early spring", "More winter"], "counts": [[3, 4], [1, 2]]}`.
  - Shuffle: real data has only two classes, so the 4×4 shuffle cannot be filled honestly. Drop the 4×4 shuffle, or make the shuffle switch between the two NOAA windows above.
  - Builder change: the tooltip says "pictures", and so does the table caption ("pictures by actual and predicted class"). Change both to "years".

### `vertical-sankey`
- **Identity:** chart type `sankey`, builder `verticalSankey` (variant `vsankey`).
- **Topic:** What happens to sunlight arriving at the top of Earth's atmosphere, as a global yearly average. About 30% bounces back to space and the rest warms the air and the ground. A top-to-bottom Sankey matches how sunlight comes down through the sky, and each split is real and adds up.
- **Suggested copy:** caption `Where the sunlight reaching Earth goes` (38 characters); subtitle `Source: NASA CERES`; flows in watts per square metre, global average; value suffix ` W/m²`; table column `W/m²` instead of `People`.
- **Data:**

```json
{
  "nodes": ["Incoming sunlight", "Reflected", "Absorbed", "Off clouds and air", "Off the surface", "In the atmosphere", "At the surface"],
  "links": [
    { "from": "Incoming sunlight", "to": "Reflected", "value": 99.9 },
    { "from": "Incoming sunlight", "to": "Absorbed", "value": 240.4 },
    { "from": "Reflected", "to": "Off clouds and air", "value": 77.0 },
    { "from": "Reflected", "to": "Off the surface", "value": 22.9 },
    { "from": "Absorbed", "to": "In the atmosphere", "value": 77.1 },
    { "from": "Absorbed", "to": "At the surface", "value": 163.3 }
  ]
}
```

- **Sources:**
  - NASA Langley, "earth's energy budget" poster (NP-2010-05-265-LaRC), based on ten years of CERES data (Loeb et al. 2009; Trenberth et al. 2009): https://ceres.larc.nasa.gov/images/Earth-Energy-Budget-Poster.jpg, linked from https://ceres.larc.nasa.gov/news/education-overview/. It prints every value used here, with incoming sunlight at 340.4. Read 2026-12-23.
  - Trenberth, Fasullo and Kiehl (2009), "Earth's Global Energy Budget", BAMS 90(3), Table 2 for March 2000 to May 2004: https://www.cgd.ucar.edu/cas/Trenberth/trenberth.papers/TFK_bams09.pdf. Each of its flows is within 2.1 W/m² of NASA's (see the comparison below). Read 2026-12-23.
  - IPCC AR6 WG1, Chapter 7, Figure 7.2 (adapted from Wild et al. 2015, 2019): https://www.ipcc.ch/report/ar6/wg1/downloads/report/IPCC_AR6_WGI_Chapter07.pdf. Each printed flow is within 3.3 W/m² of NASA's, and NASA's absorbed and incoming flows sit inside the IPCC uncertainty ranges. Read 2026-12-23.
  - NASA Earth Observatory, "Climate and Earth's Energy Budget" (Lindsey 2009, updated 18 September 2025): https://science.nasa.gov/earth/earth-observatory/climate-and-earths-energy-budget/. It confirms about 340 W/m² arriving and gives the same split in whole percent: 29% reflected, 23% into the atmosphere and 48% into the surface. Read 2026-12-23.
  - NASA Langley poster paper (Chambers et al.), NTRS 20150001243: https://ntrs.nasa.gov/api/citations/20150001243/downloads/20150001243.pdf. Its percent version of the same diagram matches the W/m² values to within 0.2 W/m². It comes from the same NASA team, so it is a consistency check rather than an independent source. Read 2026-12-23.
- **Notes:**
  - Both splits add up exactly: 77.0 + 22.9 = 99.9 and 77.1 + 163.3 = 240.4. The top node sums to 340.3, while NASA prints 340.4, because each value was rounded on its own. Say "about 340 W/m²" in the copy rather than adding a fake 0.1.
  - How the three sets compare (W/m²):

| Flow | NASA CERES (used) | Trenberth et al. 2009 | IPCC AR6 (5–95% range) |
| --- | --- | --- | --- |
| Incoming | 340.4 | 341.3 | 340 (340 to 341) |
| Reflected | 99.9 | 101.9 | 100 (97 to 100) |
| Off clouds and air | 77.0 | 78.8 (79 in Fig. 1) | 75 (derived: 100 − 25) |
| Off the surface | 22.9 | 23.1 | 25 (23 to 26) |
| Absorbed | 240.4 | 239.4 | 240 (derived: 80 + 160) |
| In the atmosphere | 77.1 | 78.2 | 80 (75 to 89) |
| At the surface | 163.3 | 161.2 | 160 (155 to 165) |

  - NASA's 22.9 for surface reflection sits just below the AR6 range, and Trenberth's 23.1 sits just inside it. The difference is small and within the spread of published estimates.
  - The incoming value fell after 2009 because measured solar output was revised down. 340 is the modern figure, and Trenberth's 341.3 is the older one.
  - If round numbers are preferred, the AR6 set adds up exactly. Its 75 is derived, since AR6 prints 100 reflected at the top of the atmosphere and 25 at the surface. Same nodes:

```json
{
  "nodes": ["Incoming sunlight", "Reflected", "Absorbed", "Off clouds and air", "Off the surface", "In the atmosphere", "At the surface"],
  "links": [
    { "from": "Incoming sunlight", "to": "Reflected", "value": 100 },
    { "from": "Incoming sunlight", "to": "Absorbed", "value": 240 },
    { "from": "Reflected", "to": "Off clouds and air", "value": 75 },
    { "from": "Reflected", "to": "Off the surface", "value": 25 },
    { "from": "Absorbed", "to": "In the atmosphere", "value": 80 },
    { "from": "Absorbed", "to": "At the surface", "value": 160 }
  ]
}
```

  - Splitting reflection between clouds and air and the surface is the usual simplification. Some light reflected by the ground is absorbed on its way back up.
  - Builder change: the table caption is hard-coded as "Visitors flowing to signups, then to paid and free plans." and the column as "People". Make both data-driven, for example `Sunlight split into reflected and absorbed light.` with a `W/m²` column. `num()` keeps the decimals, so 99.9 prints as 99.9.

### `org-chart`
- **Identity:** chart type `dragnode`, builder `orgChart` (variant `orgchart`).
- **Topic:** How cats and dogs are related within the order Carnivora. The order splits into cat-like and dog-like branches. Hyenas look like dogs but sit on the cat-like side, while bears sit with the dogs. A reporting tree maps directly onto a family tree: "reports to" becomes "belongs to".
- **Suggested copy:** caption `Where cats and dogs sit on the carnivore family tree` (52 characters); subtitle `Source: ITIS; NCBI Taxonomy; Mammal Diversity Database`; no axes (they are hidden); no number format.
- **Data:**

```json
[
  { "id": "carnivora", "label": "Carnivora", "x": 50, "y": 84 },
  { "id": "feliformia", "label": "Cat-like (Feliformia)", "x": 25, "y": 50, "parent": "carnivora" },
  { "id": "caniformia", "label": "Dog-like (Caniformia)", "x": 75, "y": 50, "parent": "carnivora" },
  { "id": "felidae", "label": "Cats (Felidae)", "x": 12, "y": 16, "parent": "feliformia" },
  { "id": "hyaenidae", "label": "Hyenas (Hyaenidae)", "x": 37, "y": 16, "parent": "feliformia" },
  { "id": "canidae", "label": "Dogs (Canidae)", "x": 63, "y": 16, "parent": "caniformia" },
  { "id": "ursidae", "label": "Bears (Ursidae)", "x": 88, "y": 16, "parent": "caniformia" }
]
```

- **Sources:**
  - ITIS web service, the parent of each taxon. Example: https://www.itis.gov/ITISWebService/jsonservice/getHierarchyUpFromTSN?tsn=621756 returns Hyaenidae → Feliformia. Read 2026-12-23.
    - Felidae (TSN 180580) → Feliformia
    - Canidae (180594) → Caniformia
    - Ursidae (180540) → Caniformia
    - Feliformia (552304) and Caniformia (552303) → Carnivora (180539)
  - NCBI Taxonomy via E-utilities: https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=taxonomy&id=9681,9676,9608,9632,379583,379584. The lineages put cats and hyenas under Feliformia, and dogs and bears under Caniformia. Both suborders sit under Carnivora. Read 2026-12-23.
  - Mammal Diversity Database v2.5 (updated 28 July 2026): https://raw.githubusercontent.com/mammaldiversity/mammaldiversity.github.io/master/assets/data/mdd.csv. Its suborder column puts the same four families on the same sides. Read 2026-12-23.
- **Notes:**
  - Species counts are left out because the sources disagree. Only bears agree:

| Family | MDD v2.5 (2026) | MSW3 (2005), which ITIS largely follows |
| --- | --- | --- |
| Cats | 46 | 40 |
| Dogs | 40 (one extinct) | 35 |
| Bears | 8 | 8 |
| Hyenas | 5 | 4 |

  - Walking the ITIS tree confirmed bears 8 and hyenas 4. The ITIS walks for cats and dogs did not complete, because some calls timed out. Hyenas differ because MDD splits the aardwolf into two species.
  - Builder change: `tier()` hard-codes the root id `"ceo"`, so with these ids every box gets the bottom-tier colour. Work the tier out by walking up the `parent` links. Also rename the table caption ("Reporting lines…") and its headings "Role" and "Reports to". For example: `Each group and the group it belongs to.` with `Group` and `Part of`.
  - Layout: the bottom row has four boxes 25 to 26 units apart. With 150 px boxes, that needs a plot about 650 px wide or more. On narrower layouts, cut the box width to about 130 px or drop the Latin names from the bottom row.
  - The builder swaps between two layouts by seed. Here is a confirmed second tree with the same positions. ITIS and NCBI both confirm these four parents, and so does MDD. It carries a second twist: seals are dog-like carnivores.

```json
[
  { "id": "carnivora", "label": "Carnivora", "x": 50, "y": 84 },
  { "id": "feliformia", "label": "Cat-like (Feliformia)", "x": 25, "y": 50, "parent": "carnivora" },
  { "id": "caniformia", "label": "Dog-like (Caniformia)", "x": 75, "y": 50, "parent": "carnivora" },
  { "id": "herpestidae", "label": "Mongooses (Herpestidae)", "x": 12, "y": 16, "parent": "feliformia" },
  { "id": "viverridae", "label": "Civets (Viverridae)", "x": 37, "y": 16, "parent": "feliformia" },
  { "id": "mustelidae", "label": "Weasels (Mustelidae)", "x": 63, "y": 16, "parent": "caniformia" },
  { "id": "phocidae", "label": "Seals (Phocidae)", "x": 88, "y": 16, "parent": "caniformia" }
]
```

### `risk-matrix`
- **Identity:** chart type `heatmap`, builder `riskMatrix` (variant `risk`).
- **Topic:** The planetary protection category COSPAR assigns to a mission, by target body and mission type. It is a real 3×3 categorical grid. The rules get stricter the more a target might matter for life, and the closer a mission gets to the surface. Each cell is a named category shown in words, which is exactly what this chart draws.
- **Suggested copy:** caption `Planetary protection rules by target and mission` (48 characters); subtitle `Source: COSPAR Policy 2026; NASA OSMA`; y axis `Target`, x axis `Mission type`; cells print the category, such as `III` or `V restricted`; legend levels `None`, `Light`, `Medium`, `Strict`; no numbers.
- **Data:**

```json
{
  "rows": ["Mars", "Venus and the Moon", "Heated asteroids"],
  "columns": ["Flyby or orbiter", "Lander or probe", "Sample return"],
  "levels": ["None", "Light", "Medium", "Strict"],
  "cells": [
    { "row": "Mars", "column": "Flyby or orbiter", "category": "III", "level": "Medium", "rule": "Built in a cleanroom, on a path that avoids hitting Mars.", "example": "Mars Reconnaissance Orbiter" },
    { "row": "Mars", "column": "Lander or probe", "category": "IV", "level": "Strict", "rule": "Spores on the lander are counted and capped. Subtypes run from IVa to IVc.", "example": "Curiosity rover (IVa)" },
    { "row": "Mars", "column": "Sample return", "category": "V restricted", "level": "Strict", "rule": "Samples stay sealed, and the capsule must not crash on return.", "example": "None has flown yet. Perseverance's samples fall under it." },
    { "row": "Venus and the Moon", "column": "Flyby or orbiter", "category": "II", "level": "Light", "rule": "Documents only, such as a short plan and any impact report." },
    { "row": "Venus and the Moon", "column": "Lander or probe", "category": "II", "level": "Light", "rule": "Documents only. Moon landers are IIa, or IIb near the poles." },
    { "row": "Venus and the Moon", "column": "Sample return", "category": "V unrestricted", "level": "Light", "rule": "Rules cover the outbound trip only." },
    { "row": "Heated asteroids", "column": "Flyby or orbiter", "category": "I", "level": "None", "rule": "No planetary protection rules." },
    { "row": "Heated asteroids", "column": "Lander or probe", "category": "I", "level": "None", "rule": "No planetary protection rules." },
    { "row": "Heated asteroids", "column": "Sample return", "category": "V unrestricted", "level": "None", "rule": "Rules cover the outbound trip only.", "example": "Hayabusa, from asteroid Itokawa" }
  ]
}
```

- **Sources:**
  - COSPAR Policy on Planetary Protection, 2026 version, approved 7 November 2025 and published in Space Research Today 224 (January 2026): https://cosparhq.cnes.fr/assets/uploads/2026/01/SRT_224_Editorial_PPP-Nov-2025.pdf. Every cell matches its Tables 1 and 2. Its category definitions say V unrestricted carries outbound rules only. They also say V restricted forbids a destructive impact on return and requires containment. Read 2026-12-23.
  - NASA Office of Safety and Mission Assurance, Planetary Protection: https://sma.nasa.gov/sma-disciplines/planetary-protection. Its category table agrees with every cell. Its mission list gives the categories of all four examples used here. The page cites NPR 8715.24 and NASA-STD-8719.27. Read 2026-12-23.
  - JPL Planetary Protection, missions: https://planetaryprotection.jpl.nasa.gov/missions. It independently gives the same categories for the three Mars examples, with Mars 2020 shown as "V restricted (outbound IVb)". Read 2026-12-23.
  - Nakamura et al. (2011), Science 333:1113, PubMed 21868667: https://pubmed.ncbi.nlm.nih.gov/21868667/. Hayabusa's Itokawa grains match thermally metamorphosed LL chondrites, so Itokawa belongs in the "heated asteroids" row. Read 2026-12-23.
- **Notes:**
  - Counts are dropped. A count of missions per cell is not well defined. The tooltip shows the rule instead, plus an example where two sources agree. The three Mars examples are each confirmed by NASA OSMA and JPL. The Hayabusa example rests on NASA OSMA, the COSPAR table and the Itokawa paper together. Other examples, such as Magellan at Venus, are left out because only one source gives their category.
  - Why the grid leaves out icy moons and comets: the 2026 policy moved Europa and Enceladus into a new "Icy Worlds" class. Those default to III or IV but can be argued down to II, and their sample returns are unrestricted or restricted case by case. Comet sample returns are now case by case too. NASA's page still shows the older, fixed values, so the current answer for those cells is not settled.
  - "Heated asteroids" is plain English for COSPAR's "undifferentiated, metamorphosed asteroids". These were heated but never melted into layers. Put COSPAR's wording in the row tooltip. Io is also Category I, but COSPAR gives it no sample-return entry, so the row uses asteroids only.
  - V unrestricted takes the colour of its outbound category, since COSPAR says only the outbound rules apply. That is why the asteroid return cell is `None` and the Venus and Moon one is `Light`.
  - Builder change: the grid is hard-coded in `riskLevel()` and the two constants above it. Read rows, columns and cells from the data. Map the four levels to colours, from grey for None to red for Strict. Set `displayValue` to `category` and build `toolText` from `rule` and `example`. Replace the axis names and the table caption ("Risk level and the number of risks logged…"), for example with `Planetary protection category for each target and mission type.`

## Gauges and KPI

### `angular-gauge`
- **Identity:** chart type `angulargauge`, builder `angular` in `gauges.ts`.
- **Topic:** Parker Solar Probe's top speed at its record close pass of the Sun on 24 December 2024. A speedometer dial is the natural way to show a speed record.
- **Suggested copy:** caption `Fastest object ever built: 192.2 km/s` (37 characters); subtitle `Source: NASA, Guinness World Records`; scale name `Speed relative to the Sun (km/s)`; number suffix ` km/s`.
- **Data:**
```json
{
  "lowerLimit": 0,
  "upperLimit": 200,
  "bands": [
    { "min": 0, "max": 68.6, "label": "Up to the Helios 2 record (1976)" },
    { "min": 68.6, "max": 192.2, "label": "Parker's rising records (2018 to 2024)" },
    { "min": 192.2, "max": 200, "label": "Faster than any spacecraft so far" }
  ],
  "value": 192.2
}
```
- **Sources:**
  - https://www.jhuapl.edu/news/news-releases/241227-parker-closest-approach confirms 692,000 km/h (430,000 mph) and 3.8 million miles from the surface on 24 Dec 2024. Read 2026-12-23.
  - https://www.guinnessworldrecords.com/world-records/sun-closest-approach-by-spacecraft confirms 192.22 km/s (692,000 km/h) relative to the Sun at 11:53:48 UTC on 24 Dec 2024. Read 2026-12-23.
  - https://science.nasa.gov/missions/parker-solar-probe/nasas-parker-solar-probe-makes-history-with-closest-pass-to-sun/ confirms 430,000 mph at the closest pass. Read 2026-12-23.
  - https://www.guinnessworldrecords.com/news/2018/10/nasa-probe-breaks-speed-records-as-it-tops-150-000-mph-on-way-to-the-sun-546192/ confirms the Helios 2 record of 68.6 km/s (246,960 km/h), set in 1976. Read 2026-12-23.
  - https://science.nasa.gov/blogs/parker-solar-probe/2018/10/29/parker-solar-probe-becomes-fastest-ever-spacecraft confirms Parker passed 153,454 mph (68.6 km/s) on 29 Oct 2018, breaking the Helios 2 record of April 1976. Read 2026-12-23.
- **Notes:** Some reports give 191.7 km/s, which is slightly low. 692,000 km/h is 192.2 km/s, and Guinness gives 192.22 km/s, so 192.2 is used. NASA said later passes in 2025 match this distance and speed, so the record stands, tied rather than beaten. Wikipedia gives Helios 2 as 70.2 km/s. NASA's own 153,454 mph and Guinness's 68.6 km/s agree, so 68.6 is used. The top band edge equals the value, which reads as "the record line".

### `linear-gauge`
- **Identity:** chart type `hlineargauge`, builder `linear` in `gauges.ts`.
- **Topic:** A five-month-old bar-tailed godwit, tag 234684, flew 13,560 km from Alaska to Tasmania without stopping, in October 2022. A horizontal bar reads like a distance travelled along a route.
- **Suggested copy:** caption `A young godwit flew 13,560 km without stopping` (46 characters); subtitle `Source: Guinness World Records, BirdLife Australia`; scale name `Non-stop flight distance (km)`; number suffix ` km`.
- **Data:**
```json
{
  "lowerLimit": 0,
  "upperLimit": 15000,
  "bands": [
    { "min": 0, "max": 11500, "label": "Up to the 2007 record (E7)" },
    { "min": 11500, "max": 13560, "label": "Beyond the 2007 record" },
    { "min": 13560, "max": 15000, "label": "Longer than any tracked flight" }
  ],
  "value": 13560
}
```
- **Sources:**
  - https://www.guinnessworldrecords.com/world-records/86385-longest-non-stop-migration-by-a-bird confirms 13,560 km by tag 234684. The bird left Alaska on 13 Oct 2022 and landed at Ansons Bay in Tasmania 11 days and 1 hour later. Read 2026-12-23.
  - https://birdlife.org.au/media/move-over-e7/ confirms 13,560 km from Alaska to Ansons Bay in 11 days, and E7's 2007 flight of over 11,500 km. Read 2026-12-23.
  - https://www.guinnessworldrecords.com/news/2023/1/the-record-breaking-bird-that-flew-from-alaska-to-australia-731576 confirms 13,560 km and the 2007 flight of 11,500 km. Read 2026-12-23.
  - https://www.nationalgeographic.com/animals/article/alaska-bird-longest-mirgation confirms the 2007 Alaska to New Zealand non-stop flight of 11,500 km. Read 2026-12-23.
- **Notes:** Guinness's 2023 article gives "932 miles" next to 11,500 km for 2007, which is a typo; the kilometre figure is the one used. The peer-reviewed figure for E7 is 11,680 km (Gill et al., 2009), but that page could not be opened, so the band uses 11,500 km. Flights between 2007 and 2022 (bird 4BBRW, 2020 and 2021) have conflicting distances in the sources, so they are not used as band edges.
- **11,680 km confirmed, 28 December 2026:** The abstract of Gill et al. (2009) opens at https://pubmed.ncbi.nlm.nih.gov/18974033/ and gives 11,680 km as the longest flight tracked. The Pūkorokoro Miranda Shorebird Centre gives 11,680 km for E7: https://shorebirds.org.nz/news-2/e7-a-godwit-on-a-mission. The example in `gauges/linear.md` and the `linear-gauge` demo use 11,680, as the record of 2007. It isn't called the previous record, because bird 4BBRW flew further in 2020 and 2021.

### `thermometer`
- **Identity:** chart type `thermometer`, builder `thermometer` in `gauges.ts`.
- **Topic:** The archaeon Methanopyrus kandleri strain 116 grows at up to 122 °C under deep-sea pressure. That is the highest temperature at which life is known to multiply. A thermometer is the obvious fit.
- **Suggested copy:** caption `Life still grows at 122 °C` (26 characters); subtitle `Source: JAMSTEC, BioNumbers (Harvard)`; scale name `Temperature (°C)`; number suffix ` °C`.
- **Data:**
```json
{
  "lowerLimit": 0,
  "upperLimit": 130,
  "value": 122
}
```
- **Sources:**
  - https://www.jamstec.go.jp/e/about/press_release/20080729/index.html confirms growth at up to 122 °C under high pressure, and the earlier reproducible limit of 113 °C. Read 2026-12-23.
  - https://bionumbers.hms.harvard.edu/bionumber.aspx?id=109974 confirms 122 °C as the upper temperature limit for known microbial life, citing Takai et al. 2008, PNAS 105: 10949–10954. Read 2026-12-23.
  - https://www.scientificamerican.com/article/extremophile-fire-amoeba-pushes-the-boundaries-of-complex-life/ confirms Methanopyrus kandleri as the heat record holder, growing at 122 °C (article dated 5 Dec 2025). Read 2026-12-23.
- **Notes:** The 122 °C needs high pressure (20 MPa). At normal lab pressure the limit was 116 °C. The PubMed page would not load, so the paper itself is cited through BioNumbers and JAMSTEC. The thermometer has no bands. If one is wanted, 100 °C (water boils at sea level) is a neutral marker.

### `bullet-graph`
- **Identity:** chart type `hbullet`, builder `bullet` in `gauges.ts`.
- **Topic:** Protected areas and other conserved areas now cover 18.7% of the world's land. The target is 30% by 2030. A bullet graph is built for "actual against target", with the old 2020 goal as a band edge.
- **Suggested copy:** caption `Land protected worldwide: 18.7% of 30% goal` (43 characters); subtitle `Source: Protected Planet, CBD`; scale name `Share of land and inland water protected (%)`; number suffix `%`.
- **Data:**
```json
{
  "lowerLimit": 0,
  "upperLimit": 40,
  "bands": [
    { "min": 0, "max": 17, "label": "Below the 2020 Aichi target" },
    { "min": 17, "max": 30, "label": "Aichi target met, short of 30 by 30" },
    { "min": 30, "max": 40, "label": "30 by 30 goal reached" }
  ],
  "value": 18.7,
  "target": 30
}
```
- **Sources:**
  - https://www.protectedplanet.net/en confirms 18.68% of land and inland waters in protected areas and OECMs, statistics updated Dec 2026 (17.51% for protected areas alone). Read 2026-12-23.
  - https://aa.com.tr/en/features/explainer-can-the-world-still-protect-30-of-the-planet-by-2030/4093692 (Anadolu Agency, 19 Oct 2026) confirms 18.7% of land, citing the Protected Planet database. Read 2026-12-23.
  - https://www.cbd.int/aichi-targets/target/11 confirms Aichi Target 11: at least 17% of land and 10% of coastal and marine areas by 2020. Read 2026-12-23.
  - https://www.cbd.int/gbf/targets/3 confirms Kunming-Montreal Target 3: at least 30% of land and of sea by 2030. Read 2026-12-23.
- **Notes:** Use the figure that includes OECMs, because both targets count them. All current coverage figures come from one database, the official CBD source, so the second source is independent reporting rather than an independent count. The builder hard-codes `target: "90"` and an "SLA attainment" tooltip. Both need to change.

### `vertical-bullet`
- **Identity:** chart type `vbullet`, builder `bullet` in `gauges.ts`.
- **Topic:** The ocean reached 10% protected in 2026. That meets the old 2020 goal six years late, with 30% by 2030 still ahead. It is the ocean partner of the land demo.
- **Suggested copy:** caption `Ocean protected worldwide: 10% of 30% goal` (42 characters); subtitle `Source: Protected Planet, IUCN`; scale name `Share of ocean protected (%)`; number suffix `%`.
- **Data:**
```json
{
  "lowerLimit": 0,
  "upperLimit": 40,
  "bands": [
    { "min": 0, "max": 10, "label": "Below the 2020 Aichi target" },
    { "min": 10, "max": 30, "label": "Aichi target met, short of 30 by 30" },
    { "min": 30, "max": 40, "label": "30 by 30 goal reached" }
  ],
  "value": 10.0,
  "target": 30
}
```
- **Sources:**
  - https://www.protectedplanet.net/en confirms 10.01% of the ocean in protected areas and OECMs, updated Dec 2026 (9.73% for protected areas alone). Read 2026-12-23.
  - https://iucn.org/story/202604/world-reaches-milestone-nature-10-ocean-now-officially-protected (2 Apr 2026) confirms 10.01% of the ocean designated. It also confirms the old goal of 10% by 2020. Read 2026-12-23.
  - https://www.cbd.int/aichi-targets/target/11 confirms the 10% marine Aichi target. Read 2026-12-23.
  - https://www.cbd.int/gbf/targets/3 confirms the 30% target. Read 2026-12-23.
- **Notes:** The often-quoted 8.4% is from the Protected Planet Report 2024 and is now out of date. The value sits exactly on the 10% band edge, which is the story. IUCN co-manages the database, so the same caveat as the land demo applies.

### `horizontal-led`
- **Identity:** chart type `hled`, builder `led` in `gauges.ts`.
- **Topic:** On 10 and 11 May 2024 the planetary Kp index hit 9, the top of its scale. It was the first time since October 2003, and auroras were seen far south of their usual range. LED segments match a stepped index.
- **Suggested copy:** caption `May 2024 storm hit Kp 9, the top of the scale` (45 characters); subtitle `Source: GFZ Potsdam, NOAA SWPC`; scale name `Planetary Kp index (0 to 9)`; no prefix or suffix.
- **Data:**
```json
{
  "lowerLimit": 0,
  "upperLimit": 9,
  "bands": [
    { "min": 0, "max": 5, "label": "Quiet to unsettled, no storm" },
    { "min": 5, "max": 8, "label": "Minor to strong storm (G1 to G3)" },
    { "min": 8, "max": 9, "label": "Severe to extreme storm (G4 and G5)" }
  ],
  "value": 9
}
```
- **Sources:**
  - https://kp.gfz.de/app/json/?start=2024-05-10T00:00:00Z&end=2024-05-11T23:59:59Z&index=Kp (GFZ Potsdam, official Kp, definitive values) confirms Kp 9.0 at 00–03 UT and 09–12 UT on 11 May 2024. The same API shows the previous Kp 9 was on 30 Oct 2003. Read 2026-12-23.
  - https://www.spaceweather.gov/news/g5-conditions-observed (NOAA SWPC) confirms G5 conditions first observed at 6:54 p.m. EDT on 10 May 2024 (22:54 UTC). Read 2026-12-23.
  - https://www.spaceweather.gov/noaa-scales-explanation confirms the band edges. G1 starts at Kp 5, and each level adds one, up to G5 at Kp 9. G4 also covers 9-. Read 2026-12-23.
  - https://sidc.be/article/extremely-severe-geomagnetic-storm (Royal Observatory of Belgium) confirms Kp 9 during 10 and 11 May. Read 2026-12-23.
- **Notes:** SIDC's early estimate also put Kp 9 in the 21–24 UT slot on 10 May. GFZ's definitive value for that slot is 8.67 (9-). The peak at Kp 9 therefore falls on 11 May UTC, which is the evening of 10 May in the Americas. The caption says "May 2024" to stay right either way.

### `vertical-led`
- **Identity:** chart type `vled`, builder `led` in `gauges.ts`.
- **Topic:** Burntcoat Head on the Bay of Fundy has the world's largest tidal range, about 16 m. A vertical LED stack reads like water rising up a tide gauge.
- **Suggested copy:** caption `World's highest tides: 16.3 m at Burntcoat Head` (47 characters); subtitle `Source: Fisheries and Oceans Canada, Guinness`; scale name `Tidal range (m)`; number suffix ` m`.
- **Data:**
```json
{
  "lowerLimit": 0,
  "upperLimit": 18,
  "bands": [
    { "min": 0, "max": 14.5, "label": "Up to the mean spring range" },
    { "min": 14.5, "max": 16.3, "label": "Up to the largest range recorded" },
    { "min": 16.3, "max": 18, "label": "Above any recorded range" }
  ],
  "value": 16.3
}
```
- **Sources:**
  - https://tides.gc.ca/en/about-tides-and-currents (Fisheries and Oceans Canada, Canadian Hydrographic Service) confirms the world's largest tidal range is 16 m, on Canada's east coast, with the Bay of Fundy's Minas Basin named. Read 2026-12-23.
  - https://www.burntcoatheadpark.ca/about-us/ confirms an average high tide of 47.5 ft (14.5 m) and an extreme range of 53.6 ft (16.3 m). Read 2026-12-23.
  - https://www.guinnessworldrecords.com/world-records/73813-highest-tide-average confirms Burntcoat Head has the greatest mean spring range, 14.5 m. Read 2026-12-23.
- **Notes:** The CHS gives a rounded 16 m and does not name Burntcoat Head. The park gives 16.3 m for the same extreme range. 16.3 is used because it is the site-specific figure and agrees with 16 after rounding. The Burntcoat Head tide gauge is no longer in use, so these are long-standing record values. The park page is an interested party; CHS and Guinness are the independent checks.

### `radial-bar`
- **Identity:** chart type `radialbar`, builder `radialBar` in `gauges.ts`.
- **Topic:** Share of the day in daylight on the June solstice of 2026 in four cities, from the Arctic to the equator. Tromsø has the midnight sun. Each ring is a percentage of 24 hours, so the shared maximum of 100 has a real meaning.
- **Suggested copy:** caption `Daylight on the longest day, 21 June 2026` (41 characters); subtitle `Source: US Naval Observatory, timeanddate.com`; value name `Share of 24 hours with the Sun up (%)`; number suffix `%`.
- **Data:**
```json
{
  "data": [
    { "label": "Tromsø, Norway", "value": 100 },
    { "label": "Reykjavík, Iceland", "value": 88.1 },
    { "label": "London, UK", "value": 69.3 },
    { "label": "Singapore", "value": 50.8 }
  ]
}
```
- **Sources:**
  - https://aa.usno.navy.mil/api/rstt/oneday?date=2026-06-21&coords=51.5074,-0.1278&tz=1 (US Naval Observatory; the same call was run with each city's coordinates) confirms these rise and set times. Read 2026-12-23.
    - Tromsø: the Sun stays above the horizon all day.
    - Reykjavík: rise 02:55, set 00:04.
    - London: 04:43 to 21:22.
    - Singapore: 07:00 to 19:12.
  - https://www.timeanddate.com/sun/uk/london?month=6&year=2026 confirms London day length 16:38:22. Read 2026-12-23.
  - https://www.timeanddate.com/sun/iceland/reykjavik?month=6&year=2026 confirms Reykjavík day length 21:08:28. Read 2026-12-23.
  - https://www.timeanddate.com/sun/singapore/singapore?month=6&year=2026 confirms Singapore day length 12:11:46. Read 2026-12-23.
  - https://www.timeanddate.com/sun/norway/tromso?month=6&year=2026 confirms the Sun is "up, doesn't set" on every day of June 2026. Read 2026-12-23.
- **Notes:** Percentages are day length divided by 24 hours, from timeanddate's day lengths. USNO's rise and set times agree to within a minute. Why not the Great Lakes, the first idea for this demo: NOAA GLERL's annual maximum table (https://www.glerl.noaa.gov/data/ice/glicd/AMIC.txt) has winter 2026 maxima for each lake, shown in the block below. No second publisher gives per-lake values. The NOAA–Environment Canada quarterly climate report (https://www.drought.gov/sites/default/files/2026-03/Great%20Lakes%20Winter%202026.pdf) confirms only the all-lakes peak of 58.3%, and the Canadian Ice Service summary could not be found. If a single official dataset is acceptable, the five values below drop straight in. NOAA's 2026 files label Lake Ontario as "America"; keep the name Lake Ontario in the demo. The solstice topic overlaps in theme with the Stonehenge compass, which could be framed as a pair. Fallback data, from NOAA GLERL only (maximum ice cover in %, winter 2025–26):
```json
{
  "data": [
    { "label": "Superior", "value": 62.5 },
    { "label": "Michigan", "value": 36.7 },
    { "label": "Huron", "value": 78.5 },
    { "label": "Erie", "value": 96.0 },
    { "label": "Ontario", "value": 41.9 }
  ]
}
```

### `sparkline`
- **Identity:** chart type `sparkline`, builder `sparkline` in `gauges.ts`.
- **Topic:** The Iberian lynx census for Spain and Portugal, 2020 to 2025. The count more than doubled in five years. A sparkline shows the climb at a glance.
- **Changed on 23 December 2026:** the series now starts in 2020. Each earlier year had only one source, and 2019 was derived.
- **Suggested copy:** caption `Iberian lynx: from 1,111 to 2,663 in five years` (47 characters); subtitle `Source: MITECO, Ecoticias`; value name `Lynx counted in the wild (adults, young and cubs)`; no prefix or suffix (remove the builder's `$` and `K`).
- **Data:**
```json
{
  "labels": ["2020", "2021", "2022", "2023", "2024", "2025"],
  "values": [1111, 1365, 1668, 2021, 2401, 2663]
}
```
- **Sources** (all read 2026-12-23):
  - https://www.miteco.gob.es/es/prensa/ultimas-noticias/2026/junio/la-poblacion-de-lince-iberico-alcanzo-los-2-663-ejemplares-en-20.html confirms 2,663 for 2025 and 2,401 for 2024. It also gives 1,365 for 2021.
  - https://www.miteco.gob.es/content/dam/miteco/es/prensa/junio-2026/Informe%20censo%20lince%202025_para%20web.pdf (2025 census report) confirms 2,663, and a rise of 1,298 since 2021.
  - https://www.miteco.gob.es/es/prensa/ultimas-noticias/2024/mayo/la-poblacion-de-lince-iberico-supero-los-2-000-ejemplares-en-202.html confirms 2,021 (2023) and 1,111 (2020).
  - https://www.miteco.gob.es/es/prensa/210528lapoblaciondelincesibericossuperaunmillardeejemplaresen2020_tcm30-526816.pdf (MITECO press release, 28 May 2021) confirms 1,111 for 2020, a 30% rise on 2019.
  - https://www.lamoncloa.gob.es/serviciosdeprensa/notasprensa/transicion-ecologica/paginas/2022/170622-linceiberico.aspx (Spanish Government press office, 17 June 2022) confirms 1,365 for 2021 and 1,111 for 2020.
  - https://fundacion-biodiversidad.es/en/notas_de_prensa_mite/the-population-of-iberian-lynxes-reaches-its-all-time-high-1668-specimens/ confirms 1,668 (2022).
  - https://www.ecoticias.com/naturaleza/lince-iberico-cuantos-quedan-donde-vive (1 Nov 2026) lists the same six values for 2020 to 2025.
- **Notes:**
  - Open 1,111, close 2,663, low 1,111, high 2,663. Every year has at least two publishers.
  - There is only one census, run jointly by the two countries and their regions, so every outlet reports the same count.
  - **Years left out.** Earlier counts were 327 (2014), 404 (2015), 483 (2016), 589 (2017), 686 (2018) and 855 (2019). Each rests on one archived news copy or a regional bulletin, and 2019 is derived from MITECO's "1,546 more than 2019". MITECO's census PDFs for those years now return "not found". Add them back only if a second source turns up.

### `spark-column`
- **Identity:** chart type `sparkcolumn`, builder `sparkColumn` in `gauges.ts`.
- **Topic:** Orbital launch attempts worldwide per year, 2014 to 2025. Launches nearly quadrupled, from 85 in 2016 to 329 in 2025. The highest and lowest columns are highlighted by the chart.
- **Suggested copy:** caption `Orbital launches per year nearly quadrupled` (43 characters); subtitle `Source: Jonathan McDowell, Gunter's Space Page`; value name `Orbital launch attempts, failures included`; no suffix (remove the builder's `K`).
- **Data:**
```json
{
  "labels": ["2014", "2015", "2016", "2017", "2018", "2019", "2020", "2021", "2022", "2023", "2024", "2025"],
  "values": [92, 87, 85, 90, 114, 102, 114, 146, 186, 223, 262, 329]
}
```
- **Sources:**
  - https://planet4589.org/space/stats/launches.html and its data file https://planet4589.org/space/stats/out/tab1a.txt (Jonathan McDowell) confirm orbital launch attempts per year as listed. https://planet4589.org/space/stats/out/tab1b.txt and https://planet4589.org/space/stats/out/tab1c.txt split each year into launches reaching orbit and failures; they add up to tab1a. Read 2026-12-23.
  - https://space.skyrocket.de/doc_chr/lau2014.htm through https://space.skyrocket.de/doc_chr/lau2025.htm (Gunter's Space Page, one page per year) list each launch with an ID. Read 2026-12-23.
- **Notes:** How failures are counted: a launch that tried to reach orbit counts, whether or not it got there. Near-orbital test flights also count; Gunter marks them "U". Pad explosions before launch do not count; Gunter marks them "E", for example 2016 and 2019. Counted that way, Gunter's lists match McDowell exactly in 9 of the 12 years. Gunter has one extra in 2017, 2021 and 2025, each a doubtful entry marked "?" or "unclear" (for example a 2017 launch noted as "failure (or suborbital?)"). McDowell's numbers are used. Highest is 2025 (329); lowest is 2016 (85). McDowell's page shows 278 so far in 2026, so 2026 is left out as incomplete.

### `win-loss`
- **Identity:** chart type `sparkwinloss`, builder `winLoss` in `gauges.ts`.
- **Topic:** The men's Boat Race, Oxford against Cambridge, over the last 14 races (2012 to 2026), from Cambridge's side. Cambridge have won the last four in a row. A win-loss strip suits a head-to-head series.
- **Suggested copy:** caption `Cambridge in the Boat Race: 9 wins in 14 races` (46 characters); subtitle `Source: The Boat Race, World Rowing`; label each mark with its year; no prefix or suffix.
- **Data:**
```json
{
  "labels": ["2012", "2013", "2014", "2015", "2016", "2017", "2018", "2019", "2021", "2022", "2023", "2024", "2025", "2026"],
  "outcomes": ["W", "L", "L", "L", "W", "L", "W", "W", "W", "L", "W", "W", "W", "W"]
}
```
- **Sources:**
  - https://www.theboatrace.org/results/the-mens-boat-race confirms every winner from 2012 to 2026, with no 2020 entry and the 2021 race held at Ely. Read 2026-12-23.
  - https://thames.me.uk/s00231r.htm (independent Boat Race history site) confirms Cambridge won in 2012 and Oxford won the next three races. Read 2026-12-23.
  - https://skysports.com/more-sports/news/29877/10220305/cambridge-win-boat-race-for-first-time-since-2012 confirms 2016 Cambridge, their first win since 2012. Read 2026-12-23.
  - https://worldrowing.com/2017/04/04/tides-treachery-crab-and-record-time-british-boat-race/ confirms 2017 Oxford by 1¼ lengths. Read 2026-12-23.
  - https://worldrowing.com/2022/04/04/honours-shared-at-the-2022-boat-races/ and https://row-360.com/boat-race-results/ confirm 2022 Oxford by 2¼ lengths. Read 2026-12-23.
  - https://worldrowing.com/2026/04/06/oxford-women-prevent-cambridge-clean-sweep-of-boat-races-2026/ confirms 2026 Cambridge as their fourth win in a row, covering 2023 to 2026. Read 2026-12-23.
  - https://www.cam.ac.uk/news/cambridge-mens-blue-boat-wins-seventh-boat-race-in-eight-years confirms 2026 as Cambridge's seventh win in the last eight races. Read 2026-12-23.
- **Notes:** There was no race in 2020, so it is left out rather than given a result. If a visible gap is wanted, add a "2020" point with `scoreless: "1"` (FusionCharts win-loss supports that, and the builder already sets `scoreLessColor`). 2018, 2019 and 2021 are confirmed by the official list and by deduction from the two independent counts: seven of the last eight races, with 2022 the only Oxford win. The data table should say "Cambridge won" or "Oxford won" instead of "Met" or "Missed". Margins vary between sources (2026 is 3½ lengths at the official site but 5½ on Wikipedia), so leave margins out.

### `multi-needle-gauge`
- **Identity:** chart type `angulargauge`, builder `multiNeedle` in `gauges.ts` (variant `multineedle`).
- **Topic:** The land speed record. Thrust SSC reached 1,227.985 km/h in 1997, the first supersonic record, beating Thrust2's 1,019.47 km/h from 1983. Two needles on one dial show the old record and the new one.
- **Suggested copy:** caption `Land speed record: first past the speed of sound` (48 characters); subtitle `Thick needle: Thrust SSC, 1997. Thin needle: Thrust2, 1983` (this replaces the builder's needle key); source line `Source: FIA, Guinness World Records`; scale name `Speed (km/h)`; number suffix ` km/h`.
- **Data:**
```json
{
  "lowerLimit": 0,
  "upperLimit": 1400,
  "bands": [
    { "min": 0, "max": 1019.47, "label": "Up to Thrust2's record (1983)" },
    { "min": 1019.47, "max": 1227.985, "label": "Thrust SSC's gain (1997)" },
    { "min": 1227.985, "max": 1400, "label": "Not yet reached" }
  ],
  "needles": { "result": 1227.985, "target": 1019.47 },
  "labels": { "result": "Thrust SSC, 15 Oct 1997", "target": "Thrust2, 4 Oct 1983" }
}
```
- **Sources:**
  - https://api.fia.com/fia-world-land-speed-records confirms ThrustSSC at 1,227.985 km/h (763.035 mph) over one mile, at Mach 1.016. It lists this as the current outright record. It also confirms Thrust II in 1983 at 1,019.47 km/h (633.468 mph). Read 2026-12-23.
  - https://www.guinnessworldrecords.com/world-records/land-speed-%28fastest-car%29 confirms 1,227.985 km/h on 15 Oct 1997, Black Rock Desert, Nevada. Read 2026-12-23.
  - https://www.guinnessworldrecords.com/records/hall-of-fame/andy-green-fastest-car-land-speed-record.html confirms Thrust SSC (15 Oct 1997) and Thrust2 at 633.468 mph (1,019.467 km/h) on 4 Oct 1983. Read 2026-12-23.
- **Notes:** Both records are the average of two runs in opposite directions over a measured mile. Guinness rounds Thrust2 to 1,019.467 km/h and the FIA to 1,019.47; the FIA figure is used. The builder hard-codes a 0 to 100 scale and a "this year / target" tooltip. Both need to change. The table rows become "Thrust SSC" and "Thrust2".

### `clock`
- **Identity:** chart type `angulargauge`, builder `clock` in `creative-kpi.ts` (variant `clock`).
- **Topic:** The time at the prime meridian in Greenwich, which is UTC. A live clock is the natural home for world time's zero line.
- **Suggested copy:** caption `Time at the prime meridian, Greenwich (UTC)` (43 characters); subtitle `Source: Royal Museums Greenwich, 1884 conference protocols`; line under the clock: `In 1884, delegates in Washington chose Greenwich as the prime meridian.`; no units.
- **Data:**
```json
{
  "timeZone": "UTC",
  "start": "12:00:00"
}
```
- **Sources:**
  - https://www.rmg.co.uk/stories/time/what-prime-meridian-why-it-greenwich confirms that in 1884 delegates met in Washington D.C. and voted to make the Greenwich Meridian the world's prime meridian. Read 2026-12-23.
  - https://www.gutenberg.org/cache/epub/17759/pg17759.txt (the conference's official protocols) confirms the first session on 1 October 1884 in Washington. It also confirms the final resolution adopting the Greenwich meridian, passed 22 to 1 with 2 abstentions. Read 2026-12-23.
  - https://www.rmg.co.uk/stories/time/greenwich-mean-time-gmt confirms GMT was replaced by UTC as the international standard and is Britain's legal time only in winter. Read 2026-12-23.
- **Notes:** Use `UTC`, not `Europe/London`: London moves to British Summer Time in summer, an hour off the meridian. The builder reads local time (`getHours()`), so the live feed and start time must switch to the UTC methods (`getUTCHours()` and `Date.UTC`). 12:00:00 is a neutral start time; it carries no claim. The vote count is in the primary protocols only, so the suggested line leaves it out.

### `compass`
- **Identity:** chart type `angulargauge`, builder `compass` in `creative-part4.ts` (variant `compass`).
- **Topic:** Stonehenge is laid out on the solstice axis. It faces the midsummer sunrise at about 50° from north, and the midwinter sunset in the opposite direction. The builder's second needle (heading + 180°) points at 230°, the midwinter sunset, so both needles carry meaning.
- **Suggested copy:** caption `Stonehenge faces the midsummer sunrise` (38 characters); subtitle `Source: English Heritage, Royal Astronomical Society`; needle labels `Midsummer sunrise, 50°` and `Midwinter sunset, 230°`; suffix `°`.
- **Data:**
```json
{
  "heading": 50,
  "labels": { "heading": "Midsummer sunrise", "opposite": "Midwinter sunset" }
}
```
- **Sources:**
  - https://www.english-heritage.org.uk/visit/places/stonehenge/history-and-stories/understanding-stonehenge/ confirms the layout is designed around the solstices, with midsummer sunrise to the north-east beside the Heel Stone and midwinter sunset to the south-west. It gives no degrees. Read 2026-12-23.
  - https://www.ras.ac.uk/sites/default/files/2018-06/Stonehenge.LowRes.pdf (Royal Astronomical Society leaflet "Stonehenge and Ancient Astronomy", 2008) confirms the midsummer sunrise at 50° on its plan of the monument. Read 2026-12-23.
  - https://www.gutenberg.org/cache/epub/62342/pg62342.txt (Norman Lockyer, "Stonehenge and Other British Stone Monuments Astronomically Considered") confirms the axis of the Avenue at an azimuth of 49° 34′ 18″, matching the Ordnance Survey bearing. Read 2026-12-23.
  - https://www.timeanddate.com/sun/uk/salisbury?month=6&year=2026 confirms sunrise at 49° on 21 June 2026 at Salisbury, 13 km from Stonehenge. https://www.timeanddate.com/sun/uk/salisbury?month=12&year=2026 confirms sunset at 232° on 21 December 2026. Read 2026-12-23.
- **Notes:** The 50° is today's sunrise bearing, rounded. The monument's own axis, measured along the Avenue, is 49.6° (Lockyer). The two differ by less than a degree. In Neolithic times the solstice Sun rose about 1° further north, per the RAS leaflet. The builder picks a random heading via `nudge()`; set it to 50.

## Interactive

### `drag-column`
- **Identity:** chart type `dragcolumn2d`, builder `draggable`.
- **Topic:** ESA's adopted budget for 2026 in five of its domains. The fixed series is the official figure. The draggable series starts at the same values, so users can try their own split. A planner is exactly what a drag-to-edit column chart is for.
- **Changed on 23 December 2026:** Connectivity and Secure Communications is left out. ESA's own infographic gives €966M and ESA's own press slide gives €996M, and no third publisher settles it.
- **Suggested copy:**
  - Caption: `ESA's 2026 budget for five domains: try your own split` (54 characters)
  - Subtitle: `Source: ESA, Payload`
  - X axis: `Domain`
  - Y axis: `Budget (€ million)`
  - Number prefix `€`, suffix `M`. The builder currently uses `$`, so this needs changing.
  - Series names: `ESA budget` (fixed) and `Your plan`.
- **Data:**

```json
{
  "categories": ["Earth observation", "Navigation", "Exploration", "Space transport", "Science"],
  "series": [
    { "name": "ESA budget", "values": [2439, 1207, 818, 698, 692] },
    { "name": "Your plan", "draggable": true, "values": [2439, 1207, 818, 698, 692] }
  ]
}
```

- **Sources:**
  - https://www.esa.int/About_Us/Corporate_news/Funding (now redirects to https://www.esa.int/articles/news-media/news/funding). This is ESA's Funding page, which carries the "ESA budget by domain 2026" infographic. Image file: https://media.esa.int/legacy/web/images/esa_multimedia/images/2026/01/esa_budget_by_domain_2026/27057906-1-eng-GB/295102/image-thumb__295102__fit_large/ESA_budget_by_domain_2026.53ce1503.webp. It confirms "Adopted budget by domain for 2026: 8.26 B€". Values: Earth Observation 2,438.5 M€ (29.5%), Navigation 1,207.2 (14.6%), Connectivity and Secure Communications 966.0 (11.7%), Human and Robotic Exploration 818.4 (9.9%), Space Transportation 698.1 (8.4%), Scientific Programme 692.0 (8.4%). Read 2026-12-23.
  - https://www.key4biz.it/wp-content/uploads/2026/01/DGAnnualPressBriefing2026_slides.pdf. ESA's own DG press briefing slides from 8 January 2026, hosted by key4biz. The "budget by domain" slide gives the same figures rounded to whole millions: 2439, 1207, 818, 698 and 692. It gives 996 for Connectivity. Read 2026-12-23.
  - https://payloadspace.com/esa-outlines-a-busy-year-ahead. Payload is an independent space-policy publication reporting from the briefing. It gives the €8.26B total, EO €2.44B, navigation €1.21B, human and robotic exploration €818M, space transportation €698M and science €692M. It gives connectivity as €996M. Read 2026-12-23.
  - https://www.media.inaf.it/2026/01/08/programma-esa-2026/. Media INAF is the news service of Italy's national astrophysics institute. It confirms the 8.26 billion total, EO 2,439M, navigation 1,207M, exploration 818M and science 692M. Read 2026-12-23.
  - https://www.rtbf.be/article/espace-l-agence-spatiale-europeenne-prevoit-de-lancer-jusqu-a-65-satellites-et-missions-en-2026-11658522. RTBF, the Belgian public broadcaster, confirms the 8.26 billion total, EO "about 2.4 billion" and exploration 818 million. It gives communications as 996 million. Read 2026-12-23.
- **Notes:**
  - **Why Connectivity is left out.** ESA's infographic gives 966.0 M€, and its sum (8,262.3 M€) and printed share (11.7%) both fit that figure. ESA's own press slide gives 996, and every report of the briefing copied the slide. So 966 is very likely right, but only one publisher states it. On 23 December 2026 I searched again and found no third figure; Space Intel Report's article is paywalled and gives only a combined 56% share for three domains, which fits either value. If a second source for 966 turns up, add Connectivity back between Navigation and Exploration.
  - Values are rounded to whole millions of euros. 2,438.5 becomes 2,439, which is also the figure on ESA's slide.
  - The five domains add up to 5,854 M€, or 71% of the 8.26 B€ total. ESA's infographic has Connectivity and seven smaller lines, which are left out. The largest of the small lines is Associated with General Budget, at 381.1 M€. Say in the note that the chart shows five of ESA's domains, not the whole budget.
  - ESA notes that the domain figures include work done for other institutional partners, such as the EU.
  - **Newer data is on the way.** ESA adopted a €7.9 billion budget for 2027 on 17 December 2026 (https://agenceurope.eu/en/bulletin/article/14007/14/european-space-agency-to-have-a-budget-of-eur79-billion-in-2027, read 2026-12-23). No split by domain has been published yet. ESA usually publishes one at the Director General's press briefing in January, so this demo could move to 2027 then.
  - The old ESA multimedia URL (https://www.esa.int/ESA_Multimedia/Images/2026/01/ESA_budget_by_domain_2026) now returns a 404 page. Link to the Funding page instead.

### `drag-line`
- **Identity:** chart type `dragline`, builder `draggable`.
- **Topic:** The share of the world's electricity made by wind and solar power, 2015 to 2024. It more than tripled, from 4.5% to 15.1%. The fixed line is the measured share. The draggable line starts on the same values, so users can sketch a faster or slower path, as the drag-column planner does.
- **Topic changed on 23 December 2026.** Solar Cycle 25 was used here before. Only SILSO produces the sunspot number, and only NOAA published the forecast curve, so neither line could have a second source.
- **Suggested copy:**
  - Caption: `Wind and solar more than tripled their share of power` (53 characters)
  - Subtitle: `Source: Ember, IRENA`
  - X axis: `Year`
  - Y axis: `Share of world electricity`
  - Number suffix `%`, one decimal. Start the y axis at 0.
  - Series names: `Wind and solar` (fixed) and `Your path`.
- **Data:** Ember's values, one decimal.

```json
{
  "categories": ["2015", "2016", "2017", "2018", "2019", "2020", "2021", "2022", "2023", "2024"],
  "series": [
    { "name": "Wind and solar", "values": [4.5, 5.2, 6.2, 7.0, 7.9, 9.2, 10.3, 11.9, 13.5, 15.1] },
    { "name": "Your path", "draggable": true, "values": [4.5, 5.2, 6.2, 7.0, 7.9, 9.2, 10.3, 11.9, 13.5, 15.1] }
  ]
}
```

- **Sources** (all read 2026-12-23):
  - https://ember-energy.org/data/yearly-electricity-data/ and its CSV, https://files.ember-energy.org/public-downloads/generation/outputs/release_generation_yearly_global.csv (Ember, yearly electricity data, updated 1 December 2026, CC BY 4.0). Gives every value above, as wind plus solar generation over total generation for the world.
  - https://pxweb.irena.org/api/v1/en/IRENASTAT/Power%20Capacity%20and%20Generation/Region_ELECSTAT_2026_H2_PX.px (IRENA, Renewable Energy Statistics 2026, updated 28 September 2026). An independent compilation of generation by source. It agrees within 0.3 percentage points in every year. Used as a check only, since its website terms may be non-commercial.
  - https://www.energyinst.org/statistical-review/resources-and-data-downloads (Energy Institute, Statistical Review of World Energy 2026). Agrees within 0.2 points. It is not a full second source: Ember co-authors the Review, and Ember takes some countries' data from it. Its data has no open licence, so it is a check only.
- **Notes:**
  - Comparison, wind and solar share of world electricity (%):

    | Year | Ember (used) | IRENA | Energy Institute |
    | --- | --- | --- | --- |
    | 2015 | 4.5 | 4.5 | 4.5 |
    | 2016 | 5.2 | 5.1 | 5.2 |
    | 2017 | 6.2 | 6.1 | 6.2 |
    | 2018 | 7.0 | 6.8 | 6.9 |
    | 2019 | 7.9 | 7.8 | 7.8 |
    | 2020 | 9.2 | 9.0 | 9.1 |
    | 2021 | 10.3 | 10.2 | 10.2 |
    | 2022 | 11.9 | 11.7 | 11.8 |
    | 2023 | 13.5 | 13.2 | 13.3 |
    | 2024 | 15.1 | 14.9 | 14.9 |

  - **Why it stops at 2024.** IRENA's generation data ends in 2024. For 2025 Ember gives 17.4% and the Energy Institute 17.2%, but those two are only partly independent. Add 2025 when IRENA publishes it.
  - Solar alone went from 1.1% to 7.1% over the same years, in Ember's data. IRENA gives 1.0% and 6.8%.
  - Ember's licence (CC BY 4.0) allows reuse with credit, so the chart shows Ember's values.
  - Builder changes:
    - `draggable` hard-codes `xAxisName: "Month"`, `yAxisName: "Revenue"` and `numberPrefix: "$"`. Use the copy above.
    - The series names "Actual" and "Plan (drag to edit)" become `Wind and solar` and `Your path`.
    - The table caption "Monthly revenue: actual and editable plan." becomes "Wind and solar share of world electricity, 2015 to 2024, and an editable path." The "Month" column becomes "Year".
    - The data must skip any seed jitter.

### `drag-area`
- **Identity:** chart type `dragarea`, builder `draggable`.
- **Topic:** The share of the world's seafloor mapped to modern standards, as announced each year by the Nippon Foundation-GEBCO Seabed 2030 Project. The draggable series is an even path from today's 28.7% to the project's goal of a complete map by 2030. An area chart shows how much is covered and how steep the climb still is.
- **Suggested copy:**
  - Caption: `Mapping the seafloor: the road to 2030` (38 characters)
  - Subtitle: `Source: Seabed 2030, NOAA, Eos`
  - X axis: `Year`
  - Y axis: `Seafloor mapped (%)`
  - Number suffix `%`, no prefix.
  - Series names: `Mapped` (fixed) and `Even path to 2030`.
- **Data:**

```json
{
  "categories": ["2019", "2020", "2021", "2022", "2023", "2024", "2025", "2026", "2027", "2028", "2029", "2030"],
  "series": [
    { "name": "Mapped", "values": [15, 19, 20.6, 23.4, 24.9, 26.1, 27.3, 28.7, null, null, null, null] },
    { "name": "Even path to 2030", "draggable": true, "values": [null, null, null, null, null, null, null, 28.7, 46.5, 64.4, 82.2, 100] }
  ]
}
```

- **Sources:**
  - https://maritime-executive.com/article/mapped-area-of-ocean-floor-doubles. Maritime Executive, 14 June 2019: coverage rose "from six percent to 15 percent" (2019). Read 2026-12-23.
  - https://www.frontiersin.org/journals/marine-science/articles/10.3389/fmars.2025.1543885/full. Niyazi et al., Frontiers in Marine Science, 30 May 2025 (peer reviewed). It gives "15% in 2019 (GEBCO_2019 grid)" and "26.1% in 2024 (GEBCO_2024 grid)". Read 2026-12-23.
  - https://www.engadget.com/fifth-of-earth-ocean-floor-mapped-174617719.html. Engadget, 21 June 2020: 19% (2020). It also gives 6% at the project's launch in 2017. Read 2026-12-23.
  - https://tnfsa.nippon-foundation.or.jp/news/449476. Nippon Foundation release from June 2021, although the page wrongly shows 2011: 20.6% (2021), up from "19% last year" (2020). Read 2026-12-23.
  - https://www.sej.org/headlines/mapping-quest-edges-past-20-global-ocean-floor. SEJ summary of a BBC News report of 21 June 2021: 20.6% (2021). Read 2026-12-23.
  - https://oceanservice.noaa.gov/news/jun22/seabed-2030.html. NOAA National Ocean Service, 29 June 2022: 23.4% (2022). It also states the goal of "the definitive map of the world ocean floor by 2030". Read 2026-12-23.
  - https://www.engadget.com/quarter-sea-floor-mapped-seabed2030-190032402.html. Engadget, 30 June 2022: 23.4% (2022). Read 2026-12-23.
  - https://oceannews.com/news/milestones/hsh-prince-albert-ii-of-monaco-announces-a-quarter-of-the-ocean-now-mapped/. Ocean News & Technology, 2 May 2023, reprinting the Seabed 2030 announcement: 24.9% (2023). Read 2026-12-23.
  - https://eos.org/articles/new-seafloor-map-only-25-done-with-6-years-to-go. Eos (AGU), 2 April 2024: 24.9% (the GEBCO 2023 grid). Also 6% in 2017. Read 2026-12-23.
  - https://oceannews.com/news/science-technology/seabed-2030-announces-latest-progress-on-world-hydrography-day/. Ocean News & Technology, 21 June 2024: 26.1% (2024). Read 2026-12-23.
  - https://seabed2030.org/?p=2903. Seabed 2030, 21 June 2025: 27.3% (2025). Read 2026-12-23.
  - https://www.maproomblog.com/2025/06/27-3-of-the-ocean-floor-has-now-been-mapped/. The Map Room, 24 June 2025: 27.3% (2025). Read 2026-12-23.
  - https://tnfsa.nippon-foundation.or.jp/news/2756701. Nippon Foundation, 4 August 2025: 27.3%. It states the aim "to inspire the complete mapping of the world's ocean by 2030" and gives 6% in 2017. Read 2026-12-23.
  - https://seabed2030.org/?p=3108. Seabed 2030, 20 April 2026: 28.7% (2026), about 104 million km² mapped. Read 2026-12-23.
  - https://iho.int/en/global-seabed-mapping-reaches-new-milestone-as-five-million-square-kilometres-added-in-a-year. IHO, 28 April 2026: 28.7%. Read 2026-12-23.
  - https://www.spatialsource.com.au/?p=45990. Spatial Source, 21 April 2026: 28.7%. Read 2026-12-23.
- **Notes:**
  - **The path is derived.** It starts at the 2026 figure (28.7%) and rises in four equal steps of 17.8 points to 100% in 2030. The steps are 46.5, 64.35 (shown as 64.4) and 82.2. Last year the map grew by 1.4 points, which makes the gap easy to see.
  - **Builder change needed.** The JSON uses `null` for "no value", which FusionCharts treats as a gap. The current `values()` helper only accepts numbers, so it needs to turn `null` into an empty data point (`{}`). If that change isn't wanted, here is a version with no gaps. It shows the same eight years (2019 to 2026). Its second series is an even path from 6% in 2017 to 100% in 2030: `[20.5, 27.7, 34.9, 42.2, 49.4, 56.6, 63.8, 71.1]`. That path is also derived.
  - Each year's figure is the one announced that year, based on the GEBCO grid of that year. Most were announced in June, around World Hydrography Day. The 2023 figure came on 2 May and the 2026 figure on 20 April.
  - No figure was published for 2018, so the series starts in 2019. The 6% figure for 2017, when the project was founded, could go in the subtitle or a tooltip.
  - Frontiers (2025) gives 6.2% in 2014. It also finds 28.5% coverage in 2024 using its own method, against 26.1% from Seabed 2030. The chart uses Seabed 2030's official series throughout.

### `drag-node`
- **Identity:** chart type `dragnode`, builder `dragNode`.
- **Topic:** The Seven Bridges of Königsberg, the puzzle Euler solved in 1736, which started graph theory. The four land masses and seven bridges are nodes, and each bridge is joined to the two land masses it connects. A drag-node chart lets users rearrange the "map" and see that the connections stay the same. That is Euler's insight.
- **Suggested copy:**
  - Caption: `Euler's seven bridges: no walk crosses each once` (48 characters)
  - Subtitle: `Source: Euler (1736), Hopkins & Wilson (2004)`
  - Axes are hidden by the builder, so no axis names are needed.
  - Table caption: `Königsberg in 1736: land masses and their bridges.`
  - No prefix or suffix.
- **Data:**

```json
{
  "nodes": [
    { "id": "north", "label": "North bank", "x": 50, "y": 90, "radius": 22 },
    { "id": "kneiphof", "label": "Kneiphof", "x": 30, "y": 50, "radius": 22 },
    { "id": "lomse", "label": "Lomse", "x": 74, "y": 50, "radius": 22 },
    { "id": "south", "label": "South bank", "x": 50, "y": 10, "radius": 22 },
    { "id": "merchants", "label": "Merchants", "x": 20, "y": 71, "radius": 14 },
    { "id": "blacksmiths", "label": "Blacksmiths", "x": 40, "y": 71, "radius": 14 },
    { "id": "wooden", "label": "Wooden", "x": 62, "y": 74, "radius": 14 },
    { "id": "green", "label": "Green", "x": 20, "y": 29, "radius": 14 },
    { "id": "giblets", "label": "Giblets", "x": 40, "y": 29, "radius": 14 },
    { "id": "honey", "label": "Honey", "x": 52, "y": 50, "radius": 14 },
    { "id": "high", "label": "High", "x": 86, "y": 24, "radius": 14 }
  ],
  "links": [
    ["north", "merchants"], ["north", "blacksmiths"], ["north", "wooden"],
    ["kneiphof", "merchants"], ["kneiphof", "blacksmiths"], ["kneiphof", "green"], ["kneiphof", "giblets"], ["kneiphof", "honey"],
    ["south", "green"], ["south", "giblets"], ["south", "high"],
    ["lomse", "honey"], ["lomse", "wooden"], ["lomse", "high"]
  ]
}
```

- **Sources:**
  - https://download.uni-mainz.de/mathematik/Algebraische%20Geometrie/Euler-Kreis%20Mainz/E53.pdf. A full German translation of Euler's E53 (University of Mainz, 2013). §2: island A is called the Kneiphof, and there are seven bridges a to g. §4–5: bridges a and b join A and B, f joins B and D, and g joins D and C. §9: five bridges (a to e) lead to A, and three lead to each of B, C and D. That fixes c and d as A–C and e as A–D. Read 2026-12-23.
  - https://scholarlycommons.pacific.edu/euler-works/53/. The Euler Archive record: E53, *Commentarii academiae scientiarum Petropolitanae* 8 (1741), pp. 128–140, written 1735. Read 2026-12-23.
  - https://bez.unibas.ch/fileadmin/user_upload/bez/Koenigsberg.pdf. University of Basel dossier that reproduces Hopkins & Wilson, "The Truth about Königsberg" (College Mathematics Journal 35(3), 2004). It confirms the same graph: C at the top with c, d and g; B at the bottom with a, b and f; e from A to D. It also gives the seven bridge names in English, and says going south from the Kneiphof is written AB. Euler presented the paper on 26 August 1735, it is dated 1736, and it was published in 1741. Read 2026-12-23.
  - https://www-users.cse.umn.edu/~reiner/Classes/Konigsberg.pdf. Barnett's teaching project, which quotes the English translation by Biggs, Lloyd and Wilson. It confirms §2 and §4 as above. Read 2026-12-23.
  - https://web.archive.org/web/20120319004148/http://www.amt.edu.au/koenigs.html. Peter Taylor, "What Ever Happened to Those Bridges?", Australian Mathematics Trust, December 2000. It lists the northern bridges from the west (Krämer/Shopkeeper, Schmied/Blacksmith, Holz/Wooden) and the southern bridges from the west (Grün/Green, Köttel/Guts or Giblets, Hohe/High), with the Honig/Honey bridge joining the two islands. Read 2026-12-23.
  - https://www.inyourpocket.com/russia/The-Seven-Bridges-of-Konigsberg_73910f. In Your Pocket Kaliningrad city guide. It puts the Shopkeeper bridge on the north-western corner of Kant Island (Kneiphof) and the Blacksmith bridge on its north-eastern corner. It says the Giblets bridge is on the opposite side, the Wooden bridge goes north from the "peninsula" (Lomse), and the Honey bridge joins the cathedral island with the Fishing Village on Lomse. Read 2026-12-23.
  - https://de.wikipedia.org/wiki/K%C3%B6nigsberger_Pregelbr%C3%BCcken. German Wikipedia, used only as support. It says Krämer and Schmiede joined the Kneiphof to the Altstadt (north), Grüne and Köttel joined it to the Vorstadt (south), Holz joined Löbenicht to Lomse, Hohe joined Haberberg to Lomse, and Honig joined Lomse to the Kneiphof. Read 2026-12-23.
  - https://www.amusingplanet.com/2018/08/the-seven-bridges-of-konigsberg.html. Amusing Planet, 7 August 2018. Honey bridge: "connects the island of Lomse to eastern Kneiphof". Wooden bridge: "connecting Lomse to the northern bank". Read 2026-12-23.
- **Notes:**
  - **Euler's letters:** Kneiphof is A, the south bank is B, the north bank is C and Lomse is D. Kneiphof has five bridges and the other three land masses have three each. All four are odd, which is why no walk can cross every bridge exactly once. The builder's "Connects to" column will show these counts, because every link runs from a land mass to a bridge.
  - **Arrows:** The builder draws an arrow at the end of each connector, but bridges work both ways. For this demo, set `arrowAtEnd: "0"`. The link direction (land to bridge) only matters for the table.
  - **Names:** The node labels are short English names. Two sources agree on each one. "Merchants" is Krämerbrücke (Hopkins & Wilson and Amusing Planet; Taylor and In Your Pocket say "Shopkeeper"). "Blacksmiths" is Schmiedebrücke (Taylor and Hopkins & Wilson). "Giblets" is Köttelbrücke (Taylor and In Your Pocket). Hopkins & Wilson call that one the "Connecting" bridge. The German names would also work well in a tooltip.
  - **One disagreement:** Hopkins & Wilson write that going south from the Kneiphof uses "the Green Bridge or the Blacksmith's Bridge". Three other sources listed above put the Blacksmiths' bridge on the north side, so I followed them.
  - **Layout:** x and y follow the real geography (y increases upwards): the Kneiphof is to the west, Lomse to the east, and the river's two arms run between them and the banks. The High bridge was about a kilometre to the south-east, so it sits further out. Positions are approximate, because this is a schematic and not a survey. The builder's `j.shift(4)` jitter and clamping still apply.
  - "North bank" and "South bank" are used instead of district names. Several districts lined each bank, such as the Altstadt and Löbenicht in the north.

### `select-scatter`
- **Identity:** chart type `selectscatter`, builder `scatter`.
- **Topic:** Major annual meteor showers. Entry speed is on x and peak rate (ZHR) on y, with one group per kind of parent body. Showers from Halley's comet and other long-period comets are fast, while the asteroid-born Geminids are slow but rich. Dragging a box selects a corner, such as "fast and busy", which suits a select-scatter chart.
- **Suggested copy:**
  - Caption: `Meteor showers: speed against peak rate` (39 characters)
  - Subtitle: `Source: IMO, AMS, NASA`
  - X axis: `Entry speed (km/s)`
  - Y axis: `Peak rate (meteors per hour, ZHR)`
  - X values get the suffix ` km/s`. Y values have no suffix.
  - Tooltip: `<b>$seriesName</b><br/>{shower}: $xDataValue km/s, ZHR $yDataValue`
- **Data:**

```json
{
  "groups": [
    { "name": "Halley's comet", "points": [
      { "label": "Eta Aquariids", "x": 66, "y": 50 },
      { "label": "Orionids", "x": 66, "y": 20 }
    ] },
    { "name": "Other comets", "points": [
      { "label": "Perseids", "x": 59, "y": 110 },
      { "label": "Lyrids", "x": 49, "y": 18 },
      { "label": "Leonids", "x": 71, "y": 15 },
      { "label": "Ursids", "x": 33, "y": 10 },
      { "label": "Aurigids", "x": 66, "y": 6 },
      { "label": "Southern Taurids", "x": 27, "y": 5 },
      { "label": "Alpha Capricornids", "x": 23, "y": 5 }
    ] },
    { "name": "Asteroids", "points": [
      { "label": "Geminids", "x": 35, "y": 150 },
      { "label": "Quadrantids", "x": 41, "y": 120 }
    ] }
  ]
}
```

- **Sources:**
  - https://www.imo.net/files/meteor-shower/cal2027.pdf. IMO 2027 Meteor Shower Calendar, edited by Jürgen Rendtel. Table 5 is the working list, "correct according to the best information available in June 2026". It gives V∞ and ZHR for every shower: QUA 41/80+, LYR 49/18, ETA 66/50, CAP 23/5, PER 59/110+, AUR 66/6, ORI 66/20, STA 27/7, LEO 71/15+, GEM 35/150, URS 33/10. The text names parent comets 109P/Swift-Tuttle (PER), 55P/Tempel-Tuttle (LEO), 8P/Tuttle (URS) and 2P/Encke (Taurids). Read 2026-12-23.
  - https://www.amsmeteors.org/meteor-showers/2020-meteor-shower-list/. American Meteor Society 2026 Meteor Shower List (the URL says 2020, but the page covers 2026). Velocity and ZHR for each shower: QUA 40.4/120, LYR 46.6/18, ETA 65.4/60, CAP 22.1/4, PER 58.8/100, AUR 65.4/6, ORI 65.5/20, STA 28.5/5, LEO 69.7/15, GEM 33.8/120, URS 33.1/10. Read 2026-12-23.
  - https://www.amsmeteors.org/calendar/. AMS calendar 2026/2027. It names parents 109P/Swift-Tuttle, 55P/Tempel-Tuttle and 8P/Tuttle. Read 2026-12-23.
  - NASA Science shower pages, which give each shower's figures. Read 2026-12-23.
    - https://science.nasa.gov/solar-system/meteors-meteorites/geminids/: 35 km/s, about 150 per hour, 3200 Phaethon.
    - https://science.nasa.gov/solar-system/meteors-meteorites/quadrantids/: 40.4 km/s, about 120 per hour, asteroid 2003 EH1.
    - https://science.nasa.gov/solar-system/meteors-meteorites/perseids/: 59 km/s, 50 to 100 per hour, 109P/Swift-Tuttle.
    - https://science.nasa.gov/solar-system/meteors-meteorites/orionids/: 66 km/s, about 20 per hour, 1P/Halley.
    - https://science.nasa.gov/solar-system/meteors-meteorites/eta-aquarids/: 65.4 km/s, about 50 per hour, 1P/Halley.
    - https://science.nasa.gov/solar-system/meteors-meteorites/lyrids/: 49 km/s, about 18 per hour, C/1861 G1 Thatcher.
    - https://science.nasa.gov/solar-system/meteors-meteorites/leonids/: 70 km/s, about 15 per hour, 55P/Tempel-Tuttle.
  - https://ssd.jpl.nasa.gov/sb/meteor_streams.html. JPL Solar System Dynamics meteor streams table, which lists the parent body of every shower used here. Notable entries: QUA 196256 (2003 EH1), AUR C/1911 N1 (Kiess), CAP 169P/NEAT, STA 2P/Encke, GEM 3200 Phaethon. Read 2026-12-23.
  - https://www.rmg.co.uk/stories/space-astronomy/meteor-shower-guide-2026. Royal Museums Greenwich. It gives the parents Halley (ETA, ORI), Thatcher (LYR), Swift-Tuttle (PER), Tempel-Tuttle (LEO) and 8P/Tuttle (URS). Hourly rates: Taurids 5, CAP 5, URS 10, QUA 120. Read 2026-12-23.
  - https://www.esa.int/Science_Exploration/Space_Science/Observing_the_Aurigid_Meteor_Shower. ESA, 4 September 2007: the Aurigids' parent is comet C/1911 N1 (Kiess), and the meteors arrive at about 67 km/s. Read 2026-12-23.
  - https://iopscience.iop.org/article/10.1088/0004-6256/139/5/1822. Jenniskens & Vaubaillon (2010), Astronomical Journal: 169P/NEAT "is identified as the parent body of the alpha Capricornid shower". Read 2026-12-23.
  - https://iopscience.iop.org/article/10.1086/383213. Jenniskens (2004), Astronomical Journal: "2003 EH1 Is the Quadrantid Shower Parent Comet". Read 2026-12-23.
  - https://cosmos.isas.jaxa.jp/?p=7904. JAXA ISAS, 2 February 2024: the Geminids are "thought to be chips of debris being shed by Phaethon". Read 2026-12-23.
- **Notes:**
  - **Speed (x):** IMO's V∞ from the 2027 calendar, the newest list, with one consistent value for every shower. AMS and NASA agree within 2.4 km/s, with the biggest gap for the Lyrids (AMS 46.6, IMO and NASA 49).
  - **Rate (y):** I used the ZHR that at least two of the four catalogues agree on. Where no two agree, or two pairs disagree, I used IMO's value.
    - Quadrantids: 120 (AMS, NASA and RMG). IMO gives 80+ but notes it "can vary ≈ 60–200".
    - Geminids: 150 (IMO and NASA). AMS and RMG give 120.
    - Perseids: 110 (IMO). AMS gives 100, NASA "50 to 100" and RMG 150.
    - Eta Aquariids: 50 (IMO and NASA). AMS gives 60.
    - Southern Taurids: 5 (AMS and RMG). IMO gives 7.
    - Alpha Capricornids: 5 (IMO and RMG). AMS gives 4.
    - All other rates match across sources.
  - **ZHR** is the rate under ideal conditions with the radiant overhead, so real counts are lower. A tooltip or footnote could say "under perfect skies".
  - **Groups:** NASA calls 3200 Phaethon and 2003 EH1 asteroids that may be "rock comets". Jenniskens (2004) calls 2003 EH1 an intermittently active comet. Both have asteroid designations, so "Asteroids" is fair, but a tooltip could say "rocky parent". The groups are uneven, because only two major showers come from Halley and two from asteroids.
  - **Left out:** The Draconids (IMO 5, AMS "variable", RMG 10). The Southern delta Aquariids (parent disputed: JPL says P/2008 Y12 SOHO, others say the Machholz complex). The Northern Taurids (IMO says 2P/Encke, JPL says asteroid 2004 TG10).
  - **Builder change needed.** The `scatter` builder currently builds its groups from `d.xy` and a fixed `GROUPS` list. It will need to read `groups` from this JSON. To show shower names in tooltips, it also needs to pass each point's `label` as `tooltext`.

### `drill-down-column`
- **Identity:** chart type `column2d`, builder `drillDown` (variant `drilldown`).
- **Topic:** How many solar eclipses each century brings, split by type. Each parent column is a century, and clicking one opens its eclipse types. It shows a real astronomical rhythm: the 22nd century brings the most annular eclipses, and the 23rd the most partial ones.
- **Changed on 23 December 2026:** annular and hybrid eclipses are now one group. Independent canons sort a few borderline eclipses between those two types differently, while every other count matches.
- **Suggested copy:**
  - Caption: `Solar eclipses per century, by type` (35 characters)
  - Subtitle: `Source: NASA, Paris Observatory`
  - Parent chart: x axis `Century`, y axis `Solar eclipses`, hint subtitle `Click a column to see its eclipse types`.
  - Child chart: caption `{century} by type`, x axis `Type`, y axis `Solar eclipses`, subtitle `Back returns to the centuries`.
  - No prefix or suffix (whole numbers).
- **Data:** three types per century.

```json
{
  "childLabels": ["Partial", "Annular or hybrid", "Total"],
  "years": [
    { "year": "20th century", "span": "1901–2000", "quarters": [78, 79, 71] },
    { "year": "21st century", "span": "2001–2100", "quarters": [77, 79, 68] },
    { "year": "22nd century", "span": "2101–2200", "quarters": [79, 91, 65] },
    { "year": "23rd century", "span": "2201–2300", "quarters": [92, 89, 67] }
  ]
}
```

- **Sources** (all read 2026-12-23):
  - https://eclipse.gsfc.nasa.gov/SEcat5/SEcatalog.html. NASA Five Millennium Catalog of Solar Eclipses (Espenak & Meeus), with a table by century. Totals: 228, 224, 235 and 248. In that table the annular and total columns show central eclipses, with non-central ones in brackets.
  - https://eclipse.gsfc.nasa.gov/SEcat5/SE1901-2000.html, https://eclipse.gsfc.nasa.gov/SEcat5/SE2001-2100.html, https://eclipse.gsfc.nasa.gov/SEcat5/SE2101-2200.html and https://eclipse.gsfc.nasa.gov/SEcat5/SE2201-2300.html. NASA's statistics page for each century, giving partial, annular, total and hybrid counts.
  - https://opale.imcce.fr/api/v1/phenomena/eclipses/10/1901 (and one call for each year to 2100; documentation at https://opale.imcce.fr/webservices/eclipse/). IMCCE, Paris Observatory, "Opale" eclipse service, built on its own INPOP19a ephemeris and its own code. Lists every eclipse from 1901 to 2100 with its type. Its dates match NASA's one for one. It covers years up to 2100 only.
  - https://web.archive.org/cdx/search/cdx?url=astro.ukho.gov.uk/eclipse/* (HM Nautical Almanac Office, Eclipses Online, through the Internet Archive). Generated with the code behind The Astronomical Almanac. Each archived page code gives an eclipse's type; for example https://web.archive.org/web/2022/https://astro.ukho.gov.uk/eclipse/0512013/index.html is the total eclipse of 3 November 2013. 451 of the 452 eclipses from 1901 to 2100 are archived; the missing one, 28 March 1968, is partial. The live site still returns HTTP 503.
  - Swiss Ephemeris (pyswisseph 2.10.3.2, its built-in Moshier ephemeris and its own ΔT). An independent open-source computation, run for 1901 to 2300. It is the only independent check for the 22nd and 23rd centuries; no published independent list for those centuries was found.
- **Notes:**
  - **Comparison** (Partial / Annular or hybrid / Total):

    | Century | NASA (used) | HMNAO | IMCCE | Swiss Ephemeris |
    | --- | --- | --- | --- | --- |
    | 20th | 78 / 79 / 71 | 77 / 79 / 71 (one partial not archived) | 78 / 79 / 71 | 78 / 79 / 71 |
    | 21st | 77 / 79 / 68 | 77 / 78 / 69 | 77 / 78 / 69 | 77 / 79 / 68 |
    | 22nd | 79 / 91 / 65 | – | – | 79 / 90 / 66 |
    | 23rd | 92 / 89 / 67 | – | – | 92 / 89 / 67 |

    Every cell is exact or within one, and the century totals match exactly in every source.
  - **Why annular and hybrid are merged.** Only 8 of 935 eclipses are typed differently, all of them borderline cases between types. The cause is the Moon's radius each canon assumes: NASA uses a slightly smaller value (https://eclipse.gsfc.nasa.gov/SEmono/reference/radius.html) than the IAU value IMCCE uses. With four types, NASA's 20th century has 73 annular and 6 hybrid eclipses, while IMCCE has 70 and 9. Merging the other way, into "Total or hybrid", does not work: it leaves gaps of 2 or 3. Run with NASA's radius, Swiss Ephemeris reproduces NASA's four-way split for the 21st to 23rd centuries exactly.
  - Example: 3 November 2013 is hybrid in NASA's canon and total for IMCCE and HMNAO. IMCCE calls 14 December 2020 the 14th total eclipse of the 21st century, where NASA counts it as the 13th.
  - The centuries run from 1901 to 2000 and so on, which is the strict definition of a century and matches NASA's catalogue.
  - **Builder change needed.** The `drillDown` builder makes linked-chart ids with `y.year.slice(2)`. With these labels that gives ids "th century", "st century" and so on, which are unique but fragile. Use explicit ids such as `c20` to `c23`. Child labels should come from `childLabels` instead of `Q1` to `Q4`, and each century now has three children. The table header and the `money()` formatting also need to change to plain counts.
  - The 20th century is in the past, while the 22nd and 23rd are predictions. ΔT, the slowing of Earth's rotation, shifts times and places but not types; the eclipse nearest a century boundary is six days from it.

