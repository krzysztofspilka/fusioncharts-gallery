# Real-world data: Real-time, Time & Finance, Project

Research for the 36 demos in the `realtime`, `time-finance` and `project` groups. Each demo gets a real, positive topic, with the numbers checked in at least two independent sources where that was possible. Every page was read on 2026-12-23.

How to read this file:

- Demos follow catalog order. Each section uses the same layout, from identity to notes.
- Data blocks match the shape each builder uses today. Where a builder needs a new field, the notes say so.
- Live demos cannot replay the future. They start from real reference values, and the live movement is simulated. Their notes say exactly which part is simulated.
- Long series (tens of thousands of rows) come with a download recipe, the first rows and checks, instead of the full table.
- Dates are ISO (`YYYY-MM-DD`). Times are UTC unless a note says otherwise.

## Summary

| Slug | Topic | Confirmed |
| --- | --- | --- |
| `realtime-line` | Solar wind speed reaching Earth | Yes for the reference values; the live movement is simulated |
| `realtime-line-dual-axis` | Apollo 11's climb to orbit: altitude and speed | Yes: Boeing's 1969 contractor report matches NASA's keyframes |
| `realtime-area` | Water over Niagara Falls under the 1950 treaty | Yes; the live wobble is simulated |
| `realtime-column` | Babies born worldwide every 5 seconds | Yes; each interval's count is simulated |
| `realtime-stacked-area` | Niagara River: over the falls or to the power stations | Yes: the treaty text and the Canadian Encyclopedia confirm the reference values; the live movement is simulated |
| `realtime-stacked-column` | Births every 5 seconds by region | Yes: the US Census Bureau's own estimate matches the UN's within 0.5%; counts are simulated |
| `realtime-angular-gauge` | Usain Bolt's 9.58 world record, replayed | Yes: the final IAAF report and a journal paper confirm every split |
| `realtime-linear-gauge` | Old Faithful: minutes since the last eruption | Yes |
| `realtime-thermometer` | Air temperature through a day at Gale crater, Mars | Yes |
| `realtime-bulb` | Northern lights alert from the Kp index | Yes |
| `realtime-cylinder` | The world's highest tides at Burntcoat Head | Yes |
| `bar-chart-race` | Solar power generation by country, 2014 to 2024 | Yes: switched from capacity to generation, which a second compiler confirms |
| `animated-bubble-chart` | Four comets and Pluto on their orbits, 1980 to 2030 | Yes: the topic was swapped, because only JPL computes the spacecraft's positions |
| `time-series` | Daylight in Tromsø through 2026 | Yes |
| `zoom-line` | Two observatories count the same sunspots | Yes |
| `zoom-line-dual-axis` | The euro and the yen against the dollar, 2004 to 2026 | Yes: the topic was swapped, because each solar measure has one producer |
| `waterfall` | What replaced coal in Britain's electricity, 2012 to 2025 | Yes |
| `area-range` | Sunrise to sunset in Ushuaia, 2026 | Yes |
| `multi-panel-time-series` | The Moon at its major lunar standstill, 2024 to 2025 | Yes: the topic was swapped, because each solar series has one producer |
| `time-series-with-events` | Voyager 1 reaches one light-day from Earth | Yes |
| `column-range` | The Moon's nearest and farthest points in 2026 | Yes |
| `large-time-series` | Earth's day length since 1962 | Yes |
| `half-a-million-points` | A year of solar X-rays, minute by minute | Yes: a 0.4 MB compact file with a tested recipe; the flare peak is in four sources |
| `stacked-waterfall` | US federal revenue and spending, fiscal 2026 | Yes: every published line matches in the Treasury's statement and CBO's review |
| `gantt` | Building the Eiffel Tower, 1887 to 1889 | Yes |
| `gantt-with-dependencies` | Apollo 11, to the Moon and back | Yes |
| `draggable-gantt` | Ingenuity's first flight on Mars, rescheduled | Yes |
| `gantt-with-progress` | Aligning Webb's mirrors, as of 24 March 2022 | Yes: the telescope's visit records at STScI confirm the four finish days the paper gave alone |
| `gantt-with-non-working-days` | Tour de France 2025, with its rest days | Yes |
| `gantt-with-baseline` | Webb unfolding in space: plan versus actual | Yes |
| `gantt-with-task-table` | Hubble's last servicing mission, May 2009 | Yes |
| `gantt-with-critical-path` | Building the Golden Gate Bridge, 1933 to 1937 | Yes, but the slack task's end is month-level |
| `gantt-with-work-breakdown` | Artemis I as a numbered plan | Yes |
| `gantt-with-summary-tasks` | Artemis I in four phases | Yes |
| `scrollable-gantt` | Paris 2024: when each sport was on | Yes |
| `network-waterfall` | The first website, loading today | Different approach kept: a real recorded page load, labelled with its date |

Totals: 35 demos are fully confirmed and none is partly confirmed. One keeps a different approach: a recorded page load.

On 23 December 2026 the partly confirmed demos were checked again. Seven gained a second source, and three got a new topic; each section says what changed. A third pass the same day firmed up `gantt-with-progress` from the telescope's own visit records.

## Real-time

These builders stream through `feed` specs. Each series walks at random from a start value, inside fixed limits. The proposals keep that mechanism and set its limits from real values. Two demos replay a real recorded series instead (`realtime-line-dual-axis` and `realtime-angular-gauge`), which needs a small new feed kind that steps through a list. The notes say where.

### realtime-line

- **Identity:** `realtime-line`, Real-time Line, type `realtimeline`, builder `realtimeSingle` in `src/lib/builders/gauges.ts`.
- **Topic:** The speed of the solar wind as it reaches Earth. It is a genuinely live measurement that NOAA publishes every minute, so a streaming line suits it.
- **Suggested copy:**
  - Caption: "Solar wind reaching Earth, live" (31 characters)
  - Subtitle: `Source: NOAA SWPC, NASA. Live values simulated`
  - Y-axis: "Speed (km/s)"; number suffix " km/s"
- **Data:**

```json
{
  "series": [
    {
      "name": "Solar wind speed",
      "feed": { "start": 400, "min": 300, "max": 800, "step": 30 }
    }
  ],
  "yAxisName": "Speed (km/s)",
  "numberSuffix": " km/s",
  "note": "Start the 30-point window at 400 and let the feed walk. Every value shown is simulated inside the real range."
}
```

- **Sources:**
  - https://www.spaceweather.gov/phenomena/solar-wind (NOAA SWPC): the common slow wind runs at about 400 km/s; coronal holes send fast wind at 500 to 800 km/s. Read 2026-12-23.
  - https://solarscience.msfc.nasa.gov/SolarWind.shtml (NASA Marshall): about 400 km/s on average. Over coronal holes the wind reaches 800 km/s, and over streamers it slows to 300 km/s. Read 2026-12-23.
  - https://services.swpc.noaa.gov/json/rtsw/rtsw_wind_1m.json (NOAA real-time solar wind, 1-minute values): the live feed exists. Read 2026-12-23.
- **Notes:** The limits (300 and 800) and the start (400) are confirmed by both sources. The walk itself is simulated, so keep "Live values simulated" in the subtitle. A production version could poll NOAA's 1-minute feed instead. On 2026-12-23 it read a calm 306 to 311 km/s for half an hour, which would look flat. That is why a simulated walk inside the real range shows the chart type better.

### realtime-line-dual-axis

- **Identity:** `realtime-line-dual-axis`, Real-time Line, Dual Axis, type `realtimelinedy`, builder `realtimeDual`.
- **Topic:** Apollo 11's climb to orbit on 16 July 1969: altitude on one axis and speed on the other. The two measures have different units and grow at different rates, which is exactly what a dual axis is for.
- **Suggested copy:**
  - Caption: "Apollo 11's climb to orbit, replayed" (36 characters)
  - Subtitle: `Source: NASA, Boeing`
  - Primary y-axis: "Altitude (km)"; secondary y-axis: "Speed (km/s)", suffix " km/s"
- **Data:** real keyframes from liftoff to Earth orbit, in seconds after liftoff. Speed is Earth-fixed velocity.

```json
{
  "replay": [
    { "event": "Liftoff", "t": 0, "altitudeKm": 0.1, "speedKmS": 0.0 },
    { "event": "Mach 1", "t": 66, "altitudeKm": 7.8, "speedKmS": 0.32 },
    { "event": "Max Q", "t": 83, "altitudeKm": 13.6, "speedKmS": 0.5 },
    { "event": "S-IC centre engine cutoff", "t": 135, "altitudeKm": 44.0, "speedKmS": 1.62 },
    { "event": "S-IC outboard engine cutoff", "t": 161.6, "altitudeKm": 66.1, "speedKmS": 2.39 },
    { "event": "S-II centre engine cutoff", "t": 460.6, "altitudeKm": 180.2, "speedKmS": 5.3 },
    { "event": "S-II outboard engine cutoff", "t": 548.2, "altitudeKm": 187.3, "speedKmS": 6.51 },
    { "event": "S-IVB first burn cutoff", "t": 699.3, "altitudeKm": 191.1, "speedKmS": 7.39 },
    { "event": "Earth orbit insertion", "t": 709.3, "altitudeKm": 191.1, "speedKmS": 7.39 }
  ],
  "series": [
    { "name": "Altitude (km)" },
    { "name": "Speed (km/s)", "parentYAxis": "S" }
  ]
}
```

- **Sources:**
  - https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11d_Ascent_Phase.htm (NASA SP-4029, *Apollo by the Numbers*): every row above, in nautical miles and ft/s. Read 2026-12-23.
  - https://ibiblio.org/apollo/Documents/lvfea-AS506-Apollo11.pdf (Marshall Space Flight Center, *Saturn V Launch Vehicle Flight Evaluation Report AS-506*): matches the keyframes within rounding. For example, it puts Mach 1 at 66.3 s and 7.8 km, and orbit insertion at 7,389.5 m/s. Read 2026-12-23.
  - https://archive.org/details/apollo-saturn-v-postflight-trajectory-as-506 (The Boeing Company, Huntsville, R. D. McCurdy, *Apollo/Saturn V Postflight Trajectory AS-506*, D5-15560-6, 6 October 1969; Tables 3-I to 3-III). The contractor's own trajectory reconstruction, outside NASA. Every keyframe matches to the rounding above: for example Max Q at 83.0 s, 13,567 m and 504.0 m/s, and orbit insertion at 709.33 s, 191,082 m and 7,389.5 m/s. Read 2026-12-23.
  - https://elib.dlr.de/140508/1/apollo11_reloaded.pdf (Marco Sagliano, German Aerospace Center, "Apollo 11 Reloaded: Optimization-based Trajectory Reconstruction", AIAA SciTech 2021, doi 10.2514/6.2021-1344). An independent re-simulation. It agrees on the centre cutoffs, the S-II shutdowns and orbit at about 710 s and 190 km. It puts the first-stage outboard cutoff about 2 km higher (68 km at 162 s). Read 2026-12-23.
  - https://apollojournals.org/afj/ap11fj/01launch.html (Apollo 11 Flight Journal, W. David Woods, Kenneth MacTaggart and Frank O'Brien). The live commentary confirms Max Q at 1 min 23 s and an altitude of 102.8 nautical miles (190.4 km) just before third-stage cutoff. Read 2026-12-23.
- **Notes:** Converted with 1 nautical mile = 1.852 km and 1 ft/s = 0.0003048 km/s, then rounded. Confirmed on 23 December 2026: Boeing's 1969 report, written outside NASA, matches every keyframe, and the DLR reconstruction agrees closely. Every published figure traces back to that one 1969 trajectory reconstruction, since nobody measured the ascent twice. The times are "range time" from 13:32:00 UTC; liftoff was at 0.63 s on that clock, which is within the rounding. The liftoff altitude of 0.1 km is the pad's height above sea level rounded up; Boeing gives about 59 m. To stream it, step through the keyframes in fast-forward (one keyframe every few ticks) and fill the gaps by straight-line interpolation. Label the in-between points "interpolated". The builder's random-walk feed cannot do this, so it needs a replay feed kind.

### realtime-area

- **Identity:** `realtime-area`, Real-time Area, type `realtimearea`, builder `realtimeSingle`.
- **Topic:** The water going over Niagara Falls. A 1950 treaty between Canada and the United States sets a minimum flow by day and a lower one at night, so the falls are "turned down" every evening.
- **Suggested copy:**
  - Caption: "Water over Niagara Falls, live" (30 characters)
  - Subtitle: `Source: International Joint Commission, Niagara Falls Tourism. Live values simulated`
  - Y-axis: "Flow (m³/s)"; number suffix " m³/s"
- **Data:**

```json
{
  "series": [
    {
      "name": "Flow over the falls",
      "feed": { "start": 2900, "min": 2832, "max": 3100, "step": 40 }
    }
  ],
  "rules": {
    "daytimeMinimum": 2832,
    "nightMinimum": 1416,
    "daytimeHours": "08:00 to 22:00 EST, 1 April to 15 September; 08:00 to 20:00 EST, 16 September to 31 October"
  }
}
```

- **Sources:**
  - https://ijc.org/nbc/watershed/faq/2 (International Joint Commission, International Niagara Board of Control): not less than 2,832 m³/s (100,000 ft³/s) by day in the tourist season, and not less than 1,416 m³/s (50,000 ft³/s) at other times, with the exact hours and dates. Read 2026-12-23.
  - https://www.niagarafallstourism.com/niagara-region/city-of-niagara-falls/the-falls/ (Niagara Falls Tourism): the same two minimums and hours, and that water is diverted for power after 10 p.m. Read 2026-12-23.
- **Notes:** The two minimums are real; the wobble above 2,832 is simulated. A more striking version replays a summer day in time-lapse: hold the flow near 2,832 from 08:00, then drop to near 1,416 at 22:00. That step is real and needs no invention. Keep "Live values simulated" in the subtitle either way.

### realtime-column

- **Identity:** `realtime-column`, Real-time Column, type `realtimecolumn`, builder `realtimeSingle`.
- **Topic:** Babies born worldwide in each 5-second interval. Each column is a count for its own interval, which is what a real-time column chart is for.
- **Suggested copy:**
  - Caption: "Babies born worldwide every 5 seconds" (37 characters)
  - Subtitle: `Source: UN World Population Prospects 2024, US Census Bureau. Counts simulated`
  - Y-axis: "Births per 5 seconds"
- **Data:**

```json
{
  "series": [
    {
      "name": "Births per 5 seconds",
      "feed": { "start": 21, "min": 15, "max": 27, "step": 4 }
    }
  ],
  "reference": { "birthsPerYear2023": 132110264, "birthsPerSecond": 4.19, "birthsPer5Seconds": 20.95 }
}
```

- **Sources:**
  - https://ourworldindata.org/grapher/annual-number-of-births-by-world-region (UN World Population Prospects 2024, as published by Our World in Data; CSV downloaded): 132,110,264 births worldwide in 2023. Read 2026-12-23.
  - https://www.census.gov/newsroom/press-releases/2024/population-new-years-day.html (US Census Bureau, an independent estimate): "4.2 births and 2.0 deaths are expected worldwide every second" in January 2025. Read 2026-12-23.
- **Notes:** 132.1 million births a year is 4.19 a second, or about 21 every 5 seconds. The Census figure (4.2 a second) agrees. Real counts per 5 seconds vary randomly around 21 (roughly 15 to 27 most of the time), so the simulated walk is honest about the spread. The rate is real; each column's count is simulated. Do not show deaths.

### realtime-stacked-area

- **Identity:** `realtime-stacked-area`, Real-time Stacked Area, type `realtimestackedarea`, builder `realtimeStacked`.
- **Topic:** Where the Niagara River's water goes: over the falls, or through tunnels to the hydro stations. The top edge is the whole river, and the bands show the split. It pairs with `realtime-area`, which shows the falls alone.
- **Suggested copy:**
  - Caption: "Where the Niagara River goes" (28 characters)
  - Subtitle: `Source: International Joint Commission, Canadian Encyclopedia. Live values simulated`
  - Y-axis: "Flow (m³/s)"; number suffix " m³/s"
- **Data:**

```json
{
  "series": [
    { "name": "Over the falls", "feed": { "start": 2900, "min": 2832, "max": 3050, "step": 30 } },
    { "name": "To the power stations", "feed": { "start": 3100, "min": 2900, "max": 3300, "step": 40 } }
  ],
  "reference": {
    "riverAverageJuly1900to2019": 6013,
    "riverAverageJuly1991to2020": 6218,
    "riverAverageQueenston": 5885,
    "daytimeFallsMinimum": 2832
  }
}
```

- **Sources:**
  - https://ijc.org/nbc/watershed/faq/2 (International Joint Commission): the falls minimums, and that water above them is split equally between the two countries for power. Read 2026-12-23.
  - https://www.ijc.org/sites/default/files/2020-12/135.pdf (International Niagara Board of Control, 135th report, Table 3): long-term average flow at Queenston, 5,676 to 6,131 m³/s by month (July: 6,013 m³/s, 1900 to 2019). Read 2026-12-23.
  - https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=04216000&statReportType=monthly&parameterCd=00060 (USGS, Niagara River at Buffalo, monthly means): July average 6,218 m³/s over 1991 to 2020. Read 2026-12-23.
  - https://www.treaty-accord.gc.ca/text-texte.aspx?id=100418 (Government of Canada treaty database, the 1950 Niagara River treaty, Article IV): at least 100,000 cubic feet per second (2,832 m³/s) over the falls from 8 a.m. to 10 p.m. between 1 April and 15 September, and from 8 a.m. to 8 p.m. between 16 September and 31 October, and at least 50,000 (1,416 m³/s) at other times. Read 2026-12-23.
  - https://www.thecanadianencyclopedia.ca/en/article/niagara-river (The Canadian Encyclopedia, James H. Marsh and Keith Tinkler, last edited 20 November 2020): average flow at Queenston of 5,885 m³/s. Read 2026-12-23.
- **Notes:** The river carries about 6,000 m³/s. The falls take at least 2,832 m³/s by day, so roughly 3,100 m³/s go to the power stations. USGS marks its Buffalo record "From USACOE", and the US Army Corps also sits on the Niagara board, so those two flow figures share a gauging network. Confirmed on 23 December 2026 with two further publishers: the treaty text sets the falls minimums the IJC states, and the Canadian Encyclopedia's average of 5,885 m³/s at Queenston sits inside the IJC's monthly long-term averages (5,676 to 6,131 m³/s). Copy should say "about 6,000 m³/s". The treaty splits the diverted water equally between Canada and the United States. Show that as two bands of about 1,550 m³/s each if you want three series. At night the falls band halves and the power band grows; a time-lapse can show that real switch.

### realtime-stacked-column

- **Identity:** `realtime-stacked-column`, Real-time Stacked Column, type `realtimestackedcolumn`, builder `realtimeStacked`.
- **Topic:** Births worldwide in each 5-second interval, split by region. It pairs with `realtime-column`: the same total, now with its parts.
- **Suggested copy:**
  - Caption: "Births every 5 seconds, by region" (33 characters)
  - Subtitle: `Source: UN World Population Prospects 2024. Counts simulated`
  - Y-axis: "Births per 5 seconds"
- **Data:**

```json
{
  "series": [
    { "name": "Asia", "feed": { "start": 10, "min": 6, "max": 15, "step": 3 } },
    { "name": "Africa", "feed": { "start": 7, "min": 4, "max": 11, "step": 2 } },
    { "name": "Rest of the world", "feed": { "start": 3, "min": 1, "max": 6, "step": 1 } }
  ],
  "reference2023": {
    "Asia": 65645040,
    "Africa": 46063890,
    "Europe": 6337695,
    "Latin America and the Caribbean": 9354810,
    "Northern America": 4015559,
    "Oceania": 693272,
    "World": 132110264
  }
}
```

- **Sources:**
  - https://ourworldindata.org/grapher/annual-number-of-births-by-world-region (UN World Population Prospects 2024 regional births, CSV): the regional counts above. Read 2026-12-23.
  - https://www.census.gov/newsroom/press-releases/2024/population-new-years-day.html (US Census Bureau, 30 December 2024): the world total of about 4.2 births a second. No newer release is out yet. Read 2026-12-23.
  - https://www.census.gov/data-tools/demo/data/idb/dataset/idbzip.zip (US Census Bureau, International Database, November 2026 release, linked from https://www.census.gov/programs-surveys/international-programs/about/idb.html): the Bureau's own births estimate for each of 227 countries in 2023. Summed by UN continent (https://unstats.un.org/unsd/methodology/m49/overview/), it gives Asia 65,797,951, Africa 45,858,375, the rest 20,454,319 and the world 132,110,645. The API at api.census.gov now needs a key; the Census population clock's own proxy returned the same total. Read 2026-12-23.
- **Notes:** Per 5 seconds, Asia accounts for about 10.4 births and Africa for 7.3. The rest of the world adds 3.2. The six UN regions sum to the world total. Confirmed on 23 December 2026: the Census Bureau's International Database is a separate country-by-country estimate. Its 2023 totals are within 0.5% of the UN's for Asia, Africa and the rest, and give the same 10.4, 7.3 and 3.2 births per 5 seconds. Country figures differ more, so the close match comes from differences that cancel out, not from copying. Each column's count is simulated around those rates.

### realtime-angular-gauge

- **Identity:** `realtime-angular-gauge`, Real-time Angular Gauge, type `angulargauge`, variant `realtime` (builder `angular` with `withFeed`).
- **Topic:** Usain Bolt's 100 m world record (9.58 s, Berlin, 16 August 2009), replayed as a speedometer. A dial reads speed the way a car does, and the race is short enough to replay.
- **Suggested copy:**
  - Caption: "Usain Bolt's 9.58, replayed as a speedometer" (44 characters)
  - Subtitle: `Source: IAAF, Journal of Human Kinetics`
  - Dial: 0 to 50; number suffix " km/h"
  - Bands: "Start" 0 to 25, "Accelerating" 25 to 40, "Top speed" 40 to 50
- **Data:** average speed over each segment. The 20 m camera splits are the official ones; the 10 m laser splits make a smoother replay.

```json
{
  "lowerLimit": 0,
  "upperLimit": 50,
  "splits20m": [
    { "segment": "0–20 m", "seconds": 2.89, "kmh": 24.9 },
    { "segment": "20–40 m", "seconds": 1.75, "kmh": 41.1 },
    { "segment": "40–60 m", "seconds": 1.67, "kmh": 43.1 },
    { "segment": "60–80 m", "seconds": 1.61, "kmh": 44.7 },
    { "segment": "80–100 m", "seconds": 1.66, "kmh": 43.4 }
  ],
  "splits10mLaser": [
    { "segment": "0–10 m", "seconds": 1.89, "kmh": 19.0 },
    { "segment": "10–20 m", "seconds": 0.99, "kmh": 36.4 },
    { "segment": "20–30 m", "seconds": 0.90, "kmh": 40.0 },
    { "segment": "30–40 m", "seconds": 0.86, "kmh": 41.9 },
    { "segment": "40–50 m", "seconds": 0.83, "kmh": 43.4 },
    { "segment": "50–60 m", "seconds": 0.82, "kmh": 43.9 },
    { "segment": "60–70 m", "seconds": 0.81, "kmh": 44.4 },
    { "segment": "70–80 m", "seconds": 0.82, "kmh": 43.9 },
    { "segment": "80–90 m", "seconds": 0.83, "kmh": 43.4 },
    { "segment": "90–100 m", "seconds": 0.83, "kmh": 43.4 }
  ],
  "colorRange": [
    { "minValue": 0, "maxValue": 25, "label": "Start" },
    { "minValue": 25, "maxValue": 40, "label": "Accelerating" },
    { "minValue": 40, "maxValue": 50, "label": "Top speed" }
  ]
}
```

- **Sources:**
  - https://trackandfieldnews.com/wp-content/uploads/2019/08/Bolt-Berlin-WRs.pdf (Track & Field News, November 2009, quoting the IAAF/DLV biomechanics teams): the 20 m and 10 m splits in the data block, and a reaction time of 0.146 s. Read 2026-12-23.
  - https://www.skysports.com/athletics/news/12040/10971341/usain-bolt-what-makes-him-the-fastest-man-in-the-world-sky-sports-investigates (Sky Sports): 60 to 80 m in 1.61 s, a top speed of 27.79 mph (44.7 km/h). Read 2026-12-23.
  - https://www.mdpi.com/2306-5354/10/11/1254 (*Bioengineering*, 2023, reanalysis of the IAAF laser data): 10 m intervals within 0.01 to 0.02 s of the laser splits above. Read 2026-12-23.
  - http://www.meathathletics.ie/devathletes/pdf/Biomechanics%20of%20Sprints.pdf (Graubner and Nixdorf, "Biomechanical analysis of the sprint and hurdles events at the 2009 IAAF World Championships", *New Studies in Athletics* 26:1/2, 2011, the final IAAF report; the World Athletics host blocks automated reading). Table 5 gives the five 20 m splits exactly, and the reaction time of 0.146 s. Its appendix gives the 10 m laser splits, four of them 0.01 s different from the 2009 release. Read 2026-12-23.
  - https://pmc.ncbi.nlm.nih.gov/articles/PMC3661886/ (Maćkała and Mero, "A kinematics analysis of three best 100 m performances ever", *Journal of Human Kinetics* 36, 2013). Its "IAAF official data" column repeats all ten 10 m splits exactly. The authors' own frame count from TV footage, a genuinely separate timing, agrees within 0.02 s for every cumulative time and within 0.02 s for every 20 m segment. Read 2026-12-23.
  - https://www.scienceofrunning.com/2009/08/timeout-for-bo.html (Steve Magness, Science of Running, August 2009): all ten 10 m splits and the 0.146 s reaction time. Read 2026-12-23.
- **Notes:** Speeds are segment averages (distance ÷ time), rounded to 0.1 km/h. The first segment includes the 0.146 s reaction time. Confirmed on 23 December 2026: the final IAAF report and the *Journal of Human Kinetics* paper confirm every split, and that paper's own video timing agrees within 0.02 s. The splits were measured once, by the German federation's team for the IAAF, so other publishers can only report them. 44.7 km/h is the average from 60 to 80 m; the laser's peak was 12.34 m/s (44.4 km/h) at 67.9 m, so say "average 44.7 km/h from 60 to 80 m" rather than "top speed". The 10 m laser splits carry up to ±0.02 s error, per Track & Field News. The bands are a design choice, not official zones. Replaying needs a feed that steps through the list; the random walk cannot.

### realtime-linear-gauge

- **Identity:** `realtime-linear-gauge`, Real-time Linear Gauge, type `hlineargauge`, variant `realtime`.
- **Topic:** Old Faithful in Yellowstone: minutes since the last eruption, moving towards the predicted window. A horizontal track with bands shows "how close are we" at a glance.
- **Suggested copy:**
  - Caption: "Old Faithful: minutes since the last eruption" (45 characters)
  - Subtitle: `Source: US National Park Service, USGS. Time-lapse`
  - Scale: 0 to 130; number suffix " min"
  - Bands: "Too soon" 0 to 50, "Possible" 50 to 84, "Predicted window" 84 to 104, "Any minute now" 104 to 130
- **Data:**

```json
{
  "lowerLimit": 0,
  "upperLimit": 130,
  "colorRange": [
    { "minValue": 0, "maxValue": 50, "label": "Too soon" },
    { "minValue": 50, "maxValue": 84, "label": "Possible" },
    { "minValue": 84, "maxValue": 104, "label": "Predicted window" },
    { "minValue": 104, "maxValue": 130, "label": "Any minute now" }
  ],
  "feed": { "start": 0, "stepPerTick": 1, "resetBetween": [84, 104] },
  "reference": { "averageIntervalNps": 90, "intervalRangeNps": [50, 127], "averageIntervalUsgs": 94, "plusMinus": 10 }
}
```

