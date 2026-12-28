# Real-world data: Line & Area, and Combination & Dual Axis

Real, positive datasets for the 38 demos in the `line-area` (23) and `combination` (15) groups, one per demo, in catalog order. Every number was checked on the source pages on 23 December 2026. The data now draws the charts, from `src/lib/real-data/line-area.ts`, `line-area-creative.ts` and `combination.ts`.

**How to read this file**

- "Confirmed: yes" means every value appears in at least two independent publications, or in two independent computations for astronomy data.
- "Partly" means the values are real and sourced, but some rest on one publisher. The reason is given in the table and in each demo's notes.
- A second pass on 23 December 2026 firmed up the sourcing. Eight demos gained a second source, and five took a new topic. Each new topic says why it changed.
- Each JSON block keeps the demo's current shape where it can. Where the real data has a different number of points or series, the block says so in its notes. Values are rounded as stated.
- Captions are 60 characters or fewer. No company or brand is the subject.

## How the charts use the data

A few choices differ from the suggestions below, because the chart needed them:

- Some series names are shorter on the chart, such as "Wind" for wind onshore and offshore, "Solo race winner" for the Vendée Globe and "Digits of the largest known prime". Each note says what they cover.
- The inverse line runs from 45 to 55 seconds, so the times aren't squeezed against the axis.
- Each dual-axis chart has limits on both axes that share gridlines, such as 0 to 200 thousand cars beside 0 to 100%.
- Spline charts keep their curves within the data, so a day never shows more than 24 hours of light.
- Beijing's PM2.5 keeps every year on the axis. The line joins across the years that weren't checked.
- Narvik's sunrise line breaks at each missing value, and a dashed marker names the reason for each gap.
- The slope chart labels both ends beside the points, so the close scores of 2025 stay legible.
- The 3D kākāpō chart draws the area last and pale, because FusionCharts puts an area in front of the columns.

## Summary

| Slug | Topic | Confirmed |
| --- | --- | --- |
| `line-chart` | Women's share of Summer Olympic athletes, 1980–2024 | yes |
| `multi-series-line` | Literacy in India at each census, women and men, 1951–2011 | yes |
| `area-chart` | Japan's centenarians, 2015–2026 | yes (new topic) |
| `multi-series-area` | Germany's monthly solar and wind power, 2025 | yes |
| `stacked-area` | UK electricity by source, 2010–2025 | yes |
| `spline` | Earth's distance from the Sun through 2026 | yes |
| `multi-series-spline` | Daylight through 2026 in three cities, from the Arctic to the equator | yes |
| `spline-area` | Moonlight in December 2026, up to the Christmas Eve full Moon | yes |
| `multi-series-spline-area` | Nights in Finland by month, 2025: residents and visitors from abroad | yes (new topic) |
| `stepped-line` | Men's pole vault world and Olympic records, 2014–2026 | yes |
| `log-axis-line` | Record digits of π against the largest known Mersenne prime, 1950–2025 | yes |
| `inverse-line` | Olympic 100 m freestyle winning times, 2000–2024 | yes |
| `inverse-area` | Days to sail round the world: Vendée Globe against the Jules Verne record | yes |
| `trend-zones` | Beijing's PM2.5 against China's 35 µg/m³ standard, 2013–2025 | yes |
| `100-stacked-area` | UK electricity mix as shares, 2010–2025 | yes |
| `control-chart` | Daily Ap index around the great aurora of May 2024 | yes |
| `line-with-legend-highlight` | Grand Slam singles titles of four record holders, 2003–2023 | yes |
| `line-with-missing-data` | Sunrise in Narvik on the first of each month, 2026, with three days that have none | yes (new topic) |
| `bump-chart` | Six Nations final positions, 2019–2026 | yes |
| `slope-chart` | Six Nations table points, 2025 against 2026 | yes |
| `streamgraph` | Chemical elements discovered per decade, by periodic-table block, 1730s–2010s | yes (new topic) |
| `vertical-line-chart` | Air temperature from the ground to 86 km, in the 1976 U.S. Standard Atmosphere | yes |
| `positive-negative-area` | Daylight in Reykjavík on every day of 2026, against 12 hours | yes |
| `combination-chart` | The kākāpō comeback: chicks and population by breeding season | yes |
| `dual-axis` | Norway's new electric cars and their share, 2020–2025 | yes |
| `combination-3d` | Kākāpō seasons: chicks, birds from earlier seasons and the population after | yes (firmed up: the area is now the population after less the chicks) |
| `dual-axis-3d` | Norway's new cars, electric against the rest, 2020–2025 | yes |
| `column-line-3d` | Daylight in Tromsø and Edinburgh against Singapore | yes |
| `column-line-3d-dual-axis` | UK wind and solar power and their share, 2010–2025 | yes |
| `stacked-column-line` | World chess title matches, 2008–2026: games won with White, with Black, and drawn | yes (new topic) |
| `stacked-column-line-dual-axis` | Japan's centenarians by sex and women's share, 2020–2026 | yes (new topic) |
| `stacked-column-3d-line` | The same chess title matches, in 3D | yes (new topic) |
| `stacked-column-3d-line-dual-axis` | Japan's centenarians by sex and women's share, in 3D | yes (new topic) |
| `stacked-area-line-dual-axis` | UK electricity in three layers and the renewable share | yes |
| `stacked-grouped-column-line` | Women and men among Nobel science laureates by decade | yes |
| `stacked-grouped-column-spline` | The same Nobel data with a spline | yes |
| `dual-axis-spline` | Earth's distance from the Sun against daylight in Edinburgh | yes |
| `multi-axis-line` | The eight planets on three scales | yes |

**Totals:** 38 confirmed, none partly confirmed, none needing a different approach. A third pass on 23 December 2026 firmed up `combination-3d` and gave the two stacked column and line charts a new topic; each section says why. The streamgraph took a new topic when the data moved into the charts.

**Shared topics.** Some demos share data on purpose:

- 2D and 3D twins, so the styles can be compared on the same numbers.
- The two grouped Nobel demos, which differ only in line style.
- `bump-chart` and `slope-chart`, which the catalog lists as related.
- `area-chart` and the two centenarian dual-axis demos. One shows the total over twelve years; the other two split it by sex.
- Four demos on UK electricity. They stay for now; `column-line-3d-dual-axis` is the best candidate for a later swap.

**Fewer repeats.** Olympic data now appears in three demos instead of five, because the stacked dual-axis pair moved to Japan's centenarians. The Scrollable group already shows Olympians by gender with women's share. Exoplanets no longer appear here; the streamgraph moved to the chemical elements.

**Highcharts topics avoided.** None of these repeats a Highcharts demo topic named in the brief.

## Line & Area

### line-chart

- **Identity:** `line-chart`, type `line`, builder `monthlySeries` (`src/lib/builders/cartesian.ts`). Today: 12 categories, one series, values that rise with a few dips.
- **Topic:** Women's share of athletes at the Summer Olympics, from Moscow 1980 to Paris 2024. Twelve Games in a row give twelve evenly spaced points, and one rising line tells the story of the road to parity.
- **Suggested copy:**
  - Caption: `Women's share of Summer Olympic athletes` (40 characters)
  - Subtitle: `Source: IOC, Olympedia`
  - X axis: `Games`. Y axis: `Women among athletes (%)`
  - Number suffix: `%`. Set `yAxisMinValue` to 0 and `yAxisMaxValue` to 50 so the climb to parity reads true.

```json
{
  "categories": ["1980", "1984", "1988", "1992", "1996", "2000", "2004", "2008", "2012", "2016", "2020", "2024"],
  "series": [
    { "name": "Women among athletes", "values": [21.5, 23.0, 26.1, 28.8, 34.0, 38.2, 40.7, 42.4, 44.2, 45.0, 47.8, 49.0] }
  ]
}
```

- **Sources:**
  - IOC, *Women in the Olympic Movement* factsheet, updated 19 August 2026, table "Games of the Olympiad", column "% of Female Participants". https://stillmed.olympics.com/media/Documents/Olympic-Movement/Factsheets/Women-in-the-Olympic-Movement.pdf (read 23 December 2026). Confirms every value. It gives 23, 45 and 49 without a decimal, and says Paris 2024 had 5,300 women out of 10,813 athletes.
  - Olympedia, "NOCs at the … Summer Olympics" pages, one for each Games, totals row (men, women, total). For example https://www.olympedia.org/editions/63/countries for Paris 2024 and https://www.olympedia.org/editions/20/countries for Moscow 1980 (read 23 December 2026). Olympedia is an independent database kept by Olympic historians. Its shares, worked out from its totals: 21.3, 23.1, 26.1, 29.0, 34.0, 38.2, 40.7, 42.3, 44.3, 45.0, 47.8 and 49.0.
- **Notes:** The two sources count athletes slightly differently, so their shares differ by up to 0.2 points. The values above are the IOC's. 1984 and 2016 are shown as 23.0 and 45.0 to one decimal, which Olympedia gives as 23.1 and 45.0. Tokyo 2020 took place in 2021 but keeps its 2020 label.

### multi-series-line

- **Identity:** `multi-series-line`, type `msline`, builder `multiSeries` (`src/lib/builders/cartesian.ts`). Today: 3 series over 4 quarters.
- **Topic:** Literacy in India at every census from 1951 to 2011, for women and men, with the overall rate between them. The rate for women rose more than sevenfold, from under 9% to almost 65%, and the gap with men narrowed. Three series on one percentage scale over seven censuses is a classic multi-series line.
- **Suggested copy:**
  - Caption: `India's literacy rate at each census` (36 characters)
  - Subtitle: `Source: Census of India via MoSPI and PIB`
  - X axis: `Census year`. Y axis: `Literacy rate (%)`
  - Number suffix: `%`. Range 0 to 100. One decimal.

```json
{
  "categories": ["1951", "1961", "1971", "1981", "1991", "2001", "2011"],
  "series": [
    { "name": "Women", "values": [8.9, 15.4, 22.0, 29.8, 39.3, 53.7, 64.6] },
    { "name": "Men", "values": [27.2, 40.4, 46.0, 56.4, 64.1, 75.3, 80.9] },
    { "name": "Everyone", "values": [18.3, 28.3, 34.5, 43.6, 52.2, 64.8, 73.0] }
  ]
}
```

- **Sources:**
  - Ministry of Statistics and Programme Implementation (MoSPI), *Women and Men in India 2016*, chapter 3, table 3.1 "Trend in Literacy Rates in Post Independent India", source line "Census of India, Office of Registrar General, India". https://mospi.gov.in/sites/default/files/reports_and_publication/statistical_publication/social_statistics/WM16Chapter3.pdf (read 23 December 2026). Gives every value to two decimals, with 2011 as the final census figures (72.98, 80.88, 64.63). Rounded to one decimal, they are the values above.
  - Press Information Bureau (PIB), Government of India, factsheet "Remarkable Growth in Literacy Rate", AKAM series no. 12, 1 August 2022, which credits the Ministry of Education. https://static.pib.gov.in/WriteReadData/specificdocs/documents/2022/aug/doc20228176801.pdf (read 23 December 2026). Confirms all 21 values to one decimal, including the final 2011 rates: 80.9 for men, 64.6 for women and 73.0 overall.
  - Reserve Bank of India, *Handbook of Statistics on Indian States*, table 6 "State-wise Literacy Rate", source "Office of the Registrar General and Census Commissioner". https://www.rbi.org.in/scripts/PublicationsView.aspx?id=22070 (read 23 December 2026). All persons: 18.33, 28.30, 34.45, 43.57, 52.21, 64.84 and 72.99.
  - Ministry of Finance, *Economic Survey 2017-18*, volume 2, table 9.4 "State-Wise Literacy Rates (1951-2011)", source "Office of the Registrar General of India". https://indiabudget.gov.in/budget2018-2019/economicsurvey2017-2018/appendixPDF/tab9.4.pdf (read 23 December 2026). All India: 18.3, 28.3, 34.5, 43.6, 52.2, 64.8 and 73.0.
- **Notes:** Confirmed at one decimal. The final 2011 rates for women and men (64.63 and 80.88) are now in two publications: MoSPI to two decimals and PIB to one. Many websites, Wikipedia included, still quote the provisional 2011 release (82.14, 65.46 and 74.04); don't mix the two. Rates for 1951 to 1971 cover people aged 5 and over; later censuses cover age 7 and over, so say so in a footnote. 1981 excludes Assam and 1991 excludes Jammu and Kashmir, where those censuses weren't held.

### area-chart

- **Identity:** `area-chart`, type `area2d`, builder `monthlySeries` (`src/lib/builders/cartesian.ts`). Today: 12 months, one series, the area filled.
- **Topic:** People aged 100 or over in Japan, counted each September from 2015 to 2026. The count has risen every year since the ministry began counting in 1963, when there were 153. In 2026 it passed 100,000 for the first time and reached 107,677. A total that keeps growing is where a filled area reads best.
- **Why the topic changed:** the exoplanet counts rested on NASA's catalogue alone, and exoplanets already appear in `streamgraph` and in other groups.
- **Suggested copy:**
  - Caption: `Japan's centenarians pass 100,000` (33 characters)
  - Subtitle: `Source: Japan's health ministry, Japan Times`
  - X axis: `Year (count each September)`. Y axis: `People aged 100 or over`
  - No prefix or suffix; thousands separators.

```json
{
  "categories": ["2015", "2016", "2017", "2018", "2019", "2020", "2021", "2022", "2023", "2024", "2025", "2026"],
  "series": [
    { "name": "People aged 100 or over", "values": [61568, 65692, 67771, 69785, 71274, 80450, 86510, 90526, 92139, 95119, 99763, 107677] }
  ]
}
```

- **Sources:**
  - Ministry of Health, Labour and Welfare (MHLW), press release of 15 September 2026, corrected on 25 September 2026, table 1 "男女別百歳以上高齢者数の年次推移" (centenarians by sex, every year since 1963). https://www.mhlw.go.jp/content/12304250/001752502.pdf (read 23 December 2026). Gives every value above, and the split by sex used in `stacked-column-line-dual-axis`.
  - Nippon.com, "Japan's Centenarian Population Tops 100,000 for First Time", 21 September 2026. https://www.nippon.com/en/japan-data/h02902/ (read 23 December 2026). 107,677 in 2026, up 7,914, which gives 99,763 for 2025. It also gives 153 in 1963.
  - Euronews, 12 September 2025. https://www.euronews.com/health/2025/09/12/japan-sees-record-number-of-people-aged-100-or-older-and-most-are-women (read 23 December 2026). 99,763, up 4,644, which gives 95,119 for 2024.
  - The Japan Times, 15 September 2023. https://japantimes.co.jp/news/2023/09/15/japan/centenarians-record-number (read 23 December 2026). 92,139, up 1,613, which gives 90,526 for 2022.
  - The Japan Times, 14 September 2021. https://japantimes.co.jp/news/2021/09/14/national/japan-centenarian-record (read 23 December 2026). 86,510, up 6,060, which gives 80,450 for 2020.
  - Nippon.com, "Japan's Centenarian Population Tops 70,000", September 2019. https://www.nippon.com/en/japan-data/h00540/ (read 23 December 2026). 71,274, up 1,489, which gives 69,785 for 2018.
  - Nippon.com, 15 September 2018. https://www.nippon.com/en/features/h00292 (read 23 December 2026). 69,785, "risen by 2,014 from the previous year", which gives 67,771 for 2017. The Jakarta Post gives the same 69,785. https://www.thejakartapost.com/life/2018/09/14/centenarians-in-japan-hit-record-69785-nearly-90-of-them-women.html (read 23 December 2026).
  - Portal Japan, September 2017. https://portaljapan.net/2017/09/japans-centenarians-hit-record-for-47th-straight-year (read 23 December 2026). 67,824, as first announced; see the notes.
  - The Japan Times, 13 September 2016. https://www.japantimes.co.jp/news/2016/09/13/national/aging-japan-now-65692-centenarians/ (read 23 December 2026). 65,692, up 4,124, which gives 61,568 for 2015.
- **Notes:** Each year's news report gives that year's count and the rise from the year before, so every value has a second publisher. The counts come from residents' registers and leave out Japanese citizens living abroad. The one difference is 2017: the ministry first announced 67,824 and later revised it to 67,771, a gap of 0.08%. The chart uses the revised figure, which the ministry's table and the 2018 report both give. The biggest jump is 2020, up 9,176; the ministry linked it to the large number of babies born in 1920 (The Japan Times, 15 September 2020, cited under `stacked-column-line-dual-axis`). About 88% of centenarians are women.

