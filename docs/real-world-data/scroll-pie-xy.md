# Real-world data for the Scrollable, Pie & Donut and XY demos

Researched on 23 Dec 2026 for the 35 demos of three catalogue groups, and on 24 Dec 2026 for three more, in catalogue order, and firmed up the same day. Every topic is real and positive, and each one is specific. Every number was read on the source page itself, not in a search snippet.

**How to read this file**

- Each section names the chart type and the builder that draws it today.
- The JSON blocks keep the shape the builder already uses where possible. Where a topic needs a third series or fewer stages, the section says so.
- "Confirmed: yes" means two independent publishers give the same numbers, within the rounding the section states.
- A few numbers can still change, such as the Antarctic Treaty's parties and NOAA's latest CFC months. Those sections say when to recheck them.

## Summary

All 38 demos are fully confirmed. None needs a different approach, but several need a small builder change, listed in their notes.

A second pass firmed up the 24 demos that were only partly confirmed:

- 9 kept their topic and gained an independent second source. Three of them changed some values, which their notes explain.
- 15 got a new topic, because no second source existed or the sources could not be reconciled. `donut-chart` also got a new topic, to cut a repeated theme.
- Each changed section says why in its first note.

Repeated themes are down. The Great Lakes now appear once, in `bubble-chart`. Exoplanets appear once, in `error-scatter`. The Olympics appear twice, in `scroll-stacked-bar` and `strip-plot`, and the Nobel ages are gone. Two demos now draw on the periodic table from different angles, and three use British observatory weather records, each from its own station.

| # | Slug | Topic | Confirmed |
| --- | --- | --- | --- |
| 1 | `scroll-column` | Hours of daylight through 2026 in Tromsø and Singapore | yes |
| 2 | `scroll-bar` | Melting and boiling points of 24 metals | yes |
| 3 | `scroll-line` | Distance from Earth to Venus and Mars through 2026 | yes |
| 4 | `scroll-area` | Parties to the Antarctic Treaty, 1961–2025 | yes |
| 5 | `scroll-stacked-column` | Electrons in each shell, hydrogen to krypton | yes |
| 6 | `scroll-stacked-bar` | Paris 2024 Olympic medal table, top 25 nations | yes |
| 7 | `scroll-stacked-grouped-column` | CFCs in the air, measured by two networks, 2002–2025 | yes |
| 8 | `scroll-stacked-grouped-column-line` | The same CFCs, with how far they have fallen since 2002 | yes |
| 9 | `scroll-combination` | Oxford's monthly sunshine, 1967–1984, with its 12-month average | yes |
| 10 | `scroll-dual-axis` | Every men's World Cup, 1930–2026: its growth and goals per match | yes |
| 11 | `pie-chart` | What Earth's crust is made of, by weight | yes |
| 12 | `donut-chart` | What the air on Mars is made of | yes |
| 13 | `pie-3d` | The 36 plays of Shakespeare's First Folio, by kind | yes |
| 14 | `donut-3d` | The salt in a kilogram of seawater | yes |
| 15 | `pie-styling` | Jupiter holds most of the planets' mass | yes |
| 16 | `multi-level-pie` | The human genome (GRCh38), chromosome by chromosome | yes |
| 17 | `funnel` | From Moon travellers to Moon rover riders, 1968–2026 | yes |
| 18 | `pyramid` | Energy at each level of a Florida spring ecosystem | yes |
| 19 | `semi-circle-donut` | The four northern seasons of 2026–27, in days | yes |
| 20 | `waffle-chart` | What the universe is made of | yes |
| 21 | `scatter-plot` | Flipper length and body mass of 342 Antarctic penguins | yes |
| 22 | `bubble-chart` | How big and deep the Great Lakes are, and how much water they hold | yes |
| 23 | `zoom-scatter` | Orbits of the first 2,000 numbered asteroids | yes |
| 24 | `box-plot` | Darwin's maize: cross-fertilised against self-fertilised plants | yes |
| 25 | `error-bar` | The Hubble constant, measured four ways | yes |
| 26 | `error-line` | India's wild tigers, survey by survey, 2006–2022 | yes |
| 27 | `error-scatter` | The seven Earth-sized planets of TRAPPIST-1 | yes |
| 28 | `scatter-with-regression-line` | Hubble's 1929 distances and velocities of 24 galaxies | yes |
| 29 | `histogram` | How long total solar eclipses last, 2001–2100 | yes |
| 30 | `scatter-with-polynomial-trend` | Water is densest at about 4 °C | yes |
| 31 | `histogram-with-normal-curve` | Durham's yearly rainfall, 1881–1998, against a normal curve | yes |
| 32 | `box-plot-with-mean-and-outliers` | Michelson's 1879 measurements of the speed of light | yes |
| 33 | `ridgeline-chart` | Average daily high at Armagh in each month, 1974–2003 | yes |
| 34 | `strip-plot` | Every women's Olympic 100 m final, 2008–2024 | yes |
| 35 | `forest-plot` | Measurements of the gravitational constant, G | yes |
| 36 | `connected-scatter` | World life expectancy against births per woman, 1960–2023 | yes |
| 37 | `quadrant-chart` | Vitamin C and fiber in ten fruits | yes |
| 38 | `scatter-with-labels` | Density and gravity of the eight planets | yes |

## Scrollable

### 1. `scroll-column`

- **Chart:** `scrollcolumn2d`, builder `scroll` in `src/lib/builders/cartesian.ts`. The demo now draws 24 months of revenue in two series.
- **Topic:** Hours of daylight on the 1st and 15th of every month in 2026, in Tromsø above the Arctic Circle and in Singapore near the equator.
- **Why it fits:** It keeps the shape of 24 categories and two series in one unit. Columns show the polar night as empty slots and the midnight sun as full 24-hour bars. Singapore barely moves.

**Suggested copy**
- Caption: `Daylight through the year: Tromsø and Singapore`
- Subtitle: `Source: US Naval Observatory, timeanddate.com`
- X axis: `Date (2026)`. Y axis: `Daylight (hours)`.
- Number suffix: ` h`. Use `decimals: "2"`, `yAxisMaxValue: "24"`.

**Data** (hours, from the USNO table, rounded to two decimals)