- **Sources:**
  - https://www.nps.gov/articles/old-faithful-geyser.htm (US National Park Service): "average interval between eruptions is about 90 minutes, varying from 50 to 127 minutes"; eruptions last 1.5 to 5 minutes. Read 2026-12-23.
  - https://www.usgs.gov/center-news/story-a-yellowstone-icon-old-faithful-geyser (USGS Yellowstone Volcano Observatory, 2020): "94 +/- 10 minutes between eruptions". Read 2026-12-23.
- **Notes:** The window uses USGS's 94 ± 10 minutes. The NPS article (2019) gives about 90, so the two agree within the window. The interval drifts over the years, so say "about". The pointer climbing one minute per tick is a time-lapse. The reset (a simulated eruption somewhere inside the window) is also simulated. The builder's feed is a random walk; this needs a small "counter" feed instead.

### realtime-thermometer

- **Identity:** `realtime-thermometer`, Real-time Thermometer, type `thermometer`, variant `realtime`.
- **Topic:** Air temperature through one Martian day (a sol) at Gale crater, measured by NASA's Curiosity rover. It swings about 70 °C between dawn and afternoon, which a thermometer shows vividly.
- **Suggested copy:**
  - Caption: "A day on Mars at Gale crater" (28 characters)
  - Subtitle: `Source: NASA/JPL, Centro de Astrobiología. Time-lapse, simulated`
  - Scale: −90 to 10; number suffix " °C"
- **Data:**

```json
{
  "lowerLimit": -90,
  "upperLimit": 10,
  "numberSuffix": " °C",
  "feed": { "start": -70, "min": -72, "max": 0, "step": 6 },
  "reference": { "typicalHigh": 0, "typicalLow": -70, "warmestEarlyReading": 6 }
}
```

- **Sources:**
  - https://www.jpl.nasa.gov/images/pia16913-steady-temperatures-at-mars-gale-crater/ (NASA/JPL, PIA16913): from mid-August 2012 to late February 2013, daily highs about 0 °C and lows about −70 °C. Read 2026-12-23.
  - https://www.cbsnews.com/news/weather-on-mars-surprisingly-warm-rover-finds (Space.com via CBS News, 2 October 2012, quoting Felipe Gómez of Centro de Astrobiología, the Spanish team behind the sensor): afternoon highs up to 43 °F (6 °C) and about −94 °F (−70 °C) before dawn. Read 2026-12-23.
- **Notes:** These are early-mission values for one season. Other seasons run colder. A better replay is a smooth daily cycle: coldest just before dawn, warmest early afternoon. That shape is real; the exact path is simulated, so say so.

### realtime-bulb

- **Identity:** `realtime-bulb`, Real-time Bulb, type `bulb`, builder `bulb`.
- **Topic:** A northern lights alert driven by the planetary Kp index of geomagnetic activity. The question is yes or no, which is what a status bulb answers.
- **Suggested copy:**
  - Caption: "Northern lights alert" (21 characters)
  - Subtitle: `Source: NOAA SWPC, GFZ Potsdam. Live values simulated`
  - Ranges: "Quiet" Kp 0 to 4, "Active" Kp 4 to 5, "Storm: aurora far from the poles" Kp 5 to 9
- **Data:**

```json
{
  "lowerLimit": 0,
  "upperLimit": 9,
  "colorRange": [
    { "minValue": 0, "maxValue": 4, "label": "Quiet" },
    { "minValue": 4, "maxValue": 5, "label": "Active" },
    { "minValue": 5, "maxValue": 9, "label": "Storm: aurora far from the poles" }
  ],
  "feed": { "start": 3, "min": 0, "max": 9, "step": 1 }
}
```

- **Sources:**
  - https://www.spaceweather.gov/products/planetary-k-index (NOAA SWPC): Kp is a value from 0 to 9, and 5 or more is a geomagnetic storm (G1). Read 2026-12-23.
  - https://www.spaceweather.gov/noaa-scales-explanation (NOAA scales): G1 at Kp 5, with aurora "commonly visible at high latitudes"; G3 at Kp 7 reaches about 50° geomagnetic latitude. Read 2026-12-23.
  - https://isgi.unistra.fr/indices_kp.php (International Service of Geomagnetic Indices): Kp runs from 0o to 9o in 28 steps, one value every 3 hours. GFZ Potsdam derives it. Read 2026-12-23.
  - https://kp.gfz.de/en/about-kp (GFZ): Kp was developed by Julius Bartels in 1949 and is calculated from 13 observatories. Read 2026-12-23.
- **Notes:** The scale and the storm threshold are confirmed. The colours are a design choice; for aurora watchers the "storm" band is the exciting one, so avoid red-means-bad styling. Kp updates every 3 hours, so a demo that changes every second is a time-lapse. NOAA publishes live estimates, so a production version could read the real value.

### realtime-cylinder

- **Identity:** `realtime-cylinder`, Real-time Cylinder, type `cylinder`, builder `cylinder`.
- **Topic:** The tide at Burntcoat Head in Nova Scotia's Minas Basin, home of the world's greatest mean spring tidal range. A tank that fills and empties is a natural way to show a tide.
- **Suggested copy:**
  - Caption: "The world's highest tides, at Burntcoat Head" (44 characters)
  - Subtitle: `Source: Guinness World Records, Burntcoat Head Park, NOAA. Time-lapse`
  - Scale: 0 to 16; number suffix " m"
- **Data:**

```json
{
  "lowerLimit": 0,
  "upperLimit": 16,
  "numberSuffix": " m",
  "feed": { "kind": "sine", "mean": 7.25, "amplitude": 7.25, "periodHours": 12.42, "hoursPerTick": 0.25 },
  "reference": { "meanSpringRangeM": 14.5, "extremeRangeM": 16.3, "hoursBetweenHighTides": "12 h 25 min" }
}
```

- **Sources:**
  - https://www.guinnessworldrecords.com/world-records/73813-highest-tide-average (Guinness World Records): Burntcoat Head has the greatest mean spring range, 14.5 m (47 ft 6 in). Read 2026-12-23.
  - https://www.burntcoatheadpark.ca/about-us/ (Burntcoat Head Park, Municipality of East Hants): an average high tide of 47.5 feet and an extreme range of 53.6 feet. Read 2026-12-23.
  - https://www.burntcoatheadpark.ca/tides/ (Burntcoat Head Park): two high tides and two low tides every 24 hours 50 minutes. Read 2026-12-23.
  - https://oceanservice.noaa.gov/education/tutorial_tides/tides05_lunarday.html (NOAA): "High tides occur 12 hours and 25 minutes apart." Read 2026-12-23.
- **Notes:** 47.5 ft is 14.5 m and 53.6 ft is 16.3 m, so the two range sources agree. The level here is measured from low water, not from chart datum. The sine shape is a simplification of a real tide, so label it "time-lapse". The builder's random walk would look wrong for a tide; a sine feed is a small addition.

### bar-chart-race

- **Identity:** `bar-chart-race`, Bar Chart Race, type `bar2d`, variant `bar-chart-race` (`src/lib/builders/creative-part4-motion.ts`).
- **Topic:** Solar power generated by country each year, 2014 to 2024. Germany leads at the start. China takes the lead in 2015 and races away. Brazil climbs from almost nothing to fifth. It is a real ranking that changes many times.
- **Changed on 23 December 2026:** the race now shows electricity generated (TWh) instead of installed capacity (GW). Capacity had one compiler, IRENA. The only other one, IEA PVPS, counts panels differently and is 9% to 34% higher in 2025. India was dropped, because its generation figures disagree by 18% or more between publishers. France replaced it.
- **Suggested copy:**
  - Caption: "Solar power generation by country, 2014 to 2024" (47 characters)
  - Subtitle: `Source: Ember, IRENA`
  - Axis: "Solar generation (TWh)"; number suffix " TWh"
- **Data:** one value per year from 2014 to 2024, in TWh, from Ember.

```json
{
  "first": 2014,
  "last": 2024,
  "unit": "TWh",
  "items": [
    { "name": "China", "values": [23.5, 39.5, 66.5, 117.8, 176.9, 224.0, 261.1, 327.0, 427.3, 584.2, 839.0] },
    { "name": "United States", "values": [28.9, 39.0, 54.9, 77.3, 93.4, 106.9, 130.7, 164.4, 205.1, 238.9, 303.8] },
    { "name": "Japan", "values": [23.5, 34.5, 43.3, 53.5, 61.2, 67.4, 75.7, 84.2, 91.1, 96.4, 96.8] },
    { "name": "Germany", "values": [35.5, 38.1, 37.6, 38.8, 44.3, 45.2, 49.5, 49.3, 60.3, 63.9, 74.1] },
    { "name": "Brazil", "values": [0.0, 0.1, 0.1, 0.8, 3.5, 6.7, 10.7, 16.8, 30.1, 50.6, 70.7] },
    { "name": "Spain", "values": [13.7, 13.9, 13.6, 14.4, 12.7, 15.1, 20.7, 27.1, 35.7, 48.6, 58.3] },
    { "name": "Italy", "values": [22.3, 22.9, 22.1, 24.4, 22.7, 23.7, 24.9, 25.0, 28.1, 30.7, 36.0] },
    { "name": "France", "values": [6.4, 7.8, 8.7, 8.9, 11.2, 12.0, 13.1, 15.3, 19.3, 22.6, 25.1] }
  ]
}
```

- **Sources** (all read 2026-12-23):
  - https://ember-energy.org/data/yearly-electricity-data/ and its CSV, https://files.ember-energy.org/public-downloads/generation/outputs/release_generation_yearly_global.csv (Ember, yearly electricity data, updated 1 December 2026, CC BY 4.0). Every value above.
  - https://pxweb.irena.org/api/v1/en/IRENASTAT/Power%20Capacity%20and%20Generation/Country_ELECSTAT_2026_H2_PX.px (IRENA, Renewable Energy Statistics 2026, updated 28 September 2026). The independent check for every country except the United States. Used as a check only, since its website terms may be non-commercial.
  - https://www.energyinst.org/statistical-review/resources-and-data-downloads (Energy Institute, Statistical Review of World Energy 2026). The independent check for the United States, where Ember uses EIA data instead. Its data has no open licence, so it is a check only.
  - https://files.ember-energy.org/public-downloads/ember_electricity_data_methodology.pdf (Ember's methodology, 22 September 2026). Shows that Ember takes some countries' data from the Energy Institute, including Japan and Brazil, which is why the Energy Institute can't be the check for those.
  - https://iea-pvps.org/snapshot-reports/snapshot-2026/ (IEA PVPS, Snapshot 2026). Used to test capacity; it counts panel (DC) capacity and differs from IRENA by 9% to 34% in 2025.
- **Notes:**
  - **How close the sources are, 2014 to 2024:**
    - China: IRENA within about 0.4%.
    - United States: the Energy Institute within 1.0% every year.
    - Japan: IRENA typically 2.6% apart. 2016 is the widest, 5.3% (2.4 TWh); the ranking is the same either way.
    - Germany: IRENA within 2.0%.
    - Brazil: IRENA within 0.2% wherever the value is 1 TWh or more.
    - Spain and Italy: IRENA within 0.3%.
    - France: IRENA within 1.9%.
  - **Why it stops at 2024.** IRENA's generation data ends in 2024. For 2025 most countries have a national second source, such as China's 1,170 TWh from its energy administration against Ember's 1,173. Japan's 2025 figure (110.8 TWh) has none yet, so the race ends in 2024.
  - **Facts that hold in every source:**
    - China has been the largest since 2015.
    - Japan overtook Germany in 2016.
    - Spain passed Italy in 2021.
    - Brazil passed France in 2021, then Italy in 2022. It passed Spain in 2023.
    - Say "by 2016" if the US passing Germany is mentioned, since the sources disagree on the year.
  - China ends at 839 TWh, almost three times the United States. The current fixed axis will not work: let the axis grow each year, or show the top bar running off the scale with its value.
  - The builder's `from`/`to`/`bump` curve should be replaced by these yearly values.

### animated-bubble-chart

- **Identity:** `animated-bubble-chart`, Animated Bubble Chart, type `bubble`, variant `animated-bubble-chart`.
- **Topic:** Four famous comets and Pluto on their orbits, year by year from 1980 to 2030. A comet falls towards the Sun faster and faster, whips round it and climbs away, slowing all the time. Halley's Comet does exactly that in 1986, and Hale–Bopp in 1997. The place of each bubble shows distance and speed, and its size shows how long the orbit takes.
- **Topic changed on 23 December 2026.** The five spacecraft leaving the Solar System were used here before. Only NASA JPL computes where the Pioneers and Voyagers are, so their positions could not have a second source. Comets and Pluto are computed independently by NASA JPL and by the Paris Observatory (IMCCE).
- **Suggested copy:**
  - Caption: "Comets speed up near the Sun and slow far away" (46 characters)
  - Subtitle: `Source: NASA JPL, Paris Observatory (IMCCE)`
  - X-axis: "Distance from the Sun (AU)"; y-axis: "Speed away from the Sun (km/s)"; bubble size: "Orbital period (years)"
  - Note under the chart: "Negative speeds mean the body is heading towards the Sun."
- **Data:** frames on 1 January of each year at 00:00 UTC, `[distance in AU, speed away from the Sun in km/s]`, from JPL Horizons. `sizeValue` is the orbital period in years.

```json
{
  "x": "Distance from the Sun (AU)",
  "y": "Speed away from the Sun (km/s)",
  "z": "Orbital period (years)",
  "epoch": "1 January each year",
  "craft": [
    {
      "name": "Halley's Comet",
      "sizeValue": 76,
      "frames": {
        "1980": [16.2, -7.5],
        "1981": [14.5, -8.3],
        "1982": [12.7, -9.2],
        "1983": [10.6, -10.5],
        "1984": [8.2, -12.3],
        "1985": [5.3, -15.8],
        "1986": [1.0, -26.5],
        "1987": [4.5, 17.1],
        "1988": [7.6, 12.9],
        "1989": [10.1, 10.8],
        "1990": [12.2, 9.4],
        "1991": [14.1, 8.4],
        "1992": [15.8, 7.7],
        "1993": [17.3, 7.0],
        "1994": [18.8, 6.5],
        "1995": [20.1, 6.0],
        "1996": [21.3, 5.6],
        "1997": [22.4, 5.2],
        "1998": [23.5, 4.9],
        "1999": [24.5, 4.6],
        "2000": [25.5, 4.3],
        "2001": [26.3, 4.0],
        "2002": [27.2, 3.8],
        "2003": [27.9, 3.5],
        "2004": [28.7, 3.3],
        "2005": [29.3, 3.1],
        "2006": [30.0, 2.9],
        "2007": [30.6, 2.7],
        "2008": [31.1, 2.5],
        "2009": [31.6, 2.3],
        "2010": [32.1, 2.2],
        "2011": [32.5, 2.0],
        "2012": [32.9, 1.8],
        "2013": [33.3, 1.7],
        "2014": [33.6, 1.5],
        "2015": [33.9, 1.3],
        "2016": [34.2, 1.2],
        "2017": [34.4, 1.0],
        "2018": [34.6, 0.9],
        "2019": [34.8, 0.7],
        "2020": [34.9, 0.6],
        "2021": [35.0, 0.4],
        "2022": [35.1, 0.3],
        "2023": [35.1, 0.1],
        "2024": [35.1, 0.0],
        "2025": [35.1, -0.2],
        "2026": [35.1, -0.3],
        "2027": [35.0, -0.5],
        "2028": [34.9, -0.6],
        "2029": [34.7, -0.8],
        "2030": [34.6, -0.9]
      }
    },
    {
      "name": "Comet Hale–Bopp",
      "sizeValue": 2400,
      "frames": {
        "1980": [36.1, -6.7],
        "1981": [34.7, -6.8],
        "1982": [33.2, -7.0],
        "1983": [31.7, -7.1],
        "1984": [30.2, -7.3],
        "1985": [28.7, -7.5],
        "1986": [27.0, -7.8],
        "1987": [25.4, -8.0],
        "1988": [23.7, -8.3],
        "1989": [21.9, -8.6],
        "1990": [20.0, -9.0],
        "1991": [18.1, -9.5],
        "1992": [16.0, -10.1],
        "1993": [13.8, -10.8],
        "1994": [11.4, -11.8],
        "1995": [8.8, -13.3],
        "1996": [5.7, -16.1],
        "1997": [1.8, -21.9],
        "1998": [3.9, 18.5],
        "1999": [7.3, 14.4],
        "2000": [10.1, 12.4],
        "2001": [12.6, 11.2],
        "2002": [14.9, 10.3],
        "2003": [17.0, 9.7],
        "2004": [19.0, 9.2],
        "2005": [20.9, 8.7],
        "2006": [22.7, 8.4],
        "2007": [24.4, 8.1],
        "2008": [26.1, 7.8],
        "2009": [27.7, 7.6],
        "2010": [29.3, 7.3],
        "2011": [30.8, 7.1],
        "2012": [32.3, 7.0],
        "2013": [33.7, 6.8],
        "2014": [35.2, 6.7],
        "2015": [36.5, 6.5],
        "2016": [37.9, 6.4],
        "2017": [39.2, 6.3],
        "2018": [40.6, 6.2],
        "2019": [41.8, 6.1],
        "2020": [43.1, 5.9],
        "2021": [44.4, 5.9],
        "2022": [45.6, 5.8],
        "2023": [46.8, 5.7],
        "2024": [48.0, 5.6],
        "2025": [49.1, 5.5],
        "2026": [50.3, 5.5],
        "2027": [51.4, 5.4],
        "2028": [52.6, 5.3],
        "2029": [53.7, 5.3],
        "2030": [54.8, 5.2]
      }
    },
    {
      "name": "Comet Pons–Brooks",
      "sizeValue": 71,
      "frames": {
        "1980": [31.7, 1.6],
        "1981": [32.0, 1.4],
        "1982": [32.3, 1.2],
        "1983": [32.5, 1.1],
        "1984": [32.7, 0.9],
        "1985": [32.9, 0.7],
        "1986": [33.0, 0.5],
        "1987": [33.1, 0.4],
        "1988": [33.2, 0.2],
        "1989": [33.2, 0.1],
        "1990": [33.2, -0.1],
        "1991": [33.1, -0.3],
        "1992": [33.1, -0.4],
        "1993": [33.0, -0.6],
        "1994": [32.8, -0.8],
        "1995": [32.6, -0.9],
        "1996": [32.4, -1.1],
        "1997": [32.2, -1.3],
        "1998": [31.9, -1.5],
        "1999": [31.6, -1.6],
        "2000": [31.2, -1.8],
        "2001": [30.8, -2.0],
        "2002": [30.4, -2.2],
        "2003": [29.9, -2.4],
        "2004": [29.4, -2.6],
        "2005": [28.8, -2.8],
        "2006": [28.2, -3.0],
        "2007": [27.5, -3.2],
        "2008": [26.8, -3.5],
        "2009": [26.1, -3.7],
        "2010": [25.2, -4.0],
        "2011": [24.4, -4.3],
        "2012": [23.4, -4.6],
        "2013": [22.4, -4.9],
        "2014": [21.4, -5.3],
        "2015": [20.2, -5.7],
        "2016": [19.0, -6.1],
        "2017": [17.6, -6.6],
        "2018": [16.1, -7.2],
        "2019": [14.5, -8.0],
        "2020": [12.8, -8.9],
        "2021": [10.8, -10.0],
        "2022": [8.5, -11.8],
        "2023": [5.7, -14.7],
        "2024": [2.0, -22.3],
        "2025": [3.7, 18.2],
        "2026": [6.9, 13.3],
        "2027": [9.4, 11.0],
        "2028": [11.6, 9.6],
        "2029": [13.5, 8.5],
        "2030": [15.2, 7.7]
      }
    },
    {
      "name": "Comet Tempel–Tuttle",
      "sizeValue": 33,
      "frames": {
        "1980": [19.4, 0.8],
        "1981": [19.5, 0.3],
        "1982": [19.5, -0.1],
        "1983": [19.5, -0.6],
        "1984": [19.3, -1.0],
        "1985": [19.0, -1.5],
        "1986": [18.7, -2.0],
        "1987": [18.2, -2.5],
        "1988": [17.6, -3.0],
        "1989": [17.0, -3.5],
        "1990": [16.2, -4.1],
        "1991": [15.2, -4.8],
        "1992": [14.1, -5.5],
        "1993": [12.9, -6.4],
        "1994": [11.4, -7.5],
        "1995": [9.7, -8.9],
        "1996": [7.6, -10.9],
        "1997": [5.0, -14.3],
        "1998": [1.3, -17.9],
        "1999": [4.0, 16.0],
        "2000": [6.8, 11.8],
        "2001": [9.1, 9.5],
        "2002": [10.9, 8.0],
        "2003": [12.4, 6.8],
        "2004": [13.8, 5.9],
        "2005": [14.9, 5.1],
        "2006": [15.9, 4.4],
        "2007": [16.8, 3.8],
        "2008": [17.5, 3.2],
        "2009": [18.1, 2.7],
        "2010": [18.6, 2.2],
        "2011": [19.0, 1.7],
        "2012": [19.3, 1.2],
        "2013": [19.6, 0.8],
        "2014": [19.7, 0.3],
        "2015": [19.7, -0.1],
        "2016": [19.6, -0.5],
        "2017": [19.5, -1.0],
        "2018": [19.2, -1.4],
        "2019": [18.9, -1.9],
        "2020": [18.4, -2.4],
        "2021": [17.9, -2.9],
        "2022": [17.2, -3.5],
        "2023": [16.4, -4.0],
        "2024": [15.5, -4.7],
        "2025": [14.4, -5.4],
        "2026": [13.2, -6.3],
        "2027": [11.8, -7.3],
        "2028": [10.1, -8.6],
        "2029": [8.1, -10.4],
        "2030": [5.6, -13.3]
      }
    },
    {
      "name": "Pluto",
      "sizeValue": 248,
      "frames": {
        "1980": [30.2, -0.5],
        "1981": [30.1, -0.4],
        "1982": [30.0, -0.4],
        "1983": [29.9, -0.4],
        "1984": [29.8, -0.3],
        "1985": [29.8, -0.3],
        "1986": [29.7, -0.2],
        "1987": [29.7, -0.2],
        "1988": [29.7, -0.1],
        "1989": [29.7, 0.0],
        "1990": [29.7, 0.0],
        "1991": [29.7, 0.1],
        "1992": [29.7, 0.1],
        "1993": [29.7, 0.2],
        "1994": [29.8, 0.2],
        "1995": [29.8, 0.3],
        "1996": [29.9, 0.3],
        "1997": [29.9, 0.4],
        "1998": [30.0, 0.4],
        "1999": [30.1, 0.5],
        "2000": [30.2, 0.5],
        "2001": [30.3, 0.6],
        "2002": [30.5, 0.6],
        "2003": [30.6, 0.7],
        "2004": [30.7, 0.7],
        "2005": [30.9, 0.7],
        "2006": [31.1, 0.8],
        "2007": [31.2, 0.8],
        "2008": [31.4, 0.8],
        "2009": [31.6, 0.9],
        "2010": [31.8, 0.9],
        "2011": [32.0, 0.9],
        "2012": [32.2, 1.0],
        "2013": [32.4, 1.0],
        "2014": [32.6, 1.0],
        "2015": [32.8, 1.0],
        "2016": [33.0, 1.1],
        "2017": [33.2, 1.1],
        "2018": [33.5, 1.1],
        "2019": [33.7, 1.1],
        "2020": [34.0, 1.1],
        "2021": [34.2, 1.1],
        "2022": [34.4, 1.2],
        "2023": [34.7, 1.2],
        "2024": [34.9, 1.2],
        "2025": [35.2, 1.2],
        "2026": [35.4, 1.2],
        "2027": [35.7, 1.2],
        "2028": [35.9, 1.2],
        "2029": [36.2, 1.2],
        "2030": [36.4, 1.2]
      }
    }
  ]
}
```

- **Sources** (all read 2026-12-23):
  - https://ssd.jpl.nasa.gov/api/horizons.api?format=text&COMMAND=%27DES%3D1P%3BCAP%3BNOFRAG%27&OBJ_DATA=%27YES%27&MAKE_EPHEM=%27YES%27&EPHEM_TYPE=%27OBSERVER%27&CENTER=%27500%4010%27&START_TIME=%271980-01-01%27&STOP_TIME=%272030-01-01%27&STEP_SIZE=%271+y%27&QUANTITIES=%2719%2C20%27&TIME_TYPE=%27UT%27&CSV_FORMAT=%27NO%27 (NASA JPL Horizons, Halley's Comet seen from the Sun). The same query with `COMMAND` set to `'DES=C/1995 O1;CAP;NOFRAG'`, `'DES=12P;CAP;NOFRAG'`, `'DES=55P;CAP;NOFRAG'` or `'9'` (the Pluto system's centre) gives the other bodies. Every frame above.
  - https://ssp.imcce.fr/webservices/miriade/api/ephemcc.php?-name=c%3A1P&-type=&-ep=1980-01-01T00:00:00&-nbd=1&-step=1d&-tscale=UTC&-observer=@sun&-theory=INPOP&-teph=1&-tcoor=1&-rplane=1&-mime=text&-output=--iso&-from=research (IMCCE Miriade, Paris Observatory, one call per year; `-name` is `c:1P`, `c:C/1995 O1`, `c:12P`, `c:55P` or `dp:Pluto`). An independent ephemeris: IMCCE fits its own comet orbits and integrates them with its own INPOP21a planetary theory. Confirms every frame.
  - https://ssd-api.jpl.nasa.gov/sbdb.api?sstr=1P&full-prec=1 (JPL Small-Body Database; also `C/1995 O1`, `12P` and `55P`) and https://www.minorplanetcenter.net/db_search/show_object?object_id=1P (IAU Minor Planet Center; likewise). The orbital periods.
  - https://nssdc.gsfc.nasa.gov/planetary/factsheet/plutofact.html (NASA NSSDCA, Pluto fact sheet, 247.94 years) and https://www.pluto.jhuapl.edu/Pluto/The-Pluto-System.php (Johns Hopkins APL, New Horizons, 248 years). Pluto's period.
  - https://nssdc.gsfc.nasa.gov/planetary/factsheet/cometfact.html (NSSDCA) and the Minor Planet Center's 1986 orbit for 1P ("1986-02-09.46"). Halley's perihelion on 9 February 1986.
  - https://earthsky.org/space/comet-halley-reaches-its-farthest-point-from-the-sun-aphelion-dec-9-2023/ (EarthSky) and https://www.universetoday.com/164599/famed-halleys-comet-passes-aphelion-this-weekend/ (Universe Today, 35.14 AU). Halley's farthest point on 9 December 2023.
  - https://nssdc.gsfc.nasa.gov/planetary/halebopp.html (NSSDCA, "01 April 1997 UT 03:19") and https://tamkin3.eps.harvard.edu/pressinfo/HaleBopp.html (IAU Central Bureau for Astronomical Telegrams). Hale–Bopp's perihelion on 1 April 1997.