### multi-series-area

- **Identity:** `multi-series-area`, type `msarea`, builder `multiSeries` (`src/lib/builders/cartesian.ts`). Today: 3 overlapping areas over 4 quarters.
- **Topic:** Germany's solar and wind power, month by month through 2025. The two areas take turns: solar peaks in early summer and wind in the winter months, so each fills the other's gap. Two overlapping areas on one scale show both the size of each source and the hand-over between them.
- **Suggested copy:**
  - Caption: `Germany 2025: sun in summer, wind in winter` (43 characters)
  - Subtitle: `Source: Bundesnetzagentur (SMARD), Fraunhofer ISE (Energy-Charts)`
  - X axis: `Month (2025)`. Y axis: `Electricity fed into the grid (TWh)`
  - Number suffix: ` TWh`. One decimal.

```json
{
  "categories": ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  "series": [
    { "name": "Wind (onshore and offshore)", "values": [15.7, 9.5, 8.4, 6.9, 9.7, 10.5, 7.7, 7.2, 12.1, 16.6, 12.7, 15.9] },
    { "name": "Solar", "values": [1.6, 3.0, 6.9, 9.0, 10.2, 10.5, 9.1, 9.7, 6.4, 3.6, 2.2, 1.5] }
  ]
}
```

- **Sources:**
  - Bundesnetzagentur, SMARD electricity market data, monthly generation for Germany: photovoltaics (filter 4068), wind onshore (4067) and wind offshore (1225), file for 2025, for example https://www.smard.de/app/chart_data/4068/DE/4068_DE_month_1735686000000.json (read 23 December 2026). Values are MWh; summed and converted to TWh above.
  - Fraunhofer ISE, Energy-Charts public net electricity generation API, 15-minute data summed by month, for example https://api.energy-charts.info/public_power?country=de&start=2025-06-01T00:00%2B01:00&end=2025-06-30T23:45%2B01:00 (read 23 December 2026). Solar is within 5% of SMARD in every month (for example June 10.1 against 10.5 TWh) and wind within 4% (October 16.6 against 16.6 TWh).
- **Notes:** The chart uses SMARD, the regulator's own platform. Both sources count electricity fed into the public grid; rooftop solar used on site is left out, so solar's real total is higher. Over the year SMARD gives 73.8 TWh of solar and 133.0 TWh of wind. Solar overtakes wind between March and April, and the two tie in June. Wind takes the lead again between August and September.

### stacked-area

- **Identity:** `stacked-area`, type `stackedarea2d`, builder `multiSeries` (`src/lib/builders/cartesian.ts`). Today: 3 series over 4 quarters.
- **Topic:** Where the UK's electricity came from, 2010 to 2025, in terawatt-hours. Coal shrinks from one of the two biggest layers to nothing: 2.0 TWh in 2024 and none at all in 2025. Wind and solar grow into the largest single layer. The stack also shows the total falling, because demand dropped.
- **Suggested copy:**
  - Caption: `UK electricity by source, 2010–2025` (35 characters)
  - Subtitle: `Source: DESNZ (DUKES 2026), Ember via Our World in Data`
  - X axis: `Year`. Y axis: `Generation (TWh)`
  - Number suffix: ` TWh`. One decimal.

```json
{
  "categories": ["2010", "2011", "2012", "2013", "2014", "2015", "2016", "2017", "2018", "2019", "2020", "2021", "2022", "2023", "2024", "2025"],
  "series": [
    { "name": "Coal", "values": [107.6, 108.4, 142.8, 130.3, 100.2, 75.9, 30.7, 22.5, 16.8, 6.9, 5.7, 6.8, 5.9, 3.7, 2.0, 0.0] },
    { "name": "Gas", "values": [175.7, 146.5, 100.2, 95.8, 100.9, 99.9, 143.4, 136.7, 131.5, 133.1, 111.9, 122.8, 125.8, 101.7, 87.4, 93.2] },
    { "name": "Nuclear", "values": [62.1, 69.0, 70.4, 70.6, 63.7, 70.3, 71.7, 70.3, 65.1, 56.2, 50.2, 46.1, 47.4, 40.6, 40.6, 35.9] },
    { "name": "Wind and solar", "values": [10.3, 16.2, 21.2, 30.4, 36.0, 47.8, 47.6, 61.1, 69.6, 76.3, 88.2, 77.1, 94.2, 97.7, 98.6, 106.6] },
    { "name": "Bioenergy and hydro", "values": [15.9, 19.0, 20.0, 22.8, 28.5, 35.6, 35.4, 37.8, 40.5, 43.5, 45.4, 45.4, 41.0, 39.7, 45.9, 46.4] },
    { "name": "Oil and other", "values": [10.5, 8.8, 9.3, 8.4, 8.7, 9.4, 10.4, 9.7, 10.2, 11.3, 8.8, 9.7, 10.4, 10.9, 11.5, 11.5] }
  ]
}
```

- **Sources:**
  - UK Department for Energy Security and Net Zero, *Digest of UK Energy Statistics* 2026, table DUKES 5.6, sheet "5.6 Annual summaries", row "All generating companies, Generation". https://assets.publishing.service.gov.uk/media/6a6a3616862aaf18d9c629eb/DUKES_5.6.xlsx, linked from https://www.gov.uk/government/statistics/electricity-chapter-5-digest-of-united-kingdom-energy-statistics-dukes (read 23 December 2026). Every value above comes from it. Totals: 382.1 TWh in 2010, 286.0 in 2024 and 293.6 in 2025. Coal is 0 in 2025.
  - Ember, yearly electricity data, as published by Our World in Data, "Electricity production by source, United Kingdom". https://ourworldindata.org/grapher/electricity-prod-source-stacked.csv?country=~GBR&csvType=filtered&useColumnShortNames=true (read 23 December 2026). Agrees within 0.2 TWh for 2010 to 2021 and within 2 TWh after that. For 2025 it gives coal 0.3, gas 90.9, nuclear 36.4, wind 85.8 and solar 19.3.
  - DESNZ, DUKES 2026 Chapter 5 text: renewables made 52.1% of generation in 2025. https://assets.publishing.service.gov.uk/media/6aba96e8997a4b2950ccf02c/DUKES_2026_Chapter_5.pdf (found 23 December 2026 and quoted by the gov.uk chapter page).
- **Notes:** Groups: "Wind and solar" is wind plus solar. "Bioenergy and hydro" is bioenergy plus natural-flow hydro. "Oil and other" is oil plus smaller sources, such as non-renewable waste and pumped storage. Ember draws on DUKES for older years, so the two sources match exactly there; from 2022 Ember's own estimates differ slightly, which shows the check is real. DUKES revises recent years each summer, so 2024 is 286.0 TWh here and was 285.0 in the 2025 edition.

### spline

- **Identity:** `spline`, type `spline`, builder `monthlySeries` (`src/lib/builders/cartesian.ts`). Today: 12 months, one smooth series.
- **Topic:** Earth's distance from the Sun on the first day of each month in 2026. Earth is closest to the Sun in early January and farthest in early July, which surprises most people. The orbit is a smooth curve, so a spline is the honest shape.
- **Suggested copy:**
  - Caption: `Earth is closest to the Sun in January` (38 characters)
  - Subtitle: `Source: NASA JPL Horizons, timeanddate.com`
  - X axis: `Month (1st day, 2026)`. Y axis: `Distance from the Sun (million km)`
  - Number suffix: `M km`. Turn on `setAdaptiveYMin` so the 3% swing is visible.

```json
{
  "categories": ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  "series": [
    { "name": "Distance from the Sun", "values": [147.1, 147.4, 148.2, 149.5, 150.7, 151.7, 152.1, 151.8, 151.0, 149.8, 148.5, 147.5] }
  ]
}
```

- **Sources:**
  - NASA JPL Horizons, Sun (target 10) seen from Earth's centre (500@399), quantity 20 "observer range", 1st of each month 2026 at 00:00 UT. https://ssd.jpl.nasa.gov/api/horizons.api?format=text&COMMAND='10'&CENTER='500@399'&START_TIME='2026-01-01'&STOP_TIME='2026-12-02'&STEP_SIZE='1%20MO'&QUANTITIES='20' (read 23 December 2026). It returns 0.98333 au on 1 January and 1.01658 au on 1 July; 1 au is 149,597,870.7 km.
  - timeanddate.com, monthly Sun tables for London, column "Distance (Mil. km)", for example https://www.timeanddate.com/sun/uk/london?month=1&year=2026 (read 23 December 2026, all twelve months). It gives 147,102 on 1 January, 152,080 on 1 July and 147,520 on 1 December, in thousands of km.
  - timeanddate.com, perihelion and aphelion table: perihelion on 3 January 2026 at 147,099,894 km, aphelion on 6 July 2026 at 152,087,774 km. https://www.timeanddate.com/astronomy/perihelion-aphelion-solstice.html (read 23 December 2026).
- **Notes:** JPL gives the distance at midnight UT and timeanddate at local noon in London, so they differ by about 0.02 million km. Every value above rounds the same way from both sources. A good tooltip extra: perihelion 147.10 million km on 3 January, aphelion 152.09 million km on 6 July.

### multi-series-spline

- **Identity:** `multi-series-spline`, type `msspline`, builder `multiSeries` (`src/lib/builders/cartesian.ts`). Today: 3 series over 4 quarters.
- **Topic:** Hours of daylight on the 21st of each month in 2026 for three cities at very different latitudes. Tromsø swings from polar night to midnight sun. Singapore barely moves from 12 hours, and Edinburgh sits in between. Day length changes smoothly, which suits a spline. The curves cross at the equinoxes.
- **Suggested copy:**
  - Caption: `Daylight from the Arctic to the equator` (39 characters)
  - Subtitle: `Source: US Naval Observatory, timeanddate.com, Sunrise-Sunset.org`
  - X axis: `Month (21st day, 2026)`. Y axis: `Daylight (hours)`
  - Number suffix: ` h`. Set `yAxisMaxValue` to 24.

```json
{
  "categories": ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  "series": [
    { "name": "Tromsø (69.6° N)", "values": [2.9, 8.4, 12.4, 17.0, 24, 24, 24, 17.1, 12.5, 8.3, 2.8, 0] },
    { "name": "Edinburgh (56.0° N)", "values": [8.0, 10.1, 12.3, 14.7, 16.7, 17.6, 16.7, 14.7, 12.3, 10.0, 7.9, 7.0] },
    { "name": "Singapore (1.3° N)", "values": [12.1, 12.1, 12.1, 12.2, 12.2, 12.2, 12.2, 12.2, 12.1, 12.1, 12.1, 12.1] }
  ]
}
```

- **Sources:**
  - US Naval Observatory, Astronomical Applications API, one-day Sun data for each date and city, for example https://aa.usno.navy.mil/api/rstt/oneday?date=2026-06-21&coords=69.6492,18.9553&tz=0 (read 23 December 2026). Day length is sunset minus sunrise. For Tromsø on 21 May, June and July it reports "Object continuously above the Horizon", and on 21 December "Object continuously below the Horizon".
  - Sunrise-Sunset.org API, `day_length` field, for example https://api.sunrise-sunset.org/json?lat=55.9533&lng=-3.1883&date=2026-06-21&formatted=0 (read 23 December 2026). It agrees with the USNO within 0.02 hours on every date that has a sunrise. It returns 0 for both midnight sun and polar night, so it can't tell them apart.
  - timeanddate.com spot checks (read 23 December 2026): Tromsø 21 January, 2:54:25; Tromsø June, "Up, doesn't set" all month; Tromsø December, "Down, doesn't rise" all month; Edinburgh 21 June, 17:36:24; Edinburgh 21 December, 6:57:38; Singapore 21 June, 12:11:46. Pages: https://www.timeanddate.com/sun/norway/tromso?month=6&year=2026 and https://www.timeanddate.com/sun/uk/edinburgh?month=6&year=2026.
- **Notes:** Rounded to 0.1 hours. Tromsø's 24 and 0 mean midnight sun and polar night, when the Sun doesn't set or doesn't rise at all. Singapore varies only from 12 h 03 min to 12 h 12 min, so its line looks flat; that is the point. A spline can overshoot near the flat 24-hour stretch: set `yAxisMaxValue` to 24, or use a line chart if the overshoot shows.

### spline-area

- **Identity:** `spline-area`, type `splinearea`, builder `monthlySeries` (`src/lib/builders/cartesian.ts`). Today: 12 months, one smooth filled series.
- **Topic:** How much of the Moon's disc is lit, day by day through December 2026, from a waning half Moon through the new Moon on 9 December to the full Moon on Christmas Eve. That full Moon is the closest of the year, a "supermoon". Moonlight waxes and wanes smoothly, and the filled area reads as the amount of light.
- **Suggested copy:**
  - Caption: `Moonlight in December 2026` (26 characters)
  - Subtitle: `Source: NASA JPL Horizons, timeanddate.com`
  - X axis: `Day of December 2026 (00:00 UT)`. Y axis: `Disc lit (%)`
  - Number suffix: `%`. Range 0 to 100.

```json
{
  "categories": ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21", "22", "23", "24", "25", "26", "27", "28", "29", "30", "31"],
  "series": [
    { "name": "Disc lit", "values": [52.9, 42.1, 32.0, 22.8, 15.0, 8.6, 4.0, 1.2, 0.2, 1.0, 3.5, 7.7, 13.5, 20.5, 28.7, 37.9, 47.7, 57.9, 68.2, 77.9, 86.6, 93.5, 98.1, 99.9, 98.6, 94.3, 87.6, 78.9, 69.0, 58.5, 48.0] }
  ]
}
```

- **Sources:**
  - NASA JPL Horizons, Moon (301) from Earth's centre, quantity 10 (illuminated fraction), daily at 00:00 UT. https://ssd.jpl.nasa.gov/api/horizons.api?format=text&COMMAND='301'&CENTER='500@399'&START_TIME='2026-12-01'&STOP_TIME='2026-12-31'&STEP_SIZE='1%20d'&QUANTITIES='10,20' (read 23 December 2026). Every value above. The same query gives the distance: 356,779 km at 00:00 UT on 24 December.
  - timeanddate.com, Moon table for London, December 2026, column "Illumination" at meridian passage. https://www.timeanddate.com/moon/uk/london?month=12&year=2026 (read 23 December 2026). Checked against Horizons at the same instants on twelve days; all match to 0.1 point, for example 99.9% at 23:55 UT on 23 December and 0.4% at 12:14 UT on 9 December.
  - timeanddate.com, 2026 perigee table: the closest perigee of the year is on 24 December at 356,650 km. https://www.timeanddate.com/astronomy/moon/distance.html?year=2026&n=0 (read 23 December 2026).
  - US Naval Observatory, 2026 Moon phases: new Moon on 9 December, full Moon on 24 December at 01:28 UT. https://aa.usno.navy.mil/api/moon/phases/year?year=2026 (read 23 December 2026).
- **Notes:** 31 daily points instead of 12 months; the spline needs them to look right. "Supermoon" is a popular term, not an astronomical one, so a tooltip could say "closest full Moon of 2026". Timely: published the day before Christmas Eve, and still true after.

### multi-series-spline-area

- **Identity:** `multi-series-spline-area`, type `mssplinearea`, builder `multiSeries` (`src/lib/builders/cartesian.ts`). Today: 3 smooth filled series over 4 quarters.
- **Topic:** Nights spent at accommodation establishments in Finland, month by month in 2025, by Finnish residents and by visitors from abroad. Residents travel most in July, with 2.5 million nights. Visitors from abroad have their busiest month in December, with nearly a million nights, more than in July or August. Two smooth areas that peak in opposite seasons show this at a glance.
- **Why the topic changed:** the sea-ice averages had only one reachable source. The independent check, EUMETSAT's OSI SAF index, still couldn't be reached on the second pass, and sea ice tends to read as a story of loss.
- **Suggested copy:**
  - Caption: `Finland's visitors from abroad peak in December` (47 characters)
  - Subtitle: `Source: Statistics Finland, Eurostat`
  - X axis: `Month (2025)`. Y axis: `Nights spent (thousands)`
  - No prefix or suffix. Whole thousands.

```json
{
  "categories": ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  "series": [
    { "name": "Finnish residents", "values": [922, 1124, 1217, 1152, 1174, 1743, 2529, 1593, 1326, 1312, 1063, 951] },
    { "name": "Visitors from abroad", "values": [681, 710, 609, 317, 422, 590, 726, 763, 481, 396, 503, 989] }
  ]
}
```

