# More bars, 29 December 2026

The owner asked for at least five bars in every bar and column chart. These demos had three or four. The numbers here win over the older tables in the other files of this folder. Every added value was read on 29 December 2026, in both places named.

| Demo | What changed | Where the added values come from |
| --- | --- | --- |
| `patterned-columns` | New topic: the length and width of the court in six sports. The universe has only three components | Sport England's *Comparative Sizes of Sports Pitches & Courts (Indoor)* and its 2011 checklist, which has tennis. Post Digital Architecture's *50 sports court dimensions* gives all six |
| `multi-series-column` | Shot put: 23.56 m and 22.63 m. The topic is now five field events | World Athletics' list of records, and Guinness World Records' two pages on the shot put |
| `stacked-column`, `100-stacked-column` | Six years, three apart: 2010, 2013, 2016, 2019, 2022 and 2025 | DUKES table 5.6, generation by all generating companies. Ember's yearly file agrees within 0.8 TWh. "Oil and other" is oil, other fuels and storage |
| `stacked-bar` | T100: 2 km, 80 km and 18 km | T100 Triathlon, and Endurance Sportswire |
| `stacked-grouped-column` | Ukraine: 24, 47 and 27 in Tokyo, 22, 28 and 32 in Paris | The IPC's two medal tables, and Rubryka for Paris |
| `multi-series-stacked-bar` | The ATP Finals: Djokovic 1, 4 and 2 by decade, Federer 4 and 2, Nadal none | Nitto ATP Finals' title leaders, and Tennis Majors |
| `overlapped-column` | Croatia: a target of 20% and a result of 31.0% | Directive 2009/28/EC, Annex I, Eurostat's `nrg_ind_ren` (31.023%), and OIEH, the Croatian association (31.03%) |
| `stacked-column-3d` | Rabbit: 6 incisors, no canines, 10 premolars and 12 molars | MSPCA-Angell and dvm360, which both give 2(I 2/1, C 0/0, P 3/2, M 3/3) = 28 |
| `radial-bar` | Cairo: 14 h 5 min, or 58.7% | The US Naval Observatory (05:54 to 19:59) and timeanddate.com (14:04:54) |
| `error-bar` | Lensed quasars: 73.3 +1.7 −1.8 | Wong et al. (2020), and NASA's release on the same measurement (73, with 2.4% uncertainty) |
| `stacked-waterfall` | The same numbers in six steps instead of four | As before |
| `marimekko` | Spain: 44 cultural, 4 natural and 2 mixed sites | UNESCO's page on Spain, and Spain's foreign ministry |
| `drill-down-column` | The 19th century: 87 partial, 92 annular or hybrid, 63 total | NASA's catalog, and the US Naval Observatory's list of each year from 1801 to 1900, counted by type |
| `stacked-grouped-column-line` and `-spline` | The 1980s: 22 laureates in physics, 21 in chemistry and 23 in medicine, three of them women | The Nobel Prize API, and Wikipedia's list of female laureates |
| `combination-chart`, `combination-3d` | New topic: cubs and all lynx in the Iberian census, 2020 to 2025. The kākāpō had figures for three seasons only | Spain's ministry (MITECO) for each census. LIFE Lynxconnect repeats 2021, 2023, 2024 and 2025, La Vanguardia 2020 and El Libre 2022. Adults and cubs add up to the total in every year |

`tests/unit/chart-fullness.test.ts` fails when a bar or column chart has fewer than five bars.