- **Notes:**
  - **JPL and IMCCE agree on every frame.** The largest gaps are 0.0033 AU (Hale–Bopp, 2030) and 0.004 km/s (Tempel–Tuttle). Four values sit on a rounding boundary and round the other way in IMCCE's data, by 0.1. Pluto uses its system's centre, because Pluto itself wobbles around Charon by up to 0.024 km/s.
  - **Orbital periods,** two sources each. A comet's period changes a little each orbit, so it is rounded.

    | Body | Used (years) | First source | Second source |
    | --- | --- | --- | --- |
    | Halley's Comet | 76 | JPL 75.92 | MPC 76.00 (1986 orbit) |
    | Comet Hale–Bopp | 2,400 | JPL 2,364 (2022 orbit) | MPC 2,355 (2022) and 2,419 (2025); NSSDCA about 2,380 |
    | Comet Pons–Brooks | 71 | JPL 71.24 | MPC 71.25 |
    | Comet Tempel–Tuttle | 33 | JPL 33.24 | MPC 33.23 |
    | Pluto | 248 | NSSDCA 247.94 | Johns Hopkins APL 248 |

  - **Why not size.** Sizes run from Tempel–Tuttle's 3.6 km nucleus to Pluto's 2,377 km, and comet sizes disagree between publishers (Hale–Bopp is 60 km to JPL and 30 to 40 km to NSSDCA).
  - Hale–Bopp's 2,400 years is 73 times Tempel–Tuttle's 33, so tune `bubbleScale` or `minBubbleSize`, or the long-period comet hides the others.
  - **Moments for tooltips,** each confirmed by two publishers:
    - Halley's Comet was closest to the Sun on 9 February 1986.
    - It was farthest from the Sun on 9 December 2023, at 35.1 AU.
    - Hale–Bopp was closest to the Sun on 1 April 1997.
    - Yearly frames step past these dates, so quote the dates rather than the frame values. Pluto's 1989 perihelion and the two other comets' perihelion dates come from the ephemerides only; confirm them before quoting.
  - Frames are light-time corrected as seen from the Sun's centre. The difference from the geometric position is under 0.001 AU.
  - The builder's eased `from`/`to` frames should become these yearly values. The shape keeps `craft`, but `massKg` becomes `sizeValue`. The speed axis needs negative values.

## Time & Finance

### time-series

- **Identity:** `time-series`, Time Series, type `timeseries`, builder `timeSeries` in `src/lib/builders/time.ts`.
- **Topic:** Hours of daylight in Tromsø, Norway, through 2026. The line drops to zero in the polar night, rises fast in spring, and holds at 24 hours under the midnight sun. Zooming into the edges shows how quickly it changes.
- **Suggested copy:**
  - Caption: "Daylight in Tromsø through 2026" (31 characters)
  - Subtitle: `Source: US Naval Observatory, timeanddate.com`
  - Y-axis: "Daylight (hours)"; suffix " h"
- **Data:** every third day from 1 January, as `[date, hours]`. Schema: `Date` (`%Y-%m-%d`) and `Daylight` (number).

```json
{
  "schema": [
    { "name": "Date", "type": "date", "format": "%Y-%m-%d" },
    { "name": "Daylight", "type": "number" }
  ],
  "rows": [
    ["2026-01-01",  0.0],
    ["2026-01-04",  0.0],
    ["2026-01-07",  0.0],
    ["2026-01-10",  0.0],
    ["2026-01-13",  0.0],
    ["2026-01-16",  1.37],
    ["2026-01-19",  2.38],
    ["2026-01-22",  3.15],
    ["2026-01-25",  3.8],
    ["2026-01-28",  4.4],
    ["2026-01-31",  4.97],
    ["2026-02-03",  5.5],
    ["2026-02-06",  6.02],
    ["2026-02-09",  6.5],
    ["2026-02-12",  6.98],
    ["2026-02-15",  7.47],
    ["2026-02-18",  7.93],
    ["2026-02-21",  8.38],
    ["2026-02-24",  8.83],
    ["2026-02-27",  9.28],
    ["2026-03-02",  9.72],
    ["2026-03-05",  10.15],
    ["2026-03-08",  10.58],
    ["2026-03-11",  11.02],
    ["2026-03-14",  11.43],
    ["2026-03-17",  11.87],
    ["2026-03-20",  12.3],
    ["2026-03-23",  12.72],
    ["2026-03-26",  13.15],
    ["2026-03-29",  13.58],
    ["2026-04-01",  14.02],
    ["2026-04-04",  14.45],
    ["2026-04-07",  14.88],
    ["2026-04-10",  15.33],
    ["2026-04-13",  15.78],
    ["2026-04-16",  16.25],
    ["2026-04-19",  16.72],
    ["2026-04-22",  17.2],
    ["2026-04-25",  17.7],
    ["2026-04-28",  18.22],
    ["2026-05-01",  18.75],
    ["2026-05-04",  19.32],
    ["2026-05-07",  19.93],
    ["2026-05-10",  20.62],
    ["2026-05-13",  21.42],
    ["2026-05-16",  22.52],
    ["2026-05-19",  24.0],
    ["2026-05-22",  24.0],
    ["2026-05-25",  24.0],
    ["2026-05-28",  24.0],
    ["2026-05-31",  24.0],
    ["2026-06-03",  24.0],
    ["2026-06-06",  24.0],
    ["2026-06-09",  24.0],
    ["2026-06-12",  24.0],
    ["2026-06-15",  24.0],
    ["2026-06-18",  24.0],
    ["2026-06-21",  24.0],
    ["2026-06-24",  24.0],
    ["2026-06-27",  24.0],
    ["2026-06-30",  24.0],
    ["2026-07-03",  24.0],
    ["2026-07-06",  24.0],
    ["2026-07-09",  24.0],
    ["2026-07-12",  24.0],
    ["2026-07-15",  24.0],
    ["2026-07-18",  24.0],
    ["2026-07-21",  24.0],
    ["2026-07-24",  24.0],
    ["2026-07-27",  22.48],
    ["2026-07-30",  21.42],
    ["2026-08-02",  20.62],
    ["2026-08-05",  19.95],
    ["2026-08-08",  19.33],
    ["2026-08-11",  18.77],
    ["2026-08-14",  18.23],
    ["2026-08-17",  17.73],
    ["2026-08-20",  17.23],
    ["2026-08-23",  16.75],
    ["2026-08-26",  16.3],
    ["2026-08-29",  15.83],
    ["2026-09-01",  15.38],
    ["2026-09-04",  14.95],
    ["2026-09-07",  14.52],
    ["2026-09-10",  14.08],
    ["2026-09-13",  13.67],
    ["2026-09-16",  13.23],
    ["2026-09-19",  12.82],
    ["2026-09-22",  12.4],
    ["2026-09-25",  11.97],
    ["2026-09-28",  11.55],
    ["2026-10-01",  11.13],
    ["2026-10-04",  10.72],
    ["2026-10-07",  10.28],
    ["2026-10-10",  9.87],
    ["2026-10-13",  9.43],
    ["2026-10-16",  9.0],
    ["2026-10-19",  8.55],
    ["2026-10-22",  8.1],
    ["2026-10-25",  7.65],
    ["2026-10-28",  7.18],
    ["2026-10-31",  6.72],
    ["2026-11-03",  6.23],
    ["2026-11-06",  5.73],
    ["2026-11-09",  5.2],
    ["2026-11-12",  4.67],
    ["2026-11-15",  4.08],
    ["2026-11-18",  3.47],
    ["2026-11-21",  2.78],
    ["2026-11-24",  1.93],
    ["2026-11-27",  0.37],
    ["2026-11-30",  0.0],
    ["2026-12-03",  0.0],
    ["2026-12-06",  0.0],
    ["2026-12-09",  0.0],
    ["2026-12-12",  0.0],
    ["2026-12-15",  0.0],
    ["2026-12-18",  0.0],
    ["2026-12-21",  0.0],
    ["2026-12-24",  0.0],
    ["2026-12-27",  0.0],
    ["2026-12-30",  0.0]
  ]
}
```

- **Sources:**
  - https://aa.usno.navy.mil/calculated/durdaydark?year=2026&task=0&lat=69.6492&lon=18.9553&label=Tromso&tz=1.00&tz_sign=1&tz_label=false&submit=Get+Data (US Naval Observatory, duration of daylight, 2026): every value above. Read 2026-12-23.
  - https://www.timeanddate.com/sun/norway/tromso?month=1&year=2026 and the other eleven months (timeanddate.com): day length for every day. Read 2026-12-23.
- **Notes:** I compared all days that both sources give as a number. They agree within 0.6 minutes, except on the two days the sun only grazes the horizon (17 May and 25 July), where they differ by 7 to 24 minutes. Both mark the polar night from 28 November to 14 January and the midnight sun from 18 May. They end it one day apart (24 or 25 July). Values are rounded to 0.01 hour. The full daily table is easy to regenerate from the USNO link.

### zoom-line

- **Identity:** `zoom-line`, Zoom Line, type `zoomline`, builder `zoomLine`.
- **Topic:** Monthly sunspot numbers since 1997 from two independent counts: the international number from Brussels and NOAA's own count. The two lines trace two solar cycles and almost overlap, which makes the second source visible in the chart itself.
- **Suggested copy:**
  - Caption: "Two observatories count the same sunspots" (41 characters)
  - Subtitle: `Source: SILSO (Royal Observatory of Belgium), NOAA SWPC`
  - X-axis: "Month"; y-axis: "Sunspot number"
- **Data:** 359 months, January 1997 to November 2026.

```json
{
  "categories": [
    "1997-01", "1997-02", "1997-03", "1997-04", "1997-05", "1997-06", "1997-07", "1997-08", "1997-09",
    "1997-10", "1997-11", "1997-12", "1998-01", "1998-02", "1998-03", "1998-04", "1998-05", "1998-06",
    "1998-07", "1998-08", "1998-09", "1998-10", "1998-11", "1998-12", "1999-01", "1999-02", "1999-03",
    "1999-04", "1999-05", "1999-06", "1999-07", "1999-08", "1999-09", "1999-10", "1999-11", "1999-12",
    "2000-01", "2000-02", "2000-03", "2000-04", "2000-05", "2000-06", "2000-07", "2000-08", "2000-09",
    "2000-10", "2000-11", "2000-12", "2001-01", "2001-02", "2001-03", "2001-04", "2001-05", "2001-06",
    "2001-07", "2001-08", "2001-09", "2001-10", "2001-11", "2001-12", "2002-01", "2002-02", "2002-03",
    "2002-04", "2002-05", "2002-06", "2002-07", "2002-08", "2002-09", "2002-10", "2002-11", "2002-12",
    "2003-01", "2003-02", "2003-03", "2003-04", "2003-05", "2003-06", "2003-07", "2003-08", "2003-09",
    "2003-10", "2003-11", "2003-12", "2004-01", "2004-02", "2004-03", "2004-04", "2004-05", "2004-06",
    "2004-07", "2004-08", "2004-09", "2004-10", "2004-11", "2004-12", "2005-01", "2005-02", "2005-03",
    "2005-04", "2005-05", "2005-06", "2005-07", "2005-08", "2005-09", "2005-10", "2005-11", "2005-12",
    "2006-01", "2006-02", "2006-03", "2006-04", "2006-05", "2006-06", "2006-07", "2006-08", "2006-09",
    "2006-10", "2006-11", "2006-12", "2007-01", "2007-02", "2007-03", "2007-04", "2007-05", "2007-06",
    "2007-07", "2007-08", "2007-09", "2007-10", "2007-11", "2007-12", "2008-01", "2008-02", "2008-03",
    "2008-04", "2008-05", "2008-06", "2008-07", "2008-08", "2008-09", "2008-10", "2008-11", "2008-12",
    "2009-01", "2009-02", "2009-03", "2009-04", "2009-05", "2009-06", "2009-07", "2009-08", "2009-09",
    "2009-10", "2009-11", "2009-12", "2010-01", "2010-02", "2010-03", "2010-04", "2010-05", "2010-06",
    "2010-07", "2010-08", "2010-09", "2010-10", "2010-11", "2010-12", "2011-01", "2011-02", "2011-03",
    "2011-04", "2011-05", "2011-06", "2011-07", "2011-08", "2011-09", "2011-10", "2011-11", "2011-12",
    "2012-01", "2012-02", "2012-03", "2012-04", "2012-05", "2012-06", "2012-07", "2012-08", "2012-09",
    "2012-10", "2012-11", "2012-12", "2013-01", "2013-02", "2013-03", "2013-04", "2013-05", "2013-06",
    "2013-07", "2013-08", "2013-09", "2013-10", "2013-11", "2013-12", "2014-01", "2014-02", "2014-03",
    "2014-04", "2014-05", "2014-06", "2014-07", "2014-08", "2014-09", "2014-10", "2014-11", "2014-12",
    "2015-01", "2015-02", "2015-03", "2015-04", "2015-05", "2015-06", "2015-07", "2015-08", "2015-09",
    "2015-10", "2015-11", "2015-12", "2016-01", "2016-02", "2016-03", "2016-04", "2016-05", "2016-06",
    "2016-07", "2016-08", "2016-09", "2016-10", "2016-11", "2016-12", "2017-01", "2017-02", "2017-03",
    "2017-04", "2017-05", "2017-06", "2017-07", "2017-08", "2017-09", "2017-10", "2017-11", "2017-12",
    "2018-01", "2018-02", "2018-03", "2018-04", "2018-05", "2018-06", "2018-07", "2018-08", "2018-09",
    "2018-10", "2018-11", "2018-12", "2019-01", "2019-02", "2019-03", "2019-04", "2019-05", "2019-06",
    "2019-07", "2019-08", "2019-09", "2019-10", "2019-11", "2019-12", "2020-01", "2020-02", "2020-03",
    "2020-04", "2020-05", "2020-06", "2020-07", "2020-08", "2020-09", "2020-10", "2020-11", "2020-12",
    "2021-01", "2021-02", "2021-03", "2021-04", "2021-05", "2021-06", "2021-07", "2021-08", "2021-09",
    "2021-10", "2021-11", "2021-12", "2022-01", "2022-02", "2022-03", "2022-04", "2022-05", "2022-06",
    "2022-07", "2022-08", "2022-09", "2022-10", "2022-11", "2022-12", "2023-01", "2023-02", "2023-03",
    "2023-04", "2023-05", "2023-06", "2023-07", "2023-08", "2023-09", "2023-10", "2023-11", "2023-12",
    "2024-01", "2024-02", "2024-03", "2024-04", "2024-05", "2024-06", "2024-07", "2024-08", "2024-09",
    "2024-10", "2024-11", "2024-12", "2025-01", "2025-02", "2025-03", "2025-04", "2025-05", "2025-06",
    "2025-07", "2025-08", "2025-09", "2025-10", "2025-11", "2025-12", "2026-01", "2026-02", "2026-03",
    "2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"
  ],
  "series": [
    {
      "name": "International sunspot number (SILSO)",
      "values": [
        7.4, 11.0, 12.1, 23.0, 25.4, 20.8, 12.9, 35.7, 59.7, 32.8, 50.4, 55.5, 44.5, 50.2, 82.0, 70.6,
        74.0, 90.5, 96.7, 121.1, 132.0, 78.5, 97.3, 119.2, 86.0, 98.0, 103.5, 93.6, 149.6, 207.2, 173.5,
        142.3, 106.3, 168.7, 188.3, 116.8, 133.1, 165.7, 217.7, 191.5, 165.9, 188.0, 244.3, 180.5, 156.0,
        141.6, 158.1, 143.3, 142.6, 121.5, 165.8, 161.7, 142.1, 202.9, 123.0, 161.5, 238.2, 194.1, 176.6,
        213.4, 184.6, 170.2, 147.1, 186.9, 187.5, 128.8, 161.0, 175.6, 187.9, 151.2, 147.2, 135.3, 133.5,
        75.7, 100.7, 97.9, 86.8, 118.7, 128.3, 115.4, 78.5, 97.8, 82.9, 72.2, 60.6, 74.6, 74.8, 59.2, 72.8,
        66.5, 83.8, 69.7, 48.8, 74.2, 70.1, 28.9, 48.1, 43.5, 39.6, 38.7, 61.9, 56.8, 62.4, 60.5, 37.2,
        13.2, 27.5, 59.3, 20.9, 5.7, 17.3, 50.3, 37.2, 24.5, 22.2, 20.8, 23.7, 14.9, 35.7, 22.3, 29.3,
        18.4, 7.2, 5.4, 19.5, 21.3, 15.1, 9.8, 4.0, 1.5, 2.8, 17.3, 4.1, 2.9, 15.5, 3.6, 4.6, 5.2, 0.6,
        0.3, 1.2, 4.2, 6.6, 1.0, 1.3, 1.2, 0.6, 1.2, 2.9, 6.3, 5.5, 0.0, 7.1, 7.7, 6.9, 16.3, 19.5, 28.5,
        24.0, 10.4, 13.9, 18.8, 25.2, 29.6, 36.4, 33.6, 34.4, 24.5, 27.3, 48.3, 78.6, 76.1, 58.2, 56.1,
        64.5, 65.8, 120.1, 125.7, 139.1, 109.3, 94.4, 47.8, 86.6, 85.9, 96.5, 92.0, 100.1, 94.8, 93.7,
        76.5, 87.6, 56.8, 96.1, 60.9, 78.3, 107.3, 120.2, 76.7, 86.2, 91.8, 54.5, 114.4, 113.9, 124.2,
        117.0, 146.1, 128.7, 112.5, 112.5, 102.9, 100.2, 106.9, 130.0, 90.0, 103.6, 112.9, 93.0, 66.7,
        54.5, 75.3, 88.8, 66.5, 65.8, 64.4, 78.6, 63.6, 62.2, 58.0, 57.0, 56.4, 54.1, 37.9, 51.5, 20.5,
        32.4, 50.2, 44.6, 33.4, 21.4, 18.5, 26.1, 26.4, 17.7, 32.3, 18.9, 19.2, 17.8, 32.6, 43.7, 13.2,
        5.7, 8.2, 6.8, 10.7, 2.5, 8.9, 13.1, 15.6, 1.6, 8.7, 3.3, 4.9, 4.9, 3.1, 7.7, 0.8, 9.4, 9.1, 9.9,
        1.2, 0.9, 0.5, 1.1, 0.4, 0.5, 1.5, 6.2, 0.2, 1.5, 5.2, 0.2, 5.8, 6.1, 7.5, 0.6, 14.6, 34.5, 23.1,
        10.4, 8.2, 17.2, 24.5, 21.2, 25.0, 34.3, 22.0, 51.3, 37.4, 34.8, 67.5, 55.3, 60.9, 78.6, 84.0,
        96.5, 70.3, 91.4, 74.6, 96.0, 95.5, 80.5, 112.8, 144.4, 111.3, 123.3, 97.6, 137.4, 160.5, 160.0,
        114.8, 134.2, 99.9, 107.1, 113.5, 126.0, 123.0, 103.7, 137.0, 172.1, 164.1, 196.8, 216.0, 141.1,
        165.8, 154.1, 154.6, 137.0, 155.7, 134.2, 141.4, 78.5, 114.6, 125.9, 133.7, 129.7, 114.8, 91.7,
        124.2, 115.0, 77.4, 86.6, 79.0, 101.8, 93.3, 78.1, 76.0, 60.3, 45.7, 67.0
      ]
    },
    {
      "name": "NOAA SWPC sunspot number",
      "values": [
        8.7, 11.3, 13.7, 24.5, 29.6, 22.1, 17.0, 36.1, 59.3, 33.6, 53.5, 58.3, 51.8, 54.4, 81.8, 73.6,
        74.3, 93.6, 98.3, 118.6, 119.0, 77.0, 99.5, 120.8, 94.3, 93.4, 100.5, 92.9, 140.6, 208.0, 169.2,
        136.1, 107.4, 167.7, 199.3, 123.5, 140.8, 161.9, 203.6, 193.4, 188.8, 190.1, 236.7, 167.0, 157.9,
        138.9, 149.9, 146.4, 142.7, 131.0, 166.7, 163.6, 135.1, 196.7, 124.6, 159.4, 229.1, 197.0, 178.6,
        217.6, 189.0, 194.5, 153.1, 194.9, 204.1, 146.0, 183.4, 191.0, 206.4, 153.9, 159.8, 144.8, 150.0,
        87.9, 119.7, 114.3, 89.6, 118.4, 132.8, 114.3, 82.6, 118.9, 103.0, 75.7, 62.3, 75.6, 81.0, 59.3,
        77.3, 77.0, 87.8, 69.5, 50.0, 77.9, 70.5, 34.7, 52.0, 45.4, 41.0, 41.5, 65.3, 59.8, 68.7, 65.6,
        39.2, 13.0, 32.2, 62.6, 26.7, 5.2, 21.3, 55.2, 39.6, 24.4, 23.1, 22.8, 25.2, 15.8, 31.5, 22.2,
        28.2, 17.3, 9.8, 6.9, 19.8, 20.7, 15.6, 9.9, 4.8, 1.3, 2.5, 16.3, 5.2, 3.9, 15.9, 4.9, 5.7, 4.3,
        1.1, 0.0, 1.5, 5.2, 6.8, 1.3, 2.8, 2.5, 0.8, 1.3, 4.0, 6.6, 5.1, 0.4, 6.7, 7.0, 7.7, 15.8, 21.3,
        31.0, 25.2, 11.2, 20.0, 18.0, 23.1, 28.2, 35.7, 35.0, 36.2, 22.0, 32.2, 53.5, 81.1, 81.7, 61.8,
        55.5, 66.7, 66.0, 106.4, 116.1, 131.8, 104.7, 90.1, 48.5, 77.5, 84.1, 98.7, 88.6, 99.6, 85.8, 84.0,
        73.5, 89.2, 60.4, 99.9, 60.1, 81.1, 112.8, 125.6, 80.2, 86.2, 90.2, 55.0, 127.2, 125.7, 118.3,
        126.0, 174.6, 141.1, 130.6, 116.8, 107.8, 113.6, 106.2, 127.4, 92.1, 101.9, 120.0, 101.3, 70.7,
        61.7, 72.6, 83.0, 77.4, 68.5, 61.7, 72.5, 59.6, 61.9, 54.1, 50.5, 56.1, 40.9, 39.3, 48.9, 17.4,
        32.1, 50.4, 37.4, 29.1, 22.4, 17.1, 23.6, 22.1, 15.6, 30.5, 17.0, 18.0, 14.6, 25.0, 42.3, 12.9,
        5.4, 6.4, 5.8, 11.5, 2.4, 6.8, 13.1, 14.5, 0.3, 8.4, 2.7, 4.5, 3.9, 3.5, 8.3, 0.0, 9.1, 8.5, 10.0,
        1.9, 0.7, 0.7, 0.8, 0.7, 0.8, 1.9, 5.9, 0.4, 1.2, 4.8, 0.0, 5.9, 6.5, 7.8, 0.8, 13.2, 29.0, 22.5,
        11.1, 8.4, 17.0, 24.8, 20.0, 24.4, 35.9, 22.8, 51.9, 36.6, 36.0, 69.4, 57.0, 65.6, 69.1, 76.4,
        92.5, 71.5, 93.0, 69.7, 82.2, 85.3, 65.1, 110.0, 133.3, 126.8, 108.5, 93.7, 125.8, 140.6, 143.7,
        99.9, 129.9, 94.9, 105.9, 113.7, 121.8, 116.6, 103.1, 141.1, 146.3, 157.1, 190.3, 203.1, 148.0,
        159.4, 145.0, 134.9, 145.2, 152.6, 127.7, 124.1, 82.6, 106.8, 120.8, 133.7, 128.6, 107.1, 88.6,
        118.3, 119.2, 73.5, 89.9, 91.6, 99.5, 104.5, 80.8, 81.3, 68.7, 61.7, 73.1
      ]
    }
  ]
}
```

- **Sources:**
  - https://www.sidc.be/SILSO/INFO/snmtotcsv.php (SILSO, Royal Observatory of Belgium, monthly mean total sunspot number V2.0, CSV): the first series. Read 2026-12-23.
  - https://services.swpc.noaa.gov/json/solar-cycle/observed-solar-cycle-indices.json (NOAA SWPC, field `observed_swpc_ssn`): the second series, counted from NOAA's own observatory network. Read 2026-12-23.
- **Notes:** The counts are independent and correlate at 0.993. NOAA's runs about 1% higher on average, with bigger gaps in some months. In February 2014, for example, it read 174.6 against SILSO's 146.1. The highest monthly SILSO value in this cycle was 216.0 in August 2024. November 2026 is provisional in both. The NOAA file also carries SILSO's number in its `ssn` field; that is a copy, so it was not used as a second source.

### zoom-line-dual-axis

- **Identity:** `zoom-line-dual-axis`, Zoom Line, Dual Axis, type `zoomlinedy`, builder `zoomLine`.
- **Topic:** The euro and the yen against the US dollar, month by month since late 2004. Two currencies on two scales: about one dollar per euro, and about a hundred yen per dollar. Zooming in shows each long swing, from the euro's high in July 2008 to the yen's weakest month, July 2026.
- **Topic changed on 23 December 2026.** Sunspots and the Sun's radio flux were used here before. Each of those measures has only one producer, so neither could have a second source. Two central banks fix these exchange rates independently every working day.
- **Suggested copy:**
  - Caption: "Euro and yen against the dollar, monthly, 2004–2026" (51 characters)
  - Subtitle: `Source: ECB, Federal Reserve Board`
  - Primary y-axis: "US dollars per euro"; secondary y-axis: "Yen per US dollar"
  - Four decimals for the euro, two for the yen.
- **Data:** 265 months, November 2004 to November 2026, monthly averages. The euro series is the European Central Bank's; the yen series is the Federal Reserve Board's.