- **Sources:**
  - Statistics Finland, table 11iz "Monthly nights spent and arrivals by country of residence", whole country, all accommodation establishments, 2025. https://pxdata.stat.fi/PxWeb/pxweb/en/StatFin/StatFin__matk/statfin_matk_pxt_11iz.px/, queried through https://pxdata.stat.fi/PxWeb/api/v1/en/StatFin/matk/11iz.px (read 23 December 2026; table updated 26 November 2026). Every value above, for example 2,528,527 nights by residents in July and 989,299 by visitors from abroad in December.
  - Eurostat, dataset `tour_occ_nim` "Nights spent at tourist accommodation establishments, monthly data", Finland, all establishments (NACE I55.1 to I55.3), residents and non-residents. https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/tour_occ_nim?format=JSON&lang=EN&geo=FI&unit=NR&nace_r2=I551-I553&c_resid=DOM&c_resid=FOR&sinceTimePeriod=2025-01 (read 23 December 2026; dataset updated 30 November 2026). Same values in 21 of the 24 months. In the other three it differs by 7 to 104 nights after a revision, for example 989,403 against 989,299 in December.
- **Notes:** Values are thousands of nights. Both sources round to the same thousand in all 24 months. Eurostat compiles its figures from Statistics Finland, as Ember does from DUKES elsewhere in this file; the small revision gaps show the two are published separately. Nights in accommodation establishments leave out stays with friends and in private cottages. 2026 runs only to October so far, so 2025 is the latest full year.

### stepped-line

- **Identity:** `stepped-line`, type `msstepline`, builder `multiSeries` (`src/lib/builders/cartesian.ts`). Today: 3 series over 4 quarters.
- **Topic:** The men's pole vault world record and Olympic record at the end of each year, 2014 to 2026. A record holds until someone beats it, then jumps, which is exactly a step line. Armand Duplantis has raised the world record one centimetre at a time, 15 times. At Paris 2024 his world record also became the Olympic record, so the two lines meet.
- **Suggested copy:**
  - Caption: `Pole vault records, one centimetre at a time` (44 characters)
  - Subtitle: `Source: World Athletics, Olympedia, Sky Sports, Wikipedia`
  - X axis: `Year (record at year end)`. Y axis: `Height (m)`
  - Number suffix: ` m`. Two decimals. Turn on `setAdaptiveYMin` so the centimetre steps show.

```json
{
  "categories": ["2014", "2015", "2016", "2017", "2018", "2019", "2020", "2021", "2022", "2023", "2024", "2025", "2026"],
  "series": [
    { "name": "World record", "values": [6.16, 6.16, 6.16, 6.16, 6.16, 6.16, 6.18, 6.18, 6.21, 6.23, 6.26, 6.30, 6.31] },
    { "name": "Olympic record", "values": [5.97, 5.97, 6.03, 6.03, 6.03, 6.03, 6.03, 6.03, 6.03, 6.03, 6.25, 6.25, 6.25] }
  ]
}
```

- **Sources:**
  - Sky Sports, report on the 15th world record, with "Duplantis' world record progress" from 6.17 m (8 February 2020) to 6.31 m (12 March 2026), and Lavillenie's 6.16 m in 2014 as the record before. https://www.skysports.com/more-sports/athletics/news/29876/13519023/mondo-duplantis-pole-vaulter-sets-15th-world-record-as-he-registers-jump-of-6-31m-in-sweden (read 23 December 2026).
  - World Athletics, report of 12 March 2026: 6.31 m in Uppsala, "the 15th world record of his career". https://worldathletics.org/news/report/duplantis-breaks-world-pole-vault-record-in-uppsala (read 23 December 2026).
  - Wikipedia, "Men's pole vault world record progression", citing World Athletics. https://en.wikipedia.org/wiki/Men%27s_pole_vault_world_record_progression (read 23 December 2026). Same 16 records from 6.16 m in 2014 to 6.31 m in 2026; none after.
  - Olympedia, Olympic record progression, pole vault, men. https://www.olympedia.org/records/event_name/75 (read 23 December 2026). 5.97 m (Lavillenie, London 2012), 6.03 m (Braz, Rio 2016), then 6.10 m and 6.25 m (Duplantis, Paris 2024).
  - Wikipedia, "Athletics at the 2016 Summer Olympics – Men's pole vault": prior Olympic record 5.97 m from 2012; Braz's 6.03 m a new Olympic record. https://en.wikipedia.org/wiki/Athletics_at_the_2016_Summer_Olympics_%E2%80%93_Men%27s_pole_vault (read 23 December 2026).
- **Notes:** Values are the record standing on 31 December. In 2025 the world record rose four times, from 6.26 to 6.30; a year-end chart shows only the last step, and a tooltip could list all four. Indoor marks count as world records in this event since 2000. The step needs `setAdaptiveYMin` or a y-axis minimum near 5.9, or the centimetre steps vanish. The women's record has stood at 5.06 m since 2009, which would add a flat line on a very different level, so it is left out.

### log-axis-line

- **Identity:** `log-axis-line`, type `logmsline`, builder `logLine` (`src/lib/builders/cartesian.ts`). Today: 4 series over 4 quarters, values from about 40 to 95,000, log base 10.
- **Topic:** Two record races in mathematics: digits of π computed, against digits in the largest known Mersenne prime, at the end of each decade from 1950 to 2025. The π record grew from 2,037 digits to 314 trillion, and the prime from 39 digits to 41 million. Eleven orders of magnitude only fit on a log axis, where steady progress shows as a straight climb.
- **Suggested copy:**
  - Caption: `Record digits: π against the largest prime` (42 characters)
  - Subtitle: `Source: MacTutor, y-cruncher, GIMPS, PrimePages`
  - X axis: `Year (record at year end)`. Y axis: `Digits (log scale)`
  - No prefix or suffix. Keep `formatNumberScale: "1"` so 3.14e14 shows as 314T.

```json
{
  "categories": ["1950", "1960", "1970", "1980", "1990", "2000", "2010", "2020", "2025"],
  "series": [
    { "name": "Digits of π computed", "values": [2037, 16167, 500000, 1001250, 1073740799, 206158430000, 5000000000000, 50000000000000, 314000000000000] },
    { "name": "Digits of the largest known Mersenne prime", "values": [39, 969, 3376, 13395, 65050, 2098960, 12978189, 24862048, 41024320] }
  ]
}
```

- **Sources:**
  - MacTutor History of Mathematics (University of St Andrews), "A chronology of π". https://mathshistory.st-andrews.ac.uk/HistTopics/Pi_chronology/ (read 23 December 2026). Confirms 2,037 (Reitwiesner et al., 1949), 16,167 (1959), 500,000 (1967), 1,001,250 (1973), Kanada and Tamura in November 1989, and 206,158,430,000 (Kanada and Takahashi, September 1999).
  - Wikipedia, "Chronology of computation of π", records table. https://en.wikipedia.org/wiki/Chronology_of_computation_of_%CF%80 (read 23 December 2026). Confirms the same pre-2000 records, and 5 trillion (Kondo, 2 August 2010), 50 trillion (Mullican, 29 January 2020) and 314 trillion (23 November 2025).
  - y-cruncher by Alexander Yee, the program behind every record since 2010. https://www.numberworld.org/y-cruncher/ (read 23 December 2026). Confirms 5 trillion (August 2010), 50 trillion (January 2020) and 314 trillion (November 2025), checked against the primary source that Wikipedia cites.
  - GIMPS, "List of known Mersenne prime numbers". https://www.mersenne.org/primes/ (read 23 December 2026). Confirms every prime value and discovery date: M127, 39 digits, 1876; M3217, 969, 1957; M11213, 3,376, 1963; M44497, 13,395, 1979; M216091, 65,050, 1985; M6972593, 2,098,960, 1999; M43112609, 12,978,189, 2008; M82589933, 24,862,048, 2018; M136279841, 41,024,320, 12 October 2024. No larger Mersenne prime is listed.
  - PrimePages (t5k.org), Mersenne prime table. https://t5k.org/mersenne/index.html (read 23 December 2026). Confirms the same digit counts and years independently of GIMPS.