```json
{
  "categories": [
    "1 Jan",
    "15 Jan",
    "1 Feb",
    "15 Feb",
    "1 Mar",
    "15 Mar",
    "1 Apr",
    "15 Apr",
    "1 May",
    "15 May",
    "1 Jun",
    "15 Jun",
    "1 Jul",
    "15 Jul",
    "1 Aug",
    "15 Aug",
    "1 Sep",
    "15 Sep",
    "1 Oct",
    "15 Oct",
    "1 Nov",
    "15 Nov",
    "1 Dec",
    "15 Dec"
  ],
  "series": [
    {
      "name": "Tromsø, Norway (69.6° N)",
      "values": [
        0.0,
        0.83,
        5.15,
        7.47,
        9.57,
        11.58,
        14.02,
        16.08,
        18.75,
        22.08,
        24.0,
        24.0,
        24.0,
        24.0,
        20.87,
        18.07,
        15.38,
        13.38,
        11.13,
        9.13,
        6.55,
        4.08,
        0.0,
        0.0
      ]
    },
    {
      "name": "Singapore (1.3° N)",
      "values": [
        12.05,
        12.05,
        12.07,
        12.08,
        12.08,
        12.1,
        12.12,
        12.13,
        12.17,
        12.18,
        12.18,
        12.2,
        12.2,
        12.18,
        12.17,
        12.15,
        12.13,
        12.12,
        12.1,
        12.08,
        12.07,
        12.07,
        12.05,
        12.05
      ]
    }
  ]
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://aa.usno.navy.mil/calculated/durdaydark?year=2026&task=0&lat=69.6492&lon=18.9553&label=Tromso&tz=1.00&tz_sign=1&submit=Get+Data | Daylight for every day of 2026 in Tromsø (69°39′ N, 18°57′ E) | 23 Dec 2026 |
| https://aa.usno.navy.mil/calculated/durdaydark?year=2026&task=0&lat=1.2897&lon=103.8501&label=Singapore&tz=8.00&tz_sign=1&submit=Get+Data | Daylight for every day of 2026 in Singapore | 23 Dec 2026 |
| https://www.timeanddate.com/sun/norway/tromso?month=1&year=2026 (all 12 months) | Same 24 dates for Tromsø, independently calculated, including the days with no sunrise or no sunset | 23 Dec 2026 |
| https://www.timeanddate.com/sun/singapore/singapore?month=1&year=2026 (all 12 months) | Same 24 dates for Singapore | 23 Dec 2026 |

**Notes**
- Every value agrees between the two calculators to within one minute. The USNO rounds to whole minutes.
- 0 means the sun does not rise that day. 24 means it does not set.
- Singapore ranges only from 12.05 to 12.20 hours. Set the y axis from 0 to 24 so its bars read as steady, not flat at the bottom.

### 2. `scroll-bar`

- **Chart:** `scrollbar2d`, builder `scroll` in `src/lib/builders/cartesian.ts`.
- **Topic:** The temperature at which 24 metals melt and the temperature at which they boil, ranked from the highest melting point to the lowest.
- **Why it fits:** It is a long ranked list with two measures in the same unit, which is what horizontal scrolling bars are for. Osmium melts at 3,033 °C. Mercury melts at −39 °C, so it is liquid at room temperature. Tin melts at 232 °C but does not boil until 2,602 °C.

**Suggested copy**
- Caption: `Melting and boiling points of 24 metals`
- Subtitle: `Source: Los Alamos National Laboratory, WebElements`
- X axis: `Metal`. Y axis: `Temperature`.
- Number suffix: ` °C`. Leave the axis minimum automatic so mercury's melting point, below zero, shows.

**Data** (°C, the Los Alamos values converted from kelvin and rounded to whole degrees, halves up; ordered by melting point)

```json
{
  "categories": ["Osmium", "Tantalum", "Molybdenum", "Niobium", "Ruthenium", "Hafnium", "Rhodium", "Vanadium", "Chromium", "Platinum", "Titanium", "Palladium", "Iron", "Cobalt", "Manganese", "Silver", "Magnesium", "Zinc", "Lead", "Tin", "Lithium", "Sodium", "Potassium", "Mercury"],
  "series": [
    {"name": "Melting point", "values": [3033, 3017, 2623, 2477, 2334, 2233, 1964, 1910, 1907, 1768, 1668, 1555, 1538, 1495, 1246, 962, 650, 420, 327, 232, 181, 98, 64, -39]},
    {"name": "Boiling point", "values": [5008, 5458, 4639, 4744, 4150, 4603, 3695, 3407, 2671, 3825, 3287, 2963, 2861, 2927, 2061, 2162, 1090, 907, 1749, 2602, 1344, 883, 758, 357]}
  ]
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://www.lanl.gov/science-engineering/periodic-table/element/osmium (and the page for each of the other 23 metals) | Los Alamos National Laboratory's periodic table: melting and boiling point of every metal, in kelvin. For example, iron melts at 1,811 K and boils at 3,134 K | 23 Dec 2026 |
| https://www.webelements.com/osmium/thermochemistry.html (and the page for each of the other 23 metals) | WebElements: melting and boiling point of every metal, in kelvin and °C. For example, iron melts at 1,538 °C and boils at 2,861 °C | 23 Dec 2026 |
| https://pubchem.ncbi.nlm.nih.gov/rest/pug_view/data/element/26/JSON (and the other 23 elements) | PubChem (NIH) shows the Los Alamos values beside Jefferson Lab's; used only as a cross-check | 23 Dec 2026 |

**Notes**
- Topic changed: the wind and solar shares rested on one compiler, Ember, and no second compiler could be reached.
- The two sources agree within 4 °C on all 48 values. The largest gap is osmium's boiling point: 5,008 °C at Los Alamos and 5,012 °C at WebElements.
- Some familiar metals are left out because the two sources give boiling points 20 or more degrees apart:
  - tungsten: 5,930 °C at Los Alamos against 5,555 °C at WebElements;
  - gold: 2,970 °C against 2,856 °C;
  - copper: 2,562 °C against 2,927 °C;
  - aluminium: 2,470 °C against 2,519 °C;
  - nickel: 2,730 °C against 2,913 °C.
- Five less familiar metals are left out for the same reason. Both sources give tungsten's melting point as 3,422 °C; only its boiling point is in doubt.
- Jefferson Lab's figures, shown in PubChem, match WebElements digit for digit where Los Alamos differs. They look like copies of one original, so Jefferson Lab is not counted as a second source.
- Mercury's melting point is below zero, so its first bar points the other way from the axis.
- `scroll-stacked-column` is also about the elements, but about their electrons, not their heat.

### 3. `scroll-line`

- **Chart:** `scrollline2d`, builder `scroll` in `src/lib/builders/cartesian.ts`.
- **Topic:** How far Venus and Mars are from Earth on the 1st and 15th of every month in 2026.
- **Why it fits:** It has two lines in one unit across 24 dates. Venus starts the year almost behind the Sun and ends it after its closest pass. Mars closes in all year.

**Suggested copy**
- Caption: `Distance from Earth to Venus and Mars in 2026`
- Subtitle: `Source: NASA JPL Horizons, Paris Observatory`
- X axis: `Date (2026)`. Y axis: `Distance from Earth (million km)`.
- Number suffix: ` M km`. Use `decimals: "1"`.

**Data** (million km at 0:00 UT, from Earth's centre to the planet's centre; rounded to one decimal)

```json
{
  "categories": ["1 Jan", "15 Jan", "1 Feb", "15 Feb", "1 Mar", "15 Mar", "1 Apr", "15 Apr", "1 May", "15 May", "1 Jun", "15 Jun", "1 Jul", "15 Jul", "1 Aug", "15 Aug", "1 Sep", "15 Sep", "1 Oct", "15 Oct", "1 Nov", "15 Nov", "1 Dec", "15 Dec"],
  "series": [
    {"name": "Venus", "values": [255.8, 255.8, 254.3, 251.7, 247.9, 242.8, 234.7, 226.5, 215.2, 203.7, 187.9, 173.6, 156.0, 139.9, 119.7, 103.0, 82.9, 67.4, 52.0, 43.0, 41.9, 49.5, 63.8, 78.6]},
    {"name": "Mars", "values": [360.6, 358.7, 355.9, 353.2, 350.3, 347.2, 343.3, 340.0, 335.9, 332.0, 326.7, 321.7, 315.1, 308.4, 298.8, 289.6, 276.8, 264.7, 249.1, 234.1, 214.3, 196.8, 176.2, 157.9]}
  ]
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://ssd.jpl.nasa.gov/api/horizons.api?format=text&COMMAND='299'&EPHEM_TYPE='OBSERVER'&CENTER='500@399'&START_TIME='2026-01-01'&STOP_TIME='2026-12-31'&STEP_SIZE='1%20d'&QUANTITIES='20' (and COMMAND='499' for Mars) | NASA JPL Horizons, ephemeris DE441: distance from Earth's centre for every day of 2026 | 23 Dec 2026 |
| https://ssp.imcce.fr/webservices/miriade/api/ephemcc.php?-name=p:Venus&-ep=2026-01-01T00:00:00&-nbd=365&-step=1d&-observer=@500&-theory=INPOP&-mime=json (and -name=p:Mars) | Paris Observatory's IMCCE Miriade service, with its own ephemeris INPOP21a: the same 730 daily distances, all within 0.000000002 AU (300 m) of JPL's | 23 Dec 2026 |

**Notes**
- Topic changed: the exoplanet running total changes every week, and it was one of three exoplanet demos.
- The two ephemerides are built independently, one in Pasadena and one in Paris. They agree to the first decimal on every date shown.
- Venus is closest on 25 October, at 40.8 million km (0.2728 AU in both). On 1 January it sits almost behind the Sun, 255.8 million km away.
- Mars comes 2.3 times closer during 2026. It keeps closing in until 20 February 2027, at 101.4 million km (0.6779 AU in both).
- Distances are from Earth's centre. A different hour on the same day changes Venus's distance by up to about 1 million km in autumn.

### 4. `scroll-area`

- **Chart:** `scrollarea2d`, builder `scroll` in `src/lib/builders/cartesian.ts`.
- **Topic:** How many countries were party to the Antarctic Treaty at the end of each year since it came into force on 23 June 1961. It is split into consultative parties, which take decisions, and non-consultative parties, which attend but do not vote.
- **Why it fits:** Two counts in one unit build up over 65 years, which the areas show well. Consultative parties grew from 12 to 29 and the others from 1 to 29. In 2024 the two groups drew level, so 58 countries now agree to keep Antarctica for peace and science.

**Suggested copy**
- Caption: `Countries in the Antarctic Treaty, 1961–2025`
- Subtitle: `Source: Antarctic Treaty Secretariat, US State Department`
- X axis: `Year (count at year end)`. Y axis: `Parties`.
- No prefix or suffix. The areas overlap rather than stack, so give both some transparency (alpha about 60).

**Data** (countries party to the treaty on 31 December of each year)

```json
{"categories": ["1961", "1962", "1963", "1964", "1965", "1966", "1967", "1968", "1969", "1970", "1971", "1972", "1973", "1974", "1975", "1976", "1977", "1978", "1979", "1980", "1981", "1982", "1983", "1984", "1985", "1986", "1987", "1988", "1989", "1990", "1991", "1992", "1993", "1994", "1995", "1996", "1997", "1998", "1999", "2000", "2001", "2002", "2003", "2004", "2005", "2006", "2007", "2008", "2009", "2010", "2011", "2012", "2013", "2014", "2015", "2016", "2017", "2018", "2019", "2020", "2021", "2022", "2023", "2024", "2025"], "series": [{"name": "Consultative parties", "values": [12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 13, 13, 13, 13, 14, 14, 16, 16, 18, 18, 20, 22, 25, 26, 26, 26, 26, 26, 26, 26, 26, 27, 27, 27, 27, 27, 27, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 29, 29, 29, 29, 29, 29, 29, 29, 29, 29, 29, 29]}, {"name": "Non-consultative parties", "values": [1, 2, 2, 2, 3, 3, 4, 4, 4, 4, 5, 5, 5, 6, 7, 7, 6, 7, 8, 9, 11, 12, 12, 16, 14, 15, 17, 16, 14, 13, 14, 14, 16, 16, 16, 17, 17, 16, 17, 17, 18, 18, 18, 17, 17, 18, 18, 19, 19, 20, 21, 22, 22, 21, 24, 24, 24, 24, 25, 25, 25, 26, 27, 29, 29]}]}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://www.ats.aq/devAS/Parties?lang=e | Antarctic Treaty Secretariat: all 58 parties, with the date the treaty entered into force for each and the date each gained consultative status. 29 are consultative and 29 non-consultative | 23 Dec 2026 |
| https://www.state.gov/wp-content/uploads/2025/04/website-1-Antarctic-Treaty.pdf | US State Department, the depositary (most recent action 11 Dec 2024): the same accession year for all 46 countries that joined after the 12 signatories. Its notes give Czechoslovakia's accession (14 June 1962), East Germany's (19 November 1974) and German unity (3 October 1990) | 23 Dec 2026 |
| https://www.coolantarctica.com/Antarctica%20fact%20file/science/antarctic-treaty-countries.php | Independent list of the date each of the 17 later consultative parties gained that status. The years match the Secretariat's for all 17 | 23 Dec 2026 |
| https://discovery.ucl.ac.uk/id/eprint/10203169/ | Hughes et al., on attaining consultative status: Poland was first, in 1977. The paper confirms six of the 17 years | 23 Dec 2026 |
| https://s3.amazonaws.com/Antarctica/AJUS/AJUSvXXIIIn1.pdf | NSF, Antarctic Journal of the United States, March 1988: "As of October 1987, there are 20 consultative nations" and 17 acceding nations, which match the 1987 values | 23 Dec 2026 |
| https://www.klima-warnsignale.uni-hamburg.de/wp-content/uploads/pdf/de/polarregionen/warnsignal_klima-polarregionen-kapitel-5_1.pdf | Universität Hamburg: East Germany joined in 1974 and West Germany in 1979. West Germany became consultative in 1981 and East Germany in 1987 | 23 Dec 2026 |
| https://treatydatabase.overheid.nl/en/Treaty/Details/006926_p | Netherlands treaty database: Czechoslovakia acceded on 14 June 1962, and the Czech Republic and Slovakia succeeded on 1 January 1993 | 23 Dec 2026 |

**Notes**
- Topic changed: the solar and wind capacity series rested on one compiler (IRENA), and energy data recurs in other demos.
- Counts are taken at year end. The 12 original signatories ratified in 1960 and 1961, but the treaty came into force for all of them on 23 June 1961, so the series starts in 1961.
- Two parties no longer exist and are counted while they did. Czechoslovakia joined in 1962. The Czech Republic and Slovakia replaced it on 1 January 1993.
- East Germany joined in 1974 and became consultative in 1987. It merged into Germany on 3 October 1990, so the consultative count goes from 27 to 26 that year.
- Papua New Guinea's succession was deposited on 16 March 1981 and backdated to its independence in 1975. It is counted from 1981, the date both lists show.
- The two lists differ by a few days for Finland (20 or 9 October 1989) and for Bulgaria (5 June or 25 May 1998). The years agree, so the yearly counts are unaffected.
- No country joined in 2025 or 2026 up to 23 December 2026. Check the Secretariat's list before publishing.

### 5. `scroll-stacked-column`

- **Chart:** `scrollstackedcolumn2d`, builder `scroll` in `src/lib/builders/cartesian.ts`.
- **Topic:** How the electrons of each atom from hydrogen (1) to krypton (36) are spread across its shells.
- **Why it fits:** Each column is a total with a breakdown, across 36 categories that need scrolling. Every total equals the element's atomic number. The third shell grows again from scandium, and chromium and copper break the pattern.

**Suggested copy**
- Caption: `Electrons in each shell, hydrogen to krypton`
- Subtitle: `Source: NIST, WebElements`
- X axis: `Element`. Y axis: `Electrons`.
- No prefix or suffix. Keep `showSum: "1"` so each column shows the atomic number. Hide value labels of 0.

**Data** (ground state of each neutral atom; four series, the builder currently passes two; `detail` gives the full names for tooltips and the table)

```json
{"categories": ["H", "He", "Li", "Be", "B", "C", "N", "O", "F", "Ne", "Na", "Mg", "Al", "Si", "P", "S", "Cl", "Ar", "K", "Ca", "Sc", "Ti", "V", "Cr", "Mn", "Fe", "Co", "Ni", "Cu", "Zn", "Ga", "Ge", "As", "Se", "Br", "Kr"], "series": [{"name": "1st shell (K)", "values": [1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2]}, {"name": "2nd shell (L)", "values": [0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8]}, {"name": "3rd shell (M)", "values": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 8, 8, 9, 10, 11, 13, 13, 14, 15, 16, 18, 18, 18, 18, 18, 18, 18, 18]}, {"name": "4th shell (N)", "values": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 2, 2, 2, 1, 2, 2, 2, 2, 1, 2, 3, 4, 5, 6, 7, 8]}], "detail": {"head": "Element", "values": ["Hydrogen", "Helium", "Lithium", "Beryllium", "Boron", "Carbon", "Nitrogen", "Oxygen", "Fluorine", "Neon", "Sodium", "Magnesium", "Aluminium", "Silicon", "Phosphorus", "Sulfur", "Chlorine", "Argon", "Potassium", "Calcium", "Scandium", "Titanium", "Vanadium", "Chromium", "Manganese", "Iron", "Cobalt", "Nickel", "Copper", "Zinc", "Gallium", "Germanium", "Arsenic", "Selenium", "Bromine", "Krypton"]}}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://physics.nist.gov/cgi-bin/ASD/ie.pl?spectra=H-Kr&submit=Retrieve+Data&units=1&format=0&order=0&at_num_out=on&sp_name_out=on&ion_charge_out=on&el_name_out=on&shells_out=on&level_out=on&e_out=0 | NIST Atomic Spectra Database: the ground-state configuration of every neutral atom from hydrogen to krypton, such as [Ar] 3d5 4s for chromium | 23 Dec 2026 |
| https://www.webelements.com/chromium/atoms.html (and the same page for the other 35 elements) | WebElements (Mark Winter, University of Sheffield): the shell structure of each element, such as 2.8.13.1 for chromium. All 36 match NIST | 23 Dec 2026 |

**Notes**
- Topic changed: exoplanet counts change every week, and this was one of three exoplanet demos.
- Each total is the atomic number, from 1 for hydrogen to 36 for krypton.
- Chromium (2.8.13.1) and copper (2.8.18.1) break the pattern. Each moves an electron from the fourth shell into the third, because a half-full or full inner set is more stable.
- The fourth shell starts at potassium, before the third shell is full. The third shell then fills from scandium to zinc.
- PubChem (NIH) gives the same configurations for chromium and copper, a third check.

### 6. `scroll-stacked-bar`

- **Chart:** `scrollstackedbar2d`, builder `scroll` in `src/lib/builders/cartesian.ts`.
- **Topic:** Medals by colour for the 25 highest-ranked nations at the Paris 2024 Olympic Games.
- **Why it fits:** A long list of named items where each bar is a total split into parts. Ranking follows the official table, which orders nations by gold first.

**Suggested copy**
- Caption: `Paris 2024 Olympic medals, top 25 nations`
- Subtitle: `Source: IOC, Olympedia`
- X axis: `Nation`. Y axis: `Medals`.
- No prefix or suffix. Colour each series as its medal.

**Data** (three series; the builder currently passes two)

```json
{
  "categories": ["United States", "China", "Japan", "Australia", "France", "Netherlands", "Great Britain", "Republic of Korea", "Italy", "Germany", "New Zealand", "Canada", "Uzbekistan", "Hungary", "Spain", "Sweden", "Kenya", "Norway", "Ireland", "Brazil", "Iran", "Ukraine", "Romania", "Georgia", "Belgium"],
  "series": [
    {"name": "Gold", "values": [40, 40, 20, 18, 16, 15, 14, 13, 12, 12, 10, 9, 8, 6, 5, 4, 4, 4, 4, 3, 3, 3, 3, 3, 3]},
    {"name": "Silver", "values": [44, 27, 12, 19, 26, 7, 22, 9, 13, 13, 7, 7, 2, 7, 4, 4, 2, 1, 0, 7, 6, 5, 4, 3, 1]},
    {"name": "Bronze", "values": [42, 24, 13, 16, 22, 12, 29, 10, 15, 8, 3, 11, 3, 6, 9, 3, 5, 3, 3, 10, 3, 4, 2, 1, 6]}
  ]
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://www.olympics.com/en/olympic-games/paris-2024/medals | Official IOC medal table; every value for these 25 nations | 23 Dec 2026 |
| https://www.olympedia.org/editions/63 | Independent Olympic database; identical values for all 25 nations | 23 Dec 2026 |

**Notes**
- The two tables match for every nation in the top 25.
- The United States and China both won 40 golds. The United States ranks first on silver.
- The IOC calls the Iran team "Islamic Rep. of Iran". The short name is used here to keep labels readable.

### 7. `scroll-stacked-grouped-column`

- **Chart:** `scrollmsstackedcolumn2d`, builder `scrollStackedGrouped(false)` in `src/lib/builders/combination.ts`.
- **Topic:** The two main ozone-depleting CFCs in the air each year from 2002 to 2025, as measured by two independent networks, NOAA and AGAGE.
- **Why it fits:** 24 years, each with two groups (one per network), and each group a stack of two gases. It matches the demo's 24 categories and two-by-two structure. The two columns of each year look like twins, which is the point: two networks, one answer, both shrinking.

**Suggested copy**
- Caption: `CFCs in the air, measured by two networks`
- Subtitle: `Source: NOAA, AGAGE`
- X axis: `Year`. Y axis: `Concentration (parts per trillion)`.
- Number suffix: ` ppt`. Use `decimals: "1"`. Give each gas one colour in both networks, with the AGAGE stack a lighter shade.

**Data** (yearly global means in parts per trillion of dry air, rounded to one decimal)

```json
{"categories": ["2002", "2003", "2004", "2005", "2006", "2007", "2008", "2009", "2010", "2011", "2012", "2013", "2014", "2015", "2016", "2017", "2018", "2019", "2020", "2021", "2022", "2023", "2024", "2025"], "groups": [{"name": "NOAA network", "series": [{"name": "NOAA, CFC-12", "values": [543.2, 542.8, 542.4, 541.6, 540.1, 537.9, 535.5, 533.0, 529.6, 526.9, 524.2, 520.9, 518.4, 515.6, 512.3, 508.6, 505.6, 501.3, 497.2, 493.3, 489.6, 485.4, 481.5, 476.9]}, {"name": "NOAA, CFC-11", "values": [255.8, 253.4, 251.3, 249.2, 247.2, 245.0, 242.9, 241.1, 239.2, 237.2, 235.2, 233.5, 232.1, 231.0, 230.0, 229.0, 228.2, 226.4, 223.9, 221.7, 219.5, 217.1, 214.5, 211.6]}]}, {"name": "AGAGE network", "series": [{"name": "AGAGE, CFC-12", "values": [544.2, 544.2, 543.8, 543.2, 541.6, 539.4, 537.3, 534.8, 532.3, 529.7, 526.9, 524.1, 521.6, 518.3, 514.6, 511.5, 508.5, 504.6, 500.7, 496.8, 493.1, 489.2, 485.2, 481.2]}, {"name": "AGAGE, CFC-11", "values": [255.5, 253.6, 251.7, 249.5, 247.2, 245.2, 243.3, 241.4, 239.6, 237.3, 235.4, 233.7, 232.3, 230.8, 229.4, 228.3, 227.4, 226.0, 223.8, 221.5, 219.1, 216.5, 213.9, 211.3]}]}]}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://gml.noaa.gov/aftp/data/hats/cfcs/cfc11/combined/HATS_global_F11.txt | NOAA Global Monitoring Laboratory, combined data set: monthly global mean CFC-11, 1977 to June 2026. Each yearly value above is the average of the year's 12 months | 23 Dec 2026 |
| https://gml.noaa.gov/aftp/data/hats/cfcs/cfc12/combined/HATS_global_F12.txt | The same for CFC-12 | 23 Dec 2026 |
| https://doi.org/10.5281/zenodo.21924959 | AGAGE data release of 14 August 2026 (files `CFC-11_Global_annual_mole_fraction.csv` and `CFC-12_Global_annual_mole_fraction.csv`): yearly global means to 2025. Every value is within 0.9% of NOAA's | 23 Dec 2026 |
| https://gml.noaa.gov/hats/combined/CFC11.html | NOAA's description of how the combined global mean is built from its stations | 23 Dec 2026 |

**Notes**
- Topic changed: the Olympians pair rested on Olympedia alone, and the Olympics already appear in two other demos.
- The networks run separate stations and instruments, each on its own calibration scale. For CFC-11 they differ by 0.33% at most (2018). For CFC-12 they differ by 0.9% at most (2025: 476.9 against 481.2).
- NOAA publishes monthly global means, so its yearly values are averages of 12 months. AGAGE publishes yearly means directly.
- CFC-12 levelled off around 2002 and has fallen every year since. CFC-11 fell every year.
- The first plan stacked CFCs against their temporary replacements, the HCFCs. NOAA publishes no yearly global means for HCFCs, so they could not be checked twice. Carbon tetrachloride differs between the networks by up to 3.5%, so it was left out too.
- NOAA updates its file every month, so recent values can move by a few tenths. Recheck before publishing.

### 8. `scroll-stacked-grouped-column-line`

- **Chart:** `scrollmsstackedcolumn2dlinedy`, builder `scrollStackedGrouped(true)` in `src/lib/builders/combination.ts`.
- **Topic:** The same CFC columns as `scroll-stacked-grouped-column`, plus a line for how far the two gases together have fallen since 2002.
- **Why it fits:** The line is a rate on its own axis, which is the point of this variant. It climbs from 0% to 13.8% by 2025. The pair teaches the difference between the two variants on identical columns.

**Suggested copy**
- Caption: `CFCs in the air, and how far they have fallen`
- Subtitle: `Source: NOAA, AGAGE`
- X axis: `Year`. Primary y axis: `Concentration (parts per trillion)`. Secondary y axis: `Fall since 2002 (%)`.
- Primary suffix: ` ppt`. Secondary suffix: `%`. Set `sYAxisMinValue: "0"` and `sYAxisMaxValue: "15"`.

**Data** (columns as in `scroll-stacked-grouped-column`, plus the line, worked out from NOAA's values of both gases together)

```json
{"categories": ["2002", "2003", "2004", "2005", "2006", "2007", "2008", "2009", "2010", "2011", "2012", "2013", "2014", "2015", "2016", "2017", "2018", "2019", "2020", "2021", "2022", "2023", "2024", "2025"], "line": {"name": "Fall since 2002, both CFCs (%)", "axis": "secondary", "values": [0.0, 0.4, 0.7, 1.0, 1.5, 2.0, 2.6, 3.1, 3.8, 4.4, 5.0, 5.6, 6.1, 6.6, 7.1, 7.7, 8.2, 8.9, 9.8, 10.5, 11.3, 12.1, 12.9, 13.8]}}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://gml.noaa.gov/aftp/data/hats/cfcs/cfc11/combined/HATS_global_F11.txt | NOAA monthly global mean CFC-11, behind the columns and the line | 23 Dec 2026 |
| https://gml.noaa.gov/aftp/data/hats/cfcs/cfc12/combined/HATS_global_F12.txt | NOAA monthly global mean CFC-12, behind the columns and the line | 23 Dec 2026 |
| https://doi.org/10.5281/zenodo.21924959 | AGAGE yearly global means. Worked out the same way, AGAGE's fall since 2002 is within 0.4 points of NOAA's in every year (13.4% by 2025) | 23 Dec 2026 |

**Notes**
- Topic changed: the Olympians pair rested on Olympedia alone, and the Olympics already appear in two other demos.
- The line adds CFC-11 and CFC-12 for each year and compares the sum with 2002 (799.0 ppt in NOAA's data).
- A rising line is good news here. It is the Montreal Protocol at work.

### 9. `scroll-combination`

- **Chart:** `scrollcombi2d`, builder `scrollCombi` in `src/lib/builders/combination.ts`.
- **Topic:** Hours of sunshine in every month from 1967 to 1984 at the Radcliffe Observatory in Oxford, one of Britain's oldest weather stations. Columns show each month. A line shows the average over the latest 12 months.
- **Why it fits:** 216 months of one measure in two forms on one axis, the same shape and length as before. The columns rise and fall with the seasons, and the line shows the long sunny summers of 1975 and 1976. June 1975 is the sunniest month, at 301 hours.

**Suggested copy**
- Caption: `Oxford's sunshine, month by month, 1967–1984`
- Subtitle: `Source: University of Oxford, Met Office`
- X axis: `Month`. Y axis: `Sunshine (hours)`.
- Number suffix: ` h`. Use `decimals: "1"`.

**Data** (216 months; the line is the mean of that month and the 11 before it)

```json
{
  "categories": ["Jan 1967","Feb 1967","Mar 1967","Apr 1967","May 1967","Jun 1967","Jul 1967","Aug 1967","Sep 1967","Oct 1967","Nov 1967","Dec 1967","Jan 1968","Feb 1968","Mar 1968","Apr 1968","May 1968","Jun 1968","Jul 1968","Aug 1968","Sep 1968","Oct 1968","Nov 1968","Dec 1968","Jan 1969","Feb 1969","Mar 1969","Apr 1969","May 1969","Jun 1969","Jul 1969","Aug 1969","Sep 1969","Oct 1969","Nov 1969","Dec 1969","Jan 1970","Feb 1970","Mar 1970","Apr 1970","May 1970","Jun 1970","Jul 1970","Aug 1970","Sep 1970","Oct 1970","Nov 1970","Dec 1970","Jan 1971","Feb 1971","Mar 1971","Apr 1971","May 1971","Jun 1971","Jul 1971","Aug 1971","Sep 1971","Oct 1971","Nov 1971","Dec 1971","Jan 1972","Feb 1972","Mar 1972","Apr 1972","May 1972","Jun 1972","Jul 1972","Aug 1972","Sep 1972","Oct 1972","Nov 1972","Dec 1972","Jan 1973","Feb 1973","Mar 1973","Apr 1973","May 1973","Jun 1973","Jul 1973","Aug 1973","Sep 1973","Oct 1973","Nov 1973","Dec 1973","Jan 1974","Feb 1974","Mar 1974","Apr 1974","May 1974","Jun 1974","Jul 1974","Aug 1974","Sep 1974","Oct 1974","Nov 1974","Dec 1974","Jan 1975","Feb 1975","Mar 1975","Apr 1975","May 1975","Jun 1975","Jul 1975","Aug 1975","Sep 1975","Oct 1975","Nov 1975","Dec 1975","Jan 1976","Feb 1976","Mar 1976","Apr 1976","May 1976","Jun 1976","Jul 1976","Aug 1976","Sep 1976","Oct 1976","Nov 1976","Dec 1976","Jan 1977","Feb 1977","Mar 1977","Apr 1977","May 1977","Jun 1977","Jul 1977","Aug 1977","Sep 1977","Oct 1977","Nov 1977","Dec 1977","Jan 1978","Feb 1978","Mar 1978","Apr 1978","May 1978","Jun 1978","Jul 1978","Aug 1978","Sep 1978","Oct 1978","Nov 1978","Dec 1978","Jan 1979","Feb 1979","Mar 1979","Apr 1979","May 1979","Jun 1979","Jul 1979","Aug 1979","Sep 1979","Oct 1979","Nov 1979","Dec 1979","Jan 1980","Feb 1980","Mar 1980","Apr 1980","May 1980","Jun 1980","Jul 1980","Aug 1980","Sep 1980","Oct 1980","Nov 1980","Dec 1980","Jan 1981","Feb 1981","Mar 1981","Apr 1981","May 1981","Jun 1981","Jul 1981","Aug 1981","Sep 1981","Oct 1981","Nov 1981","Dec 1981","Jan 1982","Feb 1982","Mar 1982","Apr 1982","May 1982","Jun 1982","Jul 1982","Aug 1982","Sep 1982","Oct 1982","Nov 1982","Dec 1982","Jan 1983","Feb 1983","Mar 1983","Apr 1983","May 1983","Jun 1983","Jul 1983","Aug 1983","Sep 1983","Oct 1983","Nov 1983","Dec 1983","Jan 1984","Feb 1984","Mar 1984","Apr 1984","May 1984","Jun 1984","Jul 1984","Aug 1984","Sep 1984","Oct 1984","Nov 1984","Dec 1984"],
  "series": [
    {"name": "Sunshine in the month", "renderAs": "column", "values": [64.2, 88.2, 174.6, 130.8, 184.2, 232.0, 234.4, 167.1, 116.5, 95.1, 69.2, 70.6, 50.0, 54.0, 148.5, 184.5, 155.0, 206.6, 136.2, 124.0, 114.9, 66.5, 47.9, 35.9, 40.0, 78.1, 70.5, 221.3, 161.9, 276.9, 243.8, 157.5, 97.4, 112.0, 84.6, 35.6, 34.5, 115.9, 120.8, 132.7, 224.8, 270.9, 192.4, 185.6, 157.3, 106.2, 64.7, 43.8, 42.1, 69.5, 106.0, 122.9, 228.9, 143.5, 259.3, 134.2, 166.5, 135.2, 102.0, 29.8, 41.8, 27.3, 144.0, 117.6, 141.9, 150.4, 168.7, 160.9, 129.1, 91.6, 80.6, 47.6, 38.8, 74.1, 150.7, 167.7, 168.0, 249.5, 171.1, 192.0, 153.9, 95.1, 89.1, 62.9, 56.3, 58.3, 101.7, 142.1, 191.4, 206.2, 187.8, 198.7, 146.5, 105.4, 52.9, 58.8, 44.7, 57.8, 72.7, 131.4, 159.1, 301.0, 242.4, 218.6, 147.0, 120.7, 85.1, 34.4, 70.3, 42.6, 107.8, 148.7, 172.0, 261.4, 254.2, 257.4, 118.2, 43.6, 54.1, 58.6, 35.4, 74.4, 87.2, 157.9, 217.5, 123.2, 193.6, 123.4, 101.8, 107.3, 102.4, 45.2, 53.6, 58.9, 128.1, 113.6, 202.8, 171.7, 146.4, 157.4, 159.3, 87.5, 77.3, 34.3, 72.0, 67.3, 92.9, 126.4, 190.9, 166.6, 192.2, 167.4, 171.0, 117.0, 70.0, 59.7, 84.0, 58.8, 86.7, 165.4, 228.7, 186.7, 168.9, 169.0, 136.4, 111.8, 61.4, 64.4, 50.9, 75.3, 57.8, 110.4, 98.3, 122.8, 129.0, 199.8, 157.3, 101.9, 43.7, 57.5, 55.0, 33.8, 144.7, 164.4, 187.2, 148.4, 151.4, 159.8, 141.0, 66.3, 68.5, 60.4, 54.9, 74.0, 89.5, 150.5, 126.8, 180.3, 257.5, 214.5, 92.4, 119.7, 44.3, 62.9, 86.1, 66.0, 48.8, 236.8, 143.4, 244.3, 249.4, 199.8, 99.6, 88.6, 53.8, 57.6]},
    {"name": "12-month average", "renderAs": "line", "values": [120.2, 124.1, 128.5, 132.6, 128.4, 131.1, 138.2, 136.4, 132.1, 132.5, 133.2, 135.6, 134.4, 131.5, 129.4, 133.8, 131.4, 129.3, 121.1, 117.5, 117.4, 115.0, 113.2, 110.3, 109.5, 111.5, 105.0, 108.1, 108.6, 114.5, 123.5, 126.3, 124.8, 128.6, 131.7, 131.6, 131.2, 134.3, 138.5, 131.1, 136.4, 135.9, 131.6, 133.9, 138.9, 138.4, 136.8, 137.5, 138.1, 134.2, 133.0, 132.2, 132.5, 121.9, 127.5, 123.2, 124.0, 126.4, 129.5, 128.3, 128.3, 124.8, 128.0, 127.5, 120.3, 120.8, 113.3, 115.5, 112.4, 108.8, 107.0, 108.5, 108.2, 112.1, 112.7, 116.8, 119.0, 127.3, 127.5, 130.1, 132.1, 132.4, 133.1, 134.4, 135.9, 134.6, 130.5, 128.3, 130.3, 126.7, 128.1, 128.6, 128.0, 128.9, 125.9, 125.5, 124.5, 124.5, 122.1, 121.2, 118.5, 126.4, 131.0, 132.6, 132.7, 133.9, 136.6, 134.6, 136.7, 135.4, 138.4, 139.8, 140.9, 137.6, 138.6, 141.8, 139.4, 133.0, 130.4, 132.4, 129.5, 132.2, 130.4, 131.2, 135.0, 123.5, 118.4, 107.3, 105.9, 111.2, 115.2, 114.1, 115.6, 114.3, 117.7, 114.0, 112.8, 116.9, 112.9, 115.8, 120.6, 118.9, 116.8, 115.9, 117.4, 118.1, 115.2, 116.3, 115.3, 114.9, 118.7, 119.5, 120.5, 122.9, 122.3, 124.5, 125.5, 124.7, 124.2, 127.5, 130.6, 132.3, 130.4, 130.5, 127.6, 127.2, 126.5, 126.9, 124.1, 125.5, 123.1, 118.5, 107.6, 102.3, 99.0, 101.5, 103.3, 102.4, 101.0, 100.4, 100.7, 97.3, 104.5, 109.0, 116.4, 118.6, 120.4, 117.1, 115.7, 112.8, 114.8, 115.1, 115.1, 118.4, 113.8, 112.7, 107.6, 110.3, 119.1, 123.7, 119.6, 124.1, 122.1, 122.3, 124.9, 124.2, 120.8, 128.0, 129.4, 134.7, 134.1, 132.8, 133.4, 130.8, 131.6, 131.2]}
  ]
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://www.geog.ox.ac.uk/sites/default/files/2026-01/Oxford%20Radcliffe%20-%20monthly-sunshine-1880-to-date-%28updated-to-Dec_2025%29.csv | University of Oxford, Radcliffe Meteorological Station: monthly sunshine from a Campbell–Stokes recorder, February 1880 to December 2025. Every value used | 23 Dec 2026 |
| https://www.metoffice.gov.uk/pub/data/weather/uk/climate/stationdata/oxforddata.txt | Met Office historic station data for Oxford: the same 227 monthly totals, February 1966 to December 1984, identical to a tenth of an hour | 23 Dec 2026 |
| https://www.geog.ox.ac.uk/research/climate/rms/monthly-annual.html | The station's data page: monthly sunshine totals from 1880, from the same type of recorder throughout | 23 Dec 2026 |

**Notes**
- Topic changed: the sunspot series came from one counting centre and had no independent second source. This one is confirmed by two publishers giving identical numbers.
- The line is worked out from the confirmed months. Each point averages that month and the 11 before it, so January 1967 also uses February to December 1966.
- The two files agree for every month from 1960 to 1984. From 2017 they differ by up to 25 hours a month, and a few estimated months before that differ too. So the chart stops in 1984.
- June 1975 is the sunniest month here, at 301.0 hours. February 1972 is the dullest, at 27.3 hours.
- The 12-month average peaks at 141.8 hours in August 1976, after the long, hot summer. It is lowest, at 97.3 hours, in February 1982.

### 10. `scroll-dual-axis`

- **Chart:** `scrollcombidy2d`, builder `scrollCombiDual` in `src/lib/builders/combination.ts`.
- **Topic:** Every men's FIFA World Cup from Uruguay 1930 to North America 2026. Columns show how many teams took part and how many matches were played. A line shows the goals scored per match.
- **Why it fits:** Two counts share the primary axis and a rate sits on its own axis, which is the point of this chart. The tournament grew from 13 teams to 48. In 2026, 308 goals in 104 matches made 2.96 per match, the highest rate since 1970.

**Suggested copy**
- Caption: `Every men's World Cup, 1930–2026`
- Subtitle: `Source: FIFA, RSSSF`
- X axis: `World Cup`. Primary y axis: `Teams and matches`. Secondary y axis: `Goals per match`.
- No prefix or suffix. Use `sDecimals: "2"` and set the secondary axis from 0 to 6. Show the goals from `detail` in the tooltip.

**Data** (`detail` holds the total goals for the tooltip and the table)

```json
{"categories": ["1930", "1934", "1938", "1950", "1954", "1958", "1962", "1966", "1970", "1974", "1978", "1982", "1986", "1990", "1994", "1998", "2002", "2006", "2010", "2014", "2018", "2022", "2026"], "series": [{"name": "Teams", "axis": "primary", "values": [13, 16, 15, 13, 16, 16, 16, 16, 16, 16, 16, 24, 24, 24, 24, 32, 32, 32, 32, 32, 32, 32, 48]}, {"name": "Matches", "axis": "primary", "values": [18, 17, 18, 22, 26, 35, 32, 32, 32, 38, 38, 52, 52, 52, 52, 64, 64, 64, 64, 64, 64, 64, 104]}, {"name": "Goals per match", "axis": "secondary", "renderAs": "line", "values": [3.89, 4.12, 4.67, 4.0, 5.38, 3.6, 2.78, 2.78, 2.97, 2.55, 2.68, 2.81, 2.54, 2.21, 2.71, 2.67, 2.52, 2.3, 2.27, 2.67, 2.64, 2.69, 2.96]}], "detail": {"head": "Goals", "values": ["70", "70", "84", "88", "140", "126", "89", "89", "95", "97", "102", "146", "132", "115", "141", "171", "161", "147", "145", "171", "169", "172", "308"]}}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://api.fifa.com/api/v3/seasons?idCompetition=17 and https://api.fifa.com/api/v3/calendar/matches?idSeason=285023&idCompetition=17&count=500 (one season id per World Cup) | FIFA's own match data behind fifa.com: every score, team and match of all 23 tournaments. Totals give the teams, matches and goals above. The 2026 final was Spain 1–0 Argentina on 19 July 2026 | 23 Dec 2026 |
| https://www.rsssf.org/tablesw/worldcup.html and each final tournament page, such as https://www.rsssf.org/tables/2026f.html | Rec.Sport.Soccer Statistics Foundation: every result of every final tournament. Counting them gives the same teams, matches and goals as FIFA for all 23 tournaments; for 2026, 104 matches and 308 goals | 23 Dec 2026 |
| https://theanalyst.com/?p=253539 | Opta Analyst, 20 July 2026: "in the 104 games, 308 were scored", or 2.96 per game, the most "since 1970 (2.97)" | 23 Dec 2026 |
| https://worldsoccertalk.com/news/lionel-messi-and-kylian-mbappe-help-2026-world-cup-break-all-time-goals-record-how-it-compares-to-previous-editions/ | World Soccer Talk, 24 July 2026: total goals at every edition from 1930 to 2026, the same as above | 23 Dec 2026 |

**Notes**
- Topic changed: the ozone hole table rested on one publisher (NASA). Other agencies measure the hole with different methods, so their numbers can't confirm NASA's.
- Goals include extra time but not penalty shoot-outs, as both FIFA and RSSSF count them.
- 1938 had 15 teams because one qualified team did not take part. 1950 had 13.
- 1954 holds the record rate, 5.38 goals per match. 2026 scored 308 goals, 136 more than any earlier World Cup.
- 2026 was the first World Cup with 48 teams. Spain won it, beating Argentina 1–0 after extra time.
- The years are not evenly spaced, because no World Cup was held in 1942 or 1946. Categories make that clear.

## Pie & Donut

### 11. `pie-chart`

- **Chart:** `pie2d`, builder `pie` in `src/lib/builders/relationship.ts`.
- **Topic:** The share of Earth's crust, by weight, made of each of its most common elements.
- **Why it fits:** Five slices that add up to a whole, with one clear leader. Oxygen, which most people picture as a gas, makes up nearly half the rock beneath us.

**Suggested copy**
- Caption: `What Earth's crust is made of, by weight`
- Subtitle: `Source: Tennessee Tech, UNLV (after Mason)`
- Number suffix: `%`. Use `showPercentValues: "0"` and show the values, which are already percentages.

**Data**

```json
{
  "data": [
    {
      "label": "Oxygen",
      "value": 46.6
    },
    {
      "label": "Silicon",
      "value": 27.7
    },
    {
      "label": "Aluminium",
      "value": 8.1
    },
    {
      "label": "Iron",
      "value": 5.0
    },
    {
      "label": "All other elements",
      "value": 12.6
    }
  ],
  "note": "All other elements = calcium 3.6 + sodium 2.8 + potassium 2.6 + magnesium 2.1 + the rest 1.5"
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://sites.tntech.edu/hwleimer/geol-1040/geol-1040-lecture/abundances-of-chemical-elements-in-the-earths-crust/ | All eight leading elements and the rest, in percent by weight; oxygen 46.6 | 23 Dec 2026 |
| https://www.physics.unlv.edu/~jeffery/astro/earth/earth_crust_composition.html | Same values for the seven largest elements | 23 Dec 2026 |

**Notes**
- The UNLV page swaps magnesium and "everything else". The Tennessee Tech table adds up to 100, so its values are used.
- These figures go back to Brian Mason's classic compilation. The CRC Handbook gives slightly different ones, such as 46.1% for oxygen. Do not mix the two sets.

### 12. `donut-chart`

- **Chart:** `doughnut2d`, builder `pie` in `src/lib/builders/relationship.ts`.
- **Topic:** The gases in the air of Mars by volume, as measured by NASA's Curiosity rover in Gale Crater, with the main gas in the centre.
- **Why it fits:** Five slices and one headline number. Carbon dioxide fills 95% of the Martian air, so the other four gases share a thin arc.

**Suggested copy**
- Caption: `What the air on Mars is made of`
- Subtitle: `Source: NASA, Trainer et al. (2019)`
- Number suffix: `%`. Use `showPercentValues: "0"` and show the values, which are already percentages. Centre label: `95.1%`, with `carbon dioxide` beneath.

**Data** (percent by volume)

```json
{
  "data": [
    {"label": "Carbon dioxide", "value": 95.1},
    {"label": "Nitrogen", "value": 2.59},
    {"label": "Argon", "value": 1.94},
    {"label": "Oxygen", "value": 0.16},
    {"label": "Carbon monoxide", "value": 0.06}
  ],
  "center": {"value": "95.1%", "caption": "carbon dioxide"}
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html | NASA Mars fact sheet: the share by volume of all five gases, for example carbon dioxide 95.1% and nitrogen 2.59% | 23 Dec 2026 |
| https://public.websites.umich.edu/~atreya/Articles/seasonal_variations.pdf | Trainer et al. (2019), Journal of Geophysical Research: Planets, doi:10.1029/2019JE006175, Table 3. Annual mean mixing ratios from Curiosity's SAM instrument: carbon dioxide 0.951, nitrogen 0.0259, argon 0.0194, oxygen 0.00161, carbon monoxide 0.00058 | 23 Dec 2026 |

**Notes**
- Topic changed: the Great Lakes appeared in two demos. `bubble-chart` keeps them.
- The fact sheet rounds the paper's values. Oxygen's 0.161% becomes 0.16%, and carbon monoxide's 0.058% becomes 0.06%.
- The values are annual means from nearly five years of measurements after the 2012 landing, which is three Mars years. Nitrogen and argon rise and fall by about a tenth through the Martian year, as carbon dioxide freezes onto the winter pole and returns.
- The five gases add up to 99.85%. Trace gases such as water vapour add a few hundredths. The rest is within the uncertainty of the carbon dioxide figure, ±0.3 points.
- Oxygen and carbon monoxide are slivers at this scale. Keep their values in the tooltips and the table.

### 13. `pie-3d`

- **Chart:** `pie3d`, builder `pie` in `src/lib/builders/relationship.ts`.
- **Topic:** The 36 plays in Shakespeare's First Folio of 1623, sorted into the book's three kinds of play. Its editors, the actors John Heminge and Henry Condell, made this grouping for the first time.
- **Why it fits:** Three slices of one whole suit a 3D pie. Comedies make up the largest slice, with 14 plays. Eighteen of the 36 plays had never been printed before.

**Suggested copy**
- Caption: `The 36 plays of Shakespeare's First Folio, 1623`
- Subtitle: `Source: Folger Shakespeare Library, Bodleian Libraries`
- Number suffix: ` plays`. Labels can add each slice's share: 38.9%, 27.8% and 33.3%.

**Data**

```json
{
  "data": [
    { "label": "Comedies", "value": 14 },
    { "label": "Histories", "value": 10 },
    { "label": "Tragedies", "value": 12 }
  ]
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://www.folger.edu/what-is-a-first-folio | Folger Shakespeare Library: 36 plays, 18 of them printed for the first time. Only 35 are listed in the catalogue, because Troilus and Cressida arrived "too late"; it is printed "after Henry VIII and before Coriolanus". The page's image of the Folger copy's catalogue lists 14 comedies, 10 histories and 11 tragedies | 23 Dec 2026 |
| https://iiif.bodleian.ox.ac.uk/iiif/image/080d4764-d50b-4fac-bedc-dbe0dd4315c4/full/800,/0/default.jpg (viewer: https://firstfolio.bodleian.ox.ac.uk/book.html) | Catalogue page of the Bodleian's own copy (Arch. G c.7): the same 14 comedies, 10 histories and 11 tragedies | 23 Dec 2026 |
| https://firstfolio.bodleian.ox.ac.uk/downloads.html | Bodleian digital text: 36 plays, one file each, including "The Tragedie of Troylus and Cressida" | 23 Dec 2026 |

**Notes**
- Topic changed: the fresh-water split rested on one estimate, Shiklomanov's, and the same water stores appear in another research file.
- The catalogue names 35 plays. Troilus and Cressida is printed at the head of the tragedies, under the title "The Tragedie of Troylus and Cressida", so it is counted there. That makes 12 tragedies.
- Two copies in two libraries show the same catalogue page.
- The values are small whole numbers. Show them as counts, with percentages in the tooltip.

### 14. `donut-3d`

- **Chart:** `doughnut3d`, builder `pie` in `src/lib/builders/relationship.ts`.
- **Topic:** The salt dissolved in one kilogram of standard seawater, split into its main ions, with the total in the centre.
- **Why it fits:** Five slices and a headline total. Chloride and sodium, the two parts of table salt, make up more than 85% of the salt in the sea.

**Suggested copy**
- Caption: `The salt in a kilogram of seawater`
- Subtitle: `Source: TEOS-10 (IOC-UNESCO), Segar (AMS)`
- Number suffix: ` g`. Centre label: `35 g`, with `of salt per kg of seawater` beneath.

**Data** (grams per kilogram of seawater at salinity 35, rounded to one decimal)

```json
{
  "data": [
    {"label": "Chloride", "value": 19.4},
    {"label": "Sodium", "value": 10.8},
    {"label": "Sulfate", "value": 2.7},
    {"label": "Magnesium", "value": 1.3},
    {"label": "Calcium and potassium", "value": 0.8}
  ],
  "center": {"value": "35 g", "caption": "of salt per kg of seawater"}
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://www.teos-10.org/pubs/TEOS-10_Manual.pdf | TEOS-10 manual (IOC Manuals and Guides No. 56, UNESCO), Table D.3: each ion's share of sea salt by mass, after Millero et al. (2008). Seawater of salinity 35 holds 35.165 04 g of salt per kg. Multiplied out, that gives 19.35 g of chloride and 10.78 g of sodium, with 2.71 g of sulfate and 1.28 g of magnesium. Calcium and potassium are 0.41 g and 0.40 g | 23 Dec 2026 |
| https://geo.libretexts.org/Courses/American_Meteorological_Society/Introduction_to_Ocean_Sciences_(Segar)/05%3A_Water_and_Seawater/5.06%3A_Dissolved_Chemicals_in_Seawater | Segar, Introduction to Ocean Sciences (American Meteorological Society edition), Table 5-5, at salinity 35: chlorine 19,360 mg and sodium 10,780 mg per kg, magnesium 1,280 mg, sulfur 898 mg, calcium 412 mg and potassium 399 mg. The six major constituents make up 99.28% of the salt | 23 Dec 2026 |

**Notes**
- Topic changed: exoplanet counts change every week, and three demos used exoplanets.
- Both sources agree on every slice at one decimal.
- Segar lists sulfur rather than sulfate. 898 mg of sulfur is 2.69 g of sulfate, against 2.71 g in TEOS-10.
- Calcium and potassium share one slice: each is 0.4 g.
- The five slices add up to 35.0 g. Minor ions such as bicarbonate and bromide add about 0.2 g, which brings the total to TEOS-10's 35.17 g.

### 15. `pie-styling`

- **Chart:** `pie2d` with variant `styled`, builder `styled` in `src/lib/builders/variants.ts`.
- **Topic:** The mass of the eight planets, grouped into the four giants and the four rocky planets.
- **Why it fits:** The styled pie pulls out and patterns one leading slice. Jupiter is that slice: 71% of all planetary mass. The four rocky planets together are a thin 0.4% sliver, which the smart labels keep readable.

**Suggested copy**
- Caption: `Jupiter holds most of the planets' mass`
- Subtitle: `Source: NASA JPL, IAU`
- Number suffix: ` × 10²⁴ kg`. Use `showPercentValues: "1"` in labels so readers see 71.2%.

**Data** (10²⁴ kg, rounded to one decimal; Jupiter first so the builder pulls it out)

```json
{
  "data": [
    {
      "label": "Jupiter",
      "value": 1898.1,
      "isSliced": "1"
    },
    {
      "label": "Saturn",
      "value": 568.3
    },
    {
      "label": "Neptune",
      "value": 102.4
    },
    {
      "label": "Uranus",
      "value": 86.8
    },
    {
      "label": "Rocky planets",
      "value": 11.8
    }
  ],
  "unit": "× 10²⁴ kg"
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://ssd.jpl.nasa.gov/planets/phys_par.html | Mass of each of the eight planets, with uncertainties (Jupiter 1,898.125 × 10²⁴ kg) | 23 Dec 2026 |
| https://nssdc.gsfc.nasa.gov/planetary/factsheet/ | Planetary fact sheet with the same masses, rounded | 23 Dec 2026 |
| https://iau-a3.gitlab.io/NSFA/NSFA_cbe.html | IAU current best estimates of Sun-to-planet mass ratios. With the Sun's GM they give 1,898.5, 568.5, 102.4 and 86.8 × 10²⁴ kg for the giants and 11.8 for the rocky planets. The IAU's giant-planet values include their moons, so they run up to 0.4 higher than JPL's, and every share rounds the same | 24 Dec 2026 |

**Notes**
- Shares of the total:

  | Jupiter | Saturn | Neptune | Uranus | Rocky planets |
  | --- | --- | --- | --- | --- |
  | 71.2% | 21.3% | 3.8% | 3.3% | 0.4% |

- The rocky slice adds up the four inner planets (11.8 × 10²⁴ kg). Earth is half of it.

### 16. `multi-level-pie`

- **Chart:** `multilevelpie`, builder `multiLevelPie` in `src/lib/builders/relationship.ts`.
- **Topic:** The human reference genome, GRCh38, measured chromosome by chromosome. The inner ring splits the 22 autosomes from the two sex chromosomes. The outer ring gives each chromosome's length in million base pairs.
- **Why it fits:** It is a true two-level hierarchy where children add up to their parent. Chromosome 1 alone is 8.1% of the genome. The numbering follows size only roughly: chromosome 21 is smaller than 22, and 19 is smaller than 20.

**Suggested copy**
- Caption: `The human genome, chromosome by chromosome`
- Subtitle: `Source: NCBI, Ensembl`
- Number suffix: ` Mb`. The tooltip can spell out "million base pairs" and add each slice's share. Centre label: `3,088 Mb`.

**Data** (million base pairs, rounded to one decimal; same nesting as the builder's `category` tree)

```json
{"label": "Human genome (GRCh38)", "value": 3088.1, "category": [{"label": "Autosomes", "value": 2874.9, "category": [{"label": "Chr 1", "value": 249.0}, {"label": "Chr 2", "value": 242.2}, {"label": "Chr 3", "value": 198.3}, {"label": "Chr 4", "value": 190.2}, {"label": "Chr 5", "value": 181.5}, {"label": "Chr 6", "value": 170.8}, {"label": "Chr 7", "value": 159.3}, {"label": "Chr 8", "value": 145.1}, {"label": "Chr 9", "value": 138.4}, {"label": "Chr 10", "value": 133.8}, {"label": "Chr 11", "value": 135.1}, {"label": "Chr 12", "value": 133.3}, {"label": "Chr 13", "value": 114.4}, {"label": "Chr 14", "value": 107.0}, {"label": "Chr 15", "value": 102.0}, {"label": "Chr 16", "value": 90.3}, {"label": "Chr 17", "value": 83.3}, {"label": "Chr 18", "value": 80.4}, {"label": "Chr 19", "value": 58.6}, {"label": "Chr 20", "value": 64.4}, {"label": "Chr 21", "value": 46.7}, {"label": "Chr 22", "value": 50.8}]}, {"label": "Sex chromosomes", "value": 213.2, "category": [{"label": "Chr X", "value": 156.0}, {"label": "Chr Y", "value": 57.2}]}]}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://ftp.ncbi.nlm.nih.gov/genomes/all/GCF/000/001/405/GCF_000001405.40_GRCh38.p14/GCF_000001405.40_GRCh38.p14_assembly_report.txt | NCBI (US National Library of Medicine), GRCh38.p14 assembly report: the length of every chromosome in base pairs, for example chromosome 1 at 248,956,422 | 23 Dec 2026 |
| https://rest.ensembl.org/info/assembly/homo_sapiens?content-type=application/json | Ensembl (EMBL's European Bioinformatics Institute), assembly GRCh38.p14: identical lengths for all 24 chromosomes, to the base pair | 23 Dec 2026 |
| https://hgdownload.soe.ucsc.edu/goldenPath/hg38/bigZips/hg38.chrom.sizes | UCSC Genome Browser, hg38: identical lengths for all 24 chromosomes | 23 Dec 2026 |

**Notes**
- Topic changed: the world electricity mix rested on one compiler (Ember), and energy mixes recur in other demos.
- All three publishers serve the Genome Reference Consortium's assembly. A chromosome's length is a property of that assembly, so they match exactly.
- Each parent adds up its rounded children, so the centre reads 3,088.1 Mb. The exact total of the 24 chromosomes is 3,088,269,832 base pairs.
- Ensembl's full assembly, 3,099.75 Mb, also counts unplaced pieces and the 16,569 base pairs of mitochondrial DNA. Both are left out here.
- Lengths count the whole assembled chromosome, including stretches whose sequence is still unknown.
- The outer ring has 24 slices. Keep the labels short (`Chr 1`) and let smart labels hide the smallest ones. The tooltip gives every value.

### 17. `funnel`

- **Chart:** `funnel`, builder `pie` in `src/lib/builders/relationship.ts`.
- **Topic:** Three nested groups of people, from everyone who has travelled to the Moon down to those who rode a rover across it.
- **Why it fits:** Each stage is a subset of the one before. Artemis II added four people to the first stage in April 2026, the first new Moon travellers since 1972.

**Suggested copy**
- Caption: `People who reached the Moon, 1968–2026`
- Subtitle: `Source: NASA, Royal Museums Greenwich`
- No prefix or suffix. Use `streamlinedData: "1"`.

**Data** (three stages; the demo currently has five)

```json
{
  "data": [
    {
      "label": "Travelled to the Moon",
      "value": 28
    },
    {
      "label": "Walked on the Moon",
      "value": 12
    },
    {
      "label": "Rode the lunar rover",
      "value": 6
    }
  ]
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://science.nasa.gov/moon/moon-walkers | 24 Apollo astronauts travelled to the Moon from 1968 to 1972 and 12 walked on it. Four more (Artemis II) travelled around it in 2026 | 23 Dec 2026 |
| https://www.scientificamerican.com/article/nasa-announces-the-astronaut-crew-for-artemis-ii-lunar-flyby/ | The Artemis II crew of four would "become the 25th through 28th humans to voyage to the moon" | 23 Dec 2026 |
| https://www.nasa.gov/gallery/artemis-ii-splashdown-and-return/ | The crew of four splashed down at 8:07 p.m. EDT on 10 April 2026 | 23 Dec 2026 |
| https://www.rmg.co.uk/stories/space-astronomy/how-many-people-have-walked-on-moon | The 12 moonwalkers by mission, with the two astronauts of each of the last three landings named; Cernan and Schmitt are shown "driving in a lunar rover vehicle" | 23 Dec 2026 |
| https://nssdc.gsfc.nasa.gov/planetary/lunar/apollo_lrv.html | Three rovers were used, one each on Apollo 15, 16 and 17, by the two astronauts who landed on that mission | 23 Dec 2026 |
| https://airandspace.si.edu/collection-objects/lunar-roving-vehicle-qualification-test-unit/nasm_A19760746000 | Smithsonian: the rover was "taken to the moon on Apollo missions 15, 16, and 17" | 23 Dec 2026 |

**Notes**
- "Travelled to the Moon" counts people, not trips. Three Apollo astronauts made the journey twice.
- The third stage counts everyone who rode a rover on the Moon. The commanders sat at the controls, so the label says "rode" rather than "drove". The earlier label, "Drove a lunar rover", overstated it.
- Three stages are enough. Stages such as "orbited the Moon" are risky, because sources disagree on whether Apollo 13 and Artemis II count.

### 18. `pyramid`

- **Chart:** `pyramid`, builder `pie` in `src/lib/builders/relationship.ts`.
- **Topic:** The energy that reaches each feeding level in Silver Springs, Florida, measured by Howard Odum in the 1950s.
- **Why it fits:** A real ecological pyramid with the widest tier at the base. Only about one calorie in a thousand that plants capture reaches the top fish.

**Suggested copy**
- Caption: `Energy at each level of a Florida spring`
- Subtitle: `Source: OpenStax, SJRWMD (after Odum, 1957)`
- Number suffix: ` kcal/m²/yr`. List the tiers top first so the producers form the base.

**Data**

```json
{
  "data": [
    {
      "label": "Top carnivores (fish)",
      "value": 21
    },
    {
      "label": "Carnivores (fish)",
      "value": 383
    },
    {
      "label": "Herbivores (insects, snails)",
      "value": 3368
    },
    {
      "label": "Producers (plants)",
      "value": 20810
    }
  ],
  "unit": "kcal per m² per year"
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://openstax.org/books/biology-2e/pages/46-2-energy-flow-through-ecosystems | Energy at all four feeding levels and for decomposers, in kcal/m²/yr; producers 20,810 | 23 Dec 2026 |
| https://aws.sjrwmd.com/SJRWMD/publications/SJ2007-SP4.pdf | St. Johns River Water Management District, Fifty-Year Retrospective Study of the Ecology of Silver Springs (2006), pages 2-37 and 2-38. It reprints Odum's 1957 diagram: 20,810 for producers, 3,368 for herbivores, 383 for carnivores and 21 for top carnivores, with 5,060 for decomposers | 23 Dec 2026 |
| https://gonzo.cbl.umces.edu/documents/nutrients/EcolMod%20178_43-49.pdf | Kemp and Boynton (2004, Ecological Modelling) describe the Silver Springs study and its energy-flow diagram in kcal/m²/yr | 23 Dec 2026 |

**Notes**
- The second source reprints Odum's original 1957 figure, so it does not depend on the textbook. Page 2-37 also gives 20,810 kcal/m²/yr in its text.
- Decomposers (5,060) feed on every level, so they are not a tier. Mention them in the description if needed.
- The top tier is 0.1% of the base. FusionCharts may draw it as a sliver; that is the point of the chart.

### 19. `semi-circle-donut`

- **Chart:** `doughnut2d` with variant `semidonut`, builder `semiDonut` in `src/lib/builders/creative-pies.ts`.
- **Topic:** The four astronomical seasons of the Northern Hemisphere, from the March equinox of 2026 to the March equinox of 2027, in days, with the length of that year in the centre.
- **Why it fits:** Four shares and a headline total, which is the shape of the demo. The seasons are not equal. Summer lasts 93.65 days and winter 88.98, because Earth moves slowest when it is farthest from the Sun, in early July.

**Suggested copy**
- Caption: `Northern seasons 2026–27: summer lasts longest`
- Subtitle: `Source: US Naval Observatory, timeanddate.com`
- Number suffix: ` days`. Use `decimals: "2"`. Centre label: `365.2 days`, with `equinox to equinox` beneath.

**Data** (days, worked out from the equinox and solstice times in UTC)

```json
{
  "data": [
    {"label": "Spring", "value": 92.73},
    {"label": "Summer", "value": 93.65},
    {"label": "Autumn", "value": 89.86},
    {"label": "Winter", "value": 88.98}
  ],
  "center": {"value": "365.2 days", "caption": "equinox to equinox"}
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://aa.usno.navy.mil/api/seasons?year=2026 (and year=2027) | US Naval Observatory: equinoxes and solstices to the minute in UTC, from 20 March 2026 at 14:46 to 20 March 2027 at 20:25. Aphelion falls on 6 July 2026 at 17:30 | 23 Dec 2026 |
| https://www.timeanddate.com/calendar/seasons.html?year=2026&n=1440 | The same times in UTC, to the minute, except the March 2027 equinox at 20:24 | 23 Dec 2026 |
| https://www.timeanddate.com/astronomy/perihelion-aphelion-solstice.html | Aphelion on 6 July 2026 (19:30 local time, which is 17:30 UTC), 152,087,774 km from the Sun | 23 Dec 2026 |

**Notes**
- Topic changed: moon counts change several times a year, and no second source confirmed the December figures.
- The two sources agree to the minute, apart from one minute at the March 2027 equinox. That changes winter by less than 0.001 day.
- Each season starts at these times (UTC):

  | Season | Starts | Length |
  | --- | --- | --- |
  | Spring | 20 Mar 2026, 14:46 | 92 d 17 h 38 min |
  | Summer | 21 Jun 2026, 08:24 | 93 d 15 h 41 min |
  | Autumn | 23 Sep 2026, 00:05 | 89 d 20 h 45 min |
  | Winter | 21 Dec 2026, 20:50 | 88 d 23 h 35 min |

- The seasons here are astronomical: spring runs from the March equinox to the June solstice. Weather services use whole calendar months instead.
- Earth is farthest from the Sun on 6 July 2026, in the middle of northern summer. It moves slowest along its orbit then, so summer lasts 4.7 days longer than winter.
- In the Southern Hemisphere the names swap, so winter is the longest season there.
- The values add up to 365.22 days because of rounding. The year from equinox to equinox is 365.23 or 365.24 days, depending on the source's last minute.

### 20. `waffle-chart`

- **Chart:** `heatmap` with variant `waffle`, builder `waffle` in `src/lib/builders/creative-pies.ts`.
- **Topic:** The make-up of the universe's total energy content, in three parts.
- **Why it fits:** Three whole percentages that add up to 100. Only five squares out of a hundred are the ordinary matter that everything we can see is made of.

**Suggested copy**
- Caption: `What the universe is made of`
- Subtitle: `Source: ESA Planck, NASA`
- Number suffix: `%`. Legend: one entry per share.

**Data** (whole percentages, rounded so they add up to 100)

```json
{
  "categories": [
    "Dark energy",
    "Dark matter",
    "Ordinary matter"
  ],
  "shares": [
    68,
    27,
    5
  ]
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://www.esa.int/Science_Exploration/Space_Science/Planck/Planck_reveals_an_almost_perfect_Universe | Ordinary matter 4.9%, dark matter 26.8% | 23 Dec 2026 |
| https://science.nasa.gov/dark-energy/ | Dark energy makes up about 68.3% to 70% of the universe | 23 Dec 2026 |

**Notes**
- 4.9 + 26.8 + 68.3 = 100.0, so rounding each share to a whole number is exact enough for a waffle.
- The figures are from Planck's first release, in 2013.

## XY & Distribution

### 21. `scatter-plot`

- **Chart:** `scatter`, builder `scatter` in `src/lib/builders/distribution.ts`.
- **Topic:** Flipper length against body mass for every measured penguin of three species studied near Palmer Station, Antarctica, from 2007 to 2009.
- **Why it fits:** Three groups, as in the demo, and a clear positive relationship. Gentoo penguins form their own cloud, larger on both measures.

**Suggested copy**
- Caption: `Flipper length and body mass of 342 penguins`
- Subtitle: `Source: Palmer Station LTER, Gorman et al. 2014`
- X axis: `Flipper length (mm)`. Y axis: `Body mass (g)`.
- No prefix. Set `xAxisMinValue: "170"` and `yAxisMinValue: "2500"`.

**Data** (each point is `[flipper mm, body mass g]`; two birds without measurements are left out)

```json
{
  "series": [
    {"name": "Adélie", "points": [[181, 3750], [186, 3800], [195, 3250], [193, 3450], [190, 3650], [181, 3625], [195, 4675], [193, 3475], [190, 4250], [186, 3300], [180, 3700], [182, 3200], [191, 3800], [198, 4400], [185, 3700], [195, 3450], [197, 4500], [184, 3325], [194, 4200], [174, 3400], [180, 3600], [189, 3800], [185, 3950], [180, 3800], [187, 3800], [183, 3550], [187, 3200], [172, 3150], [180, 3950], [178, 3250], [178, 3900], [188, 3300], [184, 3900], [195, 3325], [196, 4150], [190, 3950], [180, 3550], [181, 3300], [184, 4650], [182, 3150], [195, 3900], [186, 3100], [196, 4400], [185, 3000], [190, 4600], [182, 3425], [179, 2975], [190, 3450], [191, 4150], [186, 3500], [188, 4300], [190, 3450], [200, 4050], [187, 2900], [191, 3700], [186, 3550], [193, 3800], [181, 2850], [194, 3750], [185, 3150], [195, 4400], [185, 3600], [192, 4050], [184, 2850], [192, 3950], [195, 3350], [188, 4100], [190, 3050], [198, 4450], [190, 3600], [190, 3900], [196, 3550], [197, 4150], [190, 3700], [195, 4250], [191, 3700], [184, 3900], [187, 3550], [195, 4000], [189, 3200], [196, 4700], [187, 3800], [193, 4200], [191, 3350], [194, 3550], [190, 3800], [189, 3500], [189, 3950], [190, 3600], [202, 3550], [205, 4300], [185, 3400], [186, 4450], [187, 3300], [208, 4300], [190, 3700], [196, 4350], [178, 2900], [192, 4100], [192, 3725], [203, 4725], [183, 3075], [190, 4250], [193, 2925], [184, 3550], [199, 3750], [190, 3900], [181, 3175], [197, 4775], [198, 3825], [191, 4600], [193, 3200], [197, 4275], [191, 3900], [196, 4075], [188, 2900], [199, 3775], [189, 3350], [189, 3325], [187, 3150], [198, 3500], [176, 3450], [202, 3875], [186, 3050], [199, 4000], [191, 3275], [195, 4300], [191, 3050], [210, 4000], [190, 3325], [197, 3500], [193, 3500], [199, 4475], [187, 3425], [190, 3900], [191, 3175], [200, 3975], [185, 3400], [193, 4250], [193, 3400], [187, 3475], [188, 3050], [190, 3725], [192, 3000], [185, 3650], [190, 4250], [184, 3475], [195, 3450], [193, 3750], [187, 3700], [201, 4000]]},
    {"name": "Chinstrap", "points": [[192, 3500], [196, 3900], [193, 3650], [188, 3525], [197, 3725], [198, 3950], [178, 3250], [197, 3750], [195, 4150], [198, 3700], [193, 3800], [194, 3775], [185, 3700], [201, 4050], [190, 3575], [201, 4050], [197, 3300], [181, 3700], [190, 3450], [195, 4400], [181, 3600], [191, 3400], [187, 2900], [193, 3800], [195, 3300], [197, 4150], [200, 3400], [200, 3800], [191, 3700], [205, 4550], [187, 3200], [201, 4300], [187, 3350], [203, 4100], [195, 3600], [199, 3900], [195, 3850], [210, 4800], [192, 2700], [205, 4500], [210, 3950], [187, 3650], [196, 3550], [196, 3500], [196, 3675], [201, 4450], [190, 3400], [212, 4300], [187, 3250], [198, 3675], [199, 3325], [201, 3950], [193, 3600], [203, 4050], [187, 3350], [197, 3450], [191, 3250], [203, 4050], [202, 3800], [194, 3525], [206, 3950], [189, 3650], [195, 3650], [207, 4000], [202, 3400], [193, 3775], [210, 4100], [198, 3775]]},
    {"name": "Gentoo", "points": [[211, 4500], [230, 5700], [210, 4450], [218, 5700], [215, 5400], [210, 4550], [211, 4800], [219, 5200], [209, 4400], [215, 5150], [214, 4650], [216, 5550], [214, 4650], [213, 5850], [210, 4200], [217, 5850], [210, 4150], [221, 6300], [209, 4800], [222, 5350], [218, 5700], [215, 5000], [213, 4400], [215, 5050], [215, 5000], [215, 5100], [216, 4100], [215, 5650], [210, 4600], [220, 5550], [222, 5250], [209, 4700], [207, 5050], [230, 6050], [220, 5150], [220, 5400], [213, 4950], [219, 5250], [208, 4350], [208, 5350], [208, 3950], [225, 5700], [210, 4300], [216, 4750], [222, 5550], [217, 4900], [210, 4200], [225, 5400], [213, 5100], [215, 5300], [210, 4850], [220, 5300], [210, 4400], [225, 5000], [217, 4900], [220, 5050], [208, 4300], [220, 5000], [208, 4450], [224, 5550], [208, 4200], [221, 5300], [214, 4400], [231, 5650], [219, 4700], [230, 5700], [214, 4650], [229, 5800], [220, 4700], [223, 5550], [216, 4750], [221, 5000], [221, 5100], [217, 5200], [216, 4700], [230, 5800], [209, 4600], [220, 6000], [215, 4750], [223, 5950], [212, 4625], [221, 5450], [212, 4725], [224, 5350], [212, 4750], [228, 5600], [218, 4600], [218, 5300], [212, 4875], [230, 5550], [218, 4950], [228, 5400], [212, 4750], [224, 5650], [214, 4850], [226, 5200], [216, 4925], [222, 4875], [203, 4625], [225, 5250], [219, 4850], [228, 5600], [215, 4975], [228, 5500], [216, 4725], [215, 5500], [210, 4700], [219, 5500], [208, 4575], [209, 5500], [216, 5000], [229, 5950], [213, 4650], [230, 5500], [217, 4375], [230, 5850], [217, 4875], [222, 6000], [214, 4925], [215, 4850], [222, 5750], [212, 5200], [213, 5400]]}
  ]
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://doi.org/10.6073/pasta/98b16d7d563f265cb52372c8ca99e60f | Palmer Station LTER's original Adélie data at the Environmental Data Initiative (package knb-lter-pal.219.5): all 151 measured birds, identical in value and order | 23 Dec 2026 |
| https://doi.org/10.6073/pasta/9fc8f9b5a2fa28bdca96516649b6599b | Original gentoo data (knb-lter-pal.220.7): all 123 measured birds, identical | 23 Dec 2026 |
| https://doi.org/10.6073/pasta/ce9b4713bb8c065a8fcfd7f50bf30dde | Original chinstrap data (knb-lter-pal.221.8): all 68 birds, identical | 23 Dec 2026 |
| https://raw.githubusercontent.com/allisonhorst/palmerpenguins/main/inst/extdata/penguins.csv | The curated copy in the palmerpenguins teaching package: the same 342 pairs | 23 Dec 2026 |
| https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0090081 | Gorman, Williams and Fraser (2014): the study design and the sample size for each species, which match the data | 23 Dec 2026 |

**Notes**
- Every value was read in the original archive of the Palmer Station Long-Term Ecological Research programme. The teaching package copies it exactly.
- The EDI portal now asks visitors to pass a human check. The files were read through the LTER's DataONE member node (gmn.lternet.edu), which serves the same package files.
- One Adélie and one gentoo were not measured. They are left out, which leaves 342 birds.
- The demo's 12 points become 342. FusionCharts handles that easily, but smaller anchors (radius 4) read better.
- Penguins from the same study also appear in `custom.md` and `relationship-gauges-interactive.md`. Consider a different scatter topic if the gallery feels repetitive.

### 22. `bubble-chart`

- **Chart:** `bubble`, builder `bubble` in `src/lib/builders/distribution.ts`.
- **Topic:** Each of the five Great Lakes, placed by surface area and maximum depth and sized by the water it holds.
- **Why it fits:** Two axes plus a size, for a handful of named items. Lake Erie is large on the map but so shallow that it holds less water than much smaller Lake Ontario.

**Suggested copy**
- Caption: `How big and deep the Great Lakes are`
- Subtitle: `Source: US EPA, Environment and Climate Change Canada`
- X axis: `Surface area (km²)`. Y axis: `Maximum depth (m)`. Bubble size: `Volume (km³)`.
- No prefix. Tooltip: all three measures with units.

**Data**

```json
{
  "series": [
    {
      "name": "Superior",
      "x": 82100,
      "y": 406,
      "z": 12100
    },
    {
      "name": "Michigan",
      "x": 57800,
      "y": 282,
      "z": 4920
    },
    {
      "name": "Huron",
      "x": 59600,
      "y": 229,
      "z": 3540
    },
    {
      "name": "Erie",
      "x": 25700,
      "y": 64,
      "z": 484
    },
    {
      "name": "Ontario",
      "x": 18960,
      "y": 244,
      "z": 1640
    }
  ]
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://www.epa.gov/greatlakes/physical-features-great-lakes | Size and depth figures for each lake | 23 Dec 2026 |
| https://www.canada.ca/en/environment-climate-change/services/great-lakes-protection/maps.html | Identical figures for all five lakes | 23 Dec 2026 |

**Notes**
- Five bubbles instead of the demo's six.
- The Great Lakes appear only here now. `donut-chart` moved to the air on Mars.

### 23. `zoom-scatter`

- **Chart:** `zoomscatter`, builder `zoomScatter` in `src/lib/builders/distribution.ts`.
- **Topic:** The first 2,000 numbered asteroids, plotted by average distance from the Sun and by the tilt of their orbit, coloured by orbit class.
- **Why it fits:** A dense cloud of 2,000 points in five groups, so zooming pays off. Drag across the main belt and thin lanes appear, for example near 2.5 AU, where few asteroids orbit.

**Suggested copy**
- Caption: `Orbits of the first 2,000 numbered asteroids`
- Subtitle: `Source: NASA JPL, Minor Planet Center`
- X axis: `Distance from the Sun (AU)`. Y axis: `Orbital tilt (degrees)`.
- No prefix. Keep the subcaption hint `Drag across a crowded area to zoom in`.

**Data** (each point is `[semi-major axis in AU, inclination in degrees]`; asteroids 1 to 2000)

```json
{
  "series": [
    {"name": "Main belt", "points": [[2.766, 10.59], [2.77, 34.93], [2.671, 12.99], [2.361, 7.14], [2.577, 5.36], [2.426, 14.74], [2.386, 5.52], [2.202, 5.89], [2.387, 5.58], [3.151, 3.83], [2.452, 4.64], [2.335, 8.37], [2.576, 16.53], [2.588, 9.13], [2.642, 11.76], [2.926, 3.1], [2.473, 5.6], [2.296, 10.13], [2.442, 1.57], [2.408, 0.71], [2.434, 3.06], [2.909, 13.7], [2.629, 10.11], [3.144, 0.74], [2.401, 21.6], [2.655, 3.55], [2.347, 1.58], [2.778, 9.42], [2.555, 6.08], [2.365, 2.09], [3.162, 26.31], [2.589, 5.52], [2.871, 1.85], [2.688, 5.5], [3.004, 7.87], [2.745, 18.37], [2.643, 3.07], [2.743, 6.95], [2.769, 10.38], [2.268, 4.26], [2.767, 15.73], [2.445, 8.5], [2.204, 3.47], [2.422, 3.71], [2.723, 6.61], [2.526, 2.35], [2.879, 4.97], [3.114, 6.56], [3.097, 3.2], [2.651, 2.84], [2.366, 9.97], [3.094, 7.48], [2.618, 5.18], [2.71, 11.84], [2.758, 7.18], [2.598, 8.08], [3.156, 15.23], [2.7, 5.07], [2.713, 8.65], [2.393, 3.6], [2.984, 18.21], [3.129, 2.24], [2.394, 5.77], [2.68, 1.31], [3.407, 3.57], [2.647, 3.04], [2.421, 6.03], [2.785, 7.96], [2.977, 8.59], [2.614, 11.6], [2.754, 23.24], [2.266, 5.42], [2.665, 2.37], [2.782, 4.07], [2.671, 5.0], [3.408, 2.12], [2.668, 2.42], [2.623, 8.68], [2.444, 4.61], [2.297, 8.67], [2.852, 7.8], [2.763, 2.83], [2.431, 4.97], [2.363, 9.31], [2.654, 11.96], [3.103, 4.82], [3.491, 10.85], [2.766, 5.23], [2.551, 16.12], [3.141, 2.21], [2.589, 2.1], [3.186, 9.92], [2.753, 8.54], [3.159, 7.97], [3.065, 13.01], [3.048, 15.98], [2.669, 11.77], [2.688, 15.58], [2.663, 13.86], [3.091, 6.43], [2.583, 10.19], [2.664, 5.17], [2.701, 5.43], [3.145, 2.79], [2.372, 21.46], [3.182, 4.57], [3.497, 10.01], [3.233, 4.21], [2.693, 7.85], [2.732, 5.96], [2.593, 4.93], [2.433, 2.6], [2.376, 5.04], [2.675, 4.95], [2.38, 11.59], [2.769, 3.56], [2.992, 14.92], [2.438, 7.75], [2.581, 5.79], [3.12, 6.94], [3.458, 7.57], [3.226, 1.64], [2.695, 6.41], [2.63, 2.96], [2.743, 4.66], [2.44, 2.92], [2.756, 8.24], [2.75, 6.25], [2.868, 12.27], [3.125, 22.78], [2.431, 4.96], [3.073, 7.24], [2.563, 11.61], [2.427, 2.3], [2.286, 9.58], [3.13, 13.41], [2.45, 3.2], [2.786, 10.87], [2.73, 3.19], [2.666, 11.9], [2.419, 2.24], [2.764, 11.45], [2.654, 4.82], [2.671, 12.62], [2.721, 13.09], [3.137, 1.93], [2.771, 25.29], [2.175, 0.94], [2.988, 2.2], [2.591, 6.43], [3.136, 12.12], [3.968, 7.83], [3.194, 21.02], [2.761, 11.36], [2.733, 9.76], [2.58, 12.16], [2.869, 1.01], [3.109, 6.11], [2.728, 3.82], [2.379, 9.05], [3.014, 6.09], [2.367, 4.82], [2.633, 24.47], [3.126, 11.23], [2.687, 12.02], [2.853, 2.22], [3.371, 4.67], [2.36, 5.5], [2.554, 14.36], [3.129, 2.55], [2.379, 10.02], [2.742, 14.19], [2.859, 12.1], [3.187, 3.22], [3.182, 22.67], [2.772, 1.38], [2.46, 1.89], [2.972, 7.82], [2.722, 0.87], [3.123, 18.9], [2.416, 2.01], [2.795, 26.4], [3.191, 1.13], [2.738, 23.25], [2.363, 13.19], [2.732, 10.57], [2.762, 11.7], [2.45, 5.17], [3.995, 6.17], [2.896, 11.52], [2.403, 6.8], [2.598, 12.0], [2.619, 18.53], [2.878, 6.95], [3.118, 7.25], [2.739, 8.79], [2.459, 9.32], [3.163, 15.48], [2.738, 6.9], [2.679, 5.77], [3.068, 8.85], [2.737, 3.17], [2.67, 8.27], [2.777, 10.71], [2.742, 3.78], [2.284, 3.8], [2.893, 1.74], [3.154, 7.17], [2.722, 5.26], [3.048, 3.87], [3.117, 4.28], [2.753, 6.82], [2.61, 3.44], [2.769, 1.68], [2.795, 13.12], [2.868, 10.52], [2.67, 15.2], [2.355, 10.86], [2.348, 7.6], [3.012, 10.89], [3.146, 2.14], [3.092, 1.92], [2.645, 5.85], [3.398, 20.84], [2.712, 15.97], [3.152, 9.09], [2.201, 2.54], [3.425, 2.08], [2.382, 9.45], [2.919, 5.09], [2.554, 6.07], [2.659, 7.69], [2.385, 15.38], [2.884, 9.02], [2.8, 7.7], [2.762, 9.76], [2.905, 12.41], [2.966, 6.17], [2.663, 2.11], [3.046, 5.52], [2.863, 11.35], [2.863, 1.13], [2.175, 2.85], [3.097, 5.18], [2.696, 15.63], [2.739, 24.95], [2.47, 4.07], [2.378, 9.63], [3.141, 12.82], [3.099, 10.55], [3.16, 10.04], [2.647, 6.74], [2.195, 4.51], [2.748, 9.46], [3.001, 13.3], [3.119, 3.61], [2.615, 14.33], [3.133, 10.81], [3.454, 6.42], [2.332, 3.63], [2.553, 7.67], [2.885, 1.32], [2.799, 10.42], [2.421, 25.65], [2.807, 13.39], [2.773, 6.01], [3.091, 2.44], [2.614, 5.48], [2.198, 2.37], [3.004, 3.53], [2.778, 4.43], [2.395, 20.44], [3.048, 3.69], [2.772, 4.77], [3.118, 21.66], [2.885, 1.17], [2.754, 7.83], [4.27, 2.33], [2.942, 7.44], [2.188, 5.3], [2.339, 9.04], [3.049, 7.99], [2.359, 8.04], [3.087, 17.61], [3.195, 17.94], [2.353, 10.03], [2.759, 4.34], [2.876, 6.69], [2.337, 22.34], [2.222, 1.86], [2.53, 14.87], [2.863, 15.61], [3.162, 6.27], [2.798, 2.7], [2.229, 1.75], [3.168, 7.55], [2.264, 6.28], [2.434, 1.61], [3.203, 0.73], [2.726, 4.9], [2.406, 3.41], [3.125, 6.88], [2.403, 15.85], [3.087, 4.45], [2.358, 7.28], [2.907, 6.13], [2.749, 4.36], [2.663, 3.71], [2.76, 3.17], [2.896, 3.22], [2.782, 9.04], [2.376, 11.64], [3.158, 12.51], [2.241, 2.43], [3.185, 2.35], [2.287, 1.77], [3.194, 10.66], [3.41, 10.56], [3.013, 9.39], [2.884, 2.58], [2.783, 8.05], [2.382, 24.26], [2.683, 11.1], [3.218, 8.57], [2.318, 23.7], [2.775, 7.13], [3.109, 16.13], [2.477, 15.88], [2.47, 6.76], [3.025, 6.04], [2.772, 2.84], [3.131, 3.74], [3.94, 4.72], [2.478, 5.11], [2.252, 5.65], [2.383, 7.86], [2.913, 6.04], [3.009, 9.96], [2.745, 4.67], [2.199, 5.67], [2.568, 7.35], [2.412, 3.26], [2.596, 18.35], [2.326, 9.74], [2.796, 8.76], [2.613, 11.69], [2.969, 9.76], [2.925, 8.25], [3.107, 24.91], [2.765, 9.21], [2.195, 3.38], [2.736, 5.71], [2.801, 18.36], [2.538, 4.29], [2.754, 8.21], [3.151, 15.06], [2.878, 3.55], [2.729, 6.77], [3.004, 11.74], [3.975, 12.58], [2.579, 8.06], [2.747, 5.95], [2.221, 6.01], [2.804, 12.8], [3.144, 10.59], [2.22, 2.94], [3.067, 7.79], [2.648, 12.73], [2.325, 7.86], [2.729, 7.4], [3.163, 23.78], [3.12, 15.38], [2.779, 8.99], [3.127, 15.94], [2.289, 5.43], [2.69, 6.68], [2.777, 7.01], [3.141, 1.67], [2.677, 6.16], [3.229, 12.62], [3.134, 7.41], [3.137, 2.66], [2.653, 5.59], [2.847, 13.58], [2.899, 20.22], [2.737, 18.15], [3.005, 6.45], [2.609, 8.12], [2.651, 12.14], [2.886, 14.32], [2.778, 14.83], [2.762, 6.22], [2.786, 3.35], [2.741, 2.55], [2.635, 12.87], [2.737, 9.56], [3.05, 13.12], [3.125, 10.53], [3.346, 5.96], [2.559, 11.84], [2.81, 9.15], [2.591, 14.1], [2.585, 11.94], [2.919, 4.19], [2.625, 7.52], [3.167, 9.09], [2.576, 11.28], [2.728, 10.96], [2.936, 15.35], [2.763, 13.78], [2.583, 18.74], [3.502, 9.56], [2.792, 8.22], [2.791, 12.83], [2.802, 6.64], [2.593, 6.82], [2.595, 3.93], [3.418, 6.71], [2.541, 7.79], [2.228, 4.99], [3.068, 11.24], [2.775, 8.22], [2.887, 4.05], [2.887, 19.5], [2.972, 5.13], [2.308, 6.19], [2.607, 9.54], [2.851, 14.54], [3.145, 1.83], [2.37, 12.11], [1.944, 22.51], [2.451, 1.82], [3.203, 18.52], [2.385, 7.35], [2.556, 7.36], [3.131, 19.13], [2.211, 1.6], [2.807, 8.16], [2.346, 6.07], [2.215, 4.24], [2.771, 10.27], [3.201, 21.31], [2.789, 10.61], [2.985, 4.8], [3.135, 12.73], [2.55, 3.08], [3.019, 10.13], [3.065, 15.21], [2.846, 3.23], [2.183, 5.55], [2.626, 6.29], [2.656, 12.02], [2.784, 14.49], [3.095, 12.98], [2.992, 12.66], [2.62, 10.3], [2.717, 4.64], [3.118, 1.47], [2.874, 3.19], [2.399, 13.54], [2.803, 10.16], [3.108, 4.67], [3.353, 19.02], [2.944, 6.45], [3.137, 0.44], [3.179, 11.45], [2.404, 7.23], [2.89, 15.02], [2.543, 15.82], [2.661, 12.94], [2.453, 8.8], [2.65, 10.93], [2.416, 5.29], [3.019, 13.17], [2.722, 8.68], [2.644, 21.32], [2.741, 9.85], [3.003, 14.47], [3.423, 18.76], [2.667, 12.51], [2.752, 13.86], [2.351, 11.1], [2.671, 10.25], [3.168, 11.48], [3.151, 13.0], [3.175, 9.29], [3.193, 18.86], [3.107, 1.61], [3.114, 15.18], [2.985, 7.08], [2.487, 2.28], [2.199, 3.79], [2.851, 4.82], [2.65, 9.5], [4.016, 2.09], [2.612, 9.79], [3.166, 20.84], [2.383, 25.02], [2.726, 5.01], [2.72, 12.91], [2.687, 9.82], [3.043, 16.99], [3.154, 9.51], [3.163, 13.3], [3.061, 15.41], [2.61, 9.54], [3.162, 15.95], [3.013, 9.74], [3.047, 3.88], [3.121, 2.04], [2.677, 12.96], [3.155, 3.23], [2.534, 6.72], [2.792, 11.0], [3.005, 10.96], [2.743, 10.58], [3.626, 4.42], [2.965, 4.31], [2.636, 8.22], [2.245, 6.0], [3.13, 2.17], [2.725, 9.66], [3.396, 12.71], [3.019, 11.02], [3.191, 8.56], [2.783, 34.03], [2.77, 16.3], [2.983, 6.56], [2.883, 3.28], [2.57, 6.77], [3.507, 19.35], [3.065, 9.92], [3.154, 6.52], [2.739, 6.8], [2.219, 5.58], [2.814, 6.02], [2.903, 12.08], [3.062, 8.46], [2.592, 8.37], [3.201, 11.28], [2.596, 14.87], [2.772, 16.87], [2.282, 3.87], [2.687, 3.95], [2.592, 10.1], [2.969, 0.39], [3.151, 7.69], [2.231, 5.39], [2.374, 2.94], [3.18, 2.67], [2.464, 5.25], [2.442, 2.48], [2.909, 8.37], [2.711, 9.31], [2.753, 8.45], [3.17, 1.55], [3.016, 11.12], [2.712, 10.25], [2.75, 17.96], [2.443, 10.99], [3.375, 4.89], [3.139, 9.23], [2.882, 18.41], [2.66, 1.29], [3.422, 1.82], [2.411, 5.23], [2.4, 10.58], [3.014, 9.83], [2.253, 5.68], [2.554, 15.01], [2.995, 10.22], [3.113, 5.3], [2.749, 6.13], [3.013, 11.02], [3.228, 3.67], [3.21, 21.9], [2.613, 30.0], [3.176, 8.24], [2.374, 10.72], [2.43, 7.58], [3.04, 1.63], [2.335, 24.97], [3.133, 10.8], [2.999, 11.18], [2.678, 12.45], [3.023, 10.18], [2.698, 16.9], [2.627, 32.54], [3.206, 17.79], [2.933, 14.62], [2.672, 12.8], [2.76, 12.23], [2.772, 16.72], [2.662, 10.21], [3.133, 16.17], [3.08, 15.12], [2.538, 8.03], [3.156, 4.42], [3.001, 19.64], [2.587, 8.6], [2.852, 10.09], [3.023, 9.37], [3.085, 4.19], [3.094, 12.6], [2.978, 13.45], [3.152, 20.93], [2.92, 7.67], [2.694, 7.02], [2.631, 2.76], [2.553, 14.96], [3.19, 17.06], [2.52, 13.81], [2.435, 7.74], [3.127, 2.3], [2.415, 8.64], [2.462, 14.13], [2.646, 12.08], [2.575, 25.38], [2.898, 6.48], [2.581, 11.52], [3.132, 9.23], [2.624, 13.87], [2.791, 18.9], [2.662, 2.22], [3.019, 10.93], [3.049, 12.29], [3.141, 11.01], [2.912, 7.91], [3.178, 0.24], [2.733, 7.71], [3.013, 8.57], [3.16, 13.37], [2.22, 1.71], [3.186, 8.17], [3.366, 13.74], [2.599, 1.04], [3.216, 7.07], [2.325, 6.91], [2.442, 7.32], [3.196, 9.88], [2.547, 12.71], [2.458, 2.56], [3.022, 10.76], [2.555, 15.73], [3.014, 11.29], [2.297, 18.1], [2.989, 6.51], [3.154, 0.52], [2.612, 10.24], [2.855, 1.5], [2.533, 15.19], [3.015, 9.25], [2.551, 4.13], [3.064, 17.92], [3.177, 8.57], [3.144, 14.75], [2.594, 7.58], [3.188, 25.37], [2.795, 6.84], [3.014, 10.8], [2.804, 7.54], [3.095, 8.01], [2.555, 11.11], [2.815, 2.88], [2.925, 13.51], [2.767, 9.81], [3.067, 12.87], [2.957, 8.49], [2.572, 6.1], [2.585, 24.42], [3.133, 17.52], [3.108, 12.57], [2.652, 11.51], [3.113, 18.53], [2.432, 5.52], [2.236, 3.65], [2.59, 15.69], [2.724, 14.87], [2.701, 10.25], [2.316, 5.74], [3.152, 11.24], [3.008, 13.02], [3.386, 26.07], [2.943, 14.19], [2.67, 15.9], [2.54, 13.85], [3.176, 13.02], [2.882, 15.12], [2.869, 11.52], [2.229, 6.79], [3.014, 7.13], [3.192, 20.6], [2.175, 2.46], [3.057, 17.32], [2.922, 25.02], [2.727, 14.43], [2.18, 4.27], [2.671, 3.48], [2.912, 16.28], [3.134, 1.75], [2.237, 6.09], [2.576, 12.76], [3.402, 10.34], [2.535, 14.27], [2.767, 13.82], [2.812, 8.49], [3.134, 1.65], [3.068, 6.89], [2.888, 2.35], [3.548, 8.32], [2.172, 5.63], [2.993, 4.99], [2.455, 11.71], [2.573, 3.79], [2.566, 15.44], [2.567, 15.06], [2.253, 4.26], [2.762, 18.06], [2.244, 4.23], [2.985, 10.7], [2.456, 11.0], [3.396, 20.29], [3.146, 5.81], [2.732, 16.85], [2.202, 4.38], [2.594, 12.37], [3.036, 3.53], [2.739, 20.67], [3.056, 10.82], [2.72, 8.42], [3.013, 11.2], [2.793, 4.84], [3.177, 7.72], [3.26, 13.29], [3.111, 17.48], [2.999, 18.22], [3.952, 2.26], [2.243, 5.39], [2.444, 3.95], [2.552, 15.59], [2.463, 5.96], [2.33, 10.07], [2.986, 24.55], [3.191, 3.23], [3.195, 20.36], [2.374, 8.17], [3.192, 5.61], [2.616, 19.94], [3.147, 12.54], [2.864, 2.15], [3.152, 13.1], [2.24, 4.08], [3.196, 10.0], [2.545, 5.53], [3.019, 10.08], [3.116, 2.41], [3.137, 16.27], [3.17, 7.37], [2.221, 4.38], [2.651, 14.89], [3.0, 28.83], [2.858, 16.7], [3.055, 5.55], [3.014, 9.26], [2.931, 18.25], [3.218, 12.91], [3.178, 13.72], [2.665, 14.57], [3.115, 19.08], [3.215, 19.14], [2.18, 5.26], [2.342, 9.34], [3.097, 12.28], [2.572, 12.79], [3.189, 14.5], [2.541, 14.85], [3.123, 14.36], [2.686, 10.78], [3.401, 20.57], [3.123, 16.38], [2.622, 8.63], [2.796, 15.78], [3.131, 5.42], [2.751, 19.03], [2.636, 19.04], [2.535, 4.52], [3.015, 9.22], [2.542, 5.28], [2.192, 4.26], [2.605, 14.14], [2.196, 5.2], [3.2, 8.66], [2.838, 15.39], [3.196, 15.73], [3.207, 14.21], [3.02, 11.29], [2.744, 4.72], [2.283, 7.14], [2.179, 2.61], [2.9, 3.14], [2.658, 13.3], [2.223, 6.29], [3.162, 21.79], [2.66, 13.88], [3.006, 14.32], [2.59, 11.34], [3.174, 15.63], [2.198, 4.9], [3.131, 5.95], [2.779, 5.38], [2.256, 0.72], [2.222, 3.65], [2.793, 8.13], [2.226, 3.4], [2.714, 7.1], [2.275, 3.42], [3.192, 1.12], [2.579, 8.28], [3.209, 3.8], [2.213, 4.84], [2.863, 1.01], [3.012, 9.78], [3.202, 3.98], [3.219, 3.7], [2.19, 4.84], [2.298, 6.74], [2.901, 10.42], [2.615, 12.6], [3.13, 9.98], [2.255, 3.79], [3.239, 14.49], [2.279, 7.99], [3.205, 8.78], [2.94, 12.61], [3.134, 0.26], [2.783, 2.48], [3.111, 1.05], [3.147, 19.53], [2.998, 15.53], [2.228, 2.39], [2.362, 23.02], [2.312, 9.21], [2.368, 6.09], [2.361, 10.88], [2.435, 14.34], [2.19, 5.3], [2.81, 8.87], [3.224, 13.5], [2.796, 13.3], [3.141, 8.06], [2.802, 13.9], [3.201, 25.47], [2.208, 5.45], [2.416, 13.36], [3.124, 8.66], [3.072, 5.98], [2.704, 5.84], [2.695, 7.84], [2.321, 6.2], [2.222, 4.25], [2.731, 7.38], [2.629, 5.28], [3.152, 11.14], [2.554, 14.57], [3.008, 11.35], [2.488, 4.26], [2.362, 2.07], [2.532, 13.68], [3.001, 15.14], [2.611, 14.21], [3.122, 6.13], [2.238, 4.71], [3.098, 3.31], [3.166, 16.84], [2.708, 13.86], [2.446, 8.11], [3.021, 10.88], [2.86, 13.55], [3.224, 21.34], [3.053, 17.03], [3.125, 12.73], [3.204, 26.09], [2.284, 8.2], [2.542, 14.32], [2.726, 10.1], [2.906, 12.48], [2.473, 11.56], [2.225, 3.44], [2.447, 6.35], [3.239, 11.8], [2.995, 15.18], [2.216, 5.32], [2.895, 11.78], [2.798, 19.54], [2.474, 13.42], [3.541, 18.81], [2.924, 9.21], [3.13, 18.31], [2.197, 5.8], [2.457, 25.21], [2.227, 5.55], [2.364, 11.1], [2.381, 5.12], [2.866, 12.07], [2.772, 8.16], [2.621, 11.6], [3.167, 16.36], [2.689, 7.3], [2.616, 14.46], [2.94, 8.99], [2.701, 21.1], [2.981, 16.32], [3.218, 14.64], [3.139, 17.65], [2.238, 3.92], [2.431, 15.35], [3.167, 11.49], [2.42, 8.11], [2.368, 5.54], [2.749, 14.08], [2.219, 4.02], [3.134, 2.37], [2.231, 3.7], [3.152, 2.67], [2.248, 2.58], [3.366, 6.24], [2.785, 6.63], [3.165, 10.54], [3.115, 12.11], [2.638, 32.84], [3.117, 1.43], [2.752, 6.69], [3.034, 8.65], [2.996, 10.64], [2.371, 23.5], [2.21, 4.1], [2.993, 9.99], [2.789, 8.65], [3.129, 1.17], [2.594, 10.69], [2.298, 5.96], [2.92, 14.76], [3.997, 5.63], [3.173, 4.49], [2.248, 3.03], [2.692, 10.99], [2.906, 2.61], [2.247, 7.98], [3.051, 9.05], [3.165, 21.42], [2.72, 14.39], [2.225, 5.41], [2.87, 11.6], [2.463, 2.29], [2.559, 5.03], [2.639, 13.79], [3.057, 8.37], [3.21, 15.84], [2.535, 5.45], [2.836, 2.55], [3.193, 7.73], [3.118, 15.18], [3.206, 21.6], [3.158, 10.08], [2.741, 15.9], [3.099, 2.06], [3.068, 13.65], [3.166, 14.85], [2.805, 9.09], [3.132, 14.82], [3.135, 8.91], [3.139, 1.57], [2.661, 14.69], [2.669, 8.78], [3.136, 2.07], [3.025, 10.89], [2.861, 1.78], [2.53, 15.42], [2.615, 13.05], [3.09, 0.66], [2.672, 10.48], [3.115, 15.51], [2.615, 9.75], [3.171, 20.58], [3.212, 9.32], [2.787, 10.77], [3.139, 1.84], [3.4, 2.99], [3.166, 19.06], [3.136, 10.93], [2.707, 2.54], [3.095, 8.93], [2.928, 3.91], [2.479, 4.03], [2.684, 11.89], [2.798, 2.27], [3.204, 9.45], [2.22, 6.04], [2.606, 7.93], [2.54, 7.63], [1.911, 26.98], [2.791, 4.06], [2.74, 15.86], [2.81, 21.07], [3.172, 10.06], [2.87, 16.06], [1.979, 26.87], [2.256, 5.4], [3.157, 1.25], [3.41, 9.4], [2.892, 2.42], [3.118, 14.78], [3.047, 17.63], [3.128, 9.48], [3.0, 10.66], [2.294, 3.97], [3.155, 18.0], [2.255, 5.9], [3.975, 9.19], [2.681, 4.55], [3.119, 16.65], [3.073, 13.92], [3.234, 20.71], [3.092, 8.92], [2.579, 4.24], [2.359, 0.26], [2.985, 7.91], [2.241, 5.66], [2.73, 15.83], [3.09, 15.11], [2.625, 12.49], [3.213, 23.51], [2.236, 4.7], [2.616, 8.34], [2.924, 10.87], [2.198, 5.28], [2.23, 5.43], [2.89, 3.54], [2.196, 3.69], [2.645, 10.08], [2.237, 5.92], [3.125, 2.5], [3.006, 5.6], [2.314, 5.98], [2.544, 9.5], [2.402, 4.82], [2.868, 10.56], [2.906, 5.49], [3.128, 13.56], [3.232, 16.97], [2.801, 5.36], [3.172, 8.02], [3.184, 1.6], [3.149, 0.8], [3.014, 11.53], [2.474, 3.32], [2.392, 5.39], [2.27, 7.36], [2.874, 1.17], [2.421, 4.59], [3.094, 4.19], [3.125, 1.85], [2.329, 5.13], [2.688, 3.9], [3.191, 6.66], [3.163, 8.36], [3.017, 10.06], [2.202, 7.65], [2.214, 3.73], [2.358, 21.54], [3.418, 1.15], [2.899, 5.39], [3.134, 25.19], [2.546, 14.03], [3.025, 10.01], [2.602, 9.47], [2.64, 1.53], [2.688, 13.39], [3.179, 11.84], [2.898, 1.03], [3.231, 21.44], [3.073, 15.81], [1.934, 17.9], [2.632, 6.44], [3.012, 10.96], [2.598, 13.05], [3.188, 7.07], [2.429, 24.88], [3.232, 4.13], [2.218, 5.85], [2.991, 3.89], [3.017, 9.0], [3.118, 13.25], [3.093, 10.72], [3.096, 15.29], [2.928, 16.55], [2.247, 4.34], [3.211, 13.96], [2.614, 7.84], [2.216, 4.05], [2.547, 6.16], [2.608, 4.73], [2.225, 6.42], [2.926, 7.77], [3.127, 3.04], [2.272, 6.5], [2.593, 14.77], [2.79, 1.01], [3.023, 8.62], [2.228, 2.17], [2.686, 7.22], [2.186, 5.37], [2.667, 4.54], [2.565, 8.98], [2.423, 4.32], [3.144, 13.99], [2.772, 14.12], [2.271, 4.27], [3.191, 2.12], [3.755, 9.8], [2.423, 6.21], [3.046, 17.06], [2.27, 3.88], [3.023, 10.85], [2.896, 11.76], [2.191, 2.39], [2.406, 6.57], [2.427, 5.07], [2.196, 3.33], [3.395, 4.53], [2.463, 6.59], [2.237, 1.4], [3.185, 9.55], [2.563, 14.83], [2.381, 13.04], [2.56, 14.94], [3.169, 9.4], [3.932, 1.87], [3.217, 9.02], [2.307, 25.17], [3.128, 12.8], [2.535, 18.94], [3.413, 5.75], [2.552, 12.72], [2.318, 4.05], [3.173, 3.09], [3.027, 10.06], [3.212, 16.35], [2.693, 6.65], [3.349, 15.01], [2.677, 6.97], [2.617, 8.71], [3.981, 7.19], [2.664, 5.59], [2.259, 9.39], [2.384, 2.79], [2.668, 11.31], [2.237, 5.7], [3.026, 10.73], [2.639, 10.7], [2.19, 4.82], [2.932, 9.86], [2.432, 3.17], [2.893, 18.46], [2.365, 23.91], [2.646, 14.14], [2.915, 10.85], [2.258, 7.2], [2.652, 17.68], [2.882, 12.98], [3.017, 8.78], [3.059, 4.61], [2.7, 7.0], [3.991, 3.33], [2.882, 6.0], [2.535, 8.85], [2.865, 13.0], [3.02, 10.34], [3.169, 6.94], [3.01, 11.26], [2.93, 12.77], [3.953, 7.59], [3.136, 13.11], [2.712, 9.84], [2.579, 15.91], [2.232, 7.61], [2.353, 5.16], [2.263, 3.16], [2.213, 4.41], [3.002, 11.38], [2.794, 19.59], [2.868, 2.54], [2.305, 7.89], [2.234, 3.07], [2.584, 9.83], [3.216, 16.49], [2.768, 3.28], [3.229, 1.04], [2.573, 10.52], [2.669, 11.46], [3.175, 10.38], [2.555, 5.6], [3.013, 8.53], [2.43, 13.18], [2.611, 9.73], [2.665, 12.15], [2.662, 1.66], [2.867, 10.16], [3.188, 23.52], [2.734, 10.15], [3.098, 13.26], [2.344, 8.7], [2.893, 2.9], [2.62, 16.0], [3.131, 1.78], [2.722, 9.14], [2.225, 4.87], [2.547, 15.17], [2.717, 6.05], [2.696, 33.84], [3.173, 1.34], [3.136, 7.09], [3.143, 8.56], [3.887, 4.18], [2.488, 3.93], [3.185, 7.72], [3.111, 2.37], [2.614, 8.02], [3.136, 2.43], [3.005, 13.15], [2.667, 29.25], [2.864, 24.97], [3.028, 9.5], [3.361, 17.25], [2.47, 4.78], [3.985, 4.42], [3.93, 2.76], [2.235, 5.99], [3.139, 6.68], [2.786, 8.43], [2.395, 5.4], [2.229, 4.4], [2.679, 12.86], [3.179, 23.28], [2.696, 6.98], [2.404, 10.86], [2.37, 5.72], [3.415, 6.43], [2.555, 7.43], [3.121, 18.02], [3.181, 8.91], [2.643, 10.89], [2.994, 5.69], [3.02, 9.75], [3.013, 9.85], [2.886, 7.56], [2.859, 1.62], [2.366, 5.59], [3.011, 9.12], [2.543, 2.15], [2.688, 8.72], [3.388, 2.89], [2.418, 4.11], [3.023, 9.0], [3.13, 5.5], [2.805, 7.89], [2.783, 9.55], [2.765, 34.05], [3.113, 2.6], [3.233, 19.53], [3.194, 18.97], [3.016, 2.31], [3.142, 14.99], [2.25, 3.95], [2.909, 5.56], [3.21, 10.28], [2.426, 2.83], [3.099, 21.94], [2.655, 12.56], [2.295, 5.24], [3.206, 7.08], [3.204, 20.41], [2.309, 24.62], [2.995, 2.8], [2.982, 19.85], [2.94, 9.51], [2.422, 23.36], [3.22, 18.94], [2.185, 4.52], [2.54, 7.41], [2.667, 15.98], [2.78, 5.82], [3.501, 5.77], [2.616, 14.5], [3.173, 15.96], [3.101, 3.1], [3.058, 2.45], [2.634, 14.62], [2.917, 11.46], [2.241, 2.55], [2.85, 3.2], [2.909, 18.0], [2.264, 4.81], [3.021, 8.69], [3.194, 0.41], [2.743, 13.1], [2.29, 20.92], [2.568, 6.03], [2.248, 5.65], [3.99, 11.41], [2.628, 13.86], [2.571, 11.87], [2.792, 6.59], [3.019, 10.05], [2.858, 2.94], [3.194, 9.64], [2.778, 3.76], [3.011, 9.2], [3.127, 5.95], [1.854, 22.82], [3.081, 7.94], [3.189, 13.96], [2.477, 2.17], [3.121, 11.09], [2.633, 22.83], [3.08, 21.59], [3.211, 24.24], [2.906, 1.11], [3.013, 11.47], [2.249, 5.08], [2.88, 9.45], [2.345, 22.47], [2.526, 14.81], [3.114, 14.38], [2.25, 4.81], [3.198, 16.46], [2.767, 16.44], [3.417, 38.95], [2.448, 5.82], [2.229, 3.55], [2.26, 6.03], [2.374, 3.59], [2.524, 15.61], [3.145, 10.41], [2.489, 4.7], [2.219, 1.56], [3.083, 0.05], [2.678, 11.86], [2.741, 6.92], [2.364, 11.82], [2.258, 5.54], [3.025, 11.17], [2.866, 2.05], [3.439, 19.92], [2.55, 7.6], [2.609, 12.26], [2.435, 5.84], [2.44, 2.68], [3.198, 8.66], [2.248, 4.49], [2.685, 3.51], [3.162, 11.85], [2.216, 6.51], [3.129, 15.59], [2.228, 7.29], [2.686, 14.29], [2.718, 10.18], [2.251, 7.04], [2.697, 12.43], [2.761, 5.83], [3.106, 8.35], [2.677, 6.71], [3.02, 10.36], [3.001, 8.06], [2.214, 4.71], [3.022, 10.24], [2.786, 8.85], [2.224, 3.42], [3.017, 10.04], [2.972, 8.27], [2.241, 7.2], [2.293, 5.72], [2.749, 3.49], [3.088, 9.8], [2.247, 2.68], [2.858, 2.9], [3.19, 9.16], [2.613, 12.96], [2.58, 9.07], [2.754, 9.33], [2.81, 17.31], [2.554, 7.75], [2.559, 3.29], [2.62, 13.99], [2.382, 8.27], [2.798, 8.25], [3.017, 10.83], [2.647, 4.05], [3.151, 13.88], [3.16, 2.04], [3.994, 4.2], [3.162, 2.27], [2.632, 13.92], [2.875, 1.26], [2.938, 1.94], [3.153, 17.76], [3.118, 2.28], [2.246, 5.25], [2.535, 4.78], [2.372, 5.81], [2.222, 6.64], [2.612, 4.85], [2.203, 5.11], [3.111, 14.2], [1.897, 23.67], [2.365, 5.09], [2.246, 7.75], [3.203, 10.44], [2.695, 6.08], [2.625, 12.54], [3.153, 16.89], [2.544, 6.68], [3.129, 15.31], [3.146, 0.96], [3.149, 7.26], [3.005, 11.54], [3.027, 9.92], [2.378, 13.14], [3.387, 21.9], [3.126, 13.42], [3.156, 3.2], [2.716, 13.61], [2.235, 4.57], [2.577, 13.64], [2.35, 4.51], [2.281, 6.32], [3.21, 15.81], [2.466, 7.83], [2.674, 7.29], [2.202, 4.86], [3.022, 3.51], [2.871, 2.97], [2.715, 4.49], [2.736, 17.3], [3.022, 8.93], [2.198, 0.07], [3.135, 2.47], [3.042, 10.55], [3.186, 2.47], [2.352, 10.02], [3.241, 3.64], [2.173, 6.06], [2.43, 2.58], [2.19, 2.46], [2.641, 12.72], [2.206, 2.5], [2.895, 1.06], [3.104, 12.66], [2.67, 12.18], [2.243, 7.43], [2.544, 7.3], [2.732, 4.09], [2.627, 12.34], [2.4, 11.05], [2.659, 14.51], [2.571, 12.57], [2.333, 9.22], [1.866, 22.32], [2.671, 11.83], [2.357, 4.07], [3.97, 6.47], [2.193, 3.98], [2.24, 4.54], [2.572, 10.68], [2.622, 8.75], [2.717, 5.27], [2.225, 6.71], [3.128, 12.6], [3.109, 15.28], [2.851, 15.03], [2.368, 5.35], [2.242, 5.14], [3.111, 12.69], [2.695, 5.87], [2.315, 6.21], [2.227, 5.19], [2.415, 8.52], [3.989, 9.07], [2.249, 4.42], [2.627, 12.42], [3.006, 8.78], [3.01, 10.72], [2.731, 9.79], [3.156, 6.08], [2.204, 1.54], [3.059, 3.86], [2.361, 9.45], [3.14, 1.74], [2.85, 11.96], [2.77, 4.87], [3.09, 2.77], [2.631, 11.03], [2.374, 3.33], [2.771, 2.95], [3.171, 16.12], [2.647, 11.72], [2.786, 16.55], [2.231, 5.55], [2.544, 8.88], [2.396, 3.76], [3.012, 9.83], [2.909, 3.23], [2.62, 12.14], [2.692, 6.02], [3.428, 15.72], [3.008, 10.3], [3.224, 10.51], [2.389, 3.19], [2.685, 6.28], [3.195, 4.32], [2.226, 4.89], [2.191, 5.98], [3.169, 10.96], [3.216, 17.25], [2.352, 24.86], [3.15, 12.25], [2.844, 1.67], [3.139, 14.6], [3.112, 13.27], [2.371, 24.56], [3.536, 14.48], [2.374, 24.83], [3.143, 0.96], [2.23, 4.36], [3.93, 0.81], [3.441, 8.76], [3.156, 2.54], [3.157, 11.61], [2.375, 26.65], [2.931, 26.17], [2.43, 4.06], [2.544, 7.84], [3.03, 11.26], [2.417, 5.26], [2.23, 4.35], [2.391, 24.84], [2.766, 13.53], [2.27, 8.93], [2.644, 4.16], [2.891, 13.29], [2.847, 11.8], [2.332, 7.54], [3.132, 6.09], [1.849, 21.17], [2.234, 4.94], [2.244, 4.16], [2.756, 8.55], [3.021, 9.39], [3.015, 10.58], [2.689, 7.72], [2.549, 8.59], [2.214, 3.94], [2.584, 18.63], [2.203, 2.2], [3.177, 4.28], [3.107, 16.86], [2.737, 7.97], [2.997, 14.11], [3.116, 1.69], [2.911, 8.48], [3.207, 13.25], [2.869, 3.22], [2.241, 6.21], [2.23, 3.17], [2.235, 6.45], [3.143, 2.5], [3.19, 2.0], [3.177, 15.54], [2.363, 25.32], [3.014, 19.36], [2.238, 9.71], [3.031, 4.53], [2.235, 7.49], [2.655, 5.72], [3.187, 2.67], [2.246, 7.6], [2.853, 1.83], [2.235, 4.44], [3.069, 14.08], [2.746, 0.3], [2.573, 8.44], [3.02, 9.32], [2.753, 10.81], [2.489, 3.51], [2.547, 7.03], [3.064, 1.03], [2.36, 8.38], [2.235, 4.57], [3.022, 10.81], [2.437, 2.75], [2.18, 5.08], [2.252, 3.2], [2.611, 4.07], [3.016, 10.42], [2.785, 9.58], [2.348, 23.39], [2.557, 9.11], [2.782, 16.43], [2.395, 20.6], [2.184, 3.04], [2.741, 4.23], [2.239, 5.36], [2.338, 6.11], [2.415, 10.83], [2.185, 2.69], [2.191, 4.61], [2.805, 4.74], [3.147, 0.93], [2.9, 10.51], [2.589, 3.97], [3.17, 1.07], [3.1, 3.59], [3.193, 2.66], [2.233, 6.79], [2.236, 6.12], [2.532, 14.86], [3.159, 10.19], [3.118, 17.97], [2.725, 4.26], [2.698, 7.21], [2.239, 4.03], [2.735, 12.47], [3.089, 3.67], [3.164, 0.62], [3.167, 2.63], [2.622, 11.74], [2.45, 6.38], [3.04, 13.05], [3.161, 1.09], [2.788, 2.43], [2.799, 11.93], [2.395, 11.08], [2.787, 16.67], [2.261, 6.04], [2.374, 5.66], [3.161, 1.49], [2.211, 1.97], [2.36, 4.51], [3.162, 16.28], [2.858, 9.96], [2.214, 4.52], [2.223, 0.97], [2.301, 7.71], [2.125, 1.88], [2.219, 4.03], [2.911, 6.04], [2.379, 7.56], [2.321, 8.46], [3.014, 11.09], [3.164, 19.39], [2.229, 3.74], [2.566, 7.97], [2.4, 11.46], [2.733, 5.74], [2.195, 6.19], [2.365, 7.7], [2.657, 14.27], [2.188, 0.73], [3.145, 16.12], [2.513, 5.47], [3.015, 10.91], [2.711, 12.23], [2.907, 3.17], [2.787, 3.49], [2.563, 7.19], [2.23, 2.44], [2.784, 9.5], [3.166, 5.93], [3.013, 10.8], [2.193, 4.43], [2.779, 8.34], [3.14, 15.6], [2.229, 4.55], [3.013, 9.38], [2.183, 4.87], [2.262, 3.41], [2.467, 2.0], [2.886, 2.88], [2.888, 2.5], [2.474, 6.36], [2.23, 4.4], [2.846, 3.26], [3.953, 8.36], [3.955, 3.3], [2.79, 8.12], [2.238, 3.5], [3.019, 11.36], [3.933, 12.16], [3.093, 10.68], [2.549, 5.1], [2.352, 3.97], [3.006, 10.83], [2.649, 4.57], [3.146, 8.44], [3.196, 2.46], [2.877, 2.29], [2.189, 4.24], [3.099, 2.24], [3.178, 19.88], [2.749, 5.23], [3.02, 9.83], [2.45, 3.25], [2.178, 1.59], [2.458, 5.29], [3.13, 11.21], [2.527, 5.74], [2.436, 5.4], [2.878, 1.86], [2.604, 12.55], [3.103, 9.49], [2.626, 3.15], [3.141, 2.47], [2.176, 0.9], [3.015, 8.99], [2.396, 6.94], [3.116, 1.55], [2.662, 11.5], [2.404, 1.47], [2.236, 3.78], [3.021, 10.44], [3.003, 8.92], [3.128, 0.69], [2.213, 1.98], [2.238, 5.11], [2.746, 5.38], [2.779, 9.01], [2.224, 1.51], [3.122, 14.66], [2.785, 7.53], [3.363, 22.55], [2.237, 3.14], [2.199, 6.19], [3.032, 11.51], [2.357, 5.79], [3.018, 10.97], [2.844, 2.69], [2.349, 21.53], [2.411, 3.63], [3.142, 2.52], [2.236, 3.84], [2.226, 3.49], [2.746, 2.02], [2.927, 3.26], [2.224, 4.03], [3.136, 8.53], [3.007, 10.26], [2.683, 8.1], [2.226, 4.34], [3.149, 2.74], [2.338, 26.16], [2.372, 25.7], [2.164, 2.98], [3.136, 23.9], [2.199, 5.01], [2.379, 2.1], [2.17, 0.96], [2.227, 2.89], [2.885, 1.92], [2.677, 4.04], [2.997, 9.24], [2.708, 4.52], [3.061, 14.28], [2.251, 6.33], [2.188, 3.96], [2.239, 5.64], [3.219, 14.94], [2.634, 10.01], [3.022, 9.46], [2.831, 0.99], [2.78, 7.05], [2.206, 3.85], [3.214, 21.99], [2.8, 10.17], [2.917, 2.4], [3.406, 2.61], [2.267, 5.36], [2.653, 8.42], [3.019, 11.79], [2.97, 10.72], [2.339, 3.18], [2.61, 11.15], [2.871, 1.44], [3.051, 10.76], [2.251, 4.05], [3.108, 1.66], [3.013, 11.2], [3.064, 15.78], [2.537, 4.9], [2.248, 3.08], [2.237, 4.74], [2.244, 4.4], [2.698, 1.66], [3.212, 7.7], [2.566, 9.92], [3.017, 10.46], [3.167, 4.83], [3.137, 13.38], [1.964, 23.12], [3.949, 17.53], [2.846, 1.78], [2.246, 1.73], [2.674, 4.85], [3.167, 9.87], [3.012, 9.48], [2.414, 25.46], [2.424, 21.85], [2.25, 5.66], [2.627, 14.89], [3.002, 9.62], [2.546, 5.85], [3.086, 13.18], [3.212, 9.89], [2.706, 11.5], [2.462, 13.94], [2.71, 10.03], [2.887, 0.91], [3.2, 1.81], [2.368, 2.22], [2.283, 4.05], [3.127, 1.03], [2.264, 7.28], [2.21, 6.55], [3.237, 24.11], [3.964, 12.48], [3.001, 10.99], [2.743, 12.84], [2.223, 2.62], [2.373, 6.47], [2.546, 3.22], [2.891, 4.77], [2.421, 1.8], [3.043, 10.36], [3.981, 1.64], [2.906, 3.16], [2.88, 1.57], [2.406, 5.69], [3.187, 9.2], [1.936, 19.33], [1.93, 22.8], [3.31, 19.07], [3.236, 35.43], [2.436, 4.96], [2.339, 2.73], [2.551, 7.74], [2.657, 13.74], [2.651, 13.35], [2.476, 4.58], [2.363, 7.77], [2.895, 14.09], [2.541, 8.26], [2.372, 1.9], [2.354, 6.89], [2.39, 23.15], [2.626, 9.55], [2.674, 10.25], [2.378, 12.45], [2.236, 3.34], [3.127, 0.9], [3.062, 6.54], [3.958, 3.96], [2.319, 24.34], [2.24, 5.49], [2.556, 4.23], [2.294, 8.16], [3.152, 11.89], [2.532, 5.83], [2.385, 4.65], [2.179, 4.22], [3.108, 14.27], [3.111, 2.46], [2.932, 14.81], [2.855, 1.0], [3.2, 1.5], [3.013, 11.16], [3.105, 10.55], [2.316, 6.2], [2.526, 8.47], [3.194, 6.65], [3.177, 1.55], [2.423, 25.04], [2.466, 2.39], [2.569, 2.22], [2.447, 2.48], [2.234, 3.9], [2.74, 4.59], [3.087, 3.34], [2.778, 7.07], [2.993, 8.69], [2.419, 4.12], [3.183, 10.58], [3.164, 10.22], [2.802, 6.31], [2.381, 2.37], [2.78, 7.77], [2.194, 4.34], [2.374, 6.05], [2.311, 6.83], [2.622, 9.41], [3.011, 4.79], [3.119, 17.18], [3.092, 2.21], [2.382, 23.64], [2.154, 4.25], [2.351, 7.77], [2.174, 3.13], [2.25, 5.91], [2.992, 10.57], [3.057, 11.47], [2.679, 10.23], [2.529, 10.82], [2.559, 15.13], [2.209, 6.06], [2.419, 7.62], [3.111, 12.54], [2.38, 22.82]]},
    {"name": "Mars-crossers", "points": [[2.612, 24.98], [2.321, 23.2], [2.594, 18.95], [2.189, 8.75], [2.616, 15.27], [2.299, 4.06], [2.629, 15.71], [2.395, 5.49], [2.361, 8.38], [2.228, 3.23], [2.678, 15.31], [1.947, 13.09], [2.326, 22.16], [2.251, 2.73], [2.263, 1.88], [1.91, 25.0], [2.227, 5.36], [2.392, 21.05], [2.413, 23.95], [2.251, 5.3], [2.196, 9.94], [2.737, 26.68], [2.767, 28.74], [2.393, 21.5], [2.226, 9.98], [2.288, 7.11], [1.877, 25.07], [1.854, 22.9], [1.709, 21.42], [1.927, 19.09], [1.39, 39.09]]},
    {"name": "Near-Earth", "points": [[1.458, 10.83], [2.637, 11.57], [2.474, 9.4], [2.664, 26.69], [1.92, 11.87], [1.078, 22.8], [2.195, 52.19], [1.246, 13.34], [1.863, 8.46], [1.368, 9.38], [1.471, 6.35], [2.259, 18.38], [1.461, 22.22], [1.08, 16.1], [1.893, 41.21], [2.545, 20.4], [2.273, 12.88], [2.149, 23.96], [1.431, 8.71], [1.71, 26.87], [1.776, 39.82]]},
    {"name": "Jupiter trojans", "points": [[5.216, 10.32], [5.206, 22.06], [5.277, 18.15], [5.169, 4.52], [5.211, 8.9], [5.287, 21.75], [5.227, 3.14], [5.24, 16.65], [5.268, 6.93], [5.255, 33.54], [5.282, 18.03], [5.229, 20.45], [5.154, 28.48], [5.198, 5.65], [5.141, 6.1], [5.136, 26.9], [5.313, 16.75], [5.169, 3.97], [5.235, 6.58], [5.216, 8.61], [5.319, 14.65], [5.218, 21.91]]},
    {"name": "Centaurs", "points": [[5.729, 42.52]]}
  ]
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://ssd-api.jpl.nasa.gov/sbdb_query.api?fields=pdes,full_name,a,e,i,class&sb-kind=a&sb-ns=n&limit=3000 | Orbit and class of every asteroid used; 895,910 numbered asteroids in the database on the day read | 23 Dec 2026 |
| https://www.minorplanetcenter.net/iau/MPCORB/MPCORB.DAT.gz | The IAU Minor Planet Center's own orbits, epoch 9 June 2026: all 2,000 distances and tilts round to the same values as JPL's | 23 Dec 2026 |
| https://nssdc.gsfc.nasa.gov/planetary/factsheet/asteroidfact.html | Spot check of four large asteroids; for example Ceres at 2.768 AU and 10.59° (JPL: 2.766 AU and 10.59°) | 23 Dec 2026 |

**Notes**
- JPL and the Minor Planet Center fit their orbits separately and for different dates. Even so, all 2,000 asteroids agree to three decimals in distance and two in tilt. The largest gaps are 0.0005 AU and 0.005°, which is rounding only.
- The Minor Planet Center does not label orbit classes. Sorting its orbits by JPL's usual distance limits gives the same counts as JPL's classes:

  | Main belt | Mars-crossers | Jupiter trojans | Near-Earth | Centaur |
  | --- | --- | --- | --- | --- |
  | 1,925 | 31 | 22 | 21 | 1 |

- The single centaur is 944 Hidalgo. Merge it into another group if a one-point series looks odd.

### 24. `box-plot`

- **Chart:** `boxandwhisker2d`, builder `boxPlot` in `src/lib/builders/distribution.ts`.
- **Topic:** The heights of 15 pairs of young maize plants that Charles Darwin grew in four pots. One plant of each pair came from a cross with another plant. The other came from a plant that fertilised itself.
- **Why it fits:** Two groups of raw values side by side, which is what a box plot is for. The crossed plants are clearly taller, with a median of 21.5 inches against 18.0. Two stunted crossed plants show up as low outliers.

**Suggested copy**
- Caption: `Darwin's maize: crossed plants grew taller`
- Subtitle: `Source: Darwin (1876), HistData (R)`
- X axis: `How the seed was produced`. Y axis: `Height (inches)`.
- Number suffix: ` in`. Use `decimals: "2"`.

**Data** (heights to the nearest eighth of an inch, in Darwin's pair order; `pots` gives each pair's pot)

```json
{
  "categories": ["Cross-fertilised", "Self-fertilised"],
  "series": [
    {"name": "Height", "values": [[23.5, 12, 21, 22, 19.125, 21.5, 22.125, 20.375, 18.25, 21.625, 23.25, 21, 22.125, 23, 12], [17.375, 20.375, 20, 20, 18.375, 18.625, 18.625, 15.25, 16.5, 18, 16.25, 18, 12.75, 15.5, 18]]}
  ],
  "pots": [1, 1, 1, 2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 4]
}
```

Summary of the same data, for the table view (quartiles by linear interpolation):

```json
{
  "Cross-fertilised": {"n": 15, "min": 12.0, "q1": 19.75, "median": 21.5, "q3": 22.125, "max": 23.5, "mean": 20.19},
  "Self-fertilised": {"n": 15, "min": 12.75, "q1": 16.375, "median": 18.0, "q3": 18.625, "max": 20.375, "mean": 17.57}
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://www.gutenberg.org/cache/epub/4346/pg4346.txt | Darwin (1876), The Effects of Cross and Self-Fertilisation in the Vegetable Kingdom, Table 6/97: all 30 heights by pot, and Darwin's averages of 20.19 and 17.57 inches | 23 Dec 2026 |
| https://vincentarelbundock.github.io/Rdatasets/csv/HistData/ZeaMays.csv | HistData package for R (Michael Friendly), dataset ZeaMays: the same 15 pairs and pots, identical values | 23 Dec 2026 |
| https://vincentarelbundock.github.io/Rdatasets/doc/HistData/ZeaMays.html | HistData's documentation: it took the data from Andrews and Herzberg (1985), a separate transcription, and notes Fisher's 1935 analysis of the same pairs | 23 Dec 2026 |

**Notes**
- Topic changed: the Nobel ages came from one publisher and repeated `histogram-with-normal-curve`. Scotland's Munros were tried next, but two hill lists disagree by 1 to 5 m on 134 of the 282 hills.
- The two sources reached the data separately. One is Darwin's own book. The other is a statistics dataset taken from Andrews and Herzberg's 1985 collection.
- Darwin measured these young plants to the tips of their leaves, when they were 1 to 2 feet tall. HistData's notes call them final heights, but Darwin's text says otherwise.
- The crossed plant was taller in 13 of the 15 pairs. The two crossed plants at 12 inches fall below the lower fence, which sits 1.5 box heights under the box. The self-fertilised plant at 12.75 inches does too.
- The demo had four boxes. Darwin's table has only these two groups.

### 25. `error-bar`

- **Chart:** `errorbar2d`, builder `errorBar` in `src/lib/builders/distribution.ts`.
- **Topic:** How fast the universe is expanding, as measured by four independent methods, each with its uncertainty.
- **Why it fits:** One estimate per category with a margin, which is exactly an error-bar chart. The early-universe value (67.4) and the Cepheid value (73.0) do not overlap: the famous "Hubble tension".

**Suggested copy**
- Caption: `How fast is the universe expanding?`
- Subtitle: `Source: Particle Data Group review, original papers`
- X axis: `Method`. Y axis: `Hubble constant (km/s per megaparsec)`.
- No prefix. Set `yAxisMinValue: "55"` and `yAxisMaxValue: "85"`.

**Data** (one standard uncertainty; the gravitational-wave value is uneven, so it uses positive and negative error values)

```json
{
  "categories": [
    "Cosmic microwave background (Planck)",
    "Red giant stars (CCHP)",
    "Cepheid stars (SH0ES)",
    "Gravitational waves (GW170817)"
  ],
  "series": [
    {
      "name": "Hubble constant",
      "data": [
        {
          "value": 67.4,
          "errorValue": 0.5
        },
        {
          "value": 69.8,
          "errorValue": 1.7
        },
        {
          "value": 73.04,
          "errorValue": 1.04
        },
        {
          "value": 70.0,
          "positiveErrorValue": 12.0,
          "negativeErrorValue": 8.0
        }
      ]
    }
  ]
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://arxiv.org/abs/1807.06209 | Planck 2018: 67.4 ± 0.5 | 23 Dec 2026 |
| https://arxiv.org/abs/2106.15656 | Freedman (2021), red giants: 69.8 ± 0.6 (statistical) ± 1.6 (systematic) | 23 Dec 2026 |
| https://arxiv.org/abs/2112.04510 | Riess et al. (2022), Cepheids: 73.04 ± 1.04 | 23 Dec 2026 |
| https://arxiv.org/abs/1710.05835 | Gravitational waves from GW170817: 70.0, +12.0 / −8.0 | 23 Dec 2026 |
| https://pdg.lbl.gov/2024/reviews/rpp2024-rev-cosmological-parameters.pdf | Particle Data Group review, an independent compilation listing all four values | 23 Dec 2026 |

**Notes**
- The red-giant margin combines the two published uncertainties: √(0.6² + 1.6²) ≈ 1.7.
- FusionCharts supports `positiveErrorValue` and `negativeErrorValue` (both found in `fusioncharts.powercharts.js`).

### 26. `error-line`

- **Chart:** `errorline`, builder `errorLine` in `src/lib/builders/distribution.ts`.
- **Topic:** India's official estimates of wild tigers from its five national surveys, with the published range wherever two publishers agree on it.
- **Why it fits:** A trend over time where each point is an estimate. The count more than doubled, from 1,411 in 2006 to 3,682 in 2022.

**Suggested copy**
- Caption: `India's wild tigers, survey by survey`
- Subtitle: `Source: NTCA (Govt of India), Mongabay India`
- X axis: `Survey year`. Y axis: `Estimated wild tigers`.
- No prefix or suffix.

**Data** (one series; ranges as upper and lower error values)

```json
{
  "categories": [
    "2006",
    "2010",
    "2014",
    "2018",
    "2022"
  ],
  "series": [
    {
      "name": "Wild tigers in India",
      "data": [
        {
          "value": 1411,
          "positiveErrorValue": 246,
          "negativeErrorValue": 246
        },
        {
          "value": 1706
        },
        {
          "value": 2226,
          "positiveErrorValue": 265,
          "negativeErrorValue": 281
        },
        {
          "value": 2967
        },
        {
          "value": 3682,
          "positiveErrorValue": 243,
          "negativeErrorValue": 515
        }
      ]
    }
  ]
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://pib.gov.in/PressReleasePage.aspx?PRID=2076921 | Government table with all five survey totals | 23 Dec 2026 |
| https://india.mongabay.com/2019/07/good-and-bad-news-for-the-tigers-increase-in-numbers-but-threats-still-persist/ | Independent report of the four totals from 2006 to 2018: 1,411, 1,706, 2,226 and 2,967 | 23 Dec 2026 |
| https://agritech.tnau.ac.in/forestry/pdf/Tiger%20Status%20booklet_XPS170115212.pdf | NTCA and WII, Status of Tigers in India 2014 (summary booklet): 2006 1,411 (1,165 to 1,657); 2010 1,706 (1,520 to 1,909); 2014 2,226 (1,945 to 2,491) | 23 Dec 2026 |
| https://ntca.gov.in/monitoring | 2006 range of 1,165 to 1,657; 2018 standard-error range of 2,603 to 3,346 | 23 Dec 2026 |
| https://indiatogether.org/tcensus-environment | India Together, 31 March 2009: the 2006 estimate of 1,411, with a minimum of 1,165 and a maximum of 1,657 | 23 Dec 2026 |
| https://www.downtoearth.org.in/environment/indias-tiger-population-bounces-to-2226-from-a-low-of-1411-48314 | Down To Earth, 20 January 2015: 2,226 tigers in 2014, "in the range of 1,945 to 2,491" | 23 Dec 2026 |
| https://pib.gov.in/PressReleasePage.aspx?PRID=1943922 | 2022: average 3,682, upper limit 3,925, minimum 3,167 from camera-trapped areas | 23 Dec 2026 |
| https://india.mongabay.com/2023/08/improved-tiger-numbers-come-with-hidden-messages-on-invasives-habitat-connectivity/ | Mongabay India, August 2023: average 3,682, upper limit 3,925, earlier camera-trap estimate 3,167 | 23 Dec 2026 |
| https://www.deccanherald.com/india/small-leap-wild-big-cats-2403794 | Deccan Herald, 28 March 2011: the 2010 range as first announced, 1,571 to 1,875 | 23 Dec 2026 |

**Notes**
- Whiskers appear only where two publishers give the same range. 2010 and 2018 have none.
- The 2010 range was announced as 1,571 to 1,875 in 2011. The 2014 report gives 1,520 to 1,909 for the same survey. The two can't be reconciled, so 2010 has no whiskers.
- The 2018 range (2,603 to 3,346) appears only on government pages, so 2018 has no whiskers either. Add them back if a second publisher turns up.
- The 2022 range is uneven. The lower figure, 3,167, is a minimum from camera traps, not a statistical bound. Say so in the tooltip.

### 27. `error-scatter`

- **Chart:** `errorscatter`, builder `errorScatter` in `src/lib/builders/distribution.ts`.
- **Topic:** Radius against mass for the seven planets of TRAPPIST-1, with the uncertainty in both.
- **Why it fits:** Both coordinates are measurements with error bars, in two groups of planets. All seven are within 25% of Earth's radius.

**Suggested copy**
- Caption: `The seven Earth-sized planets of TRAPPIST-1`
- Subtitle: `Source: Agol et al. 2021, NASA Exoplanet Archive`
- X axis: `Radius (Earth = 1)`. Y axis: `Mass (Earth = 1)`.
- No prefix. Set `xAxisMinValue: "0.7"`, `xAxisMaxValue: "1.2"`, `yAxisMinValue: "0.2"`, `yAxisMaxValue: "1.5"`.

**Data** (radius errors are uneven, so they use positive and negative values)

```json
{
  "series": [
    {
      "name": "Inner planets (b, c, d)",
      "data": [
        {
          "label": "TRAPPIST-1 b",
          "x": 1.116,
          "y": 1.374,
          "horizontalPositiveErrorValue": 0.014,
          "horizontalNegativeErrorValue": 0.012,
          "verticalErrorValue": 0.069
        },
        {
          "label": "TRAPPIST-1 c",
          "x": 1.097,
          "y": 1.308,
          "horizontalPositiveErrorValue": 0.014,
          "horizontalNegativeErrorValue": 0.012,
          "verticalErrorValue": 0.056
        },
        {
          "label": "TRAPPIST-1 d",
          "x": 0.788,
          "y": 0.388,
          "horizontalPositiveErrorValue": 0.011,
          "horizontalNegativeErrorValue": 0.01,
          "verticalErrorValue": 0.012
        }
      ]
    },
    {
      "name": "Outer planets (e, f, g, h)",
      "data": [
        {
          "label": "TRAPPIST-1 e",
          "x": 0.92,
          "y": 0.692,
          "horizontalPositiveErrorValue": 0.013,
          "horizontalNegativeErrorValue": 0.012,
          "verticalErrorValue": 0.022
        },
        {
          "label": "TRAPPIST-1 f",
          "x": 1.045,
          "y": 1.039,
          "horizontalPositiveErrorValue": 0.013,
          "horizontalNegativeErrorValue": 0.012,
          "verticalErrorValue": 0.031
        },
        {
          "label": "TRAPPIST-1 g",
          "x": 1.129,
          "y": 1.321,
          "horizontalPositiveErrorValue": 0.015,
          "horizontalNegativeErrorValue": 0.013,
          "verticalErrorValue": 0.038
        },
        {
          "label": "TRAPPIST-1 h",
          "x": 0.755,
          "y": 0.326,
          "horizontalPositiveErrorValue": 0.014,
          "horizontalNegativeErrorValue": 0.014,
          "verticalErrorValue": 0.02
        }
      ]
    }
  ]
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://arxiv.org/abs/2010.01074 | Agol et al. (2021), table of masses and radii for planets b to h | 23 Dec 2026 |
| https://exoplanetarchive.ipac.caltech.edu/TAP/sync?query=select+pl_name,pl_rade,pl_radeerr1,pl_radeerr2,pl_bmasse,pl_bmasseerr1,pl_bmasseerr2,pl_refname+from+ps+where+hostname=%27TRAPPIST-1%27 | NASA archive entries for the same paper, identical values | 23 Dec 2026 |
| https://exoplanet.eu/catalog/csv/ | Encyclopaedia of Exoplanetary Systems (Paris Observatory), TRAPPIST-1 rows updated 2 September 2026. Its masses and radii, in Jupiter units, convert to the same values for all seven planets | 23 Dec 2026 |

**Notes**
- Two independent catalogues, at NASA and at the Paris Observatory, list the paper's values. This is the same pattern as `error-bar`, which pairs papers with a review.
- exoplanet.eu gives h's mass error as 0.019 after conversion (paper 0.020). It gives f's upper radius error as 0.001, which looks like a typing slip. The paper's values are used.
- The errors are 1% to 6%. They are small but visible at the suggested axis range.
- Check that the error-scatter type accepts `horizontalPositiveErrorValue`. If not, use the larger of the two radius errors as `horizontalErrorValue`.
- This is now the only exoplanet demo in this file.

### 28. `scatter-with-regression-line`

- **Chart:** `scatter` with variant `regression`, builder `regression` in `src/lib/builders/distribution.ts`.
- **Topic:** Edwin Hubble's 1929 measurements: the farther a galaxy, the faster it moves away. This is the first evidence that the universe is expanding.
- **Why it fits:** One series of 24 pairs and a straight-line relationship for FusionCharts to fit. A plain least-squares fit gives about 454 km/s per megaparsec; Hubble, correcting for the Sun's own motion, reported 500.

**Suggested copy**
- Caption: `Galaxies recede faster the farther they are, 1929`
- Subtitle: `Source: Hubble (1929), PNAS; NASA`
- X axis: `Distance (million parsecs)`. Y axis: `Velocity (km/s)`.
- No prefix. Allow negative velocities: `setAdaptiveYMin: "1"`.

**Data** (Table 1 of the paper; negative velocities are galaxies moving towards us)

```json
{
  "series": [
    {"name": "Nebulae measured by Hubble", "data": [{"label": "Small Magellanic Cloud", "x": 0.032, "y": 170}, {"label": "Large Magellanic Cloud", "x": 0.034, "y": 290}, {"label": "NGC 6822", "x": 0.214, "y": -130}, {"label": "NGC 598", "x": 0.263, "y": -70}, {"label": "NGC 221", "x": 0.275, "y": -185}, {"label": "NGC 224", "x": 0.275, "y": -220}, {"label": "NGC 5457", "x": 0.45, "y": 200}, {"label": "NGC 4736", "x": 0.5, "y": 290}, {"label": "NGC 5194", "x": 0.5, "y": 270}, {"label": "NGC 4449", "x": 0.63, "y": 200}, {"label": "NGC 4214", "x": 0.8, "y": 300}, {"label": "NGC 3031", "x": 0.9, "y": -30}, {"label": "NGC 3627", "x": 0.9, "y": 650}, {"label": "NGC 4826", "x": 0.9, "y": 150}, {"label": "NGC 5236", "x": 0.9, "y": 500}, {"label": "NGC 1068", "x": 1.0, "y": 920}, {"label": "NGC 5055", "x": 1.1, "y": 450}, {"label": "NGC 7331", "x": 1.1, "y": 500}, {"label": "NGC 4258", "x": 1.4, "y": 500}, {"label": "NGC 4151", "x": 1.7, "y": 960}, {"label": "NGC 4382", "x": 2.0, "y": 500}, {"label": "NGC 4472", "x": 2.0, "y": 850}, {"label": "NGC 4486", "x": 2.0, "y": 800}, {"label": "NGC 4649", "x": 2.0, "y": 1090}]}
  ]
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://science.nasa.gov/apod/a-relation-between-distance-and-radial-velocity-among-extra-galactic-nebulae/ | NASA's transcription of Table 1 and the stated K = 500 km/s per million parsecs | 23 Dec 2026 |
| https://www.astro.rug.nl/~weygaert/tim1publication/cosmo2007/literature/hubble.1929.pdf | Scan of the original PNAS paper, Table 1: same 24 distances and velocities | 23 Dec 2026 |

**Notes**
- Distances to galaxies were later revised, and today's measurements give about 67 to 73 (see `error-bar`). That contrast makes a good line for the description.
- Names are written out for the two Magellanic Clouds; the rest keep their NGC numbers.

### 29. `histogram`

- **Chart:** `column2d` with variant `histogram`, builder `histogram` in `src/lib/builders/cartesian.ts`.
- **Topic:** The greatest length of totality for each total solar eclipse of the 21st century, grouped into one-minute ranges.
- **Why it fits:** One measure grouped into equal ranges, with a clear shape. About half the eclipses give two to four minutes, and only four give six or more.

**Suggested copy**
- Caption: `How long total solar eclipses last, 2001–2100`
- Subtitle: `Source: NASA eclipse catalogue (Espenak and Meeus)`
- X axis: `Longest totality (minutes)`. Y axis: `Total eclipses`.
- No prefix or suffix.

**Data** (counts per one-minute range; the raw durations in seconds are included for the Code tab)

```json
{
  "categories": ["1-2", "2-3", "3-4", "4-5", "5-6", "6-7"],
  "series": [
    {"name": "Total eclipses", "values": [10, 18, 15, 13, 7, 4]}
  ],
  "raw_seconds": [297,124,117,247,147,399,320,242,167,249,160,273,130,114,268,138,383,310,224,157,249,174,238,138,111,111,291,124,366,291,208,248,184,197,149,110,143,315,157,349,268,194,66,244,191,193,149,162,109,174,340,175,333,241,184,108,238,194,216,98,178,111,198,366,190,318,212],
  "dates": ["2001 Jun 21","2002 Dec 04","2003 Nov 23","2006 Mar 29","2008 Aug 01","2009 Jul 22","2010 Jul 11","2012 Nov 13","2015 Mar 20","2016 Mar 09","2017 Aug 21","2019 Jul 02","2020 Dec 14","2021 Dec 04","2024 Apr 08","2026 Aug 12","2027 Aug 02","2028 Jul 22","2030 Nov 25","2033 Mar 30","2034 Mar 20","2035 Sep 02","2037 Jul 13","2038 Dec 26","2039 Dec 15","2041 Apr 30","2042 Apr 20","2044 Aug 23","2045 Aug 12","2046 Aug 02","2048 Dec 05","2052 Mar 30","2053 Sep 12","2055 Jul 24","2057 Jan 05","2057 Dec 26","2059 May 11","2060 Apr 30","2061 Apr 20","2063 Aug 24","2064 Aug 12","2066 Dec 17","2068 May 31","2070 Apr 11","2071 Sep 23","2072 Sep 12","2073 Aug 03","2075 Jan 16","2076 Jan 06","2077 May 22","2078 May 11","2079 May 01","2081 Sep 03","2082 Aug 24","2084 Dec 27","2086 Jun 11","2088 Apr 21","2089 Oct 04","2090 Sep 23","2091 Aug 15","2093 Jan 27","2094 Jan 16","2095 Jun 02","2096 May 22","2097 May 11","2099 Sep 14","2100 Sep 04"]
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://eclipse.gsfc.nasa.gov/SEcat5/SE2001-2100.html | All 224 solar eclipses of 2001–2100, of which 68 are total, with the duration at greatest eclipse | 23 Dec 2026 |
| https://ssp.imcce.fr/forms/solar-eclipses | Paris Observatory's eclipse service (former IMCCE), computed with its own INPOP19A ephemeris and read through its public API (opale.imcce.fr): all 67 eclipses are central and total, and every duration is within 4 seconds of NASA's | 23 Dec 2026 |
| https://www.timeanddate.com/eclipse/solar/2009-july-22 | Spot check: 22 July 2009 totality lasted 6 minutes 39 seconds | 23 Dec 2026 |
| https://skyandtelescope.org/astronomy-news/plan-for-the-2027-eclipse-of-the-century-one-year-from-now/ | Spot check: 2009 was the longest of the century at 6 minutes 39 seconds; 2027 gives about 6 minutes 22 seconds near Luxor (NASA: 6m23s at greatest eclipse) | 23 Dec 2026 |

**Notes**
- 67 eclipses are counted. The total eclipse of 9 April 2043 just grazes the Earth and has no central duration, so it is left out. Paris Observatory also lists it as non-central.
- Paris Observatory's figures were read at its own point of greatest eclipse. They differ from NASA's by 1.2 seconds at the median and by 4 seconds at most. That is expected from slightly different ephemerides and Moon sizes.
- 66 of the 67 eclipses land in the same one-minute range in both catalogues. The exception is 24 August 2082, which sits on the 4-minute line: NASA gives 4m01s and Paris 3m58s. The counts use NASA's values. With Paris's values, the 3–4 and 4–5 minute columns would read 16 and 12.
- Only four eclipses reach six minutes, and both catalogues agree on all four.

  | Date | NASA | Paris Observatory |
  | --- | --- | --- |
  | 22 July 2009 | 6m39s | 6m39s |
  | 2 August 2027 | 6m23s | 6m22s |
  | 12 August 2045 | 6m06s | 6m05s |
  | 22 May 2096 | 6m06s | 6m09s |

### 30. `scatter-with-polynomial-trend`

- **Chart:** `scatter` with variant `polynomial`, builder `polynomial` in `src/lib/builders/distribution.ts`.
- **Topic:** The density of pure water between 0.25 °C and 8 °C.
- **Why it fits:** It rises and then falls, so a curve fits and a straight line does not. The peak near 4 °C is why lakes freeze from the top down and fish survive the winter below.

**Suggested copy**
- Caption: `Water is densest at about 4 °C`
- Subtitle: `Source: NIST (IAPWS-95), CIPM formula (Tanaka 2001)`
- X axis: `Temperature (°C)`. Y axis: `Density (kg/m³)`.
- No prefix. Set `yAxisMinValue: "999.84"`, `yAxisMaxValue: "999.98"`, `decimals: "3"`.

**Data** (32 points, `[temperature °C, density kg/m³]`, at 1 atmosphere)

```json
{
  "series": [
    {"name": "Pure water at 1 atmosphere", "points": [[0.25, 999.86], [0.5, 999.875], [0.75, 999.889], [1.0, 999.902], [1.25, 999.914], [1.5, 999.925], [1.75, 999.934], [2.0, 999.943], [2.25, 999.951], [2.5, 999.957], [2.75, 999.963], [3.0, 999.967], [3.25, 999.971], [3.5, 999.973], [3.75, 999.975], [4.0, 999.975], [4.25, 999.974], [4.5, 999.973], [4.75, 999.97], [5.0, 999.967], [5.25, 999.962], [5.5, 999.957], [5.75, 999.95], [6.0, 999.943], [6.25, 999.935], [6.5, 999.925], [6.75, 999.915], [7.0, 999.904], [7.25, 999.892], [7.5, 999.879], [7.75, 999.866], [8.0, 999.851]]}
  ]
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://webbook.nist.gov/cgi/fluid.cgi?Action=Data&Wide=on&ID=C7732185&Type=IsoBar&Digits=7&P=0.101325&THigh=8&TLow=0.25&TInc=0.25&RefState=DEF&TUnit=C&PUnit=MPa&DUnit=kg%2Fm3 | NIST Chemistry WebBook values from the IAPWS-95 formulation | 23 Dec 2026 |
| https://pythonhosted.org/chempy/_modules/chempy/properties/water_density_tanaka_2001.html | Coefficients of the CIPM formula (Tanaka et al. 2001, Metrologia); recomputed, it matches every NIST value within 0.0003 kg/m³ | 23 Dec 2026 |
| https://iapws.org/documents/release/Advise4.download | IAPWS note: the CIPM formula is the metrology standard and IAPWS-95 agrees with it in this range | 23 Dec 2026 |

**Notes**
- The maximum is 999.975 kg/m³ at 3.98 °C.
- USGS gives the same peak near 4 °C but rounds its table to 1.00000 g/cm³, so it is not used for values.
- The demo uses 30 points; 32 points work the same way.

### 31. `histogram-with-normal-curve`

- **Chart:** `mscombi2d` with variant `histnormal`, builder `histogramNormal` in `src/lib/builders/combination.ts`.
- **Topic:** Total rainfall in each year from 1881 to 1998 at Durham University Observatory, in 50 mm ranges, against a normal curve with the same mean and spread.
- **Why it fits:** 118 yearly totals make a clean bell, and the curve fits it closely. Durham is one of England's drier places, and a typical year brings about 640 mm.

**Suggested copy**
- Caption: `Durham's yearly rainfall, 1881–1998`
- Subtitle: `Source: Durham University, Met Office`
- X axis: `Rainfall in the year (mm)`. Y axis: `Years`.
- No prefix or suffix on the counts.

**Data** (normal curve for a mean of 644.4 mm and a spread of 98.0 mm, worked out the way the builder does; `annualTotals` runs from 1881 to 1998)

```json
{
  "categories": ["400-450", "450-500", "500-550", "550-600", "600-650", "650-700", "700-750", "750-800", "800-850", "850-900"],
  "series": [
    {"name": "Years", "values": [2, 7, 14, 16, 23, 20, 19, 10, 5, 2]},
    {"name": "Normal curve", "renderAs": "spline", "values": [2.0, 5.4, 11.4, 18.7, 23.6, 22.9, 17.1, 9.9, 4.4, 1.5]}
  ],
  "mean": 644.4,
  "sd": 98.0,
  "n": 118,
  "binWidth": 50,
  "firstYear": 1881,
  "annualTotals": [711.4, 850.2, 637.3, 542.2, 650.9, 812.1, 547.1, 695.4, 524.8, 658.6, 623.7, 714.1, 512.1, 604.6, 700.2, 623.3, 554.2, 527.8, 610.7, 732.1, 584.2, 470.8, 783.6, 482.3, 487.8, 604.4, 631.6, 493.1, 629.8, 631.3, 584.4, 740.8, 594.3, 658.6, 659.5, 691.0, 660.2, 573.6, 661.7, 653.5, 490.3, 682.8, 631.3, 727.5, 663.4, 629.9, 736.5, 598.2, 512.5, 885.7, 707.1, 662.3, 619.6, 690.1, 760.2, 740.6, 791.1, 648.9, 799.0, 657.9, 681.2, 514.6, 569.7, 737.1, 630.9, 722.6, 623.1, 755.3, 472.0, 803.7, 744.9, 570.9, 521.9, 781.0, 484.2, 628.3, 550.2, 664.8, 439.8, 783.3, 709.8, 575.4, 672.6, 517.2, 814.6, 765.0, 719.2, 743.2, 758.5, 562.9, 541.1, 551.3, 503.4, 589.0, 546.2, 682.8, 594.2, 747.9, 783.1, 808.7, 693.3, 585.1, 675.4, 615.4, 645.9, 709.3, 729.9, 642.7, 415.9, 597.6, 532.8, 640.8, 749.7, 611.6, 605.5, 520.2, 641.6, 818.0]
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://durhamweather.webspace.durham.ac.uk/wp-content/uploads/sites/26/2025/03/Durham-Observatory-monthly-precipitation-totals-updated-to-2024.xlsx | Durham University Observatory: monthly and yearly rainfall since 1868; every yearly total used | 23 Dec 2026 |
| https://www.metoffice.gov.uk/pub/data/weather/uk/climate/stationdata/durhamdata.txt | Met Office historic station data for Durham: for every year from 1881 to 1998, the 12 monthly values add up to the same yearly total, within 0.1 mm | 23 Dec 2026 |
| https://durhamweather.webspace.durham.ac.uk/open-access-climate-datasets/ | The University's dataset page, which publishes the rainfall series with its documentation | 23 Dec 2026 |

**Notes**
- Topic changed: the Nobel ages came from one publisher and repeated `box-plot`.
- The spread is the population standard deviation, as the builder works it out. The builder starts its ranges at zero, so these ranges need an offset of 400 mm.
- 1881 to 1998 is the longest span where the two files agree. The Met Office file starts in 1880, and its 1880 total is 49 mm higher. From 1999 the two files differ by a few millimetres in most years, and by up to 66 mm.
- The driest year is 1989, at 415.9 mm. The wettest is 1930, at 885.7 mm.
- The bars follow the curve closely, with a slightly flatter top. The demo had nine ranges, and this one has ten.

### 32. `box-plot-with-mean-and-outliers`

- **Chart:** `boxandwhisker2d` with variant `boxoutliers`, builder `boxOutliers` in `src/lib/builders/distribution.ts`.
- **Topic:** The 100 measurements Albert Michelson made of the speed of light in 1879, in five experiments of 20 runs each.
- **Why it fits:** Five groups of raw values with real outliers and means that differ from the medians. Experiment 3 has a very tight middle half, so five of its values count as outliers.

**Suggested copy**
- Caption: `Michelson's 100 measurements of light speed, 1879`
- Subtitle: `Source: Michelson (1880), R datasets (morley)`
- X axis: `Experiment`. Y axis: `Measured speed minus 299,000 (km/s)`.
- Number suffix: ` km/s`.

**Data** (each value is the speed in air minus 299,000 km/s; the builder needs outliers in their own field, listed under Notes)

```json
{
  "categories": ["Experiment 1", "Experiment 2", "Experiment 3", "Experiment 4", "Experiment 5"],
  "series": [
    {"name": "Speed of light minus 299,000 km/s", "values": [[850, 740, 900, 1070, 930, 850, 950, 980, 980, 880, 1000, 980, 930, 650, 760, 810, 1000, 1000, 960, 960], [960, 940, 960, 940, 880, 800, 850, 880, 900, 840, 830, 790, 810, 880, 880, 830, 800, 790, 760, 800], [880, 880, 880, 860, 720, 720, 620, 860, 970, 950, 880, 910, 850, 870, 840, 840, 850, 840, 840, 840], [890, 810, 810, 820, 800, 770, 760, 740, 750, 760, 910, 920, 890, 860, 880, 720, 840, 850, 850, 780], [890, 840, 780, 810, 760, 810, 790, 810, 820, 850, 870, 870, 810, 740, 810, 940, 950, 800, 810, 870]]}
  ]
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://www.gutenberg.org/cache/epub/11753/pg11753.txt | Michelson (1880), Experimental Determination of the Velocity of Light: the table of all 100 results, in order | 23 Dec 2026 |
| https://raw.githubusercontent.com/wch/r-source/trunk/src/library/datasets/data/morley.tab | R's `morley` dataset, transcribed via Stigler and Weekes: identical 100 values in the same order | 23 Dec 2026 |

**Notes**
- Outliers by the 1.5 × interquartile-range rule are listed below. Move them to the `outliers` field and keep the rest as values.

  ```json
  {"Experiment 1": [650], "Experiment 3": [620, 720, 720, 950, 970]}
  ```

- Experiment means run from 820.5 to 909. The overall mean of 852.4 corresponds to 299,852 km/s in air.
- The value Michelson measured is the speed in air. The modern speed in a vacuum is 299,792.458 km/s.

### 33. `ridgeline-chart`

- **Chart:** `mssplinearea` with variant `ridgeline`, builder `ridgeline` in `src/lib/builders/creative-xy.ts`.
- **Topic:** The average daily maximum temperature at Armagh Observatory in Northern Ireland, for each calendar month. Each month is a bell curve built from its 30 values for 1974 to 2003.
- **Why it fits:** Twelve groups, as in the demo, each drawn from its mean and spread. The ridges move from about 7 °C in January to almost 20 °C in July and back. The spring and autumn ridges are narrower than the winter ones.

**Suggested copy**
- Caption: `Average daily high at Armagh by month, 1974–2003`
- Subtitle: `Source: Armagh Observatory, Met Office`
- X axis: `Average daily maximum (°C)`. One ridge per month.
- Number suffix: ` °C`. Use `decimals: "1"`.

**Data** (`years` is how many years each month covers. `sd` is the sample standard deviation. The builder should read `mean` instead of `meanDay`. `coolestYear` and `warmestYear` replace `earliest` and `latest`, for tooltips only)

```json
{
  "groups": [
    {"name": "January", "years": 30, "mean": 7.1, "sd": 1.6, "coolestYear": 1985, "warmestYear": 2002},
    {"name": "February", "years": 30, "mean": 7.7, "sd": 1.6, "coolestYear": 1986, "warmestYear": 1998},
    {"name": "March", "years": 30, "mean": 9.8, "sd": 1.3, "coolestYear": 1979, "warmestYear": 2003},
    {"name": "April", "years": 30, "mean": 12.3, "sd": 1.2, "coolestYear": 1986, "warmestYear": 2003},
    {"name": "May", "years": 30, "mean": 15.3, "sd": 1.1, "coolestYear": 1979, "warmestYear": 2001},
    {"name": "June", "years": 30, "mean": 17.7, "sd": 1.2, "coolestYear": 1987, "warmestYear": 1976},
    {"name": "July", "years": 30, "mean": 19.6, "sd": 1.6, "coolestYear": 1988, "warmestYear": 1989},
    {"name": "August", "years": 30, "mean": 19.4, "sd": 1.7, "coolestYear": 1986, "warmestYear": 1995},
    {"name": "September", "years": 30, "mean": 16.6, "sd": 0.9, "coolestYear": 1974, "warmestYear": 1991},
    {"name": "October", "years": 30, "mean": 13.0, "sd": 1.2, "coolestYear": 1981, "warmestYear": 1995},
    {"name": "November", "years": 30, "mean": 9.7, "sd": 1.2, "coolestYear": 1977, "warmestYear": 1994},
    {"name": "December", "years": 30, "mean": 7.6, "sd": 1.4, "coolestYear": 1976, "warmestYear": 1988}
  ],
  "unit": "°C"
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://climate.armagh.ac.uk/calibrated/airtemp/TMAXC-MON-C.DAT | Armagh Observatory and Planetarium: calibrated monthly mean maximum temperature, 1844 to 2004 | 23 Dec 2026 |
| https://www.metoffice.gov.uk/pub/data/weather/uk/climate/stationdata/armaghdata.txt | Met Office historic station data for Armagh: all 360 months from 1974 to 2003 are within 0.26 °C of the Observatory's. All 12 means and spreads match to 0.1 °C, and the coolest and warmest years are the same in every month | 23 Dec 2026 |
| https://climate.armagh.ac.uk/calibrated/airtemp/index.html | The Observatory's calibrated temperature page, which explains the corrections for instrument errors and changes in reading times | 23 Dec 2026 |

**Notes**
- Topic changed: the Kyoto bloom dates came from one long record, and cherry blossom recurs in another research file.
- The Observatory's series is corrected for instrument errors, so single months differ from the Met Office's by up to 0.26 °C. The coldest and warmest monthly values differ by up to 0.15 °C, so the data names years instead of values.
- The calibrated series ends in 2004. 1974 to 2003 is the latest 30-year span where both sources round to the same mean and spread.
- In May the Observatory's record ties 1979 with 1996 as the coolest year. In July the Met Office ties 1988 with two other years. The years given are the ones both sources share.

### 34. `strip-plot`

- **Chart:** `scatter` with variant `strip-plot`, builder `stripPlot` in `src/lib/builders/creative-part4.ts`.
- **Topic:** The finishing time of every finalist in the women's 100 metres at five Olympic Games.
- **Why it fits:** Five groups, one dot per runner, so every value stays visible. The 2016 and 2024 finals each have one runner far behind the rest, shown as a lone dot.

**Suggested copy**
- Caption: `Every women's Olympic 100 m final, 2008–2024`
- Subtitle: `Source: Olympedia, ESPN`
- X axis: `Time (seconds)`. One row per final.
- Number suffix: ` s`. Set `xAxisMinValue: "10.5"` and `xAxisMaxValue: "14"`.

**Data** (eight finalists per final, fastest first)

```json
{
  "groups": [
    {
      "name": "2008 final",
      "values": [
        10.78,
        10.98,
        10.98,
        11.03,
        11.07,
        11.14,
        11.19,
        11.2
      ]
    },
    {
      "name": "2012 final",
      "values": [
        10.75,
        10.78,
        10.81,
        10.85,
        10.89,
        10.94,
        11.0,
        11.01
      ]
    },
    {
      "name": "2016 final",
      "values": [
        10.71,
        10.83,
        10.86,
        10.86,
        10.9,
        10.92,
        10.94,
        11.8
      ]
    },
    {
      "name": "2020 final (held 2021)",
      "values": [
        10.61,
        10.74,
        10.76,
        10.91,
        10.97,
        10.99,
        11.02,
        11.12
      ]
    },
    {
      "name": "2024 final",
      "values": [
        10.72,
        10.87,
        10.92,
        10.96,
        10.97,
        10.99,
        11.04,
        13.84
      ]
    }
  ]
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://www.olympedia.org/results/2013815 (and the four earlier finals) | All 40 finishing times | 23 Dec 2026 |
| https://www.runblogrun.com/?p=1605 | 2008 final: all eight times | 23 Dec 2026 |
| https://www.skysports.com/olympics/news/4001569/fraser-leads-jamaican-sweep | 2008 final: seven of the eight times, all but 11.19 | 23 Dec 2026 |
| https://africa.espn.com/olympics/summer/2012/results/_/event/302/discipline/3 | 2012 final: all eight times | 23 Dec 2026 |
| https://africa.espn.com/olympics/summer/2016/results/_/event/302/discipline/3 | 2016 final: all eight times | 23 Dec 2026 |
| https://africa.espn.com/olympics/summer/2020/results/_/event/302/discipline/3 | 2020 final (held 2021): all eight times | 23 Dec 2026 |
| https://trackandfieldnews.com/?p=134375 | 2024 final: all eight times, wind −0.1 | 23 Dec 2026 |
| https://citiusmag.com/articles/julien-alfred-100m-olympic-champion-paris-2024 | 2024 final: all eight times | 23 Dec 2026 |

**Notes**
- Julien Alfred's 10.72 in 2024 was Saint Lucia's first Olympic gold. Elaine Thompson-Herah's 10.61 in 2021 is the fastest time in these five finals.
- The two slow dots are real. Marie-Josée Ta Lou-Smith pulled up during the 2024 final and finished in 13.84. Christania Williams ran 11.80 in 2016.
- World Athletics' results pages sit behind a bot check and olympics.com timed out, so independent sports publishers confirm the times. Wikipedia is no longer used.
- The Tokyo Games were held in 2021 but keep the name 2020.

### 35. `forest-plot`

- **Chart:** `errorscatter` with variant `forest-plot`, builder `forestPlot` in `src/lib/builders/creative-part4.ts`.
- **Topic:** Five landmark measurements of Newton's gravitational constant, each with its uncertainty, and the internationally agreed value that combines all experiments.
- **Why it fits:** Many studies and one overall result, without needing medicine. The studies disagree by more than their error bars, which is why G is the least precisely known fundamental constant.

**Suggested copy**
- Caption: `Measuring the gravitational constant, G`
- Subtitle: `Source: original papers, CODATA 2018 and 2022`
- X axis: `G (× 10⁻¹¹ m³ kg⁻¹ s⁻²)`. Replace the "No effect" line with a dashed line at 6.67430 labelled `CODATA 2022`.
- No prefix or suffix. Use `decimals: "5"`.

**Data** (one standard uncertainty each; the last row is the combined value)

```json
{
  "studies": [
    {
      "name": "Univ. of Washington 2000",
      "value": 6.674215,
      "uncertainty": 0.000092
    },
    {
      "name": "Univ. of Zurich 2006",
      "value": 6.674252,
      "uncertainty": 0.000124
    },
    {
      "name": "LENS cold atoms 2014",
      "value": 6.67191,
      "uncertainty": 0.00099
    },
    {
      "name": "HUST time-of-swing 2018",
      "value": 6.674184,
      "uncertainty": 0.000078
    },
    {
      "name": "HUST acceleration 2018",
      "value": 6.674484,
      "uncertainty": 0.000077
    },
    {
      "name": "CODATA 2022 value",
      "value": 6.6743,
      "uncertainty": 0.00015
    }
  ],
  "unit": "× 10⁻¹¹ m³ kg⁻¹ s⁻²"
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://arxiv.org/abs/gr-qc/0006043 | Gundlach and Merkowitz (2000), University of Washington: 6.674215 ± 0.000092 | 23 Dec 2026 |
| https://arxiv.org/abs/gr-qc/0609027 | Schlamminger et al. (2006), Zurich: 6.674252 (109) (54), combined in the paper's own table to 6.674252 (124). The same table lists Gundlach and Merkowitz at 6.674215 (92) | 23 Dec 2026 |
| https://arxiv.org/abs/1412.7954 | Rosi et al. (2014), cold-atom interferometry: 6.67191 (99) | 23 Dec 2026 |
| https://ideas.repec.org/a/nat/nature/v560y2018i7720d10.1038_s41586-018-0431-5.html | Li et al. (2018, Nature) abstract: 6.674184 and 6.674484, with relative uncertainties of 11.64 and 11.61 parts per million | 23 Dec 2026 |
| https://physics.nist.gov/cuu/pdf/RevModPhys.93.025010.pdf | CODATA 2018, Table XXIX: UZur-06 6.674 25(12), LENS-14 6.671 91(99), HUSTT-18 6.674 184(78), HUSTA-18 6.674 484(77), UWash-00 6.674 255(92), JILA-18 6.672 60(25) | 23 Dec 2026 |
| https://physics.nist.gov/cgi-bin/cuu/Value?bg | CODATA 2022 recommended value: 6.674 30(15) | 23 Dec 2026 |
| https://pdg.lbl.gov/2024/reviews/rpp2024-rev-phys-constants.pdf | Particle Data Group 2024 table of constants: G = 6.674 30(15) | 23 Dec 2026 |

**Notes**
- Each study value appears in its own paper and in an independent compilation. CODATA 2018 lists every study except Washington's published value. The Zurich paper's table lists that one.
- CODATA lists the Washington result as 6.674255, after a correction the authors sent in 2002. The published 6.674215 is used here because two publishers give it. The difference is less than half the error bar.
- The JILA 2010 value (6.67234) was later found to contain two calculation errors. The authors corrected it in 2019 to 6.67260 ± 0.00025, so it is left out.
- The two 2018 results come from one Wuhan laboratory, the Huazhong University of Science and Technology (HUST), using two different methods. They disagree with each other by more than their error bars, which shows why G is hard to pin down.
- The Zurich uncertainty is the paper's own combined figure, 0.000124.
- The builder draws odds ratios around 1.0. Set the axis to about 6.670 to 6.676 and drop the "Clear effect" grouping, which does not apply here.
- Five studies and the combined value make six rows, as in the demo.

### 36. `connected-scatter`

- **Chart:** `scatter` with variant `connected-scatter`, builder `connectedScatter` in `src/lib/builders/creative-part5.ts`.
- **Topic:** World life expectancy at birth against births per woman, one point a year from 1960 to 2023. The path runs down and to the right: longer lives and smaller families. Fertility rises at first, in the early 1960s, and the path loops back in 2020 and 2021.
- **Why it fits:** Two measures that move together over time, which is what a connected scatter shows. Each point's color moves from the first year's to the last.

**Suggested copy**
- Caption: `Longer lives and fewer births worldwide` (39 characters)
- Subtitle: `Source: UN World Population Prospects and World Bank`
- X axis: `Life expectancy at birth (years)`, 45 to 75. Y axis: `Births per woman`, 2 to 5.5.
- Every tenth year is named, and so is 2023. 2020 is left unnamed, as it would sit on top of 2023.

**Data** (`[year, life expectancy, births per woman]`)

```json
{
  "name": "World",
  "points": [
    [1960, 47.8, 4.7], [1961, 50.3, 4.57], [1962, 53.2, 5.02], [1963, 53.7, 5.31], [1964, 54.3, 5.12], [1965, 54.0, 5.07],
    [1966, 54.6, 4.96], [1967, 55.1, 4.85], [1968, 55.6, 4.96], [1969, 56.0, 4.87], [1970, 56.3, 4.83], [1971, 56.0, 4.68],
    [1972, 57.2, 4.54], [1973, 57.7, 4.42], [1974, 58.1, 4.26], [1975, 58.3, 4.08], [1976, 58.6, 3.97], [1977, 59.2, 3.85],
    [1978, 59.5, 3.79], [1979, 60.2, 3.77], [1980, 60.5, 3.74], [1981, 60.9, 3.71], [1982, 61.3, 3.71], [1983, 61.5, 3.58],
    [1984, 61.9, 3.55], [1985, 62.2, 3.51], [1986, 62.7, 3.5], [1987, 63.2, 3.48], [1988, 63.4, 3.39], [1989, 63.8, 3.35],
    [1990, 64.0, 3.31], [1991, 64.1, 3.13], [1992, 64.3, 3.04], [1993, 64.4, 2.98], [1994, 64.3, 2.93], [1995, 64.9, 2.89],
    [1996, 65.2, 2.85], [1997, 65.5, 2.81], [1998, 65.7, 2.78], [1999, 66.0, 2.75], [2000, 66.4, 2.75], [2001, 66.8, 2.71],
    [2002, 67.1, 2.68], [2003, 67.4, 2.66], [2004, 67.7, 2.65], [2005, 68.1, 2.63], [2006, 68.6, 2.62], [2007, 69.0, 2.62],
    [2008, 69.3, 2.63], [2009, 69.7, 2.62], [2010, 70.1, 2.6], [2011, 70.4, 2.59], [2012, 70.8, 2.61], [2013, 71.1, 2.57],
    [2014, 71.4, 2.56], [2015, 71.6, 2.54], [2016, 71.9, 2.54], [2017, 72.1, 2.5], [2018, 72.4, 2.44], [2019, 72.6, 2.4],
    [2020, 71.9, 2.32], [2021, 70.9, 2.29], [2022, 72.6, 2.27], [2023, 73.2, 2.25]
  ]
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://population.un.org/wpp/downloads | UN World Population Prospects 2024, medium variant, world: `LEx` and `TFR` for every year. All 64 points match it to the rounding shown | 24 Dec 2026 |
| https://data.worldbank.org/indicator/SP.DYN.TFRT.IN?locations=1W | World Bank fertility rate, world: within 0.06 of the UN's every year | 24 Dec 2026 |
| https://data.worldbank.org/indicator/SP.DYN.LE00.IN?locations=1W | World Bank life expectancy at birth, world: higher than the UN's, by 3.1 years in 1960, about 1 year in 2005 and 0.1 years in 2023 | 24 Dec 2026 |

**Notes**
- The World Bank's world life expectancy is a weighted average of its countries' figures, so it runs higher than the UN's in the early years. The path's shape is the same in both.
- The dip in 2020 and 2021 is the COVID-19 pandemic. Life expectancy was back above its 2019 level by 2023.

### 37. `quadrant-chart`

- **Chart:** `scatter` with variant `quadrant`, builder `quadrantChart` in `src/lib/builders/creative-part5.ts`. The quadrant lines and corner labels are FusionCharts' own (`drawQuadrant`).
- **Topic:** Vitamin C against dietary fiber in ten common fruits, per 100 g raw, split at the median of each.
- **Why it fits:** Four groups with a plain meaning each. Guava leads on both, berries on fiber and citrus on vitamin C.

**Suggested copy**
- Caption: `Vitamin C and fiber in ten fruits` (33 characters)
- Subtitle: `Source: USDA and FSANZ`
- X axis: `Fiber per 100 g (g)`, with room left of zero for the bottom-left label. Y axis: `Vitamin C per 100 g (mg)`, 0 to 250.
- Quarters, top left to bottom right: `More vitamin C`, `More of both`, `Less of both`, `More fiber`.

**Data** (fiber in g, vitamin C in mg; split at the medians, 2.7 g and 37 mg)

```json
{
  "items": [
    { "name": "Guava", "x": 5.4, "y": 228 },
    { "name": "Kiwifruit", "x": 3.0, "y": 92.7 },
    { "name": "Orange", "x": 2.4, "y": 53.2 },
    { "name": "Pineapple", "x": 1.4, "y": 47.8 },
    { "name": "Papaya", "x": 1.7, "y": 60.9 },
    { "name": "Raspberries", "x": 6.5, "y": 26.2 },
    { "name": "Blackberries", "x": 5.3, "y": 21.0 },
    { "name": "Pear", "x": 3.1, "y": 4.3 },
    { "name": "Apple", "x": 2.4, "y": 4.6 },
    { "name": "Grapes", "x": 0.9, "y": 3.2 }
  ],
  "split": { "x": 2.7, "y": 37 }
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://fdc.nal.usda.gov/food-details/173044/nutrients | USDA FoodData Central, SR Legacy, guava: fiber 5.4 g, vitamin C 228 mg | 24 Dec 2026 |
| https://fdc.nal.usda.gov/food-details/168153/nutrients | Kiwifruit, green: 3.0 g, 92.7 mg | 24 Dec 2026 |
| https://fdc.nal.usda.gov/food-details/169097/nutrients | Oranges, all commercial varieties: 2.4 g, 53.2 mg | 24 Dec 2026 |
| https://fdc.nal.usda.gov/food-details/169124/nutrients | Pineapple, all varieties: 1.4 g, 47.8 mg | 24 Dec 2026 |
| https://www.foodstandards.gov.au/science-data/food-nutrient-databases/afcd/search/food/F004286 | Australian Food Composition Database (FSANZ), guava: 5.4 g, 243 mg | 24 Dec 2026 |
| https://www.foodstandards.gov.au/science-data/food-nutrient-databases/afcd/search/food/F006277 | AFCD, orange, peeled: 2.3 g, 50 mg | 24 Dec 2026 |

**Notes**
- The other six fruits come from the same USDA release, read through the FoodData Central API: papaya 169926, raspberries 167755, blackberries 173946, pear 169118, apple 171688 and grapes 174683.
- Australia's database measures its own samples, so single values differ, such as kiwifruit at 3 g and 85 mg. Every one of the ten fruits still falls in the same quarter there.
- Each quarter's fruits share one color. The bottom-left quarter is grey, as the fruits low on both.

### 38. `scatter-with-labels`

- **Chart:** `scatter` with variant `scatter-with-labels`, builder `scatterWithLabels` in `src/lib/builders/creative-part5.ts`.
- **Topic:** The eight planets by mean density and gravity at the equator, each one named beside its point, with a dashed line at the density of water.
- **Why it fits:** Eight named items in three kinds, a few enough to label every one. Saturn sits left of the water line, the only planet less dense than water.

**Suggested copy**
- Caption: `Density and gravity of the eight planets` (40 characters)
- Subtitle: `Source: NASA and Astronomy Notes`
- X axis: `Mean density (g/cm³)`, 0 to 6. Y axis: `Gravity at the equator (m/s²)`, 0 to 30.
- Legend: `Rocky`, `Gas giant`, `Ice giant`.

**Data**

```json
{
  "items": [
    { "name": "Mercury", "kind": "Rocky", "x": 5.43, "y": 3.7 },
    { "name": "Venus", "kind": "Rocky", "x": 5.24, "y": 8.9 },
    { "name": "Earth", "kind": "Rocky", "x": 5.51, "y": 9.8 },
    { "name": "Mars", "kind": "Rocky", "x": 3.93, "y": 3.7 },
    { "name": "Jupiter", "kind": "Gas giant", "x": 1.33, "y": 24.8 },
    { "name": "Saturn", "kind": "Gas giant", "x": 0.69, "y": 10.4 },
    { "name": "Uranus", "kind": "Ice giant", "x": 1.27, "y": 8.9 },
    { "name": "Neptune", "kind": "Ice giant", "x": 1.64, "y": 11.1 }
  ],
  "reference": { "x": 1, "label": "Water" }
}
```

**Sources**

| Source | What it confirms | Read |
| --- | --- | --- |
| https://ssd.jpl.nasa.gov/planets/phys_par.html | NASA JPL planetary physical parameters: bulk density 5.4289, 5.243, 5.5134, 3.9340, 1.3262, 0.6871, 1.270 and 1.638 g/cm³, and equatorial gravity 3.70, 8.87, 9.80, 3.71, 24.79, 10.44, 8.87 and 11.15 m/s², worked out from mass and equatorial radius | 24 Dec 2026 |
| https://nssdc.gsfc.nasa.gov/planetary/factsheet/ | NASA planetary fact sheet: the same densities, in kg/m³. Its gravity includes each planet's spin, so the giants' values are lower | 24 Dec 2026 |
| https://www.astronomynotes.com/tables/tablesb.htm | Nick Strobel's *Astronomy Notes*, planet tables: densities 5.427, 5.243, 5.515, 3.933, 1.326, 0.687, 1.270 and 1.638 g/cm³, and surface gravity 0.378, 0.905, 1.000, 0.379, 2.530, 1.065, 0.905 and 1.14 times Earth's (9.798 m/s²), which is 3.70, 8.87, 9.80, 3.71, 24.79, 10.43, 8.87 and 11.17 m/s² | 24 Dec 2026 |

**Notes**
- Gravity at the equator is worked out from mass and equatorial radius, without the planet's spin. For the giants the radius is at the level where the pressure is 1 bar.
- Neptune's 11.15 m/s² is itself rounded from 11.148, so it shows as 11.1. Earth's density is 5.51 from JPL and the fact sheet, and 5.515 in *Astronomy Notes*.
- The independent second site matters here: JPL and the fact sheet are both NASA. *Astronomy Notes* is the text Nick Strobel wrote for the introductory astronomy courses he teaches.