```json
{
  "categories": [
    "2004-11", "2004-12", "2005-01", "2005-02", "2005-03", "2005-04", "2005-05", "2005-06", "2005-07",
    "2005-08", "2005-09", "2005-10", "2005-11", "2005-12", "2006-01", "2006-02", "2006-03", "2006-04",
    "2006-05", "2006-06", "2006-07", "2006-08", "2006-09", "2006-10", "2006-11", "2006-12", "2007-01",
    "2007-02", "2007-03", "2007-04", "2007-05", "2007-06", "2007-07", "2007-08", "2007-09", "2007-10",
    "2007-11", "2007-12", "2008-01", "2008-02", "2008-03", "2008-04", "2008-05", "2008-06", "2008-07",
    "2008-08", "2008-09", "2008-10", "2008-11", "2008-12", "2009-01", "2009-02", "2009-03", "2009-04",
    "2009-05", "2009-06", "2009-07", "2009-08", "2009-09", "2009-10", "2009-11", "2009-12", "2010-01",
    "2010-02", "2010-03", "2010-04", "2010-05", "2010-06", "2010-07", "2010-08", "2010-09", "2010-10",
    "2010-11", "2010-12", "2011-01", "2011-02", "2011-03", "2011-04", "2011-05", "2011-06", "2011-07",
    "2011-08", "2011-09", "2011-10", "2011-11", "2011-12", "2012-01", "2012-02", "2012-03", "2012-04",
    "2012-05", "2012-06", "2012-07", "2012-08", "2012-09", "2012-10", "2012-11", "2012-12", "2013-01",
    "2013-02", "2013-03", "2013-04", "2013-05", "2013-06", "2013-07", "2013-08", "2013-09", "2013-10",
    "2013-11", "2013-12", "2014-01", "2014-02", "2014-03", "2014-04", "2014-05", "2014-06", "2014-07",
    "2014-08", "2014-09", "2014-10", "2014-11", "2014-12", "2015-01", "2015-02", "2015-03", "2015-04",
    "2015-05", "2015-06", "2015-07", "2015-08", "2015-09", "2015-10", "2015-11", "2015-12", "2016-01",
    "2016-02", "2016-03", "2016-04", "2016-05", "2016-06", "2016-07", "2016-08", "2016-09", "2016-10",
    "2016-11", "2016-12", "2017-01", "2017-02", "2017-03", "2017-04", "2017-05", "2017-06", "2017-07",
    "2017-08", "2017-09", "2017-10", "2017-11", "2017-12", "2018-01", "2018-02", "2018-03", "2018-04",
    "2018-05", "2018-06", "2018-07", "2018-08", "2018-09", "2018-10", "2018-11", "2018-12", "2019-01",
    "2019-02", "2019-03", "2019-04", "2019-05", "2019-06", "2019-07", "2019-08", "2019-09", "2019-10",
    "2019-11", "2019-12", "2020-01", "2020-02", "2020-03", "2020-04", "2020-05", "2020-06", "2020-07",
    "2020-08", "2020-09", "2020-10", "2020-11", "2020-12", "2021-01", "2021-02", "2021-03", "2021-04",
    "2021-05", "2021-06", "2021-07", "2021-08", "2021-09", "2021-10", "2021-11", "2021-12", "2022-01",
    "2022-02", "2022-03", "2022-04", "2022-05", "2022-06", "2022-07", "2022-08", "2022-09", "2022-10",
    "2022-11", "2022-12", "2023-01", "2023-02", "2023-03", "2023-04", "2023-05", "2023-06", "2023-07",
    "2023-08", "2023-09", "2023-10", "2023-11", "2023-12", "2024-01", "2024-02", "2024-03", "2024-04",
    "2024-05", "2024-06", "2024-07", "2024-08", "2024-09", "2024-10", "2024-11", "2024-12", "2025-01",
    "2025-02", "2025-03", "2025-04", "2025-05", "2025-06", "2025-07", "2025-08", "2025-09", "2025-10",
    "2025-11", "2025-12", "2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07",
    "2026-08", "2026-09", "2026-10", "2026-11"
  ],
  "series": [
    {
      "name": "US dollars per euro (ECB)",
      "values": [
        1.2991, 1.3408, 1.3119, 1.3014, 1.3201, 1.2938, 1.2694, 1.2165, 1.2037, 1.2292, 1.2256, 1.2015, 1.1786, 1.1856,
        1.2103, 1.1938, 1.202, 1.2271, 1.277, 1.265, 1.2684, 1.2811, 1.2727, 1.2611, 1.2881, 1.3213, 1.2999, 1.3074,
        1.3242, 1.3516, 1.3511, 1.3419, 1.3716, 1.3622, 1.3896, 1.4227, 1.4684, 1.457, 1.4718, 1.4748, 1.5527, 1.5751,
        1.5557, 1.5553, 1.577, 1.4975, 1.4369, 1.3322, 1.2732, 1.3449, 1.3239, 1.2785, 1.305, 1.319, 1.365, 1.4016,
        1.4088, 1.4268, 1.4562, 1.4816, 1.4914, 1.4614, 1.4272, 1.3686, 1.3569, 1.3406, 1.2565, 1.2208, 1.277, 1.2894,
        1.3067, 1.3898, 1.3661, 1.322, 1.336, 1.3649, 1.3999, 1.4442, 1.4349, 1.4388, 1.4264, 1.4343, 1.377, 1.3706,
        1.3556, 1.3179, 1.2905, 1.3224, 1.3201, 1.3162, 1.2789, 1.2526, 1.2288, 1.24, 1.2856, 1.2974, 1.2828, 1.3119,
        1.3288, 1.3359, 1.2964, 1.3026, 1.2982, 1.3189, 1.308, 1.331, 1.3348, 1.3635, 1.3493, 1.3704, 1.361, 1.3659,
        1.3823, 1.3813, 1.3732, 1.3592, 1.3539, 1.3316, 1.2901, 1.2673, 1.2472, 1.2331, 1.1621, 1.135, 1.0838, 1.0779,
        1.115, 1.1213, 1.0996, 1.1139, 1.1221, 1.1235, 1.0736, 1.0877, 1.086, 1.1093, 1.11, 1.1339, 1.1311, 1.1229,
        1.1069, 1.1212, 1.1212, 1.1026, 1.0799, 1.0543, 1.0614, 1.0643, 1.0685, 1.0723, 1.1058, 1.1229, 1.1511, 1.1807,
        1.1915, 1.1756, 1.1738, 1.1836, 1.22, 1.2348, 1.2336, 1.2276, 1.1812, 1.1678, 1.1686, 1.1549, 1.1659, 1.1484,
        1.1367, 1.1384, 1.1416, 1.1351, 1.1302, 1.1238, 1.1185, 1.1293, 1.1218, 1.1126, 1.1004, 1.1053, 1.1051, 1.1113,
        1.11, 1.0905, 1.1063, 1.0862, 1.0902, 1.1255, 1.1463, 1.1828, 1.1792, 1.1775, 1.1838, 1.217, 1.2171, 1.2098,
        1.1899, 1.1979, 1.2146, 1.2047, 1.1822, 1.1772, 1.177, 1.1601, 1.1414, 1.1304, 1.1314, 1.1342, 1.1019, 1.0819,
        1.0578, 1.0566, 1.0179, 1.0128, 0.9904, 0.9826, 1.0201, 1.0589, 1.0769, 1.0715, 1.0706, 1.0968, 1.0868, 1.084,
        1.1058, 1.0909, 1.0684, 1.0563, 1.0808, 1.0903, 1.0905, 1.0795, 1.0872, 1.0728, 1.0812, 1.0759, 1.0844, 1.1012,
        1.1106, 1.0904, 1.063, 1.0479, 1.0354, 1.0413, 1.0807, 1.1214, 1.1278, 1.1516, 1.1677, 1.1631, 1.1732, 1.163,
        1.156, 1.1709, 1.1738, 1.1824, 1.1558, 1.1706, 1.1673, 1.1518, 1.1417, 1.1593, 1.1513, 1.1202, 1.1064
      ]
    },
    {
      "name": "Yen per US dollar (Fed)",
      "parentYAxis": "S",
      "values": [
        104.7, 103.81, 103.34, 104.94, 105.25, 107.19, 106.6, 108.75, 111.95, 110.61, 111.24, 114.87, 118.45, 118.46,
        115.48, 117.86, 117.28, 117.07, 111.73, 114.62, 115.77, 115.92, 117.21, 118.61, 117.32, 117.32, 120.45, 120.5,
        117.26, 118.93, 120.77, 122.69, 121.41, 116.73, 115.04, 115.87, 111.07, 112.45, 107.82, 107.03, 100.76, 102.68,
        104.36, 106.92, 106.85, 109.36, 106.57, 99.97, 96.97, 91.28, 90.12, 92.92, 97.86, 98.92, 96.64, 96.61,
        94.37, 94.9, 91.27, 90.37, 89.27, 89.95, 91.1, 90.14, 90.72, 93.45, 91.97, 90.81, 87.5, 85.37,
        84.36, 81.73, 82.52, 83.34, 82.62, 82.54, 81.65, 83.18, 81.13, 80.43, 79.24, 76.97, 76.8, 76.64,
        77.56, 77.8, 76.96, 78.47, 82.47, 81.25, 79.67, 79.32, 78.93, 78.69, 78.14, 79.01, 81.03, 83.79,
        89.06, 93.0, 94.77, 97.76, 100.92, 97.23, 99.67, 97.81, 99.21, 97.77, 100.07, 103.46, 103.76, 102.13,
        102.34, 102.46, 101.77, 102.06, 101.74, 102.94, 107.43, 108.03, 116.3, 119.32, 118.25, 118.76, 120.39, 119.51,
        120.8, 123.72, 123.31, 123.0, 120.15, 120.05, 122.64, 121.64, 118.23, 114.62, 112.93, 109.55, 108.85, 105.35,
        104.19, 101.24, 101.78, 103.91, 108.44, 116.0, 114.87, 112.91, 112.92, 110.09, 112.24, 110.91, 112.42, 109.83,
        110.78, 112.91, 112.82, 112.94, 110.87, 107.97, 106.05, 107.66, 109.69, 110.06, 111.52, 111.0, 112.1, 112.72,
        113.34, 112.2, 108.96, 110.44, 111.14, 111.64, 109.97, 108.07, 108.29, 106.19, 107.54, 108.14, 108.86, 109.1,
        109.27, 110.03, 107.67, 107.74, 107.2, 107.58, 106.68, 106.01, 105.59, 105.21, 104.41, 103.8, 103.79, 105.38,
        108.7, 109.04, 109.11, 110.11, 110.21, 109.85, 110.16, 113.12, 113.97, 113.83, 114.83, 115.28, 118.58, 126.37,
        128.85, 133.96, 136.71, 135.28, 143.28, 147.05, 142.44, 134.91, 130.45, 133.05, 133.66, 133.47, 137.05, 141.36,
        140.94, 144.78, 147.84, 149.59, 149.68, 143.98, 146.29, 149.62, 149.82, 153.89, 155.87, 157.86, 157.52, 146.26,
        142.95, 149.89, 153.71, 153.81, 156.48, 151.57, 149.06, 144.13, 144.88, 144.48, 147.2, 147.48, 147.86, 151.35,
        155.14, 155.91, 156.65, 155.1, 158.68, 159.12, 158.15, 160.77, 162.33, 158.85, 156.42, 157.97, 158.95
      ]
    }
  ]
}
```

- **Sources** (all read 2026-12-23):
  - https://data-api.ecb.europa.eu/service/data/EXR/M.USD.EUR.SP00.A?format=csvdata&startPeriod=2004-11&endPeriod=2026-12 (European Central Bank, euro reference rates, monthly averages). The euro series. The ECB fixes its rates around 14:10 CET each working day.
  - https://data-api.ecb.europa.eu/service/data/EXR/M.JPY.EUR.SP00.A?format=csvdata&detail=dataonly&startPeriod=2004-11-01&endPeriod=2026-12-31 and the daily series `D.USD.EUR.SP00.A` and `D.JPY.EUR.SP00.A` (ECB). The yen per dollar check, as a cross rate of the two euro rates.
  - https://www.federalreserve.gov/datadownload/Output.aspx?rel=H10&series=c5d6e0edf324b2fb28d73bcacafaaa02&lastobs=300&from=&to=&filetype=csv&label=include&layout=seriescolumn&type=package (Federal Reserve Board, H.10 and G.5 releases, monthly averages of the noon buying rates in New York; columns `RXI$US_N.M.EU` and `RXI_N.M.JA`). The yen series, and the dollars per euro check. November 2026 was published on 8 December 2026.
  - https://www.ecb.europa.eu/stats/ecb_statistics/governance_and_quality_framework/html/usage_policy.en.html (ECB reuse policy: free reuse, including commercial, with the source quoted) and https://www.federalreserve.gov/disclaimer.htm (Federal Reserve Board: public domain, cite the Board).
- **Notes:**
  - **The two banks agree within 0.5% in every month.** For the euro the median gap is 0.05% and the largest is 0.46% (December 2008). For the yen the median gap is 0.05% and the largest is 0.40% (February 2009). The largest gaps fall in the fast-moving months of 2008 and 2009, because the two banks fix their rates hours apart.
  - **Headline months,** the same in both sources:

    | Fact | Month | ECB | Federal Reserve |
    | --- | --- | --- | --- |
    | Euro's highest monthly average | July 2008 | 1.5770 | 1.5759 |
    | Euro's lowest monthly average | October 2022 | 0.9826 | 0.9853 |
    | Yen's strongest month | October 2011 | 76.65 | 76.64 |
    | Yen's weakest month | July 2026 | 162.51 | 162.33 |

  - Ends of the series: the euro moves from 1.2991 (November 2004) to 1.1064 (November 2026), and the yen from 104.70 to 158.95 per dollar.
  - The ECB asks users to quote it as the source and not to change its figures; rounding to four decimals is only presentation. The ECB also says its reference rates are for information only.
  - Keep the copy neutral: describe the swings, not their causes.
  - The categories are the same 265 months the builder already uses for this demo.

### waterfall

- **Identity:** `waterfall`, Waterfall, type `waterfall2d`, builder `waterfall`.
- **Topic:** How Britain's electricity changed from 2012, its last big coal year, to 2025, its first full year with no coal power. Fossil fuels and nuclear step down, and renewables step up. A bridge shows each change on the way to the new total.
- **Suggested copy:**
  - Caption: "What replaced coal in Britain's power" (37 characters)
  - Subtitle: `Source: DESNZ (DUKES), Ember`
  - Y-axis: "Electricity generated (TWh)"; number suffix " TWh"
- **Data:** UK generation, TWh. The first bar is the 2012 total and the last is the 2025 total (`isSum`).

```json
{
  "unit": "TWh",
  "data": [
    { "label": "2012 generation", "value": 363.6 },
    { "label": "Coal", "value": -143.2 },
    { "label": "Gas", "value": -7.0 },
    { "label": "Nuclear", "value": -34.5 },
    { "label": "Wind", "value": 66.6 },
    { "label": "Solar", "value": 18.7 },
    { "label": "Bioenergy", "value": 26.4 },
    { "label": "Hydro", "value": 0.1 },
    { "label": "Other", "value": 2.9 },
    { "label": "2025 generation", "isSum": "1" }
  ]
}
```

- **Sources:**
  - https://assets.publishing.service.gov.uk/media/5a8021a3ed915d74e622ca6f/Electricity_generation_and_supply_figures_for_Scotland__Wales__Northern_Ireland_and_England__2011_to_2014.pdf (DECC, now DESNZ, Table 2 from DUKES): UK 2012 generation by fuel, the start of the bridge. Coal made 143,156 GWh of the 363,579 GWh total. Read 2026-12-23.
  - https://assets.publishing.service.gov.uk/media/6aba96e8997a4b2950ccf02c/DUKES_2026_Chapter_5.pdf (DESNZ, DUKES 2026, chapter 5): 2025 generation by fuel, the end of the bridge. The total was 293.6 TWh, with no coal at all for the first time. Read 2026-12-23.
  - https://files.ember-energy.org/public-downloads/generation/outputs/release_generation_yearly_global.csv (Ember yearly electricity data): its own 2012 and 2025 series, for example 363.87 TWh in 2012 and 293.66 TWh in 2025. Read 2026-12-23.
- **Notes:** Ember compiles its own series, and it differs slightly from DESNZ (for example solar 19.4 against 20.1 TWh in 2025), so it is not a copy. All values agree within about 3%. The 2012 split between wind (19.8) and solar (1.35) is Ember's, because DESNZ publishes the two together for that year; their sum matches DESNZ exactly. "Other" is everything else, mostly oil and pumped storage (8.7 TWh in 2012 and 11.6 in 2025). It absorbs 0.1 TWh of rounding so the bridge lands on 293.6. The total fell partly because Britain imports more power and uses less, so say "generated", not "used".

### area-range

- **Identity:** `area-range`, Area Range, type `timeseries`, variant `arearange` (builder `temperatureRange("area-range")`).
- **Topic:** Sunrise to sunset in Ushuaia, Argentina, the southernmost city, through 2026. The band is the day itself: wide in December, narrow in June. Its edges show that sunrise and sunset do not move in step.
- **Suggested copy:**
  - Caption: "Sunrise to sunset in Ushuaia, 2026" (34 characters)
  - Subtitle: `Source: US Naval Observatory, timeanddate.com`
  - Y-axis: "Time of day (hours, local)"
- **Data:** `[date, sunrise, sunset]` in decimal hours of local time (UTC−3), every day of 2026. Schema: `Date`, `Low` (sunrise), `High` (sunset).

```json
{
  "schema": [
    { "name": "Date", "type": "date", "format": "%Y-%m-%d" },
    { "name": "Low", "type": "number" },
    { "name": "High", "type": "number" }
  ],
  "rows": [
    ["2026-01-01",  5.02,  22.2],
    ["2026-01-02",  5.03,  22.2],
    ["2026-01-03",  5.05,  22.2],
    ["2026-01-04",  5.08,  22.18],
    ["2026-01-05",  5.1,  22.18],
    ["2026-01-06",  5.12,  22.17],
    ["2026-01-07",  5.15,  22.15],
    ["2026-01-08",  5.17,  22.15],
    ["2026-01-09",  5.2,  22.13],
    ["2026-01-10",  5.23,  22.12],
    ["2026-01-11",  5.25,  22.1],
    ["2026-01-12",  5.28,  22.08],
    ["2026-01-13",  5.32,  22.07],
    ["2026-01-14",  5.35,  22.05],
    ["2026-01-15",  5.37,  22.03],
    ["2026-01-16",  5.4,  22.02],
    ["2026-01-17",  5.43,  21.98],
    ["2026-01-18",  5.47,  21.97],
    ["2026-01-19",  5.5,  21.95],
    ["2026-01-20",  5.53,  21.92],
    ["2026-01-21",  5.57,  21.9],
    ["2026-01-22",  5.6,  21.87],
    ["2026-01-23",  5.63,  21.85],
    ["2026-01-24",  5.67,  21.82],
    ["2026-01-25",  5.7,  21.8],
    ["2026-01-26",  5.73,  21.77],
    ["2026-01-27",  5.77,  21.73],
    ["2026-01-28",  5.8,  21.72],
    ["2026-01-29",  5.83,  21.68],
    ["2026-01-30",  5.88,  21.65],
    ["2026-01-31",  5.92,  21.62],
    ["2026-02-01",  5.95,  21.58],
    ["2026-02-02",  5.98,  21.55],
    ["2026-02-03",  6.02,  21.53],
    ["2026-02-04",  6.05,  21.5],
    ["2026-02-05",  6.08,  21.47],
    ["2026-02-06",  6.13,  21.43],
    ["2026-02-07",  6.17,  21.38],
    ["2026-02-08",  6.2,  21.35],
    ["2026-02-09",  6.23,  21.32],
    ["2026-02-10",  6.27,  21.28],
    ["2026-02-11",  6.3,  21.25],
    ["2026-02-12",  6.35,  21.22],
    ["2026-02-13",  6.38,  21.18],
    ["2026-02-14",  6.42,  21.13],
    ["2026-02-15",  6.45,  21.1],
    ["2026-02-16",  6.48,  21.07],
    ["2026-02-17",  6.52,  21.03],
    ["2026-02-18",  6.55,  20.98],
    ["2026-02-19",  6.6,  20.95],
    ["2026-02-20",  6.63,  20.92],
    ["2026-02-21",  6.67,  20.87],
    ["2026-02-22",  6.7,  20.83],
    ["2026-02-23",  6.73,  20.8],
    ["2026-02-24",  6.77,  20.75],
    ["2026-02-25",  6.8,  20.72],
    ["2026-02-26",  6.83,  20.67],
    ["2026-02-27",  6.87,  20.63],
    ["2026-02-28",  6.9,  20.6],
    ["2026-03-01",  6.93,  20.55],
    ["2026-03-02",  6.98,  20.52],
    ["2026-03-03",  7.02,  20.47],
    ["2026-03-04",  7.05,  20.43],
    ["2026-03-05",  7.08,  20.38],
    ["2026-03-06",  7.12,  20.35],
    ["2026-03-07",  7.15,  20.3],
    ["2026-03-08",  7.18,  20.27],
    ["2026-03-09",  7.22,  20.22],
    ["2026-03-10",  7.25,  20.18],
    ["2026-03-11",  7.28,  20.13],
    ["2026-03-12",  7.32,  20.1],
    ["2026-03-13",  7.35,  20.05],
    ["2026-03-14",  7.38,  20.02],
    ["2026-03-15",  7.42,  19.97],
    ["2026-03-16",  7.45,  19.93],
    ["2026-03-17",  7.48,  19.88],
    ["2026-03-18",  7.52,  19.85],
    ["2026-03-19",  7.55,  19.8],
    ["2026-03-20",  7.58,  19.77],
    ["2026-03-21",  7.6,  19.72],
    ["2026-03-22",  7.63,  19.67],
    ["2026-03-23",  7.67,  19.63],
    ["2026-03-24",  7.7,  19.58],
    ["2026-03-25",  7.73,  19.55],
    ["2026-03-26",  7.77,  19.5],
    ["2026-03-27",  7.8,  19.47],
    ["2026-03-28",  7.83,  19.42],
    ["2026-03-29",  7.87,  19.38],
    ["2026-03-30",  7.9,  19.33],
    ["2026-03-31",  7.93,  19.3],
    ["2026-04-01",  7.97,  19.25],
    ["2026-04-02",  8.0,  19.22],
    ["2026-04-03",  8.02,  19.17],
    ["2026-04-04",  8.05,  19.13],
    ["2026-04-05",  8.08,  19.08],
    ["2026-04-06",  8.12,  19.05],
    ["2026-04-07",  8.15,  19.0],
    ["2026-04-08",  8.18,  18.97],
    ["2026-04-09",  8.22,  18.93],
    ["2026-04-10",  8.25,  18.88],
    ["2026-04-11",  8.28,  18.85],
    ["2026-04-12",  8.32,  18.8],
    ["2026-04-13",  8.33,  18.77],
    ["2026-04-14",  8.37,  18.73],
    ["2026-04-15",  8.4,  18.68],
    ["2026-04-16",  8.43,  18.65],
    ["2026-04-17",  8.47,  18.6],
    ["2026-04-18",  8.5,  18.57],
    ["2026-04-19",  8.53,  18.53],
    ["2026-04-20",  8.57,  18.5],
    ["2026-04-21",  8.6,  18.45],
    ["2026-04-22",  8.63,  18.42],
    ["2026-04-23",  8.65,  18.38],
    ["2026-04-24",  8.68,  18.33],
    ["2026-04-25",  8.72,  18.3],
    ["2026-04-26",  8.75,  18.27],
    ["2026-04-27",  8.78,  18.23],
    ["2026-04-28",  8.82,  18.2],
    ["2026-04-29",  8.85,  18.17],
    ["2026-04-30",  8.87,  18.13],
    ["2026-05-01",  8.9,  18.08],
    ["2026-05-02",  8.93,  18.05],
    ["2026-05-03",  8.97,  18.02],
    ["2026-05-04",  9.0,  17.98],
    ["2026-05-05",  9.03,  17.95],
    ["2026-05-06",  9.05,  17.93],
    ["2026-05-07",  9.08,  17.9],
    ["2026-05-08",  9.12,  17.87],
    ["2026-05-09",  9.15,  17.83],
    ["2026-05-10",  9.17,  17.8],
    ["2026-05-11",  9.2,  17.77],
    ["2026-05-12",  9.23,  17.75],
    ["2026-05-13",  9.27,  17.72],
    ["2026-05-14",  9.28,  17.68],
    ["2026-05-15",  9.32,  17.65],
    ["2026-05-16",  9.35,  17.63],
    ["2026-05-17",  9.37,  17.6],
    ["2026-05-18",  9.4,  17.58],
    ["2026-05-19",  9.43,  17.55],
    ["2026-05-20",  9.45,  17.53],
    ["2026-05-21",  9.48,  17.5],
    ["2026-05-22",  9.5,  17.48],
    ["2026-05-23",  9.53,  17.47],
    ["2026-05-24",  9.55,  17.43],
    ["2026-05-25",  9.58,  17.42],
    ["2026-05-26",  9.6,  17.4],
    ["2026-05-27",  9.63,  17.38],
    ["2026-05-28",  9.65,  17.37],
    ["2026-05-29",  9.67,  17.35],
    ["2026-05-30",  9.7,  17.33],
    ["2026-05-31",  9.72,  17.32],
    ["2026-06-01",  9.73,  17.3],
    ["2026-06-02",  9.75,  17.28],
    ["2026-06-03",  9.77,  17.27],
    ["2026-06-04",  9.8,  17.25],
    ["2026-06-05",  9.82,  17.25],
    ["2026-06-06",  9.83,  17.23],
    ["2026-06-07",  9.85,  17.22],
    ["2026-06-08",  9.87,  17.22],
    ["2026-06-09",  9.87,  17.2],
    ["2026-06-10",  9.88,  17.2],
    ["2026-06-11",  9.9,  17.2],
    ["2026-06-12",  9.92,  17.18],
    ["2026-06-13",  9.92,  17.18],
    ["2026-06-14",  9.93,  17.18],
    ["2026-06-15",  9.95,  17.18],
    ["2026-06-16",  9.95,  17.18],
    ["2026-06-17",  9.97,  17.18],
    ["2026-06-18",  9.97,  17.18],
    ["2026-06-19",  9.97,  17.18],
    ["2026-06-20",  9.98,  17.18],
    ["2026-06-21",  9.98,  17.18],
    ["2026-06-22",  9.98,  17.18],
    ["2026-06-23",  9.98,  17.2],
    ["2026-06-24",  9.98,  17.2],
    ["2026-06-25",  9.98,  17.22],
    ["2026-06-26",  9.98,  17.22],
    ["2026-06-27",  9.98,  17.23],
    ["2026-06-28",  9.98,  17.23],
    ["2026-06-29",  9.98,  17.25],
    ["2026-06-30",  9.97,  17.27],
    ["2026-07-01",  9.97,  17.27],
    ["2026-07-02",  9.97,  17.28],
    ["2026-07-03",  9.95,  17.3],
    ["2026-07-04",  9.95,  17.32],
    ["2026-07-05",  9.93,  17.33],
    ["2026-07-06",  9.92,  17.35],
    ["2026-07-07",  9.92,  17.37],
    ["2026-07-08",  9.9,  17.38],
    ["2026-07-09",  9.88,  17.4],
    ["2026-07-10",  9.87,  17.42],
    ["2026-07-11",  9.87,  17.43],
    ["2026-07-12",  9.85,  17.47],
    ["2026-07-13",  9.83,  17.48],
    ["2026-07-14",  9.82,  17.5],
    ["2026-07-15",  9.78,  17.52],
    ["2026-07-16",  9.77,  17.55],
    ["2026-07-17",  9.75,  17.57],
    ["2026-07-18",  9.73,  17.6],
    ["2026-07-19",  9.72,  17.62],
    ["2026-07-20",  9.68,  17.65],
    ["2026-07-21",  9.67,  17.67],
    ["2026-07-22",  9.63,  17.7],
    ["2026-07-23",  9.62,  17.72],
    ["2026-07-24",  9.58,  17.75],
    ["2026-07-25",  9.57,  17.77],
    ["2026-07-26",  9.53,  17.8],
    ["2026-07-27",  9.52,  17.82],
    ["2026-07-28",  9.48,  17.85],
    ["2026-07-29",  9.45,  17.88],
    ["2026-07-30",  9.43,  17.9],
    ["2026-07-31",  9.4,  17.93],
    ["2026-08-01",  9.37,  17.97],
    ["2026-08-02",  9.33,  17.98],
    ["2026-08-03",  9.3,  18.02],
    ["2026-08-04",  9.27,  18.05],
    ["2026-08-05",  9.25,  18.08],
    ["2026-08-06",  9.22,  18.1],
    ["2026-08-07",  9.18,  18.13],
    ["2026-08-08",  9.15,  18.17],
    ["2026-08-09",  9.12,  18.2],
    ["2026-08-10",  9.08,  18.22],
    ["2026-08-11",  9.03,  18.25],
    ["2026-08-12",  9.0,  18.28],
    ["2026-08-13",  8.97,  18.32],
    ["2026-08-14",  8.93,  18.33],
    ["2026-08-15",  8.9,  18.37],
    ["2026-08-16",  8.87,  18.4],
    ["2026-08-17",  8.83,  18.43],
    ["2026-08-18",  8.78,  18.47],
    ["2026-08-19",  8.75,  18.48],
    ["2026-08-20",  8.72,  18.52],
    ["2026-08-21",  8.67,  18.55],
    ["2026-08-22",  8.63,  18.58],
    ["2026-08-23",  8.6,  18.62],
    ["2026-08-24",  8.57,  18.63],
    ["2026-08-25",  8.52,  18.67],
    ["2026-08-26",  8.48,  18.7],
    ["2026-08-27",  8.43,  18.73],
    ["2026-08-28",  8.4,  18.77],
    ["2026-08-29",  8.37,  18.8],
    ["2026-08-30",  8.32,  18.82],
    ["2026-08-31",  8.28,  18.85],
    ["2026-09-01",  8.23,  18.88],
    ["2026-09-02",  8.2,  18.92],
    ["2026-09-03",  8.15,  18.95],
    ["2026-09-04",  8.12,  18.97],
    ["2026-09-05",  8.07,  19.0],
    ["2026-09-06",  8.03,  19.03],
    ["2026-09-07",  7.98,  19.07],
    ["2026-09-08",  7.95,  19.1],
    ["2026-09-09",  7.9,  19.12],
    ["2026-09-10",  7.87,  19.15],
    ["2026-09-11",  7.82,  19.18],
    ["2026-09-12",  7.78,  19.22],
    ["2026-09-13",  7.73,  19.25],
    ["2026-09-14",  7.7,  19.28],
    ["2026-09-15",  7.65,  19.3],
    ["2026-09-16",  7.62,  19.33],
    ["2026-09-17",  7.57,  19.37],
    ["2026-09-18",  7.53,  19.4],
    ["2026-09-19",  7.48,  19.43],
    ["2026-09-20",  7.45,  19.47],
    ["2026-09-21",  7.4,  19.5],
    ["2026-09-22",  7.35,  19.52],
    ["2026-09-23",  7.32,  19.55],
    ["2026-09-24",  7.27,  19.58],
    ["2026-09-25",  7.23,  19.62],
    ["2026-09-26",  7.18,  19.65],
    ["2026-09-27",  7.15,  19.68],
    ["2026-09-28",  7.1,  19.72],
    ["2026-09-29",  7.07,  19.75],
    ["2026-09-30",  7.02,  19.77],
    ["2026-10-01",  6.97,  19.8],
    ["2026-10-02",  6.93,  19.83],
    ["2026-10-03",  6.88,  19.87],
    ["2026-10-04",  6.85,  19.9],
    ["2026-10-05",  6.8,  19.93],
    ["2026-10-06",  6.77,  19.97],
    ["2026-10-07",  6.72,  20.0],
    ["2026-10-08",  6.68,  20.03],
    ["2026-10-09",  6.63,  20.07],
    ["2026-10-10",  6.6,  20.1],
    ["2026-10-11",  6.55,  20.13],
    ["2026-10-12",  6.52,  20.17],
    ["2026-10-13",  6.47,  20.2],
    ["2026-10-14",  6.43,  20.23],
    ["2026-10-15",  6.4,  20.27],
    ["2026-10-16",  6.35,  20.3],
    ["2026-10-17",  6.32,  20.33],
    ["2026-10-18",  6.27,  20.37],
    ["2026-10-19",  6.23,  20.4],
    ["2026-10-20",  6.2,  20.43],
    ["2026-10-21",  6.15,  20.47],
    ["2026-10-22",  6.12,  20.5],
    ["2026-10-23",  6.08,  20.53],
    ["2026-10-24",  6.03,  20.57],
    ["2026-10-25",  6.0,  20.6],
    ["2026-10-26",  5.97,  20.63],
    ["2026-10-27",  5.92,  20.67],
    ["2026-10-28",  5.88,  20.7],
    ["2026-10-29",  5.85,  20.73],
    ["2026-10-30",  5.82,  20.77],
    ["2026-10-31",  5.78,  20.8],
    ["2026-11-01",  5.73,  20.83],
    ["2026-11-02",  5.7,  20.88],
    ["2026-11-03",  5.67,  20.92],
    ["2026-11-04",  5.63,  20.95],
    ["2026-11-05",  5.6,  20.98],
    ["2026-11-06",  5.57,  21.02],
    ["2026-11-07",  5.53,  21.05],
    ["2026-11-08",  5.5,  21.08],
    ["2026-11-09",  5.47,  21.12],
    ["2026-11-10",  5.43,  21.15],
    ["2026-11-11",  5.4,  21.18],
    ["2026-11-12",  5.38,  21.22],
    ["2026-11-13",  5.35,  21.25],
    ["2026-11-14",  5.32,  21.28],
    ["2026-11-15",  5.28,  21.32],
    ["2026-11-16",  5.27,  21.35],
    ["2026-11-17",  5.23,  21.4],
    ["2026-11-18",  5.2,  21.43],
    ["2026-11-19",  5.18,  21.45],
    ["2026-11-20",  5.15,  21.48],
    ["2026-11-21",  5.13,  21.52],
    ["2026-11-22",  5.12,  21.55],
    ["2026-11-23",  5.08,  21.58],
    ["2026-11-24",  5.07,  21.62],
    ["2026-11-25",  5.05,  21.65],
    ["2026-11-26",  5.02,  21.68],
    ["2026-11-27",  5.0,  21.72],
    ["2026-11-28",  4.98,  21.73],
    ["2026-11-29",  4.97,  21.77],
    ["2026-11-30",  4.95,  21.8],
    ["2026-12-01",  4.93,  21.82],
    ["2026-12-02",  4.92,  21.85],
    ["2026-12-03",  4.92,  21.87],
    ["2026-12-04",  4.9,  21.9],
    ["2026-12-05",  4.88,  21.92],
    ["2026-12-06",  4.87,  21.95],
    ["2026-12-07",  4.87,  21.97],
    ["2026-12-08",  4.85,  22.0],
    ["2026-12-09",  4.85,  22.02],
    ["2026-12-10",  4.85,  22.03],
    ["2026-12-11",  4.83,  22.05],
    ["2026-12-12",  4.83,  22.07],
    ["2026-12-13",  4.83,  22.08],
    ["2026-12-14",  4.83,  22.1],
    ["2026-12-15",  4.83,  22.12],
    ["2026-12-16",  4.83,  22.13],
    ["2026-12-17",  4.83,  22.15],
    ["2026-12-18",  4.83,  22.17],
    ["2026-12-19",  4.85,  22.17],
    ["2026-12-20",  4.85,  22.18],
    ["2026-12-21",  4.85,  22.18],
    ["2026-12-22",  4.87,  22.2],
    ["2026-12-23",  4.87,  22.2],
    ["2026-12-24",  4.88,  22.2],
    ["2026-12-25",  4.9,  22.22],
    ["2026-12-26",  4.92,  22.22],
    ["2026-12-27",  4.92,  22.22],
    ["2026-12-28",  4.93,  22.22],
    ["2026-12-29",  4.95,  22.22],
    ["2026-12-30",  4.97,  22.22],
    ["2026-12-31",  4.98,  22.22]
  ]
}
```