- **Notes:** Values are the record standing on 31 December of each year. The 2025 point stands for "latest"; both records still stood when this was read. The 1989 π record is 1,073,740,799 digits on Wikipedia and 1,073,741,799 on MacTutor. Either can be used; on a log axis the 1,000-digit gap is invisible. Between 1989 and 1992 the largest known prime of any kind was a non-Mersenne prime with 65,087 digits (PrimePages, https://t5k.org/notes/by_year.html). The series is labelled "Mersenne prime" so that every value matches both sources. The builder's four-series shape becomes two series here, which reads better.

### inverse-line

- **Identity:** `inverse-line`, type `inversemsline`, builder `inverse` (`src/lib/builders/cartesian.ts`). Today: 2 series over 6 months, lower is better.
- **Topic:** Winning times in the Olympic 100 m freestyle, men and women, Sydney 2000 to Paris 2024. A faster swim is a smaller number, so the inverse axis makes progress read as a climb. Pan Zhanle's 46.40 in Paris was a world record.
- **Suggested copy:**
  - Caption: `Olympic 100 m freestyle: winning times` (38 characters)
  - Subtitle: `Source: Olympedia, Wikipedia (official results)`
  - X axis: `Olympic Games`. Y axis: `Winning time (seconds), faster is higher`
  - Number suffix: ` s`. Two decimals (`decimals: "2"`, `forceDecimals: "1"`).

```json
{
  "categories": ["2000", "2004", "2008", "2012", "2016", "2020", "2024"],
  "series": [
    { "name": "Men", "values": [48.30, 48.17, 47.21, 47.52, 47.58, 47.02, 46.40] },
    { "name": "Women", "values": [53.83, 53.84, 53.12, 53.00, 52.70, 51.96, 52.16] }
  ]
}
```

- **Sources:**
  - Olympedia, final results for each event, for example https://www.olympedia.org/results/2001516 (men, Paris 2024) and https://www.olympedia.org/results/2001688 (women, Paris 2024) (read 23 December 2026). Winners: van den Hoogenband 48.30 and 48.17, Bernard 47.21, Adrian 47.52, Chalmers 47.58, Dressel 47.02, Pan Zhanle 46.40. De Bruijn 53.83, Henry 53.84, Steffen 53.12, Kromowidjojo 53.00, Manuel and Oleksiak tied on 52.70, McKeon 51.96, Sjöström 52.16.
  - Wikipedia, "100 metre freestyle", Olympic champions tables. https://en.wikipedia.org/wiki/100_metre_freestyle (read 23 December 2026). Gives the same fourteen times.
- **Notes:** Tooltips could name the winners. 2016 was a tie for gold between Simone Manuel and Penny Oleksiak. Tokyo 2020 took place in 2021. The women's time went up a little in 2024; that is real and keeps the line honest.

### inverse-area

- **Identity:** `inverse-area`, type `inversemsarea`, builder `inverse` (`src/lib/builders/cartesian.ts`). Today: 2 series over 6 months, lower is better.
- **Topic:** Days needed to sail non-stop around the world. One series is the winning time of the Vendée Globe, a solo race held every four years. The other is the crewed Jules Verne Trophy record standing at the end of the same year. Fewer days is better, so the areas shrink towards the top. In 2025 Charlie Dalin sailed alone in 64.8 days, about as fast as the crewed record of 2002 (64.4 days).
- **Suggested copy:**
  - Caption: `Around the world under sail, in days` (36 characters)
  - Subtitle: `Source: Vendée Globe, Larousse, bateaux.com, Yachting World`
  - X axis: `Vendée Globe edition (year of finish)`. Y axis: `Days, fewer is higher`
  - Number suffix: ` days`. One decimal.

```json
{
  "categories": ["1993", "1997", "2001", "2005", "2009", "2013", "2017", "2021", "2025"],
  "series": [
    { "name": "Vendée Globe winner (solo)", "values": [110.1, 105.9, 93.2, 87.4, 84.1, 78.1, 74.1, 80.2, 64.8] },
    { "name": "Jules Verne record (crewed)", "values": [79.3, 71.6, 71.6, 50.7, 50.7, 45.6, 41.0, 41.0, 41.0] }
  ]
}
```

- **Sources:**
  - Vendée Globe (official), "Key figures", successive race times. https://vendeeglobe.org/en/key-figures (read 23 December 2026). Gautier 110 d 2 h 22 min (1992–93), Auguin 105 d 20 h 31 min (1996–97), Desjoyeaux 93 d 3 h 57 min (2000–01), Riou 87 d 10 h 47 min (2004–05), Desjoyeaux 84 d 3 h 9 min (2008–09), Gabart 78 d 2 h 16 min (2012–13), Le Cléac'h 74 d 3 h 35 min (2016–17), Bestaven 80 d 3 h 44 min (2020–21), Dalin 64 d 19 h 22 min (2024–25).
  - Larousse encyclopaedia, "Vendée Globe". https://www.larousse.fr/encyclopedie/divers/Vend%C3%A9e_Globe/184337 (read 23 December 2026). Confirms the winners and times for 1989–90 to 2012–13.
  - Yacht (yacht.de), 13 February 2025. https://www.yacht.de/en/regatta/vendee-globe/vendee-globe-who-was-fast-efficient-or-both-the-numbers-show-it/ (read 23 December 2026). Confirms Dalin 64 d 19 h 22 min 49 s, Le Cléac'h 74 d 3 h 35 min 46 s and Gabart 78 d 2 h 16 min 40 s.
  - Wikipedia, "2020–2021 Vendée Globe". https://en.wikipedia.org/wiki/2020%E2%80%932021_Vend%C3%A9e_Globe (read 23 December 2026). Confirms Bestaven's corrected time of 80 d 3 h 44 min 46 s.
  - bateaux.com, "Histoire du Trophée Jules Verne", 30 November 2025. https://www.bateaux.com/article/21844/histoire-trophee-jules-verne (read 23 December 2026). Every crewed record from 1993 to 2017: 79 d 6 h 15 min, 74 d 22 h 17 min, 71 d 14 h 22 min, 64 d 8 h 37 min, 63 d 13 h 59 min, 50 d 16 h 20 min, 48 d 7 h 44 min, 45 d 13 h 42 min, 40 d 23 h 30 min.
  - Wikipedia, "Jules Verne Trophy". https://en.wikipedia.org/wiki/Jules_Verne_Trophy (read 23 December 2026). Confirms the same records, plus Thomas Coville's 40 d 10 h 45 min in January 2026.
  - Yachting World, 25 January 2026. https://www.yachtingworld.com/all-latest-posts/around-the-world-record-broken-sodebo-takes-jules-verne-trophy-in-40d-10h-45m-161810 (read 23 December 2026). Confirms the 2026 record of 40 d 10 h 45 min and that it beat Joyon's 2017 record.
- **Notes:** Times are converted to decimal days and rounded to 0.1. The crewed value is the record standing at the end of each year. The first record was set in April 1993, so 1993 shows 79.3. Bestaven's 2021 time includes 10 h 15 min of compensation for helping in a rescue; his elapsed time was 80.6 days. The 2026 crewed record, 40.4 days, falls after the last category. It was still awaiting ratification by the World Sailing Speed Record Council at the time of the January 2026 reports. Name skippers, not boats: boat names are sponsors' brands.

### trend-zones

- **Identity:** `trend-zones`, type `msline`, variant `trendzones` (`src/lib/builders/variants.ts`). Today: quarterly uptime against two shaded bands, the SLA target and an at-risk band.
- **Topic:** Beijing's annual average fine-particle pollution (PM2.5), 2013 to 2025, against China's national standard of 35 µg/m³. The line falls from 89.5 to 27.0 and enters the "meets the standard" zone in 2021. A shaded target band behind the line is exactly what trend zones are for, and the story is one of the biggest clean-air turnarounds of any large city.
- **Suggested copy:**
  - Caption: `Beijing's air: from 89.5 to 27 µg/m³` (36 characters)
  - Subtitle: `Source: Beijing environment bureau, Caixin`
  - X axis: `Year`. Y axis: `Annual mean PM2.5 (µg/m³), lower is better`
  - Number suffix: ` µg/m³`. Y axis 0 to 100.
  - Zones: 0 to 35, "Meets China's standard (35)", green. 35 to 100, "Above the standard", amber. Optional dashed line at 5, "WHO guideline".

```json
{
  "categories": ["2013", "2017", "2020", "2021", "2022", "2023", "2025"],
  "series": [
    { "name": "Beijing PM2.5, annual mean", "values": [89.5, 58, 38, 33, 30, 32, 27.0] }
  ],
  "zones": [
    { "from": 0, "to": 35, "label": "Meets China's standard (35)" },
    { "from": 35, "to": 100, "label": "Above the standard" }
  ]
}
```

- **Sources:**
  - Beijing Municipal Ecology and Environment Bureau, *2025 Report on the State of the Ecology and Environment in Beijing*, April 2026: 27.0 µg/m³ in 2025, down 69.8% from 2013 and 28.9% from 2020, which puts 2013 at about 89.4 and 2020 at about 38.0. https://sthjj.beijing.gov.cn/bjhrb/index/xxgk69/sthjlyzwg/1718880/1718881/1718882/743964860/2026061514221785161.pdf (read 23 December 2026).
  - Caixin Global, 5 January 2026: 27 µg/m³ in 2025, and 89.5 µg/m³ in 2013 in its timeline. https://www.caixinglobal.com/2026-01-05/china-moves-to-tighten-air-quality-standards-as-beijing-reports-best-ever-skies-102400389.html (read 23 December 2026).
  - Caixin Global, 6 January 2023: 30 µg/m³ in 2022, "the lowest level since records began in 2013". https://www.caixinglobal.com/2023-01-06/beijings-key-air-pollution-measure-hits-record-low-101986186.html (read 23 December 2026).
  - Xinhua, as published by The Peninsula (Qatar), 3 January 2024: 32 µg/m³ in 2023. https://thepeninsulaqatar.com/article/03/01/2024/beijing-embraces-good-air-quality-in-2023 (read 23 December 2026).
  - Reuters via Al Jazeera, 4 January 2022: 33 µg/m³ in 2021, down 13% from 2020. https://www.aljazeera.com/news/2022/1/4/beijing-meets-national-air-quality-standards-for-first-time (read 23 December 2026).
  - China Daily, 5 January 2021: 38 µg/m³ in 2020, the lowest since 2013. https://global.chinadaily.com.cn/a/202101/05/WS5ff3bf1fa31024ad0baa0736.html (read 23 December 2026).
  - AFP, as published by The Financial Express (Bangladesh), 4 January 2018: 58 µg/m³ in 2017, quoting the city's environmental protection bureau. https://today.thefinancialexpress.com.bd/world/beijing-records-best-air-quality-in-five-years-1515004917?amp=true (read 23 December 2026).
  - China Daily via english.beijing.gov.cn, 4 January 2024: 32 in 2023, 30 in 2022 and 33 in 2021. https://english.beijing.gov.cn/specials/livablegreenbeijing/livablegreennews/202401/t20240104_3525383.html (read 23 December 2026).
  - Beijing municipal government (english.beijing.gov.cn), 5 January 2026: 27.0 µg/m³ in 2025, "below 30 µg/m³ for the first time". https://english.beijing.gov.cn/specials/livablegreenbeijing/livablegreennews/202601/t20260105_4400731.html (read 23 December 2026).
  - UN Environment Programme, *A Review of 20 Years' Air Pollution Control in Beijing* (2019), summary page: PM2.5 fell by 35% from 2013 to 2017, matching 89.5 to 58. https://www.ccacoalition.org/resources/review-20-years-air-pollution-control-beijing (read 23 December 2026).
  - WHO fact sheet on ambient air quality: interim target 1 is 35 µg/m³, the same level as China's standard. https://www.who.int/news-room/fact-sheets/detail/ambient-(outdoor)-air-quality-and-health (read 23 December 2026).
- **Notes:** Confirmed. Every value is the official annual mean of Beijing's monitoring network, and each one appears in at least two publications, at least one of them outside the Chinese government (Caixin, AFP, Reuters or Xinhua as carried abroad). Measurements from other stations give different numbers. An academic study from 35 stations (Xie and Zhao, *Atmosphere* 2025, https://www.mdpi.com/2073-4433/16/5/494, read 23 December 2026) gives 38.4 for 2020 and 30.2 for 2022, so label these as official figures. The years jump from 2013 to 2017 and from 2023 to 2025, because the missing years weren't checked; keep the gaps visible on the axis. Pollution is the subject, but the story is the improvement; keep the copy on that.
- **Standard changed in 2026:** GB 3095-2026 took effect on 1 March 2026. The annual PM2.5 limit is 30 µg/m³ from 2026 to 2030 and 25 µg/m³ from 2031, so 35 applied only until then. The trend-zone example in `customization/trend-lines.md` says so. The `trend-zones` demo says that 35 was the standard of the years it shows. Sources: China Daily, 26 February 2026, https://www.chinadaily.com.cn/a/202602/26/WS699fb3d9a310d6866eb3a594.html, and a commentary on the 2026 revision on ScienceDirect, https://www.sciencedirect.com/science/article/pii/S2666675826002109 (both read 28 December 2026).

### 100-stacked-area

- **Identity:** `100-stacked-area`, type `stackedarea2d`, variant `stack100area` (`src/lib/builders/cartesian.ts`). Today: 3 device series over 24 months, drawn as shares.
- **Topic:** The same UK electricity data as `stacked-area`, shown as shares of each year's total. Coal falls from 28% to zero while wind and solar rise from 3% to 36%. The two demos are a natural pair: one shows the amount, this one shows the mix.
- **Suggested copy:**
  - Caption: `How the UK's electricity mix changed` (36 characters)
  - Subtitle: `Source: DESNZ (DUKES 2026), Ember via Our World in Data`
  - X axis: `Year`. Y axis: `Share of generation`
  - Number suffix: `%`. Feed the TWh values from `stacked-area` with `stack100Percent: "1"`, or feed the shares below directly.

```json
{
  "categories": ["2010", "2011", "2012", "2013", "2014", "2015", "2016", "2017", "2018", "2019", "2020", "2021", "2022", "2023", "2024", "2025"],
  "series": [
    { "name": "Coal", "values": [28.2, 29.5, 39.2, 36.4, 29.6, 22.4, 9.0, 6.7, 5.0, 2.1, 1.8, 2.2, 1.8, 1.2, 0.7, 0.0] },
    { "name": "Gas", "values": [46.0, 39.8, 27.5, 26.8, 29.8, 29.5, 42.3, 40.4, 39.4, 40.7, 36.1, 39.9, 38.7, 34.6, 30.6, 31.7] },
    { "name": "Nuclear", "values": [16.3, 18.7, 19.3, 19.7, 18.9, 20.8, 21.1, 20.8, 19.5, 17.2, 16.2, 15.0, 14.6, 13.8, 14.2, 12.2] },
    { "name": "Wind and solar", "values": [2.7, 4.4, 5.8, 8.5, 10.7, 14.1, 14.0, 18.1, 20.8, 23.3, 28.4, 25.0, 29.0, 33.2, 34.5, 36.3] },
    { "name": "Bioenergy and hydro", "values": [4.1, 5.2, 5.5, 6.4, 8.4, 10.5, 10.4, 11.2, 12.1, 13.3, 14.6, 14.8, 12.6, 13.5, 16.0, 15.8] },
    { "name": "Oil and other", "values": [2.7, 2.4, 2.5, 2.3, 2.6, 2.8, 3.1, 2.9, 3.1, 3.4, 2.9, 3.1, 3.2, 3.7, 4.0, 3.9] }
  ]
}
```

- **Sources:** The same as `stacked-area`: DESNZ DUKES 2026 table 5.6 (https://assets.publishing.service.gov.uk/media/6a6a3616862aaf18d9c629eb/DUKES_5.6.xlsx) and Ember via Our World in Data (https://ourworldindata.org/grapher/electricity-prod-source-stacked.csv?country=~GBR&csvType=filtered&useColumnShortNames=true), both read 23 December 2026. Shares are each source's TWh divided by that year's total generation. DESNZ's own published renewable share for 2025, 52.1%, equals wind and solar plus bioenergy and hydro here.
- **Notes:** Shares are rounded to 0.1, so a year can add up to 99.9 or 100.1. If the builder computes shares itself, give it the TWh values and the totals come out exact. Ember-based shares differ by up to 1 point in 2022 to 2025.

### control-chart

- **Identity:** `control-chart`, type `line`, variant `control` (`src/lib/builders/cartesian.ts`). Today: 12 batches; the first ten set the mean and ±3σ limits, and batch 11 falls outside.
- **Topic:** The daily planetary Ap index of geomagnetic activity from 30 April to 11 May 2024, the days around the great aurora of 10 and 11 May. Ten ordinary days set the limits. Then the storm behind the great aurora breaks far above them, with Kp at its maximum of 9. It is a real process that goes out of control in a good way.
- **Suggested copy:**
  - Caption: `The great aurora of May 2024` (28 characters)
  - Subtitle: `Source: GFZ Potsdam, NOAA SWPC`
  - X axis: `Day (UTC)`. Y axis: `Daily Ap index`
  - No prefix or suffix. Replace the builder's fixed `yAxisMinValue` 44 and `yAxisMaxValue` 58 with 0 and about 300.

```json
{
  "categories": ["30 Apr", "1 May", "2 May", "3 May", "4 May", "5 May", "6 May", "7 May", "8 May", "9 May", "10 May", "11 May"],
  "series": [
    { "name": "Daily Ap index", "values": [13, 7, 42, 8, 5, 10, 16, 6, 5, 5, 105, 271] }
  ]
}
```

- **Sources:**
  - GFZ German Research Centre for Geosciences, the official producer of Kp and Ap, definitive values ("Apstatus": "def"). https://kp.gfz.de/app/json/?start=2024-04-30T00:00:00Z&end=2024-05-11T23:59:59Z&index=Ap (read 23 December 2026). Gives every value above. The same service gives a 3-hour Kp of 9.0 on 11 May.
  - NOAA Space Weather Prediction Center, Daily Space Weather Indices, estimated planetary A, archived by NOAA NCEI, for example https://www.ngdc.noaa.gov/stp/space-weather/swpc-products/daily_reports/space_weather_indices/2024/05/20240511dayind.txt (one file per day, read 23 December 2026). Its estimates are 12, 8, 44, 10, 6, 12, 15, 7, 7, 7, 118 and 273.
- **Notes:** The chart uses GFZ's definitive values; NOAA's real-time estimates differ by up to 13 on 10 May and tell the same story. With the builder's rule (mean and ±3σ of the first ten days), the mean is 11.7 and the upper limit is 45.5, so 10 and 11 May fall outside. The lower limit is negative (−22.1), so clamp the axis and the lower line at 0, or hide that line. 2 May (Ap 42) was a minor storm that stays inside the limits; it is a useful near miss. Rename the table labels from "B1…" to the dates.

### line-with-legend-highlight

- **Identity:** `line-with-legend-highlight`, type `msline`, variant `legendhighlight` (`src/lib/builders/cartesian.ts`). Today: 4 regions over 6 months; hovering a legend name fades the other lines.
- **Topic:** Career Grand Slam singles titles of the four record holders of the modern era, counted at the end of every fourth year from 2003 to 2023. The legend names them. The lines cross several times as the lead changes hands, so hovering one name to follow it is exactly what this demo teaches.
- **Suggested copy:**
  - Caption: `Grand Slam singles titles, the record race` (42 characters)
  - Subtitle: `Source: Reuters, ATP Tour, ESPN, Wikipedia`
  - X axis: `Year (titles at year end)`. Y axis: `Grand Slam singles titles`
  - No prefix or suffix. Keep the subtitle "Hover a name in the legend to bring its line forward".

```json
{
  "categories": ["2003", "2007", "2011", "2015", "2019", "2023"],
  "series": [
    { "name": "Roger Federer", "values": [1, 12, 16, 17, 20, 20] },
    { "name": "Rafael Nadal", "values": [0, 3, 10, 14, 19, 22] },
    { "name": "Novak Djokovic", "values": [0, 0, 4, 10, 16, 24] },
    { "name": "Serena Williams", "values": [6, 8, 13, 21, 23, 23] }
  ]
}
```

- **Sources:**
  - Reuters, "Timeline: Federer, Nadal and Djokovic's race to 20 Grand Slam titles", 12 July 2021, as published by Khaleej Times. https://www.khaleejtimes.com/sports/tennis/timeline-federer-nadal-and-djokovics-race-to-20-grand-slam-titles (read 23 December 2026). Running tallies for the three men to 2021: 1/0/0 after 2003, 12/3/0 after 2007, 16/10/4 after 2011, 17/14/10 after 2015 and 20/19/16 after 2019.
  - ATP Tour, "Grand Slam tournaments records and stats", 16 September 2026. https://www.atptour.com/en/news/grand-slams-tournaments-records-stats (read 23 December 2026). Totals of 24, 22 and 20, with Djokovic's 24th at the 2023 US Open.
  - ESPN Deportes, "Uno por uno, los 23 títulos de Grand Slam de Serena Williams", 2 September 2022. https://espndeportes.espn.com/tenis/nota/_/id/10806834/uno-por-uno-los-23-titulos-de-grand-slam-de-serena-williams (read 23 December 2026). All 23 titles with years, from the 1999 US Open to the 2017 Australian Open.
  - Wikipedia, "List of Grand Slam men's singles champions" and "List of Grand Slam women's singles champions", each title numbered per player. https://en.wikipedia.org/wiki/List_of_Grand_Slam_men%27s_singles_champions and https://en.wikipedia.org/wiki/List_of_Grand_Slam_women%27s_singles_champions (read 23 December 2026). Same running totals for all four players; no further titles after 2023.
- **Notes:** Mixing men's and women's titles on one chart is fine because the measure, Grand Slam singles titles, is the same. A flat stretch only means no new titles in that span. The demo needs four or more series, and a fifth player would fit if wanted. Tooltips could list each year's titles.

### line-with-missing-data

- **Identity:** `line-with-missing-data`, type `line`, variant `missing` (`src/lib/builders/cartesian.ts`). Today: 12 months with 3 values missing.
- **Topic:** The time the Sun rises in Narvik, Norway, on the first day of each month in 2026. Narvik lies north of the Arctic Circle. On 1 January the Sun doesn't rise at all. On 1 June and 1 July it doesn't set. Those three values are genuinely missing: there is no sunrise to record, which is not the same as a sunrise at midnight. That is exactly what this demo teaches.
- **Why the topic changed:** both sources for the Kyoto blossom dates publish one compilation, Yasuyuki Aono's, and no independent second compilation was found online.
- **Suggested copy:**
  - Caption: `Sunrise in Narvik, with none in midsummer or midwinter` (54 characters)
  - Subtitle: `Source: US Naval Observatory, Sunrise-Sunset.org`
  - X axis: `Month (1st day, 2026)`. Y axis: `Sunrise, Norwegian time (hours)`
  - No suffix. Y axis 0 to 12. Tooltips show the clock time from `detail`, and the reason for each gap.

```json
{
  "categories": ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  "series": [
    { "name": "Sunrise", "values": [null, 9.2, 7.2, 6.0, 3.7, null, null, 3.0, 5.2, 7.1, 8.1, 10.7] }
  ],
  "detail": {
    "head": "Sunrise",
    "values": ["No sunrise (polar night)", "09:13", "07:12", "05:59", "03:43", "No sunset (midnight sun)", "No sunset (midnight sun)", "02:57", "05:14", "07:03", "08:05", "10:44"]
  }
}
```

- **Sources:**
  - US Naval Observatory, Astronomical Applications API, one-day Sun data for Narvik (68.4385° N, 17.4272° E) on the first of each month in 2026, in UTC, for example https://aa.usno.navy.mil/api/rstt/oneday?date=2026-02-01&coords=68.4385,17.4272&tz=0 (read 23 December 2026). Rise times from February to May: 08:13, 06:12, 03:59 and 01:43. From August to December: 00:57, 03:14, 05:03, 07:05 and 09:44. For 1 January it reports "Object continuously below the Horizon". For 1 June and 1 July it reports "Object continuously above the Horizon".
  - Sunrise-Sunset.org API, same place and dates, for example https://api.sunrise-sunset.org/json?lat=68.4385&lng=17.4272&date=2026-02-01&formatted=0 (read 23 December 2026). Sunrise in UTC from February to May: 08:12, 06:10, 03:57 and 01:41. From August to December: 00:59, 03:15, 05:04, 07:05 and 09:43. It returns a day length of 0 for 1 January, 1 June and 1 July.
- **Notes:** Times are converted to Norwegian clock time: UTC+1 in winter and UTC+2 from 29 March to 25 October 2026, so April to October read an hour later than they would on winter time. The two sources differ by up to three minutes, because they model the bending of light near the horizon differently; every value rounds to the same tenth of an hour. `detail` gives the US Naval Observatory's clock time. Sunrise-Sunset.org returns 0 for both polar night and midnight sun, so the reason for each gap comes from the Naval Observatory. On 1 December the Sun is up for under two hours, from 10:44 to 12:34. Joining the points across the gaps would draw sunrises that never happen, which is the lesson of this demo.

### bump-chart

- **Identity:** `bump-chart`, type `inversemsline`, variant `bump` (`src/lib/builders/creative-lines.ts`). Today: 6 teams over 8 rounds, positions 1 to 6.
- **Topic:** Final positions in the men's Six Nations Championship, 2019 to 2026. Exactly six national teams play every year, so the positions are a real 1-to-6 ranking. The lines show France's rise to back-to-back titles after Ireland's run at the top. England falls to fifth in 2026.
- **Suggested copy:**
  - Caption: `Six Nations final positions, 2019–2026` (38 characters)
  - Subtitle: `Source: ESPN, Wikipedia`
  - X axis: `Championship`. Y axis: `Final position`
  - No prefix or suffix. Replace the "points" tooltip with each team's table points if wanted.

```json
{
  "categories": ["2019", "2020", "2021", "2022", "2023", "2024", "2025", "2026"],
  "series": [
    { "name": "England", "values": [2, 1, 5, 3, 4, 3, 2, 5] },
    { "name": "France", "values": [4, 2, 2, 1, 2, 2, 1, 1] },
    { "name": "Ireland", "values": [3, 3, 3, 2, 1, 1, 3, 2] },
    { "name": "Italy", "values": [6, 6, 6, 6, 6, 5, 5, 4] },
    { "name": "Scotland", "values": [5, 4, 4, 4, 3, 4, 4, 3] },
    { "name": "Wales", "values": [1, 5, 1, 5, 5, 6, 6, 6] }
  ]
}
```

- **Sources:**
  - ESPN, Six Nations standings by season, for example https://www.espn.com/rugby/table/_/league/180659/season/2026 (seasons 2019 to 2026, read 23 December 2026).
  - Wikipedia, one page per championship, final table, for example https://en.wikipedia.org/wiki/2026_Six_Nations_Championship and https://en.wikipedia.org/wiki/2019_Six_Nations_Championship (2019 to 2026, read 23 December 2026). Every position matches ESPN.
- **Notes:** Table points, for tooltips: 2019 Wales 23, England 18, Ireland 14, France 10, Scotland 9, Italy 0. 2020 England 18, France 18, Ireland 14, Scotland 14, Wales 8, Italy 0. 2021 Wales 20, France 16, Ireland 15, Scotland 15, England 10, Italy 0. 2022 France 25, Ireland 21, England 10, Scotland 10, Wales 7, Italy 4. 2023 Ireland 27, France 20, Scotland 15, England 10, Wales 6, Italy 1. 2024 Ireland 20, France 15, England 14, Scotland 12, Italy 11, Wales 4. 2025 France 21, England 20, Ireland 19, Scotland 11, Italy 5, Wales 3. 2026 France 21, Ireland 19, Scotland 16, Italy 9, England 8, Wales 6. Ties on points are split by points difference. The 2020 championship finished in October 2020 but keeps its 2020 label.

### slope-chart

- **Identity:** `slope-chart`, type `msline`, variant `slope` (`src/lib/builders/creative-lines.ts`). Today: 5 departments, two values each (2025 and 2026), coloured up or down.
- **Topic:** Table points in the men's Six Nations, 2025 against 2026. France won both years on 21 points. Three teams gained points. Ireland held level on 19. England fell from 20 to 8. A before-and-after for six teams is exactly a slope chart, and it pairs with `bump-chart`, which ranks the same teams over eight years.
- **Suggested copy:**
  - Caption: `Six Nations table points, 2025 to 2026` (38 characters)
  - Subtitle: `Source: ESPN, Wikipedia`
  - X axis: `Championship`. Values labelled at both ends; replace the builder's `$` prefix and `M` suffix with ` pts`.

```json
{
  "categories": ["2025", "2026"],
  "series": [
    { "name": "France", "values": [21, 21] },
    { "name": "Ireland", "values": [19, 19] },
    { "name": "Scotland", "values": [11, 16] },
    { "name": "Italy", "values": [5, 9] },
    { "name": "England", "values": [20, 8] },
    { "name": "Wales", "values": [3, 6] }
  ]
}
```

- **Sources:**
  - ESPN, Six Nations standings, seasons 2025 and 2026. https://www.espn.com/rugby/table/_/league/180659/season/2025 and https://www.espn.com/rugby/table/_/league/180659/season/2026 (read 23 December 2026).
  - Wikipedia, "2025 Six Nations Championship" and "2026 Six Nations Championship", final tables. https://en.wikipedia.org/wiki/2025_Six_Nations_Championship and https://en.wikipedia.org/wiki/2026_Six_Nations_Championship (read 23 December 2026). Same points.
- **Notes:** Six items instead of five. France and Ireland are flat lines, which the builder colours as "up" (current ≥ last); a neutral colour for no change would be more honest. The builder's `spread()` keeps end labels 0.6 apart in $M units; with points, France and Ireland (21 and 19) are far enough apart, and so are Scotland and England in 2025 (11 and 20). Table points include bonus points, so they aren't simply wins times four.

### streamgraph

- **Identity:** `streamgraph`, type `stackedarea2d`, variant `stream` (`src/lib/builders/creative-lines.ts`). Five bands stacked around a centre line.
- **Topic:** Chemical elements discovered in each decade from the 1730s to the 2010s, split by periodic-table block. The d-block's transition metals lead the 1700s. The s-block swells in the 1800s, when electrolysis freed the alkali metals. The f-block's lanthanides arrive from the 1840s to the 1900s, the p-block's noble gases in the 1890s, and the f-block's actinides from the 1940s. Superheavy elements close the table in the 2000s and 2010s. Four parts that rise and fall over 29 decades suit a streamgraph.
- **Why the topic changed:** the exoplanet counts by method were only partly confirmed, because the two catalogues count planets differently. The discovery years of the elements are published in three independent reference tables, and every count below rests on at least two of them.
- **Copy:**
  - Caption: `How the periodic table filled up` (32 characters)
  - Subtitle: `Source: PubChem and Royal Society of Chemistry`
  - X axis: `Decade of discovery`. Y axis hidden, as before. Tooltip unit: `element` or `elements`.

```json
{
  "categories": ["1730s", "1740s", "1750s", "1760s", "1770s", "1780s", "1790s", "1800s", "1810s", "1820s", "1830s", "1840s", "1850s", "1860s", "1870s", "1880s", "1890s", "1900s", "1910s", "1920s", "1930s", "1940s", "1950s", "1960s", "1970s", "1980s", "1990s", "2000s", "2010s"],
  "series": [
    { "name": "d-block", "values": [1, 1, 1, 0, 2, 2, 3, 7, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 2, 1, 0, 0, 2, 1, 3, 3, 0, 0] },
    { "name": "p-block", "values": [0, 0, 0, 0, 3, 1, 0, 1, 2, 3, 0, 0, 0, 2, 1, 2, 5, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 4, 1] },
    { "name": "s-block", "values": [0, 0, 0, 1, 0, 0, 2, 5, 1, 0, 0, 0, 0, 3, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0] },
    { "name": "f-block", "values": [0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 1, 2, 0, 0, 4, 4, 1, 2, 1, 0, 0, 6, 4, 2, 0, 0, 0, 0, 0] }
  ]
}
```

- **Sources:**
  - NIH National Center for Biotechnology Information, PubChem "Periodic Table of Elements" data, `YearDiscovered` and `GroupBlock` columns. https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/CSV (read 23 December 2026). A discovery year for all 118 elements, and the lanthanide and actinide groups that define the f-block here.
  - Royal Society of Chemistry, Periodic Table, "Discovery date" on each element's page, for example https://periodic-table.rsc.org/element/1/hydrogen; index at https://periodic-table.rsc.org/ (read 23 December 2026, all 118 pages). Its own years give exactly the series totals above: d 32, p 28, s 14 and f 30.
  - Wikipedia, "Timeline of chemical element discoveries", revision of 20 December 2026, "Observed" and "Isolated" columns. https://en.wikipedia.org/wiki/Timeline_of_chemical_element_discoveries (read 23 December 2026).
- **Per decade, in all:** 1, 1, 1, 1, 5, 4, 5, 14, 4, 4, 1, 3, 0, 5, 6, 6, 7, 3, 1, 2, 2, 7, 4, 4, 1, 3, 4, 4, 1, which is 104 elements.
- **Members by decade:** 1730s Co. 1740s Zn. 1750s Ni. 1760s H. 1770s Mn, Mo, N, O, Cl. 1780s Zr, W, Te, U. 1790s Ti, Cr, Y, Be, Sr. 1800s V, Nb, Rh, Pd, Ta, Os, Ir, B, Na, Mg, K, Ca, Ba, Ce. 1810s Cd, Se, I, Li. 1820s Al, Si, Br, Th. 1830s La. 1840s Ru, Tb, Er. 1850s none. 1860s In, Tl, He, Rb, Cs. 1870s Sc, Ga, Sm, Ho, Tm, Yb. 1880s F, Ge, Pr, Nd, Gd, Dy. 1890s Ne, Ar, Kr, Xe, Po, Ra, Ac. 1900s Rn, Eu, Lu. 1910s Pa. 1920s Hf, Re. 1930s Tc, Fr. 1940s At, Pm, Np, Pu, Am, Cm, Bk. 1950s Cf, Es, Fm, Md. 1960s Rf, Db, No, Lr. 1970s Sg. 1980s Bh, Hs, Mt. 1990s Ds, Rg, Cn, Fl. 2000s Nh, Mc, Lv, Og. 2010s Ts.
- **Notes:** Confirmed. Each element sits in the decade that at least two of the three tables agree on; where all three agree that is simply their decade. The three disagree on 22 elements. PubChem was outvoted by the other two on nine, for example fluorine (1670 against 1886) and nobelium (1957 against the 1960s). Wikipedia differed from the other two on nine, such as rhenium (1908 against 1925), and RSC on four, such as helium (1895 against 1868). Where two decades each had two tables behind them, PubChem's decade was kept; for helium, magnesium and molybdenum that matters, and RSC alone would move each one decade. The 14 elements known before the 1730s are left out: antimony, arsenic, bismuth, carbon, copper, gold, iron, lead, mercury, phosphorus, platinum, silver, sulphur and tin. The f-block is the two 15-element rows, lanthanum to lutetium and actinium to lawrencium, as PubChem groups them; helium counts in the s-block. The counts are small, so the bands are jagged and pinch to nothing in the 1850s, when no element was found. That is real. Research and per-element comparison: a second pass on 23 December 2026.

### vertical-line-chart

- **Identity:** `vertical-line-chart`, type `scatter`, variant `vertical-line` (`src/lib/builders/creative-part5.ts`). A scatter chart whose points are joined in order, so the line runs up the page. Each layer of the air is one series in its own color, over a band tinted to match.
- **Topic:** Air temperature from the ground to 86 km in the 1976 U.S. Standard Atmosphere. The air cools through the troposphere, holds steady above it, then warms through the stratosphere as ozone takes in sunlight. It cools again through the mesosphere. Altitude belongs on the vertical axis, which makes this profile the textbook vertical line chart.
- **Copy:**
  - Caption: `Air temperature up to 86 km high` (32 characters)
  - Subtitle: `Source: NASA and Virginia Tech`
  - X axis: `Temperature (°C)`, from −100 to 20. Y axis: `Altitude (km)`, from 0 to 90.

```json
{
  "points": [
    { "km": 0, "c": 15 },
    { "km": 11.0, "c": -56.5 },
    { "km": 20.1, "c": -56.5 },
    { "km": 32.2, "c": -44.5 },
    { "km": 47.4, "c": -2.5 },
    { "km": 51.4, "c": -2.5 },
    { "km": 71.8, "c": -58.5 },
    { "km": 86.0, "c": -86.2 }
  ],
  "layers": [
    { "name": "Troposphere", "from": 0, "to": 11.0 },
    { "name": "Stratosphere", "from": 11.0, "to": 51.4 },
    { "name": "Mesosphere", "from": 51.4, "to": 86 }
  ]
}
```

- **Sources:**
  - NOAA, NASA and the US Air Force, *U.S. Standard Atmosphere, 1976*, on NASA's Technical Reports Server: the layer definitions and tables. https://ntrs.nasa.gov/api/citations/19770009539/downloads/19770009539.pdf (listed by the research pass; the server refused a direct download on 24 December 2026).
  - Virginia Tech, W. H. Mason, *Applied Computational Aerodynamics*, appendix E.7. https://archive.aoe.vt.edu/mason/Mason_f/CAtxtAppE7.pdf (read 24 December 2026). Its table gives each layer's base height and temperature: 288.15, 216.65, 216.65, 228.65, 270.65, 270.65 and 214.65 K at 0, 11, 20, 32, 47, 51 and 71 km, with the lapse rate above each. It also gives the formula between geopotential and geometric height, with r0 = 6,356.766 km.
  - Public Domain Aeronautical Software, "Definition of the 1976 standard atmosphere to 86 km". https://www.pdas.com/atmosdef.html (read 24 December 2026). The same seven layers and lapse rates, sea level at 288.15 K, and the note that 84.852 km geopotential is 86 km geometric.
  - NOAA JetStream, "Layers of the atmosphere". https://www.noaa.gov/jetstream/atmosphere/layers-of-atmosphere (read 24 December 2026). The layer names and where each one ends.
  - UCAR Center for Science Education, "Layers of Earth's atmosphere". https://scied.ucar.edu/learning-zone/atmosphere/layers-earths-atmosphere (read 24 December 2026). The same layers.
- **Notes:** Confirmed. The standard sets its layers at geopotential heights of 11, 20, 32, 47, 51 and 71 km, and its top at 84.852 km. The points sit at the matching geometric heights, rounded to 0.1 km. Each temperature follows exactly from the layer table, apart from 86 km. There the lapse rate gives 186.946 K, or −86.20 °C, which both pages above share. The research pass had −86.28 °C (186.87 K), the standard's own table value after a small correction for the lighter air above 80 km, but no second page confirmed it. The chart uses −86.2 °C, the value two sources give. The isothermal band from 47.4 to 51.4 km is the stratopause, counted here with the stratosphere. The profile is an idealized year-round mean for the middle latitudes; real air is warmer or colder with the season and the place.

### positive-negative-area

- **Identity:** `positive-negative-area`, type `msarea`, variant `posneg-area` (`src/lib/builders/creative-part5.ts`). One measure split at zero into two area series, each in its own color. Each series keeps the day either side of its stretch at zero, so its area closes at the line.
- **Topic:** Daylight in Reykjavík on every day of 2026, against 12 hours. It runs from 4 h 07 min at the December solstice to 21 h 09 min at the June solstice. The days pass 12 hours on 18 March and drop below it on 25 September. A capital this far north swings further than almost any other, so the two areas are large and clear.
- **Copy:**
  - Caption: `Daylight in Reykjavík through 2026` (34 characters)
  - Subtitle: `Source: NOAA and timeanddate.com`
  - Y axis: `Hours above or below 12`, from −10 to 10, suffix ` h`. Every other month is named along the x-axis, so the names fit on a phone.
  - Legend: `Longer than 12 hours` and `Shorter than 12 hours`.

The minutes of daylight, sunrise to sunset, one row per month from January:

```json
{
  "year": 2026,
  "minutes": [
    264, 267, 271, 274, 278, 282, 286, 291, 295, 300, 305, 310, 315, 320, 325, 331, 336, 342, 348, 353, 359, 365, 371, 377, 383, 390, 396, 402, 408, 415, 421,
    427, 434, 440, 447, 453, 460, 466, 473, 479, 486, 492, 499, 505, 512, 519, 525, 532, 538, 545, 552, 558, 565, 571, 578, 584, 591, 598, 604,
    611, 617, 624, 630, 637, 643, 650, 656, 663, 670, 676, 683, 689, 696, 702, 709, 715, 722, 728, 735, 741, 748, 754, 761, 767, 774, 781, 787, 794, 800, 807,
    813, 820, 826, 833, 839, 846, 853, 859, 866, 872, 879, 886, 892, 899, 905, 912, 919, 925, 932, 939, 945, 952, 959, 965, 972, 979, 985, 992, 999, 1005,
    1012, 1019, 1025, 1032, 1039, 1045, 1052, 1058, 1065, 1072, 1078, 1085, 1091, 1098, 1105, 1111, 1117, 1124, 1130, 1137, 1143, 1149, 1155, 1162, 1168, 1174, 1180, 1185, 1191, 1197, 1202,
    1208, 1213, 1218, 1223, 1228, 1232, 1237, 1241, 1245, 1248, 1252, 1255, 1258, 1261, 1263, 1265, 1266, 1267, 1268, 1269, 1269, 1269, 1268, 1267, 1266, 1264, 1262, 1259, 1257, 1254,
    1251, 1247, 1243, 1239, 1235, 1230, 1226, 1221, 1216, 1211, 1206, 1200, 1195, 1189, 1183, 1177, 1172, 1166, 1160, 1153, 1147, 1141, 1135, 1128, 1122, 1116, 1109, 1103, 1096, 1090, 1083,
    1077, 1070, 1064, 1057, 1051, 1044, 1037, 1031, 1024, 1018, 1011, 1005, 998, 991, 985, 978, 972, 965, 958, 952, 945, 939, 932, 926, 919, 913, 906, 900, 893, 886, 880,
    873, 867, 860, 854, 848, 841, 835, 828, 822, 815, 809, 802, 796, 789, 783, 777, 770, 764, 757, 751, 744, 738, 732, 725, 719, 712, 706, 699, 693, 687,
    680, 674, 667, 661, 654, 648, 642, 635, 629, 622, 616, 609, 603, 596, 590, 583, 577, 570, 564, 557, 551, 544, 538, 531, 525, 518, 512, 506, 499, 493, 486,
    480, 473, 467, 460, 454, 447, 441, 435, 428, 422, 416, 409, 403, 397, 391, 385, 379, 373, 367, 361, 355, 349, 343, 338, 332, 327, 321, 316, 311, 306,
    301, 297, 292, 288, 283, 279, 276, 272, 269, 265, 262, 260, 257, 255, 253, 251, 250, 249, 248, 247, 247, 247, 247, 248, 249, 250, 252, 254, 256, 258, 261
  ]
}
```

- **Sources:**
  - NOAA Global Monitoring Laboratory, "Solar calculation details", the equations behind NOAA's solar calculator. https://gml.noaa.gov/grad/solcalc/calcdetails.html (read 24 December 2026). Every value above is worked out with them for 64.1466° N, 21.9426° W, with the sun's centre 0.833° below the horizon at sunrise and sunset. Reykjavík keeps UTC all year.
  - timeanddate.com, "Sunrise and sunset times in Reykjavík", 2026, day length column. https://www.timeanddate.com/sun/iceland/reykjavik?year=2026 (read 24 December 2026). All 364 days it lists are within one minute, and 313 are the same minute. It skips 24 December.
  - US Naval Observatory, "Duration of daylight for one year", Reykjavík, 2026. https://aa.usno.navy.mil/data/Dur_OneYear (read 24 December 2026). Every day within two minutes, and 330 of 365 the same minute.
- **Notes:** Confirmed. Each value is sunset minus sunrise, rounded to the minute. Sunrise and sunset are each worked out twice, the second time with the sun's position at the first answer, as NOAA's own calculator does. The day crosses 12 hours between 17 March (11 h 55 min) and 18 March (12 h 02 min), and again between 24 September (12 h 05 min) and 25 September (11 h 59 min). The data summary lists the 21st of each month, which takes in both solstices and both equinoxes.

## Combination & Dual Axis

### combination-chart

- **Identity:** `combination-chart`, type `mscombi2d`, builder `combi2d` (`src/lib/builders/combination.ts`). Today: revenue columns and a target line on one axis, over 6 months.
- **Topic:** The comeback of the kākāpō, New Zealand's flightless night parrot. Columns show the chicks added in each of the last three big breeding seasons, and the line shows the whole population after each one, from 51 birds when the recovery programme began in 1995 to 325 in 2026. Chicks and birds share one unit, so they belong on one axis.
- **Suggested copy:**
  - Caption: `The kākāpō comeback: 51 birds to 325` (36 characters)
  - Subtitle: `Source: NZ Department of Conservation, RNZ`
  - X axis: `Breeding season`. Y axis: `Kākāpō (birds)`
  - No prefix or suffix.

```json
{
  "categories": ["1995 (start)", "2019", "2022", "2026"],
  "series": [
    { "name": "Chicks added", "type": "column", "values": [null, 71, 55, 90] },
    { "name": "Population after the season", "type": "line", "values": [51, 213, 252, 325] }
  ]
}
```

- **Sources:**
  - Department of Conservation (DOC), "Kākāpō population reaches new milestone", 1 September 2026: 90 chicks added, a "recovery-era high of 325 birds", and 51 birds when the programme began in 1995. https://www.doc.govt.nz/news/media-releases/2026-media-releases/kakapo-population-reaches-new-milestone/ (read 23 December 2026).
  - RNZ via Otago Daily Times, 31 August 2026: 90 chicks, 325 birds, up from 235; recovery began in 1995 with 51 birds. https://www.odt.co.nz/news/national/delight-as-kakapo-population-soars-to-325-q5a6d7mj (read 23 December 2026).
  - DOC, "Bumper breeding season boosts kākāpō population", 9 August 2022: 55 chicks added (49 nest-raised, 6 hand-reared); population up from 197 to 252. https://www.doc.govt.nz/news/media-releases/2022-media-releases/bumper-breeding-season-boosts-kakapo-population/ (read 23 December 2026).
  - Otago Daily Times, 9 August 2022, a Reuters report: the population "has increased 25% in the last year to 252 birds", after "a breeding season with 55 chicks". https://odt.co.nz/news/national/big-population-boost-kakapo (read 23 December 2026).
  - RNZ, "Kākāpō population hits new high of 213 birds", 18 September 2019: 213 birds, 71 of them juveniles. https://www.rnz.co.nz/news/ourchangingworld/547124/kakapo-population-hits-new-high-of-213-birds (read 23 December 2026). DOC's own 2019 release now redirects to its news index, so it is no longer cited.
  - 1News, 17 September 2019, reporting DOC: 71 chicks reached juvenile age and the population reached "a record 213 birds". https://www.1news.co.nz/2019/09/17/kakapo-population-reaches-record-after-bumper-breeding-season-despite-infection (read 23 December 2026).
  - RNZ, 19 March 2020: 72 chicks reached 150 days in 2019 and the population reached 213. https://www.rnz.co.nz/news/ourchangingworld/547190/voice-of-the-kakapo-8-success (read 23 December 2026).
- **Notes:** Confirmed. Every value now has two publishers: 2022 is in DOC's release and in the Reuters report carried by the Otago Daily Times. For 2019, DOC and 1News give 71 chicks, while RNZ's retrospective six months later gives 72; the chart uses DOC's official 71. Chicks join the official count at 150 days old. Earlier seasons (2009, 2016) are left out because sources disagree on their chick counts. Kākāpō don't breed every year; DOC notes the 2026 season came four years after the last, which is why the seasons are years apart.

### dual-axis

- **Identity:** `dual-axis`, type `mscombidy2d`, builder `combiDual` (`src/lib/builders/combination.ts`). Today: one column series (revenue) over 6 months, plus a conversion-rate line on a secondary % axis.
- **Topic:** Norway's switch to electric cars, 2020 to 2025. The columns count new battery-electric cars registered each year, in thousands, and the line shows their share of all new cars, from 54% to 96%. A volume and a rate on two axes is exactly what this chart type is for.
- **Suggested copy:**
  - Caption: `Norway: new cars going electric` (31 characters)
  - Subtitle: `Source: OFV, Statistics Norway`
  - X axis: `Year`. Primary Y axis: `New battery-electric cars (thousands)`. Secondary Y axis: `Share of new cars (%)`
  - Secondary suffix: `%`, range 0 to 100. Primary: whole thousands.

```json
{
  "categories": ["2020", "2021", "2022", "2023", "2024", "2025"],
  "series": [
    { "name": "New battery-electric cars", "values": [77, 114, 138, 105, 114, 172] }
  ],
  "line": { "name": "Share of new cars", "axis": "secondary", "values": [54.3, 64.5, 79.3, 82.4, 88.9, 95.9] }
}
```

- **Sources:**
  - OFV (Opplysningsrådet for veitrafikken), the road traffic information council, as reported by Electrek, 7 January 2021: "76,789 cars were all-electric out of 141,412" in 2020. https://electrek.co/2021/01/07/all-electric-cars-market-share-norway-2020/ (read 23 December 2026).
  - electrive, 4 January 2022: 113,751 battery-electric cars in 2021, a 64.5% share. https://www.electrive.com/2022/01/04/norway-marks-13803-new-bev-registrations-over-december (read 23 December 2026).
  - Tek.no, 3 January 2023, quoting OFV: 138,265 electric cars out of 174,329 in 2022, a 79.3% share, after 64.5% in 2021. https://www.tek.no/nyheter/nyhet/i/XbRAem/ekstremt-elbilrush-paa-tampen-av-2022 (read 23 December 2026).
  - Teknisk Ukeblad, 2 January 2024, quoting OFV: 126,953 new cars in 2023, 82.4% of them electric, about 104,600 cars. https://www.tu.no/artikler/nybilsalget-gikk-ned-med-47-000-i-fjor/541795 (read 23 December 2026).
  - OFV via NTB, 2 January 2025: 114,400 electric cars out of 128,691 in 2024, 88.9%, and 82.4% in 2023. https://kommunikasjon.ntb.no/pressemelding/18372813/nybilsalget-i-2024-9-av-10-nye-personbiler-var-elbiler (read 23 December 2026).
  - Tek.no, 2 January 2026, quoting OFV: 179,549 new cars in 2025, 95.9% of them electric, about 172,200 cars. https://www.tek.no/nyheter/nyhet/i/oEpQBW/elbilsalget-eksploderte-i-norge-i-2025 (read 23 December 2026). OFV's own December 2025 page gives the record total as 179,550. https://ofv.no/bilsalget/bilsalget-i-desember-2025 (read 23 December 2026).
  - Norsk elbilforening (Norwegian EV Association), "2025 ble et elektrisk jubelår", via NTB, 2 January 2026: 95.9% electric share in 2025. https://kommunikasjon.ntb.no/pressemelding/18763598/2025-ble-et-elektrisk-jubelar?publisherId=15519297 (read 23 December 2026).
  - Statistics Norway (SSB), table 14020 "First time registered vehicles, by type of registration and type of fuel", new private cars, months summed to years. https://data.ssb.no/api/v0/en/table/14020 (queried 23 December 2026). Counts 76,753, 113,738, 138,270, 104,592, 114,368 and 169,569, and the same shares.
  - Wikipedia, "Plug-in electric vehicles in Norway", citing OFV: battery-electric share of 54.3% in 2020. https://en.wikipedia.org/wiki/Plug-in_electric_vehicles_in_Norway (read 23 December 2026).
- **Notes:** Confirmed in whole thousands. OFV's counts, as reported by four publishers, and SSB's counts round to the same thousand from 2020 to 2024. For 2025, OFV's total and share give about 172,000 cars, while SSB's table gives 169,569; the chart uses OFV's figure, which OFV and Tek.no both publish. The two bodies close their registers at different times, which explains differences of a few cars in earlier years. Every share is confirmed by SSB and by OFV or the EV association. Name no car brands. SSB shows 98.0% for January to November 2026, a good tooltip extra once the year closes.

### combination-3d

- **Identity:** `combination-3d`, type `mscombi3d`, builder `combo` (`src/lib/builders/combination.ts`), data in `src/lib/real-data/combination.ts`.
- **Topic:** The 3D twin of `combination-chart`: the kākāpō's three record breeding seasons in three layers. Chicks added are columns. The population after each season is a line. The area is the birds from earlier seasons: the population after the season less that season's chicks, so the area and the columns add up to the line.
- **Why it changed (third pass, 23 December 2026):** the area used to be the population before each season, and reports differ on that by one to four birds, because birds die and are recounted between announcements. The new area uses one stated definition, after less chicks, built from two numbers that two publishers give for every season. It drops the disputed before-season counts altogether. The old 2019 DOC release now redirects to DOC's news index, so 2019 rests on RNZ and 1News, which both report the September 2019 announcement.
- **Copy:**
  - Caption: `Kākāpō: how each breeding season adds up` (40 characters)
  - Subtitle: `Source: NZ Department of Conservation and RNZ`
  - X axis: `Breeding season`. Y axis: `Kākāpō (birds)`

```json
{
  "categories": ["2019", "2022", "2026"],
  "series": [
    { "name": "Chicks added", "type": "column", "values": [71, 55, 90] },
    { "name": "Population after the season", "type": "line", "values": [213, 252, 325] },
    { "name": "Birds from earlier seasons", "type": "area", "values": [142, 197, 235] }
  ]
}
```

- **Sources** (all read 23 December 2026):
  - NZ Department of Conservation (DOC), media release of 1 September 2026: 90 chicks from the 2026 season added to the population, which reached 325. https://www.doc.govt.nz/news/media-releases/2026-media-releases/kakapo-population-reaches-new-milestone/
  - RNZ via the Otago Daily Times, 31 August 2026: 90 chicks reached 150 days, "taking the critically endangered night parrot from 235 birds to 325". https://www.odt.co.nz/news/national/delight-as-kakapo-population-soars-to-325-q5a6d7mj
  - DOC, media release of 9 August 2022: "Kākāpō numbers have increased from 197 to 252 in the 2022 breeding season", with 55 chicks added at 150 days old. https://www.doc.govt.nz/news/media-releases/2022-media-releases/bumper-breeding-season-boosts-kakapo-population/
  - Otago Daily Times, 9 August 2022: the population rose to 252 birds after a season with 55 chicks. https://odt.co.nz/news/national/big-population-boost-kakapo
  - RNZ, 18 September 2019: "The kākāpō population has reached a new high of 213 birds" and "The new total includes a record-breaking 71 juvenile birds". It also gives 147 birds at the start of the season. https://www.rnz.co.nz/news/ourchangingworld/547124/kakapo-population-hits-new-high-of-213-birds
  - 1News, 17 September 2019: a record 213 birds, with 71 chicks of the 2018/19 season surviving to juvenile age. https://www.1news.co.nz/2019/09/17/kakapo-population-reaches-record-after-bumper-breeding-season-despite-infection
- **Notes:** Confirmed. Each area value is the population after less the chicks: 213 − 71 = 142, 252 − 55 = 197 and 325 − 90 = 235. Both inputs have two publishers in every season, so the difference does too. Two of the three also appear as stated counts: DOC gives 197 before the 2022 season, and RNZ gives 235 before 2026. In 2019 the 142 is lower than the 147 RNZ gives for the start of the season, because some older birds died of aspergillosis during it. Later counts moved again: RNZ's retrospective of March 2020 gives 72 juveniles and 211 birds after more deaths, and DOC's 2025 blog speaks of 73 fledglings, a different stage. The chart keeps the figures announced in September 2019, which two publishers give. In 3D the area sits behind the columns and the projection shifts it a little, so the note gives the definition rather than pointing at the gap. Not checked again: `combination-chart` still cites the 2019 DOC release, whose link now redirects to DOC's news index.

### dual-axis-3d

- **Identity:** `dual-axis-3d`, type `mscombidy3d`, builder `combiDual` (`src/lib/builders/combination.ts`). Today: two column series (revenue and gross margin) over 6 months, plus a conversion line on a secondary % axis.
- **Topic:** The 3D twin of `dual-axis`, with a second column series: new battery-electric cars against all other new cars in Norway, 2020 to 2025, in thousands, with the electric share on the right axis. The other-cars column shrinks from 65,000 to 7,000 while the electric column grows. The pair teaches the difference between the 2D and 3D versions on the same data.
- **Suggested copy:**
  - Caption: `Norway's new cars: electric against the rest` (44 characters)
  - Subtitle: `Source: OFV, Statistics Norway`
  - X axis: `Year`. Primary Y axis: `New cars registered (thousands)`. Secondary Y axis: `Electric share (%)`
  - Secondary suffix: `%`, range 0 to 100.

```json
{
  "categories": ["2020", "2021", "2022", "2023", "2024", "2025"],
  "series": [
    { "name": "Battery-electric", "values": [77, 114, 138, 105, 114, 172] },
    { "name": "Petrol, diesel and hybrid", "values": [65, 63, 36, 22, 14, 7] }
  ],
  "line": { "name": "Electric share", "axis": "secondary", "values": [54.3, 64.5, 79.3, 82.4, 88.9, 95.9] }
}
```

- **Sources:** As for `dual-axis`. The second column is OFV's total minus its electric cars: for example 141,412 minus 76,789 in 2020, and 179,549 minus about 172,200 in 2025. SSB table 14020 gives the same thousands as its "Fossil" plus "Hybrid" new private cars (https://data.ssb.no/api/v0/en/table/14020, queried 23 December 2026): 19,864 plus 44,838 in 2020, and 1,839 plus 5,439 in 2025.
- **Notes:** Confirmed in whole thousands, as for `dual-axis`: OFV and SSB round to the same thousand for both columns in every year except electric cars in 2025, where the chart uses OFV's figure. SSB's "Hybrid" includes plug-in and ordinary hybrids, so the series is named "Petrol, diesel and hybrid" rather than "plug-in hybrid".

### column-line-3d

- **Identity:** `column-line-3d`, type `mscolumnline3d`, builder `columnLine3d` (`src/lib/builders/combination.ts`). Today: two 3D column series (revenue and margin) plus a target line, all on one axis, over 6 months.
- **Topic:** Hours of daylight on the 21st of each month in 2026: Tromsø and Edinburgh as columns, Singapore as a line. Near the equator the day stays close to 12 hours, so Singapore's line works as a reference that the northern columns swing above and below. All three share one unit, hours.
- **Suggested copy:**
  - Caption: `Daylight: the far north against the equator` (43 characters)
  - Subtitle: `Source: US Naval Observatory, timeanddate.com, Sunrise-Sunset.org`
  - X axis: `Month (21st day, 2026)`. Y axis: `Daylight (hours)`
  - Number suffix: ` h`. Range 0 to 24.

```json
{
  "categories": ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  "series": [
    { "name": "Tromsø", "type": "column", "values": [2.9, 8.4, 12.4, 17.0, 24, 24, 24, 17.1, 12.5, 8.3, 2.8, 0] },
    { "name": "Edinburgh", "type": "column", "values": [8.0, 10.1, 12.3, 14.7, 16.7, 17.6, 16.7, 14.7, 12.3, 10.0, 7.9, 7.0] },
    { "name": "Singapore", "type": "line", "values": [12.1, 12.1, 12.1, 12.2, 12.2, 12.2, 12.2, 12.2, 12.1, 12.1, 12.1, 12.1] }
  ]
}
```

- **Sources:** The same as `multi-series-spline`: the US Naval Observatory API (https://aa.usno.navy.mil/api/rstt/oneday), Sunrise-Sunset.org (https://api.sunrise-sunset.org/json) and timeanddate.com spot checks (https://www.timeanddate.com/sun/norway/tromso?month=6&year=2026, https://www.timeanddate.com/sun/uk/edinburgh?month=6&year=2026), all read 23 December 2026.
- **Notes:** This reuses verified data from `multi-series-spline` on purpose: the line-plus-columns form makes the equator a baseline instead of one curve among three. Tromsø's 24 and 0 are midnight sun and polar night. In 3D, the 24-hour columns stand out well; keep the y-axis fixed at 0 to 24 so the months compare honestly.

### column-line-3d-dual-axis

- **Identity:** `column-line-3d-dual-axis`, type `mscolumn3dlinedy`, builder `combiDual` (`src/lib/builders/combination.ts`). Today: two 3D column series plus a conversion line on a secondary % axis, over 6 months.
- **Topic:** UK electricity from wind and from solar, every third year from 2010 to 2025, with their combined share of all generation on the right axis. Wind grows eightfold and solar rises from almost nothing to 20 TWh. Together they go from 3% to 36% of the UK's power. Two volumes and one rate is this chart's shape.
- **Suggested copy:**
  - Caption: `UK wind and solar power, 2010–2025` (34 characters)
  - Subtitle: `Source: DESNZ (DUKES 2026), Ember via Our World in Data`
  - X axis: `Year`. Primary Y axis: `Generation (TWh)`. Secondary Y axis: `Wind and solar share (%)`
  - Primary suffix: ` TWh`. Secondary suffix: `%`, range 0 to 40.

```json
{
  "categories": ["2010", "2013", "2016", "2019", "2022", "2025"],
  "series": [
    { "name": "Wind", "values": [10.3, 28.4, 37.2, 63.8, 80.2, 86.5] },
    { "name": "Solar", "values": [0.0, 2.0, 10.4, 12.4, 14.0, 20.1] }
  ],
  "line": { "name": "Wind and solar share", "axis": "secondary", "values": [2.7, 8.5, 14.0, 23.3, 29.0, 36.3] }
}
```

- **Sources:** As for `stacked-area`: DESNZ DUKES 2026 table 5.6 (https://assets.publishing.service.gov.uk/media/6a6a3616862aaf18d9c629eb/DUKES_5.6.xlsx) and Ember via Our World in Data (https://ourworldindata.org/grapher/electricity-prod-source-stacked.csv?country=~GBR&csvType=filtered&useColumnShortNames=true), both read 23 December 2026. Ember gives wind 85.8 and solar 19.3 TWh for 2025, within 1 TWh.
- **Notes:** Solar in 2010 was 40 GWh (0.04 TWh), shown as 0.0. This is the fourth demo on the same UK data. It is cheap and verified, but if variety matters more, Germany's year totals from the same SMARD service used in `multi-series-area` would be a good swap.

### stacked-column-line

- **Identity:** `stacked-column-line`, type `stackedcolumn2dline`, builder `combo` (`src/lib/builders/combination.ts`), data in `src/lib/real-data/combination.ts` (`CHESS_DATA`).
- **Topic:** Every world chess title match from 2008 to 2026, game by game. Each column stacks the classical games won with the white pieces and with the black pieces, and the line counts the draws. Draws outnumber decisive games in every match, and in 2018 all 12 games were drawn. White wins more often overall, 25 games to 14, but in 2026 Black won three times. The newest match ended on 10 December 2026, when Javokhir Sindarov took the title from Gukesh.
- **Why the topic changed (third pass, 23 December 2026):** Germany's renewables against fossil power stayed partly confirmed. SMARD and Energy-Charts differ by up to 12% on fossil fuels, because each classes plants in its own way. Destatis gives a third figure. Looking series by series also showed gaps of up to 10% for biomass and hydro, and 4% for solar in 2025. Two narrower lines were tried. Lignite agrees within 2.5%, but it has no crossover to show. Grid load is identical in both, because both republish the same grid operators' series. A non-energy topic with independent records was the better answer, and electricity already fills many other demos. Chess title matches are recorded game by game by several independent publishers, so every value has at least two.
- **Copy:**
  - Caption: `World chess title matches: most games end in a draw` (51 characters)
  - Subtitle: `Source: The Week in Chess and 365Chess`
  - X axis: `World title match`. Y axis: `Classical games`. Range 0 to 15 in steps of 3.

```json
{
  "categories": ["2008", "2010", "2012", "2013", "2014", "2016", "2018", "2021", "2023", "2024", "2026"],
  "series": [
    { "name": "White wins", "type": "column", "values": [2, 4, 2, 1, 4, 1, 0, 2, 5, 3, 1] },
    { "name": "Black wins", "type": "column", "values": [2, 1, 0, 2, 0, 1, 0, 2, 1, 2, 3] }
  ],
  "line": { "name": "Draws", "values": [7, 7, 10, 7, 7, 10, 12, 7, 8, 9, 9] }
}
```

| Match | Players | White wins | Black wins | Draws | Games |
| --- | --- | --- | --- | --- | --- |
| 2008, Bonn | Anand, Kramnik | 2 | 2 | 7 | 11 |
| 2010, Sofia | Anand, Topalov | 4 | 1 | 7 | 12 |
| 2012, Moscow | Anand, Gelfand | 2 | 0 | 10 | 12 |
| 2013, Chennai | Carlsen, Anand | 1 | 2 | 7 | 10 |
| 2014, Sochi | Carlsen, Anand | 4 | 0 | 7 | 11 |
| 2016, New York | Carlsen, Karjakin | 1 | 1 | 10 | 12 |
| 2018, London | Carlsen, Caruana | 0 | 0 | 12 | 12 |
| 2021, Dubai | Carlsen, Nepomniachtchi | 2 | 2 | 7 | 11 |
| 2023, Astana | Ding, Nepomniachtchi | 5 | 1 | 8 | 14 |
| 2024, Singapore | Gukesh, Ding | 3 | 2 | 9 | 14 |
| 2026, Cologny near Geneva | Sindarov, Gukesh | 1 | 3 | 9 | 13 |

- **Sources** (all read 23 December 2026). Each match has two game-by-game records that give who had White and the result of every game:
  - 2008: FIDE, chief arbiter's report to the 79th FIDE Congress, game by game with colours, final score 6.5–4.5 and "No tie-break games were played". https://www.fide.com/images/stories/NEWS_2008/79th_fide_congress/annex_25_2008.pdf. Wikipedia, World Chess Championship 2008. https://en.wikipedia.org/wiki/World_Chess_Championship_2008
  - 2010: The Week in Chess (Mark Crowther's independent chess news service), match page with every game. https://theweekinchess.com/chessnews/events/world-chess-championship-2010. Wikipedia, World Chess Championship 2010. https://en.wikipedia.org/wiki/World_Chess_Championship_2010
  - 2012: The Week in Chess. https://theweekinchess.com/chessnews/events/world-chess-championship-2012. Wikipedia, World Chess Championship 2012. https://en.wikipedia.org/wiki/World_Chess_Championship_2012
  - 2013: The Week in Chess. https://theweekinchess.com/chessnews/events/fide-world-chess-championship-anand-carlsen-2013. 365Chess game database. https://www.365chess.com/tournaments/WCh_2013_2013/40272
  - 2014: The Week in Chess. https://theweekinchess.com/chessnews/events/world-chess-championship-2014. 365Chess. https://www.365chess.com/tournaments/WCh_2014_2014/40773
  - 2016: The Week in Chess. https://theweekinchess.com/chessnews/events/world-chess-championship-2016. 365Chess. https://www.365chess.com/tournaments/WCh_2016_2016/41792
  - 2018: 365Chess. https://www.365chess.com/tournaments/World_Championship_Match_2018_2018/42992. Wikipedia, World Chess Championship 2018. https://en.wikipedia.org/wiki/World_Chess_Championship_2018
  - 2021: 365Chess. https://www.365chess.com/tournaments/World_Chess_Championship_2021_2021/44700. Wikipedia, World Chess Championship 2021. https://en.wikipedia.org/wiki/World_Chess_Championship_2021
  - 2023: The Week in Chess. https://theweekinchess.com/chessnews/events/world-chess-championship-2023. 365Chess. https://www.365chess.com/tournaments/FIDE_World_Championship_2023_2023/45623
  - 2024: The Week in Chess. https://theweekinchess.com/chessnews/events/fide-world-chess-championship-2024. 365Chess. https://www.365chess.com/tournaments/FIDE_World_Championship_2024_2024/46715
  - 2026: The Week in Chess. https://theweekinchess.com/chessnews/events/world-chess-championship-2026. 365Chess. https://www.365chess.com/tournaments/FIDE_World_Championship_2026_2026/48114. FIDE, "Javokhir Sindarov is the new World Champion": 7½–5½ after 13 games, with the 14th not played. https://www.fide.com/javokhir-sindarov-is-the-new-world-champion/
- **Notes:** Confirmed: the two records agree on every game of all 11 matches. Classical games only. The rapid tiebreaks of 2012, 2016, 2018 and 2023 are left out, as are 2023's four tiebreak games that 365Chess lists after game 14. A match stops once one player can't be caught, which is why 2008, 2013, 2014, 2021 and 2026 have fewer games than scheduled. Each total matches the published final score, for example 6.5–4.5 in 2008 and 7.5–5.5 in 2026. The players are named in the table only; the chart labels each match by year. No brand is the subject: FIDE is the governing body and appears as a source. Zero values draw as a hairline at the base of the 2018 column.

### stacked-column-line-dual-axis

- **Identity:** `stacked-column-line-dual-axis`, type `stackedcolumn2dlinedy`, builder `stackedLineDual` (`src/lib/builders/combination.ts`). Today: 3 stacked regions over 4 quarters, plus a margin line on a secondary % axis.
- **Topic:** Japan's centenarians by sex, 2020 to 2026, stacked as women and men, with women's share on the right axis. The stack grows from 80,450 to 107,677 people. Women make up nearly nine in ten. The line shows their share easing from 88.6% in 2022 to 87.6% in 2026, as more men reach 100. It extends `area-chart`, which shows the total over a longer span.
- **Why the topic changed:** the men's Olympic counts rested on Olympedia alone, and Olympic data appeared in five demos here. The Scrollable group already shows Olympians by gender with women's share.
- **Suggested copy:**
  - Caption: `Japan's centenarians: nearly nine in ten are women` (50 characters)
  - Subtitle: `Source: Japan's health ministry, Japan Times`
  - X axis: `Year (count each September)`. Primary Y axis: `People aged 100 or over`. Secondary Y axis: `Women's share (%)`
  - Secondary suffix: `%`, range 0 to 100. Primary: thousands separators.

```json
{
  "categories": ["2020", "2021", "2022", "2023", "2024", "2025", "2026"],
  "series": [
    { "name": "Women", "values": [70975, 76450, 80161, 81589, 83958, 87784, 94298] },
    { "name": "Men", "values": [9475, 10060, 10365, 10550, 11161, 11979, 13379] }
  ],
  "line": { "name": "Women's share", "axis": "secondary", "values": [88.2, 88.4, 88.6, 88.6, 88.3, 88.0, 87.6] }
}
```

- **Sources:**
  - Ministry of Health, Labour and Welfare (MHLW), press release of 15 September 2026, table 1, as under `area-chart`. https://www.mhlw.go.jp/content/12304250/001752502.pdf (read 23 December 2026). Every count and every share above.
  - The Japan Times, 15 September 2020: 80,450 centenarians, 70,975 women and 9,475 men, up 9,176; the ministry linked the jump to the many babies born in 1920. https://japantimes.co.jp/news/2020/09/15/national/centenarians-80000-japan-aging (read 23 December 2026).
  - The Japan Times, 14 September 2021: 86,510, with 76,450 women and 10,060 men. https://japantimes.co.jp/news/2021/09/14/national/japan-centenarian-record (read 23 December 2026).
  - Nippon.com, September 2022: 90,526, with 80,161 women and 10,365 men. https://nippon.com/en/japan-data/h01443 (read 23 December 2026).
  - The Japan Times, 15 September 2023: 92,139, with 81,589 women, which leaves 10,550 men. https://japantimes.co.jp/news/2023/09/15/japan/centenarians-record-number (read 23 December 2026).
  - The Japan Times, 17 September 2024: 95,119, with 83,958 women and 11,161 men. https://japantimes.co.jp/news/2024/09/17/japan/japan-record-centenarians (read 23 December 2026).
  - All India Radio (newsonair.gov.in), 12 September 2025: 99,763, with 87,784 women and 11,979 men. https://www.newsonair.gov.in/japans-centenarian-population-hits-record-99763 (read 23 December 2026).
  - Nippon.com, 21 September 2026: 107,677, with 94,298 women and 13,379 men. https://www.nippon.com/en/japan-data/h02902/ (read 23 December 2026).
- **Notes:** Confirmed. Every count is in the ministry's table and in a news report from that September. The shares are women divided by the total; the ministry's table gives the same figures. Some 2023 reports round the share to 88.5% rather than 88.6%. With the right axis at 0 to 100, the line reads as nearly flat, which is the honest picture; a tooltip can give the exact share. Shares its topic with `area-chart`.

### stacked-column-3d-line

- **Identity:** `stacked-column-3d-line`, type `stackedcolumn3dline`, builder `combo` (`src/lib/builders/combination.ts`). The 3D twin of `stacked-column-line`.
- **Topic:** The same chess title matches as `stacked-column-line`, drawn in 3D, so the two styles can be compared on identical numbers.
- **Why the topic changed:** as for `stacked-column-line`.
- **Copy:** as in `stacked-column-line`.

```json
{
  "categories": ["2008", "2010", "2012", "2013", "2014", "2016", "2018", "2021", "2023", "2024", "2026"],
  "series": [
    { "name": "White wins", "type": "column", "values": [2, 4, 2, 1, 4, 1, 0, 2, 5, 3, 1] },
    { "name": "Black wins", "type": "column", "values": [2, 1, 0, 2, 0, 1, 0, 2, 1, 2, 3] }
  ],
  "line": { "name": "Draws", "values": [7, 7, 10, 7, 7, 10, 12, 7, 8, 9, 9] }
}
```

- **Sources:** As for `stacked-column-line` (two game-by-game records per match, read 23 December 2026).
- **Notes:** Confirmed, as for `stacked-column-line`. In 3D the line is drawn in perspective, so it reads a little lower than its value against the axis; the tooltip and the data summary give the exact count. On a phone the legend takes two rows, and the last item sits close to the trial notice, as it does in `stacked-column-line-dual-axis`.

### stacked-column-3d-line-dual-axis

- **Identity:** `stacked-column-3d-line-dual-axis`, type `stackedcolumn3dlinedy`, builder `stackedLineDual` (`src/lib/builders/combination.ts`). The 3D twin of `stacked-column-line-dual-axis`.
- **Topic:** The same Japanese centenarians by sex, 2020 to 2026, with women's share on the right axis, drawn in 3D. Sharing the data with the 2D version makes the style comparison direct.
- **Why the topic changed:** as for `stacked-column-line-dual-axis`.
- **Suggested copy:**
  - Caption: `Japan's centenarians: nearly nine in ten are women` (50 characters)
  - Subtitle: `Source: Japan's health ministry, Japan Times`
  - Axes and suffixes as in `stacked-column-line-dual-axis`.

```json
{
  "categories": ["2020", "2021", "2022", "2023", "2024", "2025", "2026"],
  "series": [
    { "name": "Women", "values": [70975, 76450, 80161, 81589, 83958, 87784, 94298] },
    { "name": "Men", "values": [9475, 10060, 10365, 10550, 11161, 11979, 13379] }
  ],
  "line": { "name": "Women's share", "axis": "secondary", "values": [88.2, 88.4, 88.6, 88.6, 88.3, 88.0, 87.6] }
}
```

- **Sources:** As for `stacked-column-line-dual-axis` (the ministry's table and the yearly reports, read 23 December 2026).
- **Notes:** Confirmed, for the same reason. In 3D the thin men's layer sits on top of the stack; keep its value label in the tooltip rather than on the column.

### stacked-area-line-dual-axis

- **Identity:** `stacked-area-line-dual-axis`, type `stackedarea2dlinedy`, builder `stackedLineDual` (`src/lib/builders/combination.ts`). Today: 3 stacked areas over 4 quarters, plus a margin line on a secondary % axis.
- **Topic:** UK electricity in three layers by type of source, every third year from 2010 to 2025, with the renewable share on the right axis. The share line climbs from 7% to 52% while the fossil layer thins. It reuses the verified data behind `stacked-area`, grouped more simply so a dual axis stays readable.
- **Suggested copy:**
  - Caption: `UK power: renewables pass half` (30 characters)
  - Subtitle: `Source: DESNZ (DUKES 2026), Ember via Our World in Data`
  - X axis: `Year`. Primary Y axis: `Generation (TWh)`. Secondary Y axis: `Renewable share (%)`
  - Primary suffix: ` TWh`. Secondary suffix: `%`, range 0 to 60.

```json
{
  "categories": ["2010", "2013", "2016", "2019", "2022", "2025"],
  "series": [
    { "name": "Fossil and other", "values": [293.8, 234.5, 184.5, 151.3, 142.1, 104.7] },
    { "name": "Nuclear", "values": [62.1, 70.6, 71.7, 56.2, 47.4, 35.9] },
    { "name": "Renewables", "values": [26.2, 53.2, 83.0, 119.8, 135.2, 153.0] }
  ],
  "line": { "name": "Renewable share", "axis": "secondary", "values": [6.9, 14.9, 24.5, 36.6, 41.6, 52.1] }
}
```

- **Sources:** As for `stacked-area`: DESNZ DUKES 2026 table 5.6 (https://assets.publishing.service.gov.uk/media/6a6a3616862aaf18d9c629eb/DUKES_5.6.xlsx) and Ember via Our World in Data (https://ourworldindata.org/grapher/electricity-prod-source-stacked.csv?country=~GBR&csvType=filtered&useColumnShortNames=true), both read 23 December 2026. DESNZ states the 2025 renewable share as 52.1% (DUKES 2026 Chapter 5).
- **Notes:** "Fossil and other" is fossil fuels plus other thermal fuels and pumped storage. "Renewables" follows the DESNZ definition: wind and solar plus bioenergy and natural-flow hydro. Carbon Brief puts the 2025 renewable share at 47% because it measures a different total that includes imports (https://www.carbonbrief.org/analysis-uk-renewables-enjoy-record-year-in-2025-but-gas-power-still-rises/). Say "share of UK generation" in the tooltip to avoid confusion. This is the third demo on the same UK data, so it could switch to another country later for variety.

### stacked-grouped-column-line

- **Identity:** `stacked-grouped-column-line`, type `msstackedcolumn2dlinedy`, builder `stackedGroupedLine` (`src/lib/builders/combination.ts`). Today: 3 regions, each split into two stacks (new and expansion), over 4 quarters, plus a margin line on a secondary % axis.
- **Topic:** Nobel Prize laureates in the three science prizes by decade, from the 1990s to the 2020s. Each field is split into women and men, and the right axis shows women's share of all science laureates. The share is still small but has more than doubled in the 2020s, which are already the best period so far. Three groups with two parts each plus a rate is exactly this chart's shape.
- **Suggested copy:**
  - Caption: `Women among Nobel science laureates` (35 characters)
  - Subtitle: `Source: Nobel Prize Outreach, Wikipedia`
  - X axis: `Decade`. Primary Y axis: `Laureates`. Secondary Y axis: `Women's share (%)`
  - Secondary suffix: `%`, range 0 to 20.

```json
{
  "categories": ["1990s", "2000s", "2010s", "2020–2026"],
  "groups": [
    { "name": "Physics", "stacks": [
      { "name": "Physics, women", "values": [0, 0, 1, 2] },
      { "name": "Physics, men", "values": [22, 28, 25, 16] } ] },
    { "name": "Chemistry", "stacks": [
      { "name": "Chemistry, women", "values": [0, 1, 1, 3] },
      { "name": "Chemistry, men", "values": [18, 24, 26, 15] } ] },
    { "name": "Physiology or Medicine", "stacks": [
      { "name": "Medicine, women", "values": [1, 4, 2, 2] },
      { "name": "Medicine, men", "values": [19, 22, 22, 14] } ] }
  ],
  "line": { "name": "Women's share of science laureates", "axis": "secondary", "values": [1.7, 6.3, 5.2, 13.5] }
}
```

- **Sources:**
  - Nobel Prize Outreach, nobelprize.org API, prizes by field and year with their laureates. https://api.nobelprize.org/2.1/nobelPrizes?limit=200&nobelPrizeYear=1990&yearTo=2026&nobelPrizeCategory=phy (and `che`, `med`), queried 23 December 2026. Laureates per decade: physics 22, 28, 26 and 18; chemistry 18, 25, 27 and 18; medicine 20, 26, 24 and 16. The 2026 prizes went to Francis Halzen in physics, Henri B. Kagan and Kenso Soai in chemistry, and three laureates in medicine (Karl Deisseroth, Peter Hegemann and Georg Nagel).
  - Wikipedia, "List of Nobel laureates in Physics", "List of Nobel laureates in Chemistry" and "List of Nobel laureates in Physiology or Medicine", counted year by year. https://en.wikipedia.org/wiki/List_of_Nobel_laureates_in_Physics, https://en.wikipedia.org/wiki/List_of_Nobel_laureates_in_Chemistry and https://en.wikipedia.org/wiki/List_of_Nobel_laureates_in_Physiology_or_Medicine (read 23 December 2026). The same totals in every field and decade, and the same 2026 laureates.
  - Wikipedia, "List of female Nobel laureates". https://en.wikipedia.org/wiki/List_of_female_Nobel_laureates (read 23 December 2026). Confirms every woman counted: Nüsslein-Volhard (1995); Buck (2004), Barré-Sinoussi (2008), Yonath, Blackburn and Greider (2009); Moser (2014), Tu (2015), Strickland and Arnold (2018); Ghez, Charpentier and Doudna (2020), Bertozzi (2022), L'Huillier and Karikó (2023), Brunkow (2025). It lists no woman in the 2026 science prizes.
- **Notes:** Confirmed. The total per field and decade is in both publications, and so is every woman; men are the total minus the women. **Correction from the first pass:** the 2020–2026 men's counts were 17 in each field and the share was 12.1%. Counting the laureates gives 16 in physics, 15 in chemistry and 14 in medicine, so women are 7 of 52 science laureates, 13.5%. "2020–2026" covers seven years, not ten, so label it clearly; it already has the most women of any period. A laureate who won twice in one field is counted twice, as the Nobel Foundation counts prizes.

### stacked-grouped-column-spline

- **Identity:** `stacked-grouped-column-spline`, type `msstackedcolumn2dsplinedy`, builder `stackedGroupedLine` (`src/lib/builders/combination.ts`). Same shape as `stacked-grouped-column-line`, with a spline instead of a straight line.
- **Topic:** The same Nobel science laureates by decade, field and sex as `stacked-grouped-column-line`. The two demos differ only in the line style, so sharing the data makes the comparison clear.
- **Suggested copy:**
  - Caption: `Women among Nobel science laureates` (35 characters)
  - Subtitle: `Source: Nobel Prize Outreach, Wikipedia`
  - Axes and suffixes as in `stacked-grouped-column-line`.

```json
{
  "categories": ["1990s", "2000s", "2010s", "2020–2026"],
  "groups": [
    { "name": "Physics", "stacks": [
      { "name": "Physics, women", "values": [0, 0, 1, 2] },
      { "name": "Physics, men", "values": [22, 28, 25, 16] } ] },
    { "name": "Chemistry", "stacks": [
      { "name": "Chemistry, women", "values": [0, 1, 1, 3] },
      { "name": "Chemistry, men", "values": [18, 24, 26, 15] } ] },
    { "name": "Physiology or Medicine", "stacks": [
      { "name": "Medicine, women", "values": [1, 4, 2, 2] },
      { "name": "Medicine, men", "values": [19, 22, 22, 14] } ] }
  ],
  "line": { "name": "Women's share of science laureates", "axis": "secondary", "values": [1.7, 6.3, 5.2, 13.5] }
}
```

- **Sources:** As for `stacked-grouped-column-line`: the nobelprize.org API (queried 23 December 2026) and Wikipedia's three per-field lists and its list of female laureates (read 23 December 2026).
- **Notes:** Confirmed, for the same reason, and corrected in the same way. With only four points the spline overshoots a little between the 2000s and the 2010s; that is the spline's nature and worth a tooltip, not a data issue.

### dual-axis-spline

- **Identity:** `dual-axis-spline`, type `mssplinedy`, builder `splineDual` (`src/lib/builders/combination.ts`). Today: revenue and conversion over 6 months as two smooth curves on two axes.
- **Topic:** Earth's distance from the Sun against the length of the day in Edinburgh, on the first day of each month in 2026. The longest days come when Earth is farthest from the Sun, which shows that seasons come from the tilt of Earth's axis, not from distance. Two smooth curves in different units make the point at a glance.
- **Suggested copy:**
  - Caption: `Longest days when the Sun is farthest` (37 characters)
  - Subtitle: `Source: NASA JPL Horizons, timeanddate.com, US Naval Observatory`
  - X axis: `Month (1st day, 2026)`. Primary Y axis: `Distance from the Sun (million km)`. Secondary Y axis: `Daylight in Edinburgh (hours)`
  - Primary suffix: `M km`, with `setAdaptiveYMin`. Secondary suffix: ` h`, range 0 to 24.

```json
{
  "categories": ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  "series": [
    { "name": "Distance from the Sun", "axis": "primary", "values": [147.1, 147.4, 148.2, 149.5, 150.7, 151.7, 152.1, 151.8, 151.0, 149.8, 148.5, 147.5] },
    { "name": "Daylight in Edinburgh", "axis": "secondary", "values": [7.1, 8.7, 10.7, 13.1, 15.4, 17.2, 17.5, 16.1, 13.8, 11.5, 9.2, 7.4] }
  ]
}
```

- **Sources:**
  - Distance: NASA JPL Horizons and timeanddate.com, exactly as listed under `spline` (read 23 December 2026).
  - Daylight: US Naval Observatory API, Edinburgh (55.9533° N, 3.1883° W), 1st of each month 2026, sunset minus sunrise, for example https://aa.usno.navy.mil/api/rstt/oneday?date=2026-07-01&coords=55.9533,-3.1883&tz=0 (read 23 December 2026). Hours: 7.08, 8.65, 10.72, 13.12, 15.38, 17.20, 17.48, 16.05, 13.83, 11.53, 9.22 and 7.42.
  - Daylight check: Sunrise-Sunset.org API, same place and dates, `day_length` field, for example https://api.sunrise-sunset.org/json?lat=55.9533&lng=-3.1883&date=2026-07-01&formatted=0 (read 23 December 2026). Within 0.02 hours of the USNO on every date.
- **Notes:** Rounded to 0.1. The distance curve peaks on 6 July (aphelion) and the daylight curve on 21 June, so the two peaks almost coincide, which is the surprising part. In the southern hemisphere the curves would run opposite each other; a tooltip could say so. This demo shares its distance data with `spline` and its city with `multi-series-spline`; that is deliberate, since it connects the two.

### multi-axis-line

- **Identity:** `multi-axis-line`, type `multiaxisline`, builder `multiAxis` (`src/lib/builders/combination.ts`). Today: 3 series (revenue, orders, conversion) over 6 months, each on its own axis.
- **Topic:** The eight planets in three measures, each on its own axis. Distance from the Sun and the length of the year climb steeply together, as Kepler's third law predicts. Mean density tells another story: the rocky inner planets are dense, and the giants are light. Saturn is less dense than water, so it would float. Three units and very different scales need three axes.
- **Why the measures changed:** orbital speed is published only by NASA, so the first pass had two NASA-derived sources. Density is published by both NASA and France's IMCCE, which also gives the distance and the year length.
- **Suggested copy:**
  - Caption: `Eight planets on three scales` (29 characters)
  - Subtitle: `Source: IMCCE (Paris Observatory), NASA`
  - X axis: `Planet, in order from the Sun`
  - Axes: `Distance from the Sun (million km)`, `Length of year (Earth years)`, `Mean density (g/cm³)`. Suffixes ` M km`, ` yr`, ` g/cm³`.

```json
{
  "categories": ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"],
  "axes": [
    { "title": "Distance from the Sun (million km)", "series": [{ "name": "Distance", "values": [57.9, 108.2, 149.6, 227.9, 778.3, 1429.4, 2875.0, 4504.5] }] },
    { "title": "Length of year (Earth years)", "series": [{ "name": "Year length", "values": [0.24, 0.62, 1.00, 1.88, 11.86, 29.46, 84.02, 164.77] }] },
    { "title": "Mean density (g/cm³)", "series": [{ "name": "Density", "values": [5.43, 5.24, 5.51, 3.93, 1.33, 0.69, 1.27, 1.64] }] }
  ]
}
```

- **Sources:**
  - IMCCE (Institut de mécanique céleste et de calcul des éphémérides, Paris Observatory and CNRS), "Caractéristiques générales des planètes". https://promenade.imcce.fr/fr/pages1/19.html (read 23 December 2026). Semi-major axis from 57.909083 to 4,504.450 million km. Sidereal period from 87.9693 days to 164 years and 281.3 days, with a year of 365.25 days. Density relative to water from 5.43 to 1.64, with Earth at 5.515 and Saturn at 0.69.
  - NASA Goddard (NSSDC), Planetary Fact Sheet, metric. https://nssdc.gsfc.nasa.gov/planetary/factsheet/ (read 23 December 2026). Distance from the Sun 57.9 to 4,515.0 million km. Orbital period 88.0 to 59,800 days. Density 5,429 to 1,638 kg/m³, with Earth at 5,514 and Saturn at 687.
  - Wikipedia, "List of gravitationally rounded objects of the Solar System", planets table, citing JPL. https://en.wikipedia.org/wiki/List_of_gravitationally_rounded_objects_of_the_Solar_System (read 23 December 2026). Sidereal periods 0.2408, 0.6152, 1.0000, 1.8808, 11.863, 29.447, 84.017 and 164.79 years.
- **Notes:** Confirmed by a European and an American source. Distances and years above are IMCCE's, rounded. NASA's values agree within 0.3% for distance and within 0.7% for the year; the outer planets differ most, because the two bodies average the orbits over different spans. Wikipedia's JPL periods agree with IMCCE's within 0.05%. Densities agree to two decimals, except Earth, which is 5.514 at NASA and 5.515 at IMCCE. `multiaxisline` axes are linear, so the outer planets dominate the distance line; that is honest and shows why `log-axis-line` exists.