- **Sources:**
  - https://aa.usno.navy.mil/calculated/rstt/year?ID=AA&year=2026&task=0&lat=-54.8019&lon=-68.3030&label=Ushuaia&tz=3.00&tz_sign=-1&submit=Get+Data (US Naval Observatory, sunrise and sunset table, 2026): every value above. Read 2026-12-23.
  - https://www.timeanddate.com/sun/argentina/ushuaia?month=1&year=2026 and the other eleven months (timeanddate.com). Read 2026-12-23.
- **Notes:** The two sources agree within one minute on all 364 days compared. The shortest day is 20 June (7 h 12 min) and the longest 23 December (17 h 20 min). Decimal hours keep the axis numeric: 5.02 means 05:01. Format the axis as hh:mm if FusionTime allows it, or label it "hours after midnight". This replaces a temperature band, which Highcharts already uses for its own area range demo.

### multi-panel-time-series
- **Identity:** `multi-panel-time-series`, Multi-panel Time Series, type `timeseries`, variant `multipanel` (builder `multiPanel`).
- **Topic:** The Moon at its major lunar standstill, from October 2024 to April 2025. Every 18.6 years the Moon's path swings to its widest, so it rises farther north and south than at any other time. Three panels share one time axis. Their rhythms have slightly different lengths, so they drift in and out of step.
- **Topic changed on 23 December 2026.** The Sun in spring 2024 was used here before. Each of its three daily series has only one producer. The Moon's position is computed independently by NASA JPL and by the Paris Observatory (IMCCE).
- **Suggested copy:**
  - Caption: "The Moon at its 18.6-year extreme, Oct 2024 to Apr 2025" (55 characters)
  - Subtitle: `Source: NASA JPL, Paris Observatory (IMCCE)`
  - Top panel (line): "Distance from Earth (km)"
  - Middle panel (area): "Disc lit by the Sun (%)"
  - Bottom panel (column): "Declination (°, north +)"
- **Data:** `[date, distance in km, share of the disc lit in %, declination in degrees]`, 184 days at 00:00 UTC, from JPL Horizons.

```json
{
  "schema": [
    {"name": "Date", "type": "date", "format": "%Y-%m-%d"},
    {"name": "Distance", "type": "number"},
    {"name": "Illuminated", "type": "number"},
    {"name": "Declination", "type": "number"}
  ],
  "rows": [
    ["2024-10-03", 406506, 0.0, -5.49],
    ["2024-10-04", 406066, 1.3, -10.96],
    ["2024-10-05", 404947, 4.4, -16.07],
    ["2024-10-06", 403109, 9.1, -20.61],
    ["2024-10-07", 400500, 15.4, -24.36],
    ["2024-10-08", 397084, 23.1, -27.07],
    ["2024-10-09", 392864, 32.0, -28.51],
    ["2024-10-10", 387907, 41.9, -28.49],
    ["2024-10-11", 382370, 52.4, -26.9],
    ["2024-10-12", 376514, 63.1, -23.74],
    ["2024-10-13", 370706, 73.5, -19.15],
    ["2024-10-14", 365399, 83.0, -13.37],
    ["2024-10-15", 361087, 91.0, -6.69],
    ["2024-10-16", 358232, 96.7, 0.48],
    ["2024-10-17", 357181, 99.6, 7.71],
    ["2024-10-18", 358088, 99.5, 14.52],
    ["2024-10-19", 360881, 96.5, 20.4],
    ["2024-10-20", 365269, 90.7, 24.9],
    ["2024-10-21", 370806, 83.0, 27.7],
    ["2024-10-22", 376970, 73.8, 28.66],
    ["2024-10-23", 383249, 63.8, 27.87],
    ["2024-10-24", 389195, 53.6, 25.55],
    ["2024-10-25", 394465, 43.5, 22.04],
    ["2024-10-26", 398831, 33.9, 17.64],
    ["2024-10-27", 402172, 25.1, 12.62],
    ["2024-10-28", 404466, 17.3, 7.22],
    ["2024-10-29", 405757, 10.8, 1.6],
    ["2024-10-30", 406141, 5.7, -4.05],
    ["2024-10-31", 405733, 2.1, -9.58],
    ["2024-11-01", 404649, 0.3, -14.8],
    ["2024-11-02", 402983, 0.3, -19.51],
    ["2024-11-03", 400803, 2.1, -23.48],
    ["2024-11-04", 398142, 5.8, -26.46],
    ["2024-11-05", 395009, 11.3, -28.21],
    ["2024-11-06", 391407, 18.4, -28.53],
    ["2024-11-07", 387350, 27.0, -27.32],
    ["2024-11-08", 382896, 36.8, -24.61],
    ["2024-11-09", 378169, 47.4, -20.53],
    ["2024-11-10", 373376, 58.4, -15.28],
    ["2024-11-11", 368815, 69.3, -9.12],
    ["2024-11-12", 364856, 79.5, -2.35],
    ["2024-11-13", 361899, 88.2, 4.67],
    ["2024-11-14", 360313, 94.8, 11.54],
    ["2024-11-15", 360362, 98.8, 17.81],
    ["2024-11-16", 362141, 99.9, 22.97],
    ["2024-11-17", 365547, 98.1, 26.58],
    ["2024-11-18", 370289, 93.7, 28.36],
    ["2024-11-19", 375940, 87.3, 28.24],
    ["2024-11-20", 382004, 79.2, 26.4],
    ["2024-11-21", 387991, 70.1, 23.18],
    ["2024-11-22", 393468, 60.5, 18.94],
    ["2024-11-23", 398095, 50.7, 14.01],
    ["2024-11-24", 401645, 41.1, 8.66],
    ["2024-11-25", 403999, 32.0, 3.08],
    ["2024-11-26", 405143, 23.6, -2.57],
    ["2024-11-27", 405150, 16.1, -8.12],
    ["2024-11-28", 404160, 9.8, -13.42],
    ["2024-11-29", 402354, 4.9, -18.27],
    ["2024-11-30", 399931, 1.7, -22.46],
    ["2024-12-01", 397083, 0.2, -25.73],
    ["2024-12-02", 393976, 0.7, -27.8],
    ["2024-12-03", 390732, 3.3, -28.46],
    ["2024-12-04", 387431, 7.9, -27.57],
    ["2024-12-05", 384114, 14.4, -25.16],
    ["2024-12-06", 380803, 22.6, -21.35],
    ["2024-12-07", 377524, 32.3, -16.39],
    ["2024-12-08", 374335, 42.9, -10.54],
    ["2024-12-09", 371347, 54.1, -4.1],
    ["2024-12-10", 368734, 65.3, 2.64],
    ["2024-12-11", 366723, 75.8, 9.34],
    ["2024-12-12", 365567, 85.0, 15.63],
    ["2024-12-13", 365501, 92.3, 21.08],
    ["2024-12-14", 366684, 97.3, 25.25],
    ["2024-12-15", 369155, 99.6, 27.77],
    ["2024-12-16", 372811, 99.3, 28.42],
    ["2024-12-17", 377406, 96.5, 27.22],
    ["2024-12-18", 382586, 91.5, 24.44],
    ["2024-12-19", 387935, 84.9, 20.46],
    ["2024-12-20", 393030, 77.0, 15.63],
    ["2024-12-21", 397487, 68.2, 10.3],
    ["2024-12-22", 400992, 58.9, 4.7],
    ["2024-12-23", 403329, 49.5, -0.98],
    ["2024-12-24", 404383, 40.1, -6.58],
    ["2024-12-25", 404145, 31.1, -11.95],
    ["2024-12-26", 402705, 22.8, -16.93],
    ["2024-12-27", 400239, 15.3, -21.31],
    ["2024-12-28", 396986, 9.0, -24.87],
    ["2024-12-29", 393229, 4.2, -27.32],
    ["2024-12-30", 389262, 1.2, -28.4],
    ["2024-12-31", 385358, 0.2, -27.93],
    ["2025-01-01", 381744, 1.5, -25.86],
    ["2025-01-02", 378577, 5.1, -22.29],
    ["2025-01-03", 375937, 10.9, -17.47],
    ["2025-01-04", 373839, 18.7, -11.7],
    ["2025-01-05", 372251, 28.2, -5.31],
    ["2025-01-06", 371130, 38.9, 1.36],
    ["2025-01-07", 370446, 50.2, 8.0],
    ["2025-01-08", 370207, 61.5, 14.26],
    ["2025-01-09", 370465, 72.2, 19.8],
    ["2025-01-10", 371304, 81.7, 24.23],
    ["2025-01-11", 372815, 89.5, 27.2],
    ["2025-01-12", 375060, 95.3, 28.44],
    ["2025-01-13", 378038, 98.8, 27.88],
    ["2025-01-14", 381667, 99.8, 25.64],
    ["2025-01-15", 385770, 98.6, 22.03],
    ["2025-01-16", 390092, 95.3, 17.42],
    ["2025-01-17", 394326, 90.1, 12.16],
    ["2025-01-18", 398144, 83.5, 6.53],
    ["2025-01-19", 401232, 75.8, 0.78],
    ["2025-01-20", 403326, 67.2, -4.92],
    ["2025-01-21", 404230, 58.1, -10.4],
    ["2025-01-22", 403840, 48.8, -15.51],
    ["2025-01-23", 402149, 39.4, -20.08],
    ["2025-01-24", 399257, 30.2, -23.9],
    ["2025-01-25", 395364, 21.7, -26.73],
    ["2025-01-26", 390757, 14.0, -28.3],
    ["2025-01-27", 385794, 7.7, -28.39],
    ["2025-01-28", 380865, 3.0, -26.85],
    ["2025-01-29", 376352, 0.5, -23.71],
    ["2025-01-30", 372585, 0.4, -19.15],
    ["2025-01-31", 369798, 2.9, -13.46],
    ["2025-02-01", 368104, 7.9, -7.01],
    ["2025-02-02", 367490, 15.3, -0.18],
    ["2025-02-03", 367841, 24.5, 6.65],
    ["2025-02-04", 368980, 35.1, 13.12],
    ["2025-02-05", 370713, 46.3, 18.87],
    ["2025-02-06", 372870, 57.6, 23.54],
    ["2025-02-07", 375329, 68.4, 26.81],
    ["2025-02-08", 378021, 78.1, 28.44],
    ["2025-02-09", 380916, 86.4, 28.34],
    ["2025-02-10", 384005, 92.8, 26.57],
    ["2025-02-11", 387267, 97.2, 23.37],
    ["2025-02-12", 390651, 99.6, 19.07],
    ["2025-02-13", 394054, 99.8, 13.98],
    ["2025-02-14", 397323, 98.0, 8.42],
    ["2025-02-15", 400261, 94.4, 2.64],
    ["2025-02-16", 402643, 89.1, -3.15],
    ["2025-02-17", 404239, 82.6, -8.76],
    ["2025-02-18", 404846, 74.9, -14.04],
    ["2025-02-19", 404303, 66.3, -18.8],
    ["2025-02-20", 402523, 57.1, -22.87],
    ["2025-02-21", 399508, 47.5, -26.02],
    ["2025-02-22", 395363, 37.9, -28.03],
    ["2025-02-23", 390301, 28.4, -28.68],
    ["2025-02-24", 384643, 19.6, -27.79],
    ["2025-02-25", 378800, 11.8, -25.3],
    ["2025-02-26", 373237, 5.6, -21.28],
    ["2025-02-27", 368427, 1.5, -15.96],
    ["2025-02-28", 364784, 0.0, -9.64],
    ["2025-03-01", 362597, 1.3, -2.71],
    ["2025-03-02", 361990, 5.5, 4.41],
    ["2025-03-03", 362903, 12.3, 11.29],
    ["2025-03-04", 365123, 21.1, 17.49],
    ["2025-03-05", 368334, 31.4, 22.61],
    ["2025-03-06", 372186, 42.4, 26.31],
    ["2025-03-07", 376356, 53.6, 28.34],
    ["2025-03-08", 380581, 64.3, 28.61],
    ["2025-03-09", 384677, 74.1, 27.21],
    ["2025-03-10", 388536, 82.7, 24.36],
    ["2025-03-11", 392103, 89.7, 20.34],
    ["2025-03-12", 395357, 95.0, 15.49],
    ["2025-03-13", 398280, 98.4, 10.08],
    ["2025-03-14", 400838, 99.9, 4.37],
    ["2025-03-15", 402969, 99.5, -1.43],
    ["2025-03-16", 404574, 97.3, -7.13],
    ["2025-03-17", 405526, 93.4, -12.54],
    ["2025-03-18", 405684, 88.0, -17.48],
    ["2025-03-19", 404907, 81.3, -21.77],
    ["2025-03-20", 403085, 73.3, -25.21],
    ["2025-03-21", 400156, 64.5, -27.57],
    ["2025-03-22", 396135, 54.9, -28.67],
    ["2025-03-23", 391133, 44.9, -28.33],
    ["2025-03-24", 385371, 34.8, -26.49],
    ["2025-03-25", 379182, 25.0, -23.14],
    ["2025-03-26", 373002, 16.1, -18.44],
    ["2025-03-27", 367337, 8.6, -12.59],
    ["2025-03-28", 362703, 3.1, -5.91],
    ["2025-03-29", 359549, 0.3, 1.24],
    ["2025-03-30", 358182, 0.5, 8.42],
    ["2025-03-31", 358703, 3.7, 15.13],
    ["2025-04-01", 360993, 9.6, 20.9],
    ["2025-04-02", 364745, 17.8, 25.27],
    ["2025-04-03", 369535, 27.6, 27.92],
    ["2025-04-04", 374901, 38.2, 28.7]
  ]
}
```

- **Sources** (all read 2026-12-23):
  - https://ssd.jpl.nasa.gov/api/horizons.api?format=text&COMMAND='301'&OBJ_DATA='NO'&MAKE_EPHEM='YES'&EPHEM_TYPE='OBSERVER'&CENTER='500@399'&START_TIME='2024-09-01'&STOP_TIME='2025-05-01'&STEP_SIZE='1 d'&QUANTITIES='2,10,20'&CSV_FORMAT='YES'&ANG_FORMAT='DEG'&RANGE_UNITS='KM'&EXTRA_PREC='YES' (NASA JPL Horizons, DE441 ephemeris). Every row above.
  - https://ssp.imcce.fr/webservices/miriade/api/ephemcc.php?-name=p:Moon&-type=&-ep=2024-09-01T00:00:00&-nbd=243&-step=1d&-tscale=UTC&-observer=500&-theory=INPOP&-teph=2&-tcoor=1&-rplane=1&-mime=text&-output=--iso&-from=research (IMCCE Miriade, Paris Observatory, INPOP21a ephemeris). Confirms every row. It gives the phase angle, from which the lit share is (1 + cos phase) ÷ 2.
  - https://aa.usno.navy.mil/api/rstt/oneday?date=2024-10-03&coords=0,180&tz=12 (US Naval Observatory, one call per day). A third check of the lit share, in whole percent.
  - https://astropixels.com/ephemeris/moon/moondecmax2001.html (Fred Espenak, greatest lunar standstills) and https://www.space.com/stargazing/the-moon-will-be-unusually-high-in-the-sky-heres-why (Space.com, Joe Rao, 6 February 2025). The standstill's extremes: 28°43′ north on 7 March 2025 and 28°43.5′ to 28°44′ south on 22 March 2025.
  - https://www.timeanddate.com/news/astronomy/super-hunters-moon-2024 (timeanddate, 357,367 km) and https://www.skyatnightmagazine.com/news/super-hunters-moon-17-october-2024 (BBC Sky at Night Magazine, 357,364 km). The full Moon of 17 October 2024 was the closest of 2024.
  - https://www.english-heritage.org.uk/visit/places/stonehenge/things-to-do/major-lunar-standstill/ (English Heritage). Background on the standstill at Stonehenge; it gives no peak date.
- **Notes:**
  - **JPL and IMCCE agree on every day.** Distance differs by at most 0.075 km, the lit share by 0.01 percentage points and declination by 0.000001°. After rounding, 173 of 184 distances, 181 of 184 lit shares and all declinations are identical; the rest differ by one unit in the last digit. The US Naval Observatory matches the lit share on 183 of 184 days, at whole percent.
  - **The extremes fall between samples.** JPL puts them at +28.7167° on 7 March 2025 at 15:43 UTC and −28.7257° on 22 March 2025 at 06:37 UTC, the largest of the whole standstill. IMCCE gives the same times. The 00:00 UTC bars reach +28.70 (4 April) and −28.68 (23 February), so annotations should quote the exact extremes, not the bar heights.
  - **Window.** 3 October 2024 to 4 April 2025 holds six of the season's eight largest monthly extremes, plus the year's closest full Moon (17 October 2024, 357,368 km at 11:26 UTC). The extremes bunch in March and September because the Sun tugs on the tilt of the Moon's orbit.
  - Two rows show 0.0% lit, on new Moon days (3 October 2024 and 28 February 2025).
  - Keep the copy light: the standstill is a sky-watching event, and Stonehenge's possible alignment with it is a good tooltip.
  - Builder changes: the three panel titles and units replace the solar ones. The bottom panel's columns go below zero.

### time-series-with-events

- **Identity:** `time-series-with-events`, Time Series with Events, type `timeseries`, variant `events`.
- **Topic:** Voyager 1's distance from Earth since launch, with its milestones pinned and interstellar space shaded. A reference line at one light-day meets the curve on 18 November 2026, five weeks before this file was written.
- **Suggested copy:**
  - Caption: "Voyager 1, one light-day from home" (34 characters)
  - Subtitle: `Source: NASA JPL Horizons, NASA, EarthSky`
  - Y-axis: "Distance from Earth (AU)"; suffix " AU"
  - Reference line: "One light-day (173.1 AU)"; shaded period: "Interstellar space"
- **Data:** quarterly rows, `[date, distance from Earth, distance from the Sun]` in AU. Plot the first value; keep the second for tooltips.

```json
{
  "schema": ["Date",  "Distance from Earth (AU)",  "Distance from the Sun (AU)"],
  "rows": [
    ["1977-09-15",  0.06,  1.02],
    ["1977-12-15",  0.82,  1.75],
    ["1978-03-15",  2.63,  2.64],
    ["1978-06-15",  4.39,  3.44],
    ["1978-09-15",  4.8,  4.15],
    ["1978-12-15",  4.07,  4.77],
    ["1979-03-15",  4.68,  5.33],
    ["1979-06-15",  6.27,  5.67],
    ["1979-09-15",  7.13,  6.17],
    ["1979-12-15",  6.65,  6.77],
    ["1980-03-15",  6.47,  7.46],
    ["1980-06-15",  8.27,  8.2],
    ["1980-09-15",  9.99,  8.99],
    ["1980-12-15",  9.89,  9.66],
    ["1981-03-15",  9.17,  10.12],
    ["1981-06-15",  10.38,  10.67],
    ["1981-09-15",  12.18,  11.28],
    ["1981-12-15",  12.41,  11.93],
    ["1982-03-15",  11.81,  12.62],
    ["1982-06-15",  12.86,  13.36],
    ["1982-09-15",  14.89,  14.13],
    ["1982-12-15",  15.53,  14.92],
    ["1983-03-15",  15.04,  15.71],
    ["1983-06-15",  15.92,  16.54],
    ["1983-09-15",  18.02,  17.39],
    ["1983-12-15",  18.91,  18.23],
    ["1984-03-15",  18.51,  19.09],
    ["1984-06-15",  19.28,  19.96],
    ["1984-09-15",  21.39,  20.84],
    ["1984-12-15",  22.43,  21.72],
    ["1985-03-15",  22.09,  22.59],
    ["1985-06-15",  22.76,  23.48],
    ["1985-09-15",  24.85,  24.38],
    ["1985-12-15",  26.01,  25.27],
    ["1986-03-15",  25.72,  26.15],
    ["1986-06-15",  26.31,  27.06],
    ["1986-09-15",  28.38,  27.97],
    ["1986-12-15",  29.62,  28.86],
    ["1987-03-15",  29.37,  29.75],
    ["1987-06-15",  29.9,  30.66],
    ["1987-09-15",  31.94,  31.58],
    ["1987-12-15",  33.25,  32.48],
    ["1988-03-15",  33.02,  33.38],
    ["1988-06-15",  33.52,  34.3],
    ["1988-09-15",  35.55,  35.21],
    ["1988-12-15",  36.89,  36.12],
    ["1989-03-15",  36.68,  37.01],
    ["1989-06-15",  37.14,  37.93],
    ["1989-09-15",  39.15,  38.84],
    ["1989-12-15",  40.53,  39.75],
    ["1990-03-15",  40.35,  40.65],
    ["1990-06-15",  40.77,  41.56],
    ["1990-09-15",  42.76,  42.48],
    ["1990-12-15",  44.17,  43.38],
    ["1991-03-15",  44.0,  44.28],
    ["1991-06-15",  44.4,  45.2],
    ["1991-09-15",  46.37,  46.11],
    ["1991-12-15",  47.81,  47.02],
    ["1992-03-15",  47.66,  47.92],
    ["1992-06-15",  48.04,  48.84],
    ["1992-09-15",  50.01,  49.75],
    ["1992-12-15",  51.45,  50.66],
    ["1993-03-15",  51.31,  51.56],
    ["1993-06-15",  51.67,  52.47],
    ["1993-09-15",  53.62,  53.38],
    ["1993-12-15",  55.08,  54.29],
    ["1994-03-15",  54.95,  55.18],
    ["1994-06-15",  55.29,  56.1],
    ["1994-09-15",  57.22,  57.01],
    ["1994-12-15",  58.71,  57.91],
    ["1995-03-15",  58.59,  58.81],
    ["1995-06-15",  58.91,  59.72],
    ["1995-09-15",  60.83,  60.63],
    ["1995-12-15",  62.33,  61.53],
    ["1996-03-15",  62.22,  62.44],
    ["1996-06-15",  62.54,  63.35],
    ["1996-09-15",  64.46,  64.26],
    ["1996-12-15",  65.95,  65.16],
    ["1997-03-15",  65.85,  66.05],
    ["1997-06-15",  66.15,  66.96],
    ["1997-09-15",  68.06,  67.87],
    ["1997-12-15",  69.57,  68.77],
    ["1998-03-15",  69.47,  69.66],
    ["1998-06-15",  69.76,  70.57],
    ["1998-09-15",  71.66,  71.48],
    ["1998-12-15",  73.18,  72.38],
    ["1999-03-15",  73.09,  73.27],
    ["1999-06-15",  73.36,  74.18],
    ["1999-09-15",  75.25,  75.09],
    ["1999-12-15",  76.78,  75.99],
    ["2000-03-15",  76.7,  76.89],
    ["2000-06-15",  76.98,  77.79],
    ["2000-09-15",  78.87,  78.7],
    ["2000-12-15",  80.4,  79.6],
    ["2001-03-15",  80.31,  80.49],
    ["2001-06-15",  80.58,  81.4],
    ["2001-09-15",  82.46,  82.31],
    ["2001-12-15",  84.0,  83.2],
    ["2002-03-15",  83.92,  84.09],
    ["2002-06-15",  84.18,  85.0],
    ["2002-09-15",  86.05,  85.91],
    ["2002-12-15",  87.6,  86.8],
    ["2003-03-15",  87.53,  87.69],
    ["2003-06-15",  87.78,  88.6],
    ["2003-09-15",  89.64,  89.51],
    ["2003-12-15",  91.2,  90.4],
    ["2004-03-15",  91.13,  91.3],
    ["2004-06-15",  91.39,  92.21],
    ["2004-09-15",  93.25,  93.11],
    ["2004-12-15",  94.81,  94.01],
    ["2005-03-15",  94.74,  94.89],
    ["2005-06-15",  94.98,  95.8],
    ["2005-09-15",  96.84,  96.71],
    ["2005-12-15",  98.4,  97.6],
    ["2006-03-15",  98.34,  98.49],
    ["2006-06-15",  98.57,  99.39],
    ["2006-09-15",  100.42,  100.3],
    ["2006-12-15",  101.99,  101.19],
    ["2007-03-15",  101.93,  102.08],
    ["2007-06-15",  102.16,  102.98],
    ["2007-09-15",  104.0,  103.88],
    ["2007-12-15",  105.58,  104.78],
    ["2008-03-15",  105.52,  105.67],
    ["2008-06-15",  105.76,  106.57],
    ["2008-09-15",  107.6,  107.48],
    ["2008-12-15",  109.17,  108.37],
    ["2009-03-15",  109.11,  109.25],
    ["2009-06-15",  109.34,  110.16],
    ["2009-09-15",  111.18,  111.06],
    ["2009-12-15",  112.75,  111.95],
    ["2010-03-15",  112.7,  112.83],
    ["2010-06-15",  112.92,  113.74],
    ["2010-09-15",  114.75,  114.64],
    ["2010-12-15",  116.33,  115.53],
    ["2011-03-15",  116.28,  116.41],
    ["2011-06-15",  116.49,  117.31],
    ["2011-09-15",  118.32,  118.22],
    ["2011-12-15",  119.91,  119.11],
    ["2012-03-15",  119.86,  120.0],
    ["2012-06-15",  120.08,  120.9],
    ["2012-09-15",  121.91,  121.8],
    ["2012-12-15",  123.49,  122.69],
    ["2013-03-15",  123.45,  123.57],
    ["2013-06-15",  123.65,  124.48],
    ["2013-09-15",  125.48,  125.38],
    ["2013-12-15",  127.07,  126.27],
    ["2014-03-15",  127.03,  127.15],
    ["2014-06-15",  127.23,  128.05],
    ["2014-09-15",  129.05,  128.95],
    ["2014-12-15",  130.64,  129.84],
    ["2015-03-15",  130.61,  130.72],
    ["2015-06-15",  130.8,  131.63],
    ["2015-09-15",  132.62,  132.53],
    ["2015-12-15",  134.22,  133.42],
    ["2016-03-15",  134.18,  134.31],
    ["2016-06-15",  134.39,  135.21],
    ["2016-09-15",  136.21,  136.11],
    ["2016-12-15",  137.8,  137.0],
    ["2017-03-15",  137.76,  137.88],
    ["2017-06-15",  137.96,  138.78],
    ["2017-09-15",  139.77,  139.68],
    ["2017-12-15",  141.37,  140.57],
    ["2018-03-15",  141.33,  141.45],
    ["2018-06-15",  141.53,  142.35],
    ["2018-09-15",  143.34,  143.25],
    ["2018-12-15",  144.94,  144.14],
    ["2019-03-15",  144.91,  145.02],
    ["2019-06-15",  145.09,  145.91],
    ["2019-09-15",  146.9,  146.81],
    ["2019-12-15",  148.5,  147.7],
    ["2020-03-15",  148.47,  148.59],
    ["2020-06-15",  148.67,  149.49],
    ["2020-09-15",  150.48,  150.39],
    ["2020-12-15",  152.07,  151.27],
    ["2021-03-15",  152.04,  152.15],
    ["2021-06-15",  152.23,  153.05],
    ["2021-09-15",  154.03,  153.95],
    ["2021-12-15",  155.64,  154.83],
    ["2022-03-15",  155.61,  155.71],
    ["2022-06-15",  155.79,  156.61],
    ["2022-09-15",  157.59,  157.51],
    ["2022-12-15",  159.2,  158.39],
    ["2023-03-15",  159.17,  159.27],
    ["2023-06-15",  159.35,  160.17],
    ["2023-09-15",  161.14,  161.07],
    ["2023-12-15",  162.75,  161.95],
    ["2024-03-15",  162.73,  162.84],
    ["2024-06-15",  162.91,  163.74],
    ["2024-09-15",  164.72,  164.63],
    ["2024-12-15",  166.32,  165.52],
    ["2025-03-15",  166.29,  166.4],
    ["2025-06-15",  166.47,  167.3],
    ["2025-09-15",  168.27,  168.19],
    ["2025-12-15",  169.88,  169.08],
    ["2026-03-15",  169.86,  169.96],
    ["2026-06-15",  170.03,  170.85],
    ["2026-09-15",  171.83,  171.75],
    ["2026-12-15",  173.44,  172.64]
  ]
}
```

Events for the chart:

```json
{
  "timemarker": [
    { "start": "2012-08-25", "end": "2026-12-15", "label": "Interstellar space", "type": "full" }
  ],
  "datamarker": [
    { "time": "1979-03-05", "identifier": "J", "tooltext": "Jupiter flyby" },
    { "time": "1980-11-12", "identifier": "S", "tooltext": "Saturn flyby" },
    { "time": "1990-02-14", "identifier": "P", "tooltext": "Pale Blue Dot photo, about 40 AU from the Sun" },
    { "time": "2004-12-16", "identifier": "T", "tooltext": "Crosses the termination shock, 94 AU" },
    { "time": "2012-08-25", "identifier": "H", "tooltext": "Crosses the heliopause, 121.6 AU" },
    { "time": "2026-11-18", "identifier": "D", "tooltext": "One light-day from Earth" }
  ],
  "referenceline": [{ "label": "One light-day", "value": 173.14 }]
}
```

- **Sources:**
  - https://ssd.jpl.nasa.gov/api/horizons.api (NASA JPL Horizons, target −31, quantities 19 and 20): the rows above. It also matches the milestone distances, for example 121.6 AU from the Sun at the heliopause and 173.13 AU from Earth on 18 November 2026. Read 2026-12-23.
  - https://science.nasa.gov/mission/voyager/voyager-1/ (NASA): the launch date and the date of every pinned milestone up to 2012. Read 2026-12-23.
  - https://science.nasa.gov/resource/voyager-1s-pale-blue-dot/ (NASA) and https://www.planetary.org/articles/the-pale-blue-dot (The Planetary Society): the Pale Blue Dot image was taken on 14 February 1990. Read 2026-12-23.
  - https://www.jpl.nasa.gov/news/nasas-voyager-1-makes-history-reaching-one-light-day-from-earth/ (NASA JPL, 19 November 2026): one light-day on 18 November 2026, about 25.9 billion km. Read 2026-12-23.
  - https://earthsky.org/space/voyager-1-1-light-day-from-earth-november-17-18-2026/ (EarthSky): 10:16:07 UTC on 18 November 2026, 173.14 AU, launch on 5 September 1977. Read 2026-12-23.
  - https://space.physics.uiowa.edu/~dag/publications/2013_InSituObservationsOfInterstellarPlasmaWaveVoyager_Science.pdf (Gurnett et al., *Science* 2013): heliopause on or about 25 August 2012; termination shock at 94.0 AU in 2004. Read 2026-12-23.
- **Notes:** One light-day is 86,400 s × 299,792.458 km/s, which is 173.14 AU. The distance from Earth wobbles by about ±1 AU each year because Earth circles the Sun; that is real, not noise. The distance from the Sun reaches one light-day on 4 February 2027 (EarthSky). For daily rows, query Horizons with `STEP_SIZE='1 d'`.

### column-range

- **Identity:** `column-range`, Column Range, type `timeseries`, variant `columnrange` (builder `temperatureRange("column-range")`).
- **Topic:** How near and far the Moon swings in 2026. Each column runs from one perigee (closest) to the following apogee (farthest). The column bottoms rise and fall over the year, which is why some full moons are "supermoons".
- **Suggested copy:**
  - Caption: "How near and far the Moon swings in 2026" (40 characters)
  - Subtitle: `Source: NASA JPL Horizons, timeanddate.com`
  - Y-axis: "Distance from Earth (km)"; suffix " km"
- **Data:** `[perigee date, perigee distance, next apogee distance]` in km, centre to centre. Schema: `Date`, `Low`, `High`.

```json
{
  "schema": [
    { "name": "Date", "type": "date", "format": "%Y-%m-%d" },
    { "name": "Low", "type": "number" },
    { "name": "High", "type": "number" }
  ],
  "rows": [
    ["2026-01-01",  360348,  405438],
    ["2026-01-29",  365871,  404576],
    ["2026-02-25",  370135,  404385],
    ["2026-03-22",  366857,  404970],
    ["2026-04-19",  361630,  405839],
    ["2026-05-17",  358075,  406366],
    ["2026-06-15",  357197,  406265],
    ["2026-07-13",  359112,  405548],
    ["2026-08-10",  363284,  404642],
    ["2026-09-06",  368259,  404221],
    ["2026-10-01",  369334,  404643],
    ["2026-10-28",  364407,  405619],
    ["2026-11-25",  359347,  406419]
  ],
  "lastPerigee": ["2026-12-24",  356650]
}
```

- **Sources:**
  - https://www.timeanddate.com/astronomy/moon/distance.html?year=2026&n=0 (timeanddate.com): all 14 perigees and 13 apogees of 2026, in km. Read 2026-12-23.
  - https://ssd.jpl.nasa.gov/api/horizons.api (NASA JPL Horizons, target 301, hourly distance for 2026): the same extremes within 40 km at hourly sampling, for example 360,361 km on 1 January and 356,648 km on 24 December. Read 2026-12-23.
- **Notes:** Values are timeanddate's, rounded to the km; Horizons confirms each one within 0.01%. The closest perigee of 2026 is on 24 December (356,650 km), tomorrow at the time of writing; it has no following apogee in 2026, so it sits in `lastPerigee`. timeanddate showed times in the reader's local zone, so use dates only. The builder's labels say "temperature"; change them to distance.

### large-time-series

- **Identity:** `large-time-series`, Large Time Series, type `timeseries`, variant `large` (builder `largeSeries`).
- **Topic:** The length of Earth's day, measured every day since 1962. The chart shows how much longer or shorter than 86,400 seconds each day was. Days were about 3 ms long in the early 1970s; since 2020 they hover near zero, and 5 July 2024 was the shortest day ever measured.
- **Suggested copy:**
  - Caption: "Earth's day length since 1962" (29 characters)
  - Subtitle: `Source: IERS (Paris Observatory), US Naval Observatory`
  - Y-axis: "Difference from 86,400 s (ms)"; suffix " ms"
- **Data:** 23,702 daily rows from 1 January 1962 to 22 November 2026. Too many to print, so here are the recipe and the first rows.

```json
{
  "download": "https://hpiers.obspm.fr/iers/eop/eopc04/eopc04.1962-now",
  "parse": "Skip lines starting with '#'. Split on spaces. Date = columns 1-3 (year, month, day). LOD = column 13, in seconds; multiply by 1000 for ms.",
  "schema": [
    { "name": "Date", "type": "date", "format": "%Y-%m-%d" },
    { "name": "Day length difference", "type": "number" }
  ],
  "firstRows": [
    ["1962-01-01", 1.723], ["1962-01-02", 1.669], ["1962-01-03", 1.582], ["1962-01-04", 1.496],
    ["1962-01-05", 1.416], ["1962-01-06", 1.382], ["1962-01-07", 1.413], ["1962-01-08", 1.505]
  ],
  "checks": {
    "shortestDay": ["2024-07-05", -1.65],
    "runnersUp": [["2024-07-06", -1.62], ["2022-06-29", -1.60]],
    "longestDay": ["1972-04-12", 4.36],
    "yearlyMeans": { "1962": 1.31, "1972": 3.13, "1990": 1.95, "2000": 0.72, "2010": 0.70, "2020": 0.00, "2024": -0.10, "2025": -0.08 }
  }
}
```

- **Sources:**
  - https://hpiers.obspm.fr/iers/eop/eopc04/eopc04.1962-now (IERS Earth Orientation Centre, Paris Observatory, EOP 20 C04): the series. Read 2026-12-23.
  - https://maia.usno.navy.mil/ser7/finals.all (IERS Rapid Service/Prediction Centre, US Naval Observatory): an independent solution from 1973. Read 2026-12-23.
- **Notes:** Over 19,683 shared days the two solutions differ by a median of 0.014 ms (95% within 0.10 ms). Both name 5 July 2024 as the shortest day: −1.65 ms (Paris) and −1.66 ms (USNO). Ship the parsed series as a static JSON or CSV file (about 400 KB) rather than a formula in the Code tab. Short days are a curiosity, not a hazard, so keep the copy light.
- **As built.** `public/data/earth-day-length.json` holds all 23,702 values, 142 KB before compression; `scripts/real-data-files.sh` rebuilds it. The chart opens with yearly averages and then loads the file.

### half-a-million-points

- **Identity:** `half-a-million-points`, Half a Million Points, type `timeseries`, variant `half-million` (builder `halfMillion`).
- **Topic:** One year of the Sun's X-ray brightness, measured every minute in 2024 by the GOES-16 weather satellite. That is 527,040 minutes. Solar flares are the rare spikes, and the biggest of the cycle so far (X9.0, 3 October 2024) is the tallest. The demo's band of lowest to highest per period is exactly what keeps those spikes visible.
- **Suggested copy:**
  - Caption: "Solar X-ray flux, every minute of 2024" (38 characters)
  - Subtitle: `Source: NOAA NCEI, NASA`
  - Y-axis: "X-ray flux, 0.1–0.8 nm (W/m²)", on a log scale from 10⁻⁷ to 10⁻³. Optional class bands start with B at 10⁻⁷ and step up one power of ten per class, to X at 10⁻⁴.
  - Peak annotation: "X9.0 flare, 3 Oct 2024".
- **Data:** a compact binary file built once from NOAA's yearly netCDF file, then committed to the repo. Gzipped it is 409,360 bytes, or 337,299 with brotli.

```json
{
  "download": "https://data.ngdc.noaa.gov/platforms/solar-space-observing-satellites/goes/goes16/l2/data/xrsf-l2-avg1m_science/sci_xrsf-l2-avg1m_g16_y2024_v2-2-2.nc",
  "downloadBytes": 33301047,
  "downloadSha256": "7aa5f27d2030ade6143339c5e532f5a8e5352bd8c5f1566c53c6b1aa89b305fe",
  "variable": "xrsb_flux (0.1 to 0.8 nm, W/m²); keep rows where xrsb_flag is 0",
  "rows": 527040,
  "goodRows": 514998,
  "output": "xrs-b-2024.i16d.gz",
  "encoding": "Int16, little-endian. Each value is round(log10(flux) × 1000) minus the previous good value. -32768 marks a missing minute. Times are implicit: 2024-01-01T00:00Z plus one minute per value.",
  "outputBytes": { "raw": 1054080, "gzip": 409360, "brotli": 337299 },
  "outputSha256Gzip": "c521a2e6a6a9a19a35e4de3b3f5dca21a93c54394cd3facd8741e47d9347545d",
  "precision": "at most 0.115% relative error, a tenth of a pixel on a 400 px log axis",
  "schema": [
    { "name": "Time", "type": "date" },
    { "name": "X-ray flux", "type": "number" }
  ],
  "flareClasses": { "A": 1e-08, "B": 1e-07, "C": 1e-06, "M": 1e-05, "X": 0.0001 },
  "checks": {
    "peakMinute": "2024-10-03T12:18:00Z",
    "peakFluxInFile": 0.00089433,
    "officialClass": "X9.0",
    "goodRange": [3.24e-7, 8.94e-4]
  }
}
```

- **Recipe** (tested end to end on 23 December 2026; the same output on every run):

```sh
#!/bin/sh
# GOES-16 XRS-B 1-minute flux, 2024 -> xrs-b-2024.i16d.gz (Int16 delta of round(log10(W/m2)*1000), LE)
set -eu
URL=https://data.ngdc.noaa.gov/platforms/solar-space-observing-satellites/goes/goes16/l2/data/xrsf-l2-avg1m_science/sci_xrsf-l2-avg1m_g16_y2024_v2-2-2.nc
DL=${DL:-./dl}; OUT=${OUT:-./out}; mkdir -p "$DL" "$OUT"
NC="$DL/$(basename "$URL")"
[ -s "$NC" ] || curl -fsSL -A "data-fetch/1.0" -o "$NC" "$URL"   # 33,301,047 bytes
PYLIB=${PYLIB:-./pylib}; [ -d "$PYLIB/h5py" ] || python3 -m pip install -q --target "$PYLIB" h5py numpy
python3 -I - "$NC" "$OUT/xrs-b-2024.i16d" "$PYLIB" <<'EOF'
import sys; sys.path.insert(0, sys.argv[3])
import json, h5py, numpy as np
f = h5py.File(sys.argv[1], "r")
t, flux, flag = f["time"][:], f["xrsb_flux"][:].astype("f8"), f["xrsb_flag"][:]
assert len(t) == 527040 and np.all(np.diff(t) == 60)          # one row per minute, no holes
assert t[0] == 757339200.0                                     # 2024-01-01T00:00Z (s since 2000-01-01T12Z)
good = (flag == 0) & (flux > 0)                                # drops eclipse, bad_data, interpolated
q = np.round(np.log10(np.where(good, flux, 1.0)) * 1000).astype(np.int32)
out = np.full(len(q), -32768, np.int32)                        # -32768 = missing
last = 0
for i in np.flatnonzero(good):                                 # delta against the previous good minute
    out[i] = q[i] - last; last = q[i]
out.astype("<i2").tofile(sys.argv[2])
k = int(np.argmax(np.where(good, flux, 0)))
meta = dict(source=f.attrs["dataset_name"].decode(), variable="xrsb_flux", units="W/m2",
            start="2024-01-01T00:00:00Z", stepSeconds=60, count=len(q), scale=1000,
            missing=-32768, encoding="int16le delta of round(log10(flux)*1000)",
            good=int(good.sum()), peak=dict(index=k, flux=float(flux[k])))
json.dump(meta, open(sys.argv[2] + ".json", "w"), indent=1)
print(meta)
EOF
gzip -9 -n -k -f "$OUT/xrs-b-2024.i16d"
ls -l "$OUT"
```

- **Decoder** (tested in Node 24, about 40 ms):

```js
export async function decodeXrs(buf) {
  const b = new Uint8Array(buf);
  if (b[0] === 0x1f && b[1] === 0x8b)
    buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const d = new Int16Array(buf);
  const flux = new Float64Array(d.length);
  for (let i = 0, q = 0; i < d.length; i++) {
    if (d[i] === -32768) { flux[i] = NaN; continue; }
    flux[i] = 10 ** ((q += d[i]) / 1000);
  }
  return { t0: Date.UTC(2024, 0, 1), step: 60_000, flux };
}
export const loadXrs = async (url) => decodeXrs(await (await fetch(url)).arrayBuffer());
```

- **Sources** (all read 2026-12-23):
  - https://data.ngdc.noaa.gov/platforms/solar-space-observing-satellites/goes/goes16/l2/data/xrsf-l2-avg1m_science/ (NOAA NCEI): `sci_xrsf-l2-avg1m_g16_y2024_v2-2-2.nc`, one year of 1-minute science-quality averages, 33,301,047 bytes, dated 23 November 2026. Its `license` attribute says the data "may be redistributed and used without restriction".
  - https://www.spaceweather.gov/news/another-r3-strong-flare-erupts-region-3842-03-october-2024 (NOAA SWPC, 3 October 2024): an X9.0 flare peaking at 12:18 UTC from region 3842.
  - https://science.nasa.gov/blogs/solar-cycle-25/2024/10/03/sun-releases-strong-solar-flare-6 (NASA): X9.0, peaking at 8:18 a.m. ET (12:18 UTC) on 3 October 2024.
  - https://www.sidc.be/article/strongest-solar-flare-sc25 (SIDC, Royal Observatory of Belgium): X9.0 at 12:18 UTC, the strongest flare of Solar Cycle 25.
  - https://www.spaceweatherlive.com/en/news/view/558/20241003-x9-0-solar-flare-strongest-flare-of-solar-cycle-25.html (SpaceWeatherLive): X9.05, peak 12:18 UTC.
  - https://www.nesdis.noaa.gov/news/sun-releases-strong-x90-solar-flare (NOAA NESDIS): X9.0 at 8:18 a.m. EDT.
- **Notes:**
  - **Confirmed.** The peak, X9.0 at 12:18 UTC on 3 October 2024, is in four independent sources, one of them outside the US. The minute values come from one instrument by nature, from the agency that runs it, and the file's quality flags are applied.
  - **Peak value.** The minute starting 12:18 UTC holds 8.9433 × 10⁻⁴ W/m², which reads as X8.9; NCEI's own flare list also says X8.9. The official X9.0 comes from NOAA's real-time data. The reprocessed science data use updated calibrations, so the four biggest flares all read about 1.2% lower. Label the peak with its official class and let the tooltip show the file value.
  - **Gaps.** 12,042 minutes (2.3%) are dropped. Most are bad data or eclipse periods; eclipse minutes are stored as 10⁻⁹ and would draw false dips. Interpolated minutes are dropped too. The longest gap is 245 minutes on 3 May. 187 of 366 days have no gap at all. GOES-16 misses the X6.3 flare of 22 February 2024 in a 124-minute gap. Filling gaps from GOES-18 would recover it, but would mix two instruments, so it is not done.
  - **No CSV or JSON for a whole year exists.** NCEI offers the 1-minute data only as netCDF; NOAA SWPC's JSON covers the last 7 days only.
  - **Versioning.** NCEI may replace the file under the same name. Commit the compact file and keep the hashes above rather than fetching at build time.
  - Flux spans five orders of magnitude, so use a log axis. A linear axis shows only the big flares.
  - **As built.** The chart plots µW/m² (a millionth of a W/m²) on a log axis, so the flare classes fall on round ticks: C at 1, M at 10 and X at 100. It opens with each week's lowest and highest minute, kept in the data module, and then loads the whole file from `public/data/goes16-xrs-b-2024.i16d.gz`. `scripts/real-data-files.sh` rebuilds the file and checks its hash.

### stacked-waterfall

- **Identity:** `stacked-waterfall`, Stacked Waterfall, type `stackedcolumn2d`, variant `stacked-waterfall` (`src/lib/builders/creative-part4.ts`).
- **Topic:** The US federal budget for fiscal year 2026 (1 October 2025 to 30 September 2026). Revenue climbs from zero, stacked by source. Two spending steps take it back down, each stacked by area, and the grey total column shows the deficit. It replaces wild tigers in India and Nepal, whose floating survey steps readers could not follow; money in and out is what a stacked waterfall is for.
- **Suggested copy:**
  - Caption: "US federal revenue and spending, fiscal 2026" (44 characters)
  - Source line: `Source: US Treasury and CBO`
  - Y-axis: "Billions of dollars", with no prefix, so negative ticks read "-1,000"
  - Steps: "Revenue", "Benefits" (the three largest programmes, as CBO groups them), "Other costs" and the total "Deficit"
- **Data:** billions of dollars to two decimals, from the Treasury's figures in millions, so every rounded value and the deficit match the publishers. Money in is positive and money out negative; each part moves the running total in turn.

| Step | Part | Billions of dollars | Treasury line (Monthly Treasury Statement, September 2026) | CBO (Monthly Budget Review, 9 November 2026) |
| --- | --- | --- | --- | --- |
| Revenue | Income tax | 2,845.53 | Table 4: Total, Individual Income Taxes, 2,845,527 million | Individual income taxes, 2,846 |
| Revenue | Payroll taxes | 1,811.79 | Table 4: Total, Social Insurance and Retirement Receipts, 1,811,795 million | Payroll taxes, 1,812 |
| Revenue | Corporate tax | 381.41 | Table 4: Corporation Income Taxes, 381,415 million | Corporate income taxes, 381 |
| Revenue | Other revenue | 364.59 | Table 4: excise, estate and gift, customs and miscellaneous receipts | Customs duties 173 and other receipts 191 |
| Benefits | Social Security | -1,654.46 | Table 5: benefit payments of the two Social Security trust funds, 1,494,559 and 159,903 million | Social Security benefits, 1,654 |
| Benefits | Medicare | -1,068.78 | Table 5: the two Medicare trust funds, 468,277 and 816,646 million, less HHS receipts from the public (mostly premiums), 216,142 million | Medicare, net of offsetting receipts, 1,069 |
| Benefits | Medicaid | -722.98 | Table 5: Grants to States for Medicaid, 722,977 million | Medicaid, 723 |
| Other costs | Defence | -916.84 | Table 5: Total, Department of Defense, Military Programs, 916,836 million | DoD, military, 917 |
| Other costs | Interest | -1,142.28 | Table 5: interest on the public debt, 1,359,953 million, less interest received by trust funds, 217,671 million | Net interest on the public debt, 1,142 |
| Other costs | Other programmes | -1,890.46 | Total outlays less the lines above | Total outlays less the lines above: 1,891 |
| Total | Receipts | 5,403.33 | Total Receipts, 5,403,327 million | 5,403 |
| Total | Outlays | 7,395.80 | Total Outlays, 7,395,800 million | 7,396 |
| Total | Deficit | -1,992.47 | Total Surplus or Deficit, -1,992,473 million | -1,992 |

- **Sources:**
  - https://fiscaldata.treasury.gov/static-data/published-reports/mts/MonthlyTreasuryStatement_202609.pdf (US Treasury, Bureau of the Fiscal Service: Monthly Treasury Statement for September 2026, the final one for the fiscal year; public domain). Tables 4 and 5, read 2026-12-23.
  - https://fiscaldata.treasury.gov/datasets/monthly-treasury-statement/ (the same statement as open data; the API tables `mts_table_4` and `mts_table_5` for 2026-09-30 give the same values to the dollar). Read 2026-12-23.
  - https://www.cbo.gov/publication/61986 (Congressional Budget Office: Monthly Budget Review, Summary for Fiscal Year 2026, 9 November 2026; public domain). Tables 1 to 3, read 2026-12-23 in a browser, as the site refuses scripted requests.
- **Notes:**
  - CBO is independent of the Treasury and compiles its own review, though its final figures reflect the Treasury's September statement. Every line CBO publishes matches the Treasury's to the nearest billion, for 2025 as well as 2026.
  - The two remainders are rounding apart: other revenue rounds to 365 from the Treasury and 364 from CBO's rounded parts, and other programmes to 1,890 and 1,891.
  - Medicare follows CBO's definition, net of premiums and other offsetting receipts; the Treasury's own Medicare function (1,072.6) counts slightly differently. Interest is CBO's net interest on the public debt; the Treasury's net interest function (1,051.8) nets out other interest too.
  - Neutral framing: the chart shows a fact, with no comparison or comment. Steps follow CBO's order, so the largest programmes come first and the remainder last.

## Project

Date convention for every data block. FusionCharts reads `end` as the start of that day. So every `end` below is exclusive: a task that finished on 24 July has `end` 25 July. Where one phase finished and the next began on the same day, both share that date. All pages were read on 2026-12-23.

### gantt
- **Identity:** `gantt`, Gantt, variant `base`.
- **Topic:** Building the Eiffel Tower, January 1887 to March 1889. Four phases follow each other in a clean line over about 26 months, so quarter headers read well.
- **Suggested copy:** caption "Building the Eiffel Tower, 1887 to 1889" (39 characters); subtitle `Source: G. Eiffel (1900), Tour Eiffel official site`; process column "Phase"; task column "Work"; header "Quarter". No number prefix or suffix.
- **Data:**
```json
{
  "tasks": [
    {"process": "Foundations", "task": "Dig and pour the foundations", "start": "1887-01-26", "end": "1887-07-01"},
    {"process": "First platform", "task": "Raise the four legs to the first platform", "start": "1887-07-01", "end": "1888-04-01"},
    {"process": "Second platform", "task": "Build up to the second platform", "start": "1888-04-01", "end": "1888-08-14"},
    {"process": "Top", "task": "Build up to the summit", "start": "1888-08-14", "end": "1889-04-01"}
  ],
  "headers": {
    "quarters": [
      {"label": "Q1 1887", "start": "1887-01-01", "end": "1887-04-01"},
      {"label": "Q2 1887", "start": "1887-04-01", "end": "1887-07-01"},
      {"label": "Q3 1887", "start": "1887-07-01", "end": "1887-10-01"},
      {"label": "Q4 1887", "start": "1887-10-01", "end": "1888-01-01"},
      {"label": "Q1 1888", "start": "1888-01-01", "end": "1888-04-01"},
      {"label": "Q2 1888", "start": "1888-04-01", "end": "1888-07-01"},
      {"label": "Q3 1888", "start": "1888-07-01", "end": "1888-10-01"},
      {"label": "Q4 1888", "start": "1888-10-01", "end": "1889-01-01"},
      {"label": "Q1 1889", "start": "1889-01-01", "end": "1889-04-01"},
      {"label": "Q2 1889", "start": "1889-04-01", "end": "1889-07-01"}
    ],
    "months": {"start": "1887-01-01", "end": "1889-06-01"}
  },
  "context": [
    {"date": "1889-03-31", "label": "Top reached, flag raised"},
    {"date": "1889-04-15", "label": "Ironwork assembly finished"},
    {"date": "1889-05-15", "label": "Opened to the public"}
  ]
}
```
- **Sources:**
  - https://archive.org/details/n-0106381-pdf-1-400 (Gustave Eiffel, *La Tour de trois cents mètres*, 1900, BnF scan; I read the OCR text file). Its weekly site reports give every phase date in the data block. Foundations ran 26 Jan to 30 Jun 1887. The first platform was done on 1 Apr 1888 and the second on 14 Aug 1888. The top was reached on 31 Mar 1889 and assembly finished on 15 Apr 1889. The tower opened to the public on 15 May 1889, after the fair opened on 6 May. Read 2026-12-23.
  - https://web.archive.org/web/20250101234131/https://www.toureiffel.paris/en/the-monument/history (official SETE site; the live page refuses automated fetches). Its "construction schedule" box confirms all five phase dates in the data block. Read 2026-12-23.
  - https://www.wbez.org/shows/worldview/world-history-minute-the-eiffel-tower-opens-to-the-public-may-15-1889/78094be9-61b1-4297-8bbb-9a1fb01ab24e (WBEZ Chicago). Confirms the public opening on 15 May 1889. Read 2026-12-23.
  - https://www.history.com/this-day-in-history/march-31/eiffel-tower-opens (History.com). Confirms the 31 Mar 1889 ceremony at the top. Read 2026-12-23.
- **Notes:** The official site cites the same dates as Eiffel's book, but it is a different publisher and I read the primary book itself. Eiffel's book splits the top phase further. An intermediate platform was done on 30 Nov 1888 and the third platform on 24 Feb 1889. Use these if you want six bars. The official "universal exhibition" page says the fair ran from 15 May, but the fair opened on 6 May. 15 May is the tower's public opening, so keep that wording. Day 1 of the foundations is 26 Jan in both main sources. Some secondary sites give 28 Jan; ignore them. Confirmed: yes.

### gantt-with-dependencies
- **Identity:** `gantt-with-dependencies`, Gantt, variant `dependencies`.
- **Topic:** Apollo 11, 16 to 24 July 1969. Each phase can only start when the one before ends, so finish-to-start links are natural.
- **Suggested copy:** caption "Apollo 11: to the Moon and back in eight days" (45 characters); subtitle `Source: NASA, Smithsonian, Planetary Society`; task column "Phase"; header "Day (UTC)". Milestone label "Splashdown".
- **Data:**
```json
{
  "tasks": [
    {"id": "t1", "task": "Launch and coast to the Moon", "start": "1969-07-16", "end": "1969-07-19"},
    {"id": "t2", "task": "Lunar orbit", "start": "1969-07-19", "end": "1969-07-20"},
    {"id": "t3", "task": "Landing and moonwalk", "start": "1969-07-20", "end": "1969-07-22"},
    {"id": "t4", "task": "Return to Earth", "start": "1969-07-22", "end": "1969-07-25"}
  ],
  "links": [["t1", "t2"], ["t2", "t3"], ["t3", "t4"]],
  "milestone": {"date": "1969-07-24", "taskId": "t4", "label": "Splashdown, 16:50 UTC"},
  "altMilestone": {"date": "1969-07-20", "taskId": "t3", "label": "Eagle lands, 20:17 UTC"}
}
```
- **Sources:**
  - https://www.nasa.gov/history/apollo-11-mission-overview/ (NASA). Confirms launch on 16 Jul at 9:32 a.m. EDT and lunar orbit insertion on 19 Jul. Confirms undocking and landing on 20 Jul, and the first step that evening EDT. Confirms splashdown on 24 Jul at 12:50 p.m. EDT. Read 2026-12-23.
  - https://airandspace.si.edu/apollo-11-timeline (Smithsonian National Air and Space Museum). Confirms launch 13:32 UTC 16 Jul and landing 20:17 UTC 20 Jul. Confirms the first step at 02:56 UTC 21 Jul and lunar liftoff at 17:54 UTC 21 Jul. Confirms leaving lunar orbit at 04:55 UTC 22 Jul and splashdown on 24 Jul. Read 2026-12-23.
  - https://www.planetary.org/space-missions/apollo-11 (The Planetary Society). Its timeline table confirms translunar injection at 16:22 UTC on 16 Jul. It confirms lunar orbit insertion at 17:21:50 UTC on 19 Jul and touchdown at 20:17:39 UTC on 20 Jul. It confirms liftoff from the Moon at 17:54 UTC on 21 Jul and splashdown at 16:50:35 UTC on 24 Jul. Read 2026-12-23.
- **Notes:** All days are UTC. In US Eastern time the first step falls on the evening of 20 July, not 21 July. The bars follow UTC, so the moonwalk sits on 21 July inside t3. End dates are exclusive: t4 ends on 24 July, so its `end` is 25 July. The variant asks for the star on the last task, so splashdown is the main milestone. Landing is offered as an alternative on t3. The Smithsonian page prints splashdown as "4:51 UTC", which is a typo for 16:51 UTC (its own ET time is 12:51 p.m.). Confirmed: yes.

### draggable-gantt
- **Identity:** `draggable-gantt`, Gantt, variant `draggable`.
- **Topic:** NASA's Ingenuity Mars Helicopter on the way to its first flight, April 2021. The team really did reschedule. A spin test ended early on 9 April, so the flight planned for 11 April moved to 19 April. The user can drag the last two bars just as the team did.
- **Suggested copy:** caption "Ingenuity's first flight on Mars, rescheduled" (45 characters); subtitle `Source: NASA JPL, Space.com, PBS NewsHour`; task column "Step"; header "Day". Hint text: "Drag a bar to reschedule it".
- **Data:**
```json
{
  "tasks": [
    {"id": "t1", "task": "Drop to the surface and first night alone", "start": "2021-04-03", "end": "2021-04-05"},
    {"id": "t2", "task": "Unlock the rotor blades", "start": "2021-04-07", "end": "2021-04-08"},
    {"id": "t3", "task": "High-speed spin test", "start": "2021-04-09", "end": "2021-04-10"},
    {"id": "t4", "task": "First flight", "start": "2021-04-11", "end": "2021-04-12"}
  ],
  "planAsOf": "2021-04-05",
  "rescheduledTo": {
    "t3": {"start": "2021-04-16", "end": "2021-04-17", "note": "Full-speed spin completed 16 April"},
    "t4": {"start": "2021-04-19", "end": "2021-04-20", "note": "Flew 19 April"}
  }
}
```
- **Sources:**
  - https://www.jpl.nasa.gov/news/nasas-mars-helicopter-survives-first-cold-martian-night-on-its-own/ (NASA JPL, 5 Apr 2021). Confirms the drop from the rover on 3 April and the first night survived. Confirms the first flight was set for no sooner than the evening of 11 April. Read 2026-12-23.
  - https://science.nasa.gov/blog/mars-helicopter-flight-delayed-to-no-earlier-than-april-14/ (NASA, 10 Apr 2021). Confirms the blade unlock on 7 April and the spin test on Friday 9 April that ended early. Confirms the move to no earlier than 14 April. Read 2026-12-23.
  - https://science.nasa.gov/blog/working-the-challenge-two-paths-to-first-flight-on-mars (NASA, 16 Apr 2021). Confirms the full-speed spin test was completed on 16 April. Read 2026-12-23.
  - https://www.jpl.nasa.gov/news/nasas-ingenuity-mars-helicopter-succeeds-in-historic-first-flight/ (NASA JPL). Confirms the flight on 19 April 2021. Read 2026-12-23.
  - https://www.space.com/nasa-mars-helicopter-flight-delay (Space.com, 10 Apr 2021). Confirms the 7 April unlock and the 9 April spin test. Confirms the move to 14 April and a further delay announced on 12 April. Read 2026-12-23.
  - https://www.space.com/mars-helicopter-second-spin-test-success (Space.com, 17 Apr 2021). Confirms the successful spin on Friday 16 April and the original 11 April target. Also confirms the drop on 3 April. Read 2026-12-23.
  - https://www.pbs.org/newshour/science/nasa-helicopter-ingenuity-successfully-flies-on-mars (AP via PBS NewsHour). Confirms the release onto the airfield on 3 April and the flight on Monday 19 April. Read 2026-12-23.
- **Notes:** The default bars show the plan as it stood on 5 April. `rescheduledTo` holds the real dates for a reset button or a tooltip. A low-speed spin at 50 rpm followed the unlock, but no page I read gives its exact day, so it is left out. NASA gave the 11 April target in US time ("evening of April 11"). The flight itself was on 19 April in both US time and UTC. Confirmed: yes.

### gantt-with-progress
- **Identity:** `gantt-with-progress`, Gantt, variant `progress`.
- **Topic:** Aligning the James Webb Space Telescope's 18 mirror segments, 2 February to 23 April 2022. NASA described seven named steps in order, which suits a progress view on a stated day.
- **Suggested copy:** caption "Aligning Webb's mirrors, as of 24 March 2022" (44 characters); subtitle `Source: NASA, ESA, McElwain et al. (PASP 2023)`; task column "Alignment step"; progress column "Done"; value suffix "%".
- **Data:**
```json
{
  "asOf": "2022-03-24",
  "tasks": [
    {"id": "s1", "task": "Segment image identification", "start": "2022-02-02", "end": "2022-02-09", "done": 100},
    {"id": "s2", "task": "Segment alignment", "start": "2022-02-09", "end": "2022-02-20", "done": 100},
    {"id": "s3", "task": "Image stacking", "start": "2022-02-20", "end": "2022-02-23", "done": 100},
    {"id": "s4", "task": "Coarse phasing", "start": "2022-02-23", "end": "2022-03-04", "done": 100},
    {"id": "s5", "task": "Fine phasing", "start": "2022-03-04", "end": "2022-03-12", "done": 100},
    {"id": "s6", "task": "Telescope alignment over instrument fields of view", "start": "2022-03-12", "end": "2022-04-02", "done": 57},
    {"id": "s7", "task": "Iterate alignment for final correction", "start": "2022-04-02", "end": "2022-04-24", "done": 0}
  ]
}
```
- **Sources:**
  - https://science.nasa.gov/blogs/webb/2022/02/03/photons-incoming-webb-team-begins-aligning-the-telescope/ (NASA). Confirms the seven step names in order and the start of alignment that week. Read 2026-12-23.
  - https://science.nasa.gov/blogs/webb/2022/02/11/photons-received-webb-sees-its-first-star-18-times/ (NASA). Confirms image capture began on 2 Feb. Read 2026-12-23.
  - https://www.esa.int/Science_Exploration/Space_Science/Webb/Photons_received_Webb_sees_its_first_star_18_times (ESA, 11 Feb 2022). Confirms image capture began on 2 February. Read 2026-12-23.
  - https://arxiv.org/abs/2301.01779 (McElwain et al. 2023, PASP 135, "The James Webb Space Telescope Mission: Optical Telescope Element"; I read the arXiv PDF text, Table 3). Its Table 3 gives the actual finish day of each step, which sets every bar end in the data block. Fine phasing finished on 11 Mar and full alignment on 23 Apr. Read 2026-12-23.
  - https://www.stsci.edu/jwst-program-info/visits/?program=1137, ?program=1141, ?program=1143, ?program=1147, ?program=1148 and ?program=1467 (Space Telescope Science Institute, which runs Webb: the visit records of each commissioning program, with the start and end of every visit in UT). Program titles come from the public program pages, for example https://www.stsci.edu/jwst-program-info/program/?program=1137. The same exposures are in the MAST archive (https://mast.stsci.edu, queried by proposal ID). Read 2026-12-23.
    - OTE-04 Segment ID (1137): last visit ended 8 February 2022, 04:14.
    - OTE-07 Global Alignment 1 (1141), NASA's segment alignment: last visit ended 19 February, 20:24.
    - OTE-09 Image Stacking 1 (1143): last visit ended 22 February, 14:12.
    - OTE-12 Coarse Phasing 1 (1147) ended 28 February, 05:38. OTE-13 NIRCam-only coarse multi-field (1148), the last coarse-phasing activity in the paper's table, ended 4 March, 04:58. The next program, a second segment image array (1150), began on 4 March at 10:42.
    - MIMF Corrections-2 (1467), the last alignment program: 23 April, 04:18 to 05:41, the day the paper gives for "OTE Alignment Complete".
  - https://science.nasa.gov/blogs/webb/2022/02/18/webb-team-brings-18-dots-of-starlight-into-hexagonal-formation/ (NASA). Confirms step 1 was complete by 18 Feb. Read 2026-12-23.
  - https://www.astronomy.com/space-exploration/snapshot-the-james-webb-space-telescope-sees-stars/ (Astronomy magazine, 24 Feb 2022). Confirms step 1 was complete. Read 2026-12-23.
  - https://science.nasa.gov/blogs/webb/2022/02/25/webb-mirror-alignment-continues-successfully/ (NASA). Confirms steps 2 and 3 were complete and coarse phasing was starting by 25 Feb. Read 2026-12-23.
  - https://www.space.com/jwst-nearly-halfway-through-mirror-alignment (Space.com, 25 Feb 2022). Confirms the same. Read 2026-12-23.
  - https://www.nasa.gov/news-release/nasas-webb-reaches-alignment-milestone-optics-working-successfully/ (NASA). Confirms fine phasing was completed on 11 March. Read 2026-12-23.
  - https://www.esa.int/Science_Exploration/Space_Science/Webb/Webb_reaches_alignment_milestone (ESA). Confirms the same 11 March date. Read 2026-12-23.
  - https://science.nasa.gov/blogs/webb/2022/03/24/webb-continues-multi-instrument-alignment/ (NASA, 24 Mar 2022, the as-of date). Calls step 6 "the sixth stage", under way. Read 2026-12-23.
  - https://science.nasa.gov/blogs/webb/2022/04/01/webb-completes-first-multi-instrument-alignment/ (NASA). Confirms step 6 had concluded by 1 April. Read 2026-12-23.
  - https://www.space.com/james-webb-space-telescope-instrument-alignment (Space.com, 1 Apr 2022). Confirms the same. Read 2026-12-23.
  - https://science.nasa.gov/blogs/webb/2022/04/28/nasas-webb-in-full-focus-ready-for-instrument-commissioning/ (NASA). Confirms the seventh step was complete. Announced 28 April. Read 2026-12-23.
  - https://www.esa.int/ESA_Multimedia/Images/2022/04/Webb_in_full_focus (ESA, 28 Apr 2022). Confirms the same. Read 2026-12-23.
- **Notes:** The done share for step 6 is computed from elapsed days, not published. On 24 March, 12 of its 21 days had passed, which gives 57%. Step boundaries come from the as-run table in McElwain et al. Each step's start is the day after the previous step finished. Steps overlapped a little in practice. NASA and ESA posts confirm each step was finished, but their dates are when the news went out. Those dates are always a few days after the paper's dates, so the two agree but are not the same day. Step 6 ends on NASA's public "concluded" date of 1 April. The paper's first multi-instrument sensing ended on 20 March, and the analysis that followed took until 1 April. Step 7 ends when the paper says alignment finished (23 April). NASA announced it on 28 April. Confirmed: partly, before the third pass (start, fine phasing and the step order are confirmed in 2 or more sources; the exact finish days of steps 1 to 4 came from one peer-reviewed table and the public posts only bracket them). Checked again on 23 December 2026: the team's other paper, Acton et al., "Phasing the Webb Telescope" (Proc. SPIE 12180, 121800U, 2022, https://ntrs.nasa.gov/citations/20230011349), describes each step but gives no dates. No second source for those four days was found, and the topic is kept because every other value is confirmed.
- **Third pass, 23 December 2026: confirmed.** The four finish days now have a second, independent record: STScI's visit records of the commissioning programs, listed under the sources. They are the observatory's log of when each step's exposures ran, separate from the team's paper. Steps 1 to 3 end on the same UT day in both: 8, 19 and 22 February. Step 4 ends on 3 March in the paper; its last visit ran to 04:58 UT on 4 March, five hours past midnight, and the next step's first visit began later that morning. At the chart's one-day resolution the two agree. The final step's end, 23 April, is also in both. Program 1141 is called "Global Alignment" at STScI; it is the step NASA calls segment alignment. The bars and the 57% are unchanged; only the note and the sources changed.

### gantt-with-non-working-days
- **Identity:** `gantt-with-non-working-days`, Gantt, variant `non-working-days`.
- **Topic:** The 2025 Tour de France, 5 to 27 July. There are 21 race days and two real rest days, so shaded days off and a "today" line fit naturally.
- **Suggested copy:** caption "Tour de France 2025, stage by stage" (35 characters); subtitle `Source: letour.fr, Cyclingnews`; row column "Stage type"; header "Day". Today label "Today: stage 12". Rest-day labels as in the data.
- **Data:**
```json
{
  "rows": ["Flat", "Hilly", "Mountain", "Time trial"],
  "tasks": [
    {"row": "Flat", "task": "Stage 1, Lille Métropole > Lille Métropole", "start": "2025-07-05", "end": "2025-07-06"},
    {"row": "Hilly", "task": "Stage 2, Lauwin-Planque > Boulogne-sur-Mer", "start": "2025-07-06", "end": "2025-07-07"},
    {"row": "Flat", "task": "Stage 3, Valenciennes > Dunkerque", "start": "2025-07-07", "end": "2025-07-08"},
    {"row": "Hilly", "task": "Stage 4, Amiens Métropole > Rouen", "start": "2025-07-08", "end": "2025-07-09"},
    {"row": "Time trial", "task": "Stage 5, Caen > Caen", "start": "2025-07-09", "end": "2025-07-10"},
    {"row": "Hilly", "task": "Stage 6, Bayeux > Vire Normandie", "start": "2025-07-10", "end": "2025-07-11"},
    {"row": "Hilly", "task": "Stage 7, Saint-Malo > Mûr-de-Bretagne Guerlédan", "start": "2025-07-11", "end": "2025-07-12"},
    {"row": "Flat", "task": "Stage 8, Saint-Méen-le-Grand > Laval Espace Mayenne", "start": "2025-07-12", "end": "2025-07-13"},
    {"row": "Flat", "task": "Stage 9, Chinon > Châteauroux", "start": "2025-07-13", "end": "2025-07-14"},
    {"row": "Mountain", "task": "Stage 10, Ennezat > Le Mont-Dore Puy de Sancy", "start": "2025-07-14", "end": "2025-07-15"},
    {"row": "Flat", "task": "Stage 11, Toulouse > Toulouse", "start": "2025-07-16", "end": "2025-07-17"},
    {"row": "Mountain", "task": "Stage 12, Auch > Hautacam", "start": "2025-07-17", "end": "2025-07-18"},
    {"row": "Time trial", "task": "Stage 13, Loudenvielle > Peyragudes", "start": "2025-07-18", "end": "2025-07-19"},
    {"row": "Mountain", "task": "Stage 14, Pau > Luchon-Superbagnères", "start": "2025-07-19", "end": "2025-07-20"},
    {"row": "Hilly", "task": "Stage 15, Muret > Carcassonne", "start": "2025-07-20", "end": "2025-07-21"},
    {"row": "Mountain", "task": "Stage 16, Montpellier > Mont Ventoux", "start": "2025-07-22", "end": "2025-07-23"},
    {"row": "Flat", "task": "Stage 17, Bollène > Valence", "start": "2025-07-23", "end": "2025-07-24"},
    {"row": "Mountain", "task": "Stage 18, Vif > Courchevel Col de la Loze", "start": "2025-07-24", "end": "2025-07-25"},
    {"row": "Mountain", "task": "Stage 19, Albertville > La Plagne", "start": "2025-07-25", "end": "2025-07-26"},
    {"row": "Hilly", "task": "Stage 20, Nantua > Pontarlier", "start": "2025-07-26", "end": "2025-07-27"},
    {"row": "Flat", "task": "Stage 21, Mantes-la-Ville > Paris Champs-Élysées", "start": "2025-07-27", "end": "2025-07-28"}
  ],
  "daysOff": [
    {"date": "2025-07-15", "label": "Rest day, Toulouse"},
    {"date": "2025-07-21", "label": "Rest day, Montpellier"}
  ],
  "today": "2025-07-17"
}
```
- **Sources:**
  - https://web.archive.org/web/20250709212940/https://www.letour.fr/en/overall-route (official race site, captured during the race; the live page now shows 2027). Confirms every stage date and town in the data block, with each stage's type. Confirms rest days on Tue 15 July in Toulouse and Mon 21 July in Montpellier. Read 2026-12-23.
  - https://www.cyclingnews.com/races/tour-de-france-2025/ (Cyclingnews). Confirms the same stage dates and towns. Also confirms the two rest days and their towns. Read 2026-12-23.
- **Notes:** The stage types are the race organiser's labels, and the counts per row match its own summary. "Today" is a demo choice: 17 July, the Hautacam stage, so one rest day falls before the line and one after. Move it if you like. Two rows (Flat and Mountain) hold most bars, which keeps the shading easy to see. If you prefer one bar per row, group by race week instead. Each week ends just before a rest day or in Paris. Confirmed: yes.

### gantt-with-baseline
- **Identity:** `gantt-with-baseline`, Gantt, variant `baseline`.
- **Topic:** Unfolding the James Webb Space Telescope, December 2021 to January 2022. NASA published a day-by-day plan before launch, and the real dates came within one or two days of it. That is a good, positive plan-versus-actual story.
- **Suggested copy:** caption "Webb unfolds in space: plan versus actual" (41 characters); subtitle `Source: NASA, ESA, NASASpaceflight, Spaceflight Now`; task column "Deployment"; legend "Plan before launch" and "Actual"; header "Day".
- **Data:**
```json
[
  {"id": "d1", "task": "Sunshield pallets", "planStart": "2021-12-28", "planEnd": "2021-12-29", "start": "2021-12-28", "end": "2021-12-29"},
  {"id": "d2", "task": "Sunshield tensioning", "planStart": "2022-01-01", "planEnd": "2022-01-03", "start": "2022-01-03", "end": "2022-01-05"},
  {"id": "d3", "task": "Secondary mirror", "planStart": "2022-01-04", "planEnd": "2022-01-05", "start": "2022-01-05", "end": "2022-01-06"},
  {"id": "d4", "task": "Primary mirror wings", "planStart": "2022-01-06", "planEnd": "2022-01-08", "start": "2022-01-07", "end": "2022-01-09"},
  {"id": "d5", "task": "L2 orbit insertion", "planStart": "2022-01-23", "planEnd": "2022-01-24", "start": "2022-01-24", "end": "2022-01-25"}
]
```
- **Sources:**
  - https://science.nasa.gov/blogs/webb/2021/12/24/key-milestones-after-liftoff/ (NASA, posted the day before launch). Gives the plan in days after launch. Pallets at 3 days and tensioning from 7 to 8 days. The secondary mirror at 10 days, with the wings at 12 and 13 days. The L2 insertion burn at 29 days. Read 2026-12-23.
  - https://web.archive.org/web/20211222133810/https://webb.nasa.gov/content/webbLaunch/flightDataRevCurrent.js (NASA Deployment Explorer data, captured 22 Dec 2021, before launch). Gives the same "Launch + N days" values. Read 2026-12-23.
  - https://web.archive.org/web/2022/https://www.nasaspaceflight.com/2021/12/james-webb-deployment-sequence-underway/ (NASASpaceflight.com; the live page refuses automated fetches). Gives the same day counts as NASA, written as T+ days. Read 2026-12-23.
  - https://science.nasa.gov/blogs/webb/2021/12/28/aft-sunshield-pallet-deployed/ (NASA). Actual: forward pallet done 1:21 p.m. EST and aft pallet 7:27 p.m. EST, both on 28 Dec. Read 2026-12-23.
  - https://www.esa.int/Science_Exploration/Space_Science/Webb/Webb_sunshield_fully_deployed (ESA, 5 Jan 2022). Confirms sunshield work began on 28 Dec. Also confirms the team paused a day to tune power before tensioning. Read 2026-12-23.
  - https://science.nasa.gov/blogs/webb/2022/01/03/first-layer-of-webbs-sunshield-tightened/ (NASA). Actual: tensioning began around 10 a.m. EST on 3 Jan. Read 2026-12-23.
  - https://www.nasa.gov/news-release/sunshield-successfully-deploys-on-nasas-next-flagship-telescope/ (NASA). Actual: fully tensioned at 11:59 a.m. EST on 4 Jan. Read 2026-12-23.
  - https://science.nasa.gov/blogs/webb/2022/01/05/secondary-mirror-deployment-confirmed/ (NASA). Actual: secondary mirror deployed and latched on 5 Jan. Read 2026-12-23.
  - https://spaceflightnow.com/2022/01/05/webbs-secondary-mirror-successfully-deployed/ (Spaceflight Now). Confirms the mirror unfolded on Wednesday 5 Jan. Also confirms the sunshield work ran Monday and Tuesday (3 and 4 Jan). Read 2026-12-23.
  - https://www.nasa.gov/news-release/nasas-webb-telescope-reaches-major-milestone-as-mirror-unfolds/ (NASA). Actual: first wing on 7 Jan and second on 8 Jan. Read 2026-12-23.
  - https://www.esa.int/Science_Exploration/Space_Science/Webb/Webb_deployment_complete (ESA, 8 Jan 2022). Confirms port wing 7 Jan and starboard wing 8 Jan. Read 2026-12-23.
  - https://science.nasa.gov/blogs/webb/2022/01/24/orbital-insertion-burn-a-success-webb-arrives-at-l2/ (NASA). Actual: L2 burn at 2 p.m. EST on 24 Jan. Read 2026-12-23.
  - https://esa.int/Science_Exploration/Space_Science/Webb/Webb_has_arrived_at_L2 (ESA, 24 Jan 2022). Confirms the burn at 20:00 CET on 24 Jan. Read 2026-12-23.
- **Notes:** Plan dates are launch day plus N days. Launch was 25 Dec 2021 at 12:20 UTC, so 3 days lands on 28 Dec and 29 days on 23 Jan. NASA always said the order and timing could change, and the team took an extra day to tune the power system before tensioning. Tensioning finished two days after plan. The mirror steps finished one day after plan. Actual days are US Eastern dates from NASA. The aft pallet finished at 7:27 p.m. EST, which is 00:27 UTC on 29 Dec. Keeping it on 28 Dec matches NASA's own day. The L2 plan says the burn at 29 days and orbit insertion complete at 29.5 days (00:20 UTC on 24 Jan). I used the burn day. Confirmed: yes.

### gantt-with-task-table
- **Identity:** `gantt-with-task-table`, Gantt, variant `task-table`.
- **Topic:** Hubble Servicing Mission 4 (shuttle mission STS-125), 11 to 24 May 2009. Five spacewalks by two alternating pairs suit owner and length columns beside the bars.
- **Suggested copy:** caption "Hubble's last service call, May 2009" (36 characters); subtitle `Source: NASA, Spacefacts, Scientific American, Universe Today`; columns `Task | Owner | Length (h:mm) | Status`; header "Day".
- **Data:**
```json
[
  {"id": "h1", "task": "Launch of Atlantis", "owner": "Atlantis crew", "start": "2009-05-11", "end": "2009-05-12", "duration": "", "status": "Done"},
  {"id": "h2", "task": "Capture Hubble with the robotic arm", "owner": "McArthur", "start": "2009-05-13", "end": "2009-05-14", "duration": "", "status": "Done"},
  {"id": "h3", "task": "Spacewalk 1: new Wide Field Camera 3", "owner": "Grunsfeld and Feustel", "start": "2009-05-14", "end": "2009-05-15", "duration": "7:20", "status": "Done"},
  {"id": "h4", "task": "Spacewalk 2: gyroscopes and batteries", "owner": "Massimino and Good", "start": "2009-05-15", "end": "2009-05-16", "duration": "7:56", "status": "Done"},
  {"id": "h5", "task": "Spacewalk 3: Cosmic Origins Spectrograph", "owner": "Grunsfeld and Feustel", "start": "2009-05-16", "end": "2009-05-17", "duration": "6:36", "status": "Done"},
  {"id": "h6", "task": "Spacewalk 4: imaging spectrograph repair", "owner": "Massimino and Good", "start": "2009-05-17", "end": "2009-05-18", "duration": "8:02", "status": "Done"},
  {"id": "h7", "task": "Spacewalk 5: guidance sensor and blankets", "owner": "Grunsfeld and Feustel", "start": "2009-05-18", "end": "2009-05-19", "duration": "7:02", "status": "Done"},
  {"id": "h8", "task": "Release Hubble", "owner": "McArthur", "start": "2009-05-19", "end": "2009-05-20", "duration": "", "status": "Done"},
  {"id": "h9", "task": "Landing at Edwards", "owner": "Atlantis crew", "start": "2009-05-24", "end": "2009-05-25", "duration": "", "status": "Done"}
]
```
- **Sources:**
  - https://www3.nasa.gov/centers/kennedy/pdf/363803main_STS125.pdf (NASA Kennedy fact sheet). Confirms launch at 2:01 p.m. EDT on 11 May and landing at 11:39 a.m. EDT on 24 May. Confirms McArthur grappled Hubble at 1:14 p.m. EDT. Confirms the date and pair of each spacewalk. Also confirms each length and main job. Read 2026-12-23.
  - https://science.nasa.gov/mission/hubble/observatory/missions-to-hubble/servicing-mission-4-timeline-non-interactive-full-text/ (NASA Hubble). Confirms launch on 11 May and capture on 13 May. Confirms the spacewalks on 14 to 18 May with their pairs. Confirms release on 19 May and landing on 24 May. Read 2026-12-23.
  - https://www.spacefacts.de/mission/english/sts-125.htm (Spacefacts, an independent spaceflight database). Confirms launch 18:01 UTC on 11 May and landing 15:39 UTC on 24 May. Its EVA table confirms the date and crew pair of each spacewalk. It also gives UTC start and end times with each length. Confirms the grapple at 17:14 UTC by McArthur. Read 2026-12-23.
  - https://www.universetoday.com/30782/hubble-captured-by-space-shuttle-crew/ (Universe Today, 13 May 2009). Confirms the capture at 1:14 EDT that day. Read 2026-12-23.
  - https://www.scientificamerican.com/blog/news-blog/hubble-released-from-space-shuttles-2009-05-19/ (Scientific American, 19 May 2009). Confirms McArthur released Hubble at 8:57 a.m. EDT that day. Read 2026-12-23.
  - https://www.nasa.gov/mission/sts-125/ (NASA). Confirms the launch and landing dates and times. Read 2026-12-23.
- **Notes:** All five spacewalks started and ended on the same calendar day in both EDT and UTC. The lengths add up to 36 hours 56 minutes, which matches NASA's mission total. The Register reported 6:56 for the fifth spacewalk on the day. NASA and Spacefacts both say 7:02, so use that. Rows without a length are one-off events, so their duration is blank. Show a dash or the event time there if the table needs a value. The landing moved by two days because of weather in Florida. Confirmed: yes.

### gantt-with-critical-path
- **Identity:** `gantt-with-critical-path`, Gantt, variant `critical-path`.
- **Topic:** Building the Golden Gate Bridge, January 1933 to May 1937. The chief engineer's own report says cable work could only start once both towers were ready. The San Francisco pier took far longer than the Marin one. So the south pier and tower set the pace, and the Marin tower had real slack.
- **Suggested copy:** caption "Building the Golden Gate Bridge, 1933 to 1937" (45 characters); subtitle `Source: Golden Gate Bridge District, J. B. Strauss (1937), PBS`; task column "Work"; legend "Critical path" and "Slack"; header "Quarter".
- **Data:**
```json
{
  "tasks": [
    {"id": "g1", "task": "San Francisco pier", "start": "1933-01-05", "end": "1935-01-08", "critical": true},
    {"id": "g2", "task": "San Francisco tower", "start": "1935-01-08", "end": "1935-06-29", "critical": true},
    {"id": "g3", "task": "Catwalks and cable spinning", "start": "1935-08-02", "end": "1936-05-21", "critical": true},
    {"id": "g4", "task": "Deck steel", "start": "1936-06-18", "end": "1936-12-15", "critical": true},
    {"id": "g5", "task": "Roadway paving", "start": "1937-01-19", "end": "1937-04-16", "critical": true},
    {"id": "g6", "task": "Opening to pedestrians", "start": "1937-05-27", "end": "1937-05-28", "critical": true, "milestone": true},
    {"id": "g0", "task": "Marin pier and tower", "start": "1933-01-05", "end": "1934-12-01", "critical": false, "latestEnd": "1935-08-02"}
  ],
  "links": [["g1", "g2"], ["g2", "g3"], ["g3", "g4"], ["g4", "g5"], ["g5", "g6"], ["g0", "g3"]],
  "plannedFinish1932": {"pavingDone": "1936-12-01", "towersReady": "1935-01-01", "cablesDone": "1936-01-01"}
}
```
- **Sources:**
  - https://archive.org/details/goldengatebridge1970gold (J. B. Strauss, *The Golden Gate Bridge: Report of the Chief Engineer*, 1937; I read the OCR text). Confirms work began on 5 Jan 1933, with all four foundations begun together. Explains the choice to build the Marin pier and tower first while the longer San Francisco pier went on. Gives the contract schedule, which had towers ready on 1 Jan 1935 and paving done on 1 Dec 1936. Confirms the Marin tower was ready for cables in November 1934 and the San Francisco pier finished on 8 Jan 1935. Confirms the San Francisco tower was ready for the cable contractor on 28 Jun 1935. Confirms deck steel ran from 18 Jun to 14 Dec 1936 and paving from 19 Jan to 15 Apr 1937. Read 2026-12-23.
  - https://www.goldengate.org/bridge/history-research/bridge-construction/construction/ (Golden Gate Bridge District, official). Confirms the 5 Jan 1933 start and the San Francisco tower from Jan to 28 Jun 1935. Confirms catwalk cables from 2 Aug to 27 Sep 1935 and cable spinning and compression from Oct 1935 to May 1936. Confirms the deck steel ("suspended structure") finished on 14 Dec 1936 and the roadway from 19 Jan to 19 Apr 1937. Read 2026-12-23.
  - https://www.goldengate.org/bridge/history-research/moments-events/key-dates/ (official). Confirms the San Francisco pier finished 8 Jan 1935 and the Marin tower completed in Nov 1934. Confirms cable spinning finished 20 to 22 May 1936 and deck steel began 18 Jun 1936. Confirms the opening to pedestrians on 27 May 1937. Read 2026-12-23.
  - https://www.pbs.org/wgbh/americanexperience/features/goldengate-timeline/ (PBS American Experience). Confirms the 5 Jan 1933 start and the south pier finished in Jan 1935. Confirms the catwalk in Aug 1935 and cable compression finished on 20 May 1936. Confirms the deck surface finished on 15 Apr 1937. Confirms pedestrians first crossed on 27 May 1937. Also says the bridge took four and a half months longer than planned. Read 2026-12-23.
- **Notes:** The slack task is real and documented, but its end is month-level. "Ready for cables in November 1934" comes from the Strauss report and the official key dates. I set the end to 1 Dec 1934. Sources disagree on when the Marin tower was "done". PBS says May 1934. The official site says it was topped out on 28 Jun 1934. The report says ready for cables in Nov 1934. `latestEnd` is the day cable work began (2 Aug 1935), because the report names cable start as the control point. That gives about eight months of slack. The critical chain has short real gaps between tasks, for example between the tower and the catwalk ropes. A purist would call those lags. Paving ended on 15 April in the report and PBS. The official site says 19 April. Two sources agree, so I used 15 April. The 1932 contract plan (`plannedFinish1932`) has paving done on 1 Dec 1936. Against that, the real finish was four and a half months later, as PBS says. It could feed a baseline later. Confirmed: yes, except the slack task's end is month-level (November 1934).

### gantt-with-work-breakdown
- **Identity:** `gantt-with-work-breakdown`, Gantt, variant `work-breakdown`.
- **Topic:** NASA's Artemis I mission, 16 November to 14 December 2022, as a numbered work breakdown. It splits into four phases with timed coasts between seven milestones. Each row has an agency owner, which suits a WBS column.
- **Suggested copy:** caption "Artemis I, around the Moon and back" (35 characters); subtitle `Source: NASA, ESA, Spaceflight Now, Space.com`; columns "WBS", "Task", "Owner"; header "Day (UTC)". Today label "Today: farthest from Earth".
- **Data:** (shared with `gantt-with-summary-tasks`)
```json
{
  "tasks": [
    {"wbs": "1", "task": "Launch and outbound trip", "owner": "NASA"},
    {"wbs": "1.1", "task": "Launch on the Space Launch System", "owner": "NASA", "milestone": "2022-11-16"},
    {"wbs": "1.2", "task": "Coast to the Moon", "owner": "NASA", "start": "2022-11-16", "days": 5},
    {"wbs": "1.3", "task": "Outbound powered flyby", "owner": "ESA service module", "milestone": "2022-11-21"},
    {"wbs": "2", "task": "Distant retrograde orbit", "owner": "NASA"},
    {"wbs": "2.1", "task": "Cruise to orbit insertion", "owner": "NASA", "start": "2022-11-21", "days": 4},
    {"wbs": "2.2", "task": "Orbit insertion burn", "owner": "ESA service module", "milestone": "2022-11-25"},
    {"wbs": "2.3", "task": "Half an orbit around the Moon", "owner": "NASA", "start": "2022-11-25", "days": 6},
    {"wbs": "2.4", "task": "Farthest from Earth, 268,563 miles", "owner": "NASA", "milestone": "2022-11-28"},
    {"wbs": "2.5", "task": "Orbit departure burn", "owner": "ESA service module", "milestone": "2022-12-01"},
    {"wbs": "3", "task": "Return", "owner": "NASA"},
    {"wbs": "3.1", "task": "Coast back to the Moon", "owner": "NASA", "start": "2022-12-01", "days": 4},
    {"wbs": "3.2", "task": "Return powered flyby", "owner": "ESA service module", "milestone": "2022-12-05"},
    {"wbs": "3.3", "task": "Coast home", "owner": "NASA", "start": "2022-12-05", "days": 6},
    {"wbs": "3.4", "task": "Splashdown", "owner": "NASA", "milestone": "2022-12-11"},
    {"wbs": "4", "task": "Recovery", "owner": "NASA and U.S. Navy"},
    {"wbs": "4.1", "task": "Recovery and sail to San Diego", "owner": "NASA and U.S. Navy", "start": "2022-12-11", "days": 2},
    {"wbs": "4.2", "task": "Orion lifted off the ship", "owner": "NASA", "milestone": "2022-12-14"}
  ],
  "links": [["1.1", "1.2"], ["1.2", "1.3"], ["1.3", "2.1"], ["2.1", "2.2"], ["2.2", "2.3"], ["2.3", "2.5"], ["2.5", "3.1"], ["3.1", "3.2"], ["3.2", "3.3"], ["3.3", "3.4"], ["3.4", "4.1"], ["4.1", "4.2"]],
  "today": "2022-11-28",
  "daysOff": []
}
```
- **Sources:**
  - https://www.nasa.gov/mission/artemis-i/ (NASA). Confirms launch at 1:47 a.m. EST on 16 Nov and splashdown at 12:40 p.m. EST on 11 Dec. Read 2026-12-23.
  - https://www.nasa.gov/blogs/missions/2022/11/21/orion-successfully-completes-lunar-flyby-re-acquires-signal-with-earth/ (NASA). Confirms the outbound powered flyby burn at 7:44 a.m. EST on 21 Nov. Read 2026-12-23.
  - https://www.nasa.gov/blogs/missions/2022/11/25/artemis-i-flight-day-10-orion-enters-distant-retrograde-orbit/ (NASA). Confirms the orbit insertion burn at 4:52 p.m. CST on 25 Nov. Read 2026-12-23.
  - https://www.nasa.gov/blogs/missions/2022/11/28/artemis-i-flight-day-13-orion-goes-the-max-distance/ (NASA). Confirms the farthest point, 268,563 miles, just after 3 p.m. CST on 28 Nov. Read 2026-12-23.
  - https://www.nasa.gov/blogs/missions/2022/12/01/artemis-i-flight-day-16-orion-successfully-completes-distant-retrograde-departure-burn/ (NASA). Confirms the departure burn at 3:53 p.m. CST on 1 Dec, on the European Service Module's engine. Read 2026-12-23.
  - https://www.nasa.gov/blogs/missions/2022/12/05/artemis-i-flight-day-20-orion-conducts-return-powered-flyby/ (NASA). Confirms the return flyby on Monday 5 Dec, closest approach at 10:43 a.m. CST. Read 2026-12-23.
  - https://www.nasa.gov/blogs/missions/2022/12/14/artemis-i-update-orion-offloaded-from-uss-portland-in-preparation-for-transport-to-kennedy-space-center/ (NASA). Confirms USS Portland reached Naval Base San Diego on 13 Dec and Orion was lifted off on 14 Dec. Read 2026-12-23.
  - https://esa.int/Newsroom/Press_Releases/First_Artemis_lunar_mission_ends (ESA, 11 Dec 2022). Confirms launch at 06:47 GMT on 16 Nov and the first flyby at 12:44 GMT on 21 Nov. Confirms entry into lunar orbit on 25 Nov and splashdown at 17:40 GMT on 11 Dec. Read 2026-12-23.
  - https://www.esa.int/Science_Exploration/Human_and_Robotic_Exploration/Orion/Artemis_powering_past_the_Moon (ESA, 21 Nov 2022). Confirms the flyby burn on the European Service Module's main engine on 21 Nov. Read 2026-12-23.
  - https://spaceflightnow.com/2022/12/01/artemis-1-orion-dro-departure/ (Spaceflight Now). Confirms the departure burn at 4:53 p.m. EST on 1 Dec and orbit entry on 25 Nov. Confirms the farthest point on 28 Nov and the return flyby on 5 Dec. Also confirms splashdown on 11 Dec. Read 2026-12-23.
  - https://spaceflightnow.com/2022/12/05/artemis-1-capsule-beams-back-spectacular-farewell-views-of-the-moon/ (Spaceflight Now). Confirms the return flyby burn on Monday 5 Dec. Read 2026-12-23.
  - https://www.space.com/artemis-1-orion-capsule-reaches-port (Space.com, 13 Dec 2022). Confirms recovery by USS Portland on 11 Dec and arrival in San Diego on 13 Dec. Confirms the planned lift-off from the ship on 14 Dec. Read 2026-12-23.
- **Notes:** Days are UTC. Every event falls on the same date in UTC and US time, so nothing shifts. For example, the departure burn at 3:53 p.m. CST is 21:53 UTC on 1 Dec. `days` counts whole calendar days from `start`, so each coast ends where the next milestone begins. "ESA service module" means the burns used Orion's main engine on the European Service Module, which ESA supplied. Mission control was NASA's in Houston, with ESA engineers on hand. Change it to "NASA and ESA" if you prefer joint credit. ESA's press release gives orbit entry as "12:44 GMT", which repeats its flyby time. NASA gives 4:52 p.m. CST (22:52 UTC). The date, 25 Nov, is the same either way. "Today" is a demo choice: 28 Nov, the day Orion was farthest from Earth. There are no days off. The spacecraft flew around the clock, so `daysOff` is empty on purpose. Orion later went by truck to Kennedy, arriving 30 Dec, which you can add as 4.3 if you want a longer tail. Confirmed: yes.

### gantt-with-summary-tasks
- **Identity:** `gantt-with-summary-tasks`, Gantt, variant `summary-tasks`.
- **Topic:** The same Artemis I plan, shown as four collapsible phases. Summary bars run from the first to the last child, so you see how the 26 days split across the four phases.
- **Suggested copy:** caption "Artemis I in four phases" (24 characters); subtitle `Source: NASA, ESA, Spaceflight Now, Space.com`; columns "Phase / task", "Owner"; header "Day (UTC)". Summary bar label shows the phase span, for example "16 to 21 Nov".
- **Data:** Use the JSON block in `gantt-with-work-breakdown` above. Rows whose `wbs` has no dot (1 to 4) are the summary tasks. Their spans, worked out from their children, are as follows. Phase 1 runs 16 to 21 Nov. Phase 2 runs 21 Nov to 1 Dec. Phase 3 runs 1 to 11 Dec. Phase 4 runs 11 to 14 Dec. With exclusive ends, the summary rows are:
```json
[
  {"wbs": "1", "start": "2022-11-16", "end": "2022-11-22"},
  {"wbs": "2", "start": "2022-11-21", "end": "2022-12-02"},
  {"wbs": "3", "start": "2022-12-01", "end": "2022-12-12"},
  {"wbs": "4", "start": "2022-12-11", "end": "2022-12-15"}
]
```
- **Sources:** Same as `gantt-with-work-breakdown`. NASA and ESA confirm the dates in phase 1. They also confirm orbit entry and splashdown. NASA and Spaceflight Now confirm the other lunar-orbit and return dates. NASA and Space.com confirm the recovery dates. All read 2026-12-23.
- **Notes:** Summary spans overlap by one day at each handover because a milestone day belongs to both phases. If the chart needs touching but not overlapping bars, end each summary on the milestone day itself instead. There are no days off. "Today" is 28 Nov, as in the other section. Confirmed: yes.

### scrollable-gantt
- **Identity:** `scrollable-gantt`, Gantt, variant `scrollable`.
- **Topic:** The Paris 2024 Olympic Games, 24 July to 11 August 2024. There are 24 sports in four streams, more than fit on screen, and each bar runs from first to last competition day. Football and rugby started two days before the opening ceremony, which makes a nice detail.
- **Suggested copy:** caption "Paris 2024: when each sport was on" (34 characters); subtitle `Source: olympics.com, Wikipedia (checked), NBC`; stream column "Group"; task column "Sport"; header "Day". Optional markers "Opening ceremony" on 26 July and "Closing ceremony" on 11 August.
- **Data:**
```json
{
  "streams": ["Aquatics", "Athletics and combat", "Team sports", "Other sports"],
  "tasks": [
    {"stream": 0, "task": "Swimming", "start": "2024-07-27", "days": 9},
    {"stream": 0, "task": "Diving", "start": "2024-07-27", "days": 15},
    {"stream": 0, "task": "Water polo", "start": "2024-07-27", "days": 16},
    {"stream": 0, "task": "Artistic swimming", "start": "2024-08-05", "days": 6},
    {"stream": 0, "task": "Marathon swimming", "start": "2024-08-08", "days": 2},
    {"stream": 1, "task": "Athletics", "start": "2024-08-01", "days": 11},
    {"stream": 1, "task": "Judo", "start": "2024-07-27", "days": 8},
    {"stream": 1, "task": "Fencing", "start": "2024-07-27", "days": 9},
    {"stream": 1, "task": "Boxing", "start": "2024-07-27", "days": 15},
    {"stream": 1, "task": "Wrestling", "start": "2024-08-05", "days": 7},
    {"stream": 1, "task": "Taekwondo", "start": "2024-08-07", "days": 4},
    {"stream": 2, "task": "Football", "start": "2024-07-24", "days": 18},
    {"stream": 2, "task": "Rugby sevens", "start": "2024-07-24", "days": 7},
    {"stream": 2, "task": "Handball", "start": "2024-07-25", "days": 18},
    {"stream": 2, "task": "Basketball", "start": "2024-07-27", "days": 16},
    {"stream": 2, "task": "Volleyball", "start": "2024-07-27", "days": 16},
    {"stream": 2, "task": "Hockey", "start": "2024-07-27", "days": 14},
    {"stream": 3, "task": "Archery", "start": "2024-07-25", "days": 11},
    {"stream": 3, "task": "Rowing", "start": "2024-07-27", "days": 8},
    {"stream": 3, "task": "Artistic gymnastics", "start": "2024-07-27", "days": 10},
    {"stream": 3, "task": "Surfing", "start": "2024-07-27", "days": 10},
    {"stream": 3, "task": "Track cycling", "start": "2024-08-05", "days": 7},
    {"stream": 3, "task": "Sport climbing", "start": "2024-08-05", "days": 6},
    {"stream": 3, "task": "Breaking", "start": "2024-08-09", "days": 2}
  ],
  "markers": [
    {"date": "2024-07-26", "label": "Opening ceremony"},
    {"date": "2024-08-11", "label": "Closing ceremony"}
  ]
}
```
- **Sources:**
  - Official olympics.com schedule page for each sport, read as Wayback captures, because olympics.com did not answer automated requests. Example: https://web.archive.org/web/20241005210529/https://olympics.com/en/paris-2024/schedule/swimming. Same pattern with the slug changed. Most captures are from 5 Oct 2024. A few later captures held only part of a sport's list. For those sports I used captures from 27 to 29 July 2024. The notes list the capture used for each sport. Each page's session dates confirm the first and last competition day of every sport above. Read 2026-12-23.
  - https://en.wikipedia.org/wiki/2024_Summer_Olympics#Calendar (Wikipedia calendar table; it cites the olympics.com schedule, which I checked above). Confirms the same first and last day for all 24 sports. Read 2026-12-23.
  - https://www.nbcdfw.com/news/sports/2024-paris-olympic-games-start-dates-for-each-sport-opening-closing-ceremonies/3184763/ (NBC 5 Dallas-Fort Worth, Feb 2023 preview). Agrees with 21 of the 24 spans. It also confirms the opening ceremony on 26 July and closing on 11 August. Read 2026-12-23.
- **Notes:** `days` is calendar days from first to last competition day, counted inclusively. It is not the number of days with action. Some sports, such as boxing, had days off inside their span. Three sports differ from NBC's early preview. Handball ran 25 July to 11 August (NBC: 24 July to 9 August). Surfing ran 27 July to 5 August because waves set the days (NBC: 27 to 30 July). Sport climbing ran 5 to 10 August (NBC: 5 to 9). For these three, the official schedule and Wikipedia agree, so I kept those. Surfing was held in Tahiti, 12 hours behind Paris. Wikipedia's table notes that Tahiti dates are local. The 24 rows leave out other sports and disciplines, such as tennis and sailing, to keep four tidy streams. Add them from the same sources if you want a longer scroll. Wayback captures used, by sport:
  - 2024-10-05: most sports.
  - 2025-01-21: judo.
  - 2024-11-30: basketball, volleyball, breaking.
  - 2024-07-27 to 2024-07-29: archery, hockey, surfing.
  - Confirmed: yes (21 spans in three sources; 3 spans in the official schedule and the checked Wikipedia table only).

### network-waterfall

- **Identity:** `network-waterfall`, Network Waterfall, type `stackedbar2d`, variant `network-waterfall` (`src/lib/builders/creative-part4.ts`).
- **Topic:** The world's first website, `info.cern.ch`, which CERN keeps online, loading in a browser today. The demo is about web performance, so the honest real data is a recorded page load.
- **Suggested copy:**
  - Caption: "The first website, loading today" (32 characters)
  - Subtitle: `Source: one recorded visit, <date>`
  - Axis: "Time since the page started (ms)"
- **Data:** none yet. A page load is a one-off measurement, so no second source can confirm it. Record one instead:

```json
{
  "recipe": [
    "Open https://info.cern.ch/hypertext/WWW/TheProject.html in Chrome with an empty cache.",
    "Export the Network panel as HAR.",
    "For each request: start = startedDateTime minus the page start, in ms.",
    "Phases: Queued = blocked + dns + connect + ssl; Waiting = send + wait; Download = receive."
  ],
  "shape": [
    { "file": "TheProject.html", "start": 0, "phases": ["queued", "waiting", "download"] }
  ]
}
```

- **Sources:** none, by design. The measurement itself is the source, and it should be labelled with its date and network.
- **Notes:** Needs a different approach. The first website is a lovely subject, but it loads only a few small files, so the chart would be short. A richer page with a few dozen requests shows the chart type better; choose a public, non-commercial page, such as a space agency's image of the day. Whatever the page, the subtitle must say it is one visit, because timings change every load. The HTTP Archive's Web Almanac publishes median timings across millions of pages, which could set realistic phase lengths if a synthetic waterfall is preferred.
  - **Approach kept, 23 December 2026.** A recorded page load is the honest data for this chart. Timings are a one-off measurement, so no second source can exist; label the chart with the date and the network of the visit.
  - On 23 December 2026 `https://info.cern.ch/` served an expired TLS certificate. Record the visit over `http://`, or pick another page, or the waterfall will show a certificate error instead of a load.
  - **Recorded on 23 December 2026.** Over `http://`, the first website's project page loads as a single request, too short for this chart. The demo records Tim Berners-Lee's March 1989 proposal instead, `https://www.w3.org/History/1989/proposal.html`: the page and its four diagrams, five requests in about 630 ms. The times come from Chrome's own resource timing in one visit, recorded with a Playwright script. CERN's page `http://info.cern.ch/Proposal.html` and W3C's history page date the proposal to March 1989.
