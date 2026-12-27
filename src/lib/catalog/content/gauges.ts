import type { ChartContent } from "@/lib/catalog/types";

export const gaugesContent: Record<string, ChartContent> = {
  "angular-gauge": {
    description:
      "An angular gauge shows one value with a needle on a circular dial. Colored bands divide the scale into ranges, so the position of the needle shows both the value and the range it belongs to.\n\nThis example shows the speed of the Parker Solar Probe, the fastest object ever built, at 192.2 km/s. The first band ends at 68.6 km/s, the record that stood until 2018. The needle stands at almost three times that speed.\n\nAn angular gauge shows only the current value and occupies considerable space. A line chart is a better choice when the history of the value matters, and a bullet graph when several measures share a screen.",
    components: [
      "Needle: the current value on the scale",
      "Colored bands: the former record and the range that the probe added",
      "Scale: tick marks from the lower limit to the upper limit",
      "Pivot: the center around which the needle turns",
      "Value label: the exact reading below the pivot",
    ],
    bestFor: [
      "Manufacturing: hydraulic pressure of a press against its safe range",
      "Automotive: engine speed on a test bench",
      "Sales: share of the monthly quota that a team has reached",
      "Healthcare: occupancy of intensive care beds",
      "Energy: power demand of a site against its contracted limit",
    ],
  },
  "linear-gauge": {
    description:
      "A horizontal linear gauge shows one value with a pointer on a straight scale. Colored bands along the track mark the ranges of the scale. The gauge is low in height, so several of them can be stacked, one for each measure.\n\nThis example shows the flight of a five-month-old bar-tailed godwit, which flew 13,560 km from Alaska to Tasmania in 2022 without a stop. The first band ends at 11,500 km, the previous record. The second band represents the distance that this flight added.\n\nA linear gauge is suitable for up to three or four bands. A bullet graph is more compact when the value has one defined target.",
    components: [
      "Pointer: the current value on the track",
      "Track: a horizontal bar that represents the full scale",
      "Colored bands: the previous record, the distance added and the range not yet reached",
      "Scale: distances in kilometers below the track",
      "Value label: the exact distance at the pointer",
    ],
    bestFor: [
      "Construction: budget spent on a project to date",
      "Logistics: payload of a truck against its permitted weight",
      "IT operations: storage used on a file server",
      "Education: credits completed toward a degree",
      "Clinical research: patients enrolled in a trial against the planned number",
    ],
  },
  "thermometer": {
    description:
      "A thermometer gauge shows one value as the level of liquid in a vertical tube. A higher level represents a higher value. The form suits temperatures and totals that rise toward a goal.\n\nThis example shows 122 °C, the highest temperature at which life is known to grow. The value belongs to a microbe from a deep-sea vent. The level stands well above the boiling point of water.\n\nA thermometer gauge represents a single value. A column chart is a better choice for several locations, and a line chart for changes during the day.",
    components: [
      "Fill level: the current value, measured from the base of the scale",
      "Tube: the full range of the scale, from 0 to 130 °C",
      "Bulb: the base of the tube, which is always filled",
      "Scale: tick marks with temperatures beside the tube",
      "Value label: the exact temperature in figures",
    ],
    bestFor: [
      "Cold chain logistics: temperature inside a refrigerated truck",
      "Nonprofits: donations received toward a campaign goal",
      "Food production: temperature of an industrial oven",
      "Data centers: air temperature at the server racks",
      "Event management: tickets sold toward the capacity of a venue",
    ],
  },
  "bullet-graph": {
    description:
      "A horizontal bullet graph compares one measure with its target on a compact scale. A bar shows the measure, and a short line across the scale marks the target. Shaded bands behind the bar indicate how good the result is.\n\nThis example shows how much of the world's land is protected: 18.7%, against a goal of 30% by 2030. The bar ends in the second band. The previous goal of 17% has therefore been met, while the current goal remains distant.\n\nA bullet graph requires some familiarity with the form. An angular gauge is easier to read for a general audience.",
    components: [
      "Measure bar: the share of land under protection",
      "Target marker: a short line at the goal of 30%",
      "Qualitative bands: shaded ranges with boundaries at the previous and the current goal",
      "Scale: percentages along the base of the graph",
      "Value label: the exact share in figures",
    ],
    bestFor: [
      "Sales: quarterly revenue against quota for each region",
      "Customer support: share of tickets answered within the agreed time",
      "Human resources: positions filled against the annual hiring plan",
      "Public administration: program costs against the approved budget",
      "Telecommunications: network availability against the contracted level",
    ],
  },
  "vertical-bullet": {
    description:
      "A vertical bullet graph shows one measure and its target on an upright scale. The bar rises toward a short horizontal line, which marks the target. The graph is narrow, so five or six measures can stand side by side.\n\nThis example shows how much of the world's ocean is protected. The bar stands at 10%, the exact edge of the first band and the goal that had been set for 2020. The current target of 30% is three times the present level.\n\nA horizontal bullet graph is a better choice when the measures have long names.",
    components: [
      "Upright bar: the share of the ocean under protection",
      "Target line: the goal for 2030, drawn across the scale",
      "Background bands: the ranges below, between and above the two goals",
      "Vertical scale: percentages from 0 to 40",
      "Value label: the exact share below the graph",
    ],
    bestFor: [
      "Manufacturing: daily output of each production line against the plan",
      "Facility management: electricity use of each building against its limit",
      "Finance: spending of each cost center against its allocation",
      "Retail: weekly sales of each store against the target",
      "Fitness: steps on each day of the week against the daily goal",
    ],
  },
  "horizontal-led": {
    description:
      "A horizontal LED gauge shows one value as a row of lit segments. The segments light up from left to right, and their color changes with the range that the value reaches. The color is legible from a distance, even where the figure is not.\n\nThis example shows the geomagnetic storm of May 2024, which reached 9 on the Kp index. Every segment is lit because 9 is the upper limit of the scale. The index had last reached that level in October 2003.\n\nEach segment covers one step of the scale, so small changes are not visible. A linear gauge with a pointer is a better choice when exact values matter.",
    components: [
      "Segments: equal steps of the scale, lit up to the current value",
      "Segment colors: the severity, from no storm to an extreme storm",
      "Scale: tick marks from 0 to 9",
      "Value label: the exact index value below the gauge",
    ],
    bestFor: [
      "Broadcasting: audio level of a studio output",
      "Telecommunications: signal strength of a radio link",
      "IT operations: processor load on a control room display",
      "Meteorology: severity of a storm warning",
      "Machine maintenance: vibration level of a turbine",
    ],
  },
  "vertical-led": {
    description:
      "A vertical LED gauge shows one value as a column of segments that light up from the bottom. The height of the lit part represents the value, and the segment color identifies the range. The form suits quantities that rise, such as the level of a liquid.\n\nThis example shows the largest tidal range ever recorded at Burntcoat Head in Canada, 16.3 m from low water to high water. The segment color changes at 14.5 m, the usual range of a spring tide. The unlit segments represent a height that no tide is known to have reached.\n\nEach segment covers a range of values, so the level moves in steps. A thermometer gauge is a better choice for a continuous reading.",
    components: [
      "Lit segments: the recorded range, counted from the bottom",
      "Unlit segments: the part of the scale above the value",
      "Color ranges: the usual spring tide and the extent of the record beyond it",
      "Scale: heights in meters beside the column",
      "Value label: the exact range in figures",
    ],
    bestFor: [
      "Water utilities: level of a storage reservoir",
      "Energy storage: charge of a battery bank",
      "Occupational safety: noise level at a workstation",
      "Parking management: occupied spaces on each level of a garage",
      "Agriculture: fill level of a grain silo",
    ],
  },
  "radial-bar": {
    description:
      "A radial bar chart shows several percentages as rings around a common center. The angle that a ring covers represents its share of the full scale, and a complete ring represents 100%.\n\nThis example compares daylight on 21 June 2026 in four cities. In Singapore, the Sun is above the horizon for about half of the day. In Tromsø, the Sun does not set, so the ring is complete.\n\nThe length of a ring depends on its distance from the center, so only the angles are comparable. The complete ring of Tromsø, for example, is the innermost and the shortest. A bar chart is a better choice for an exact comparison.",
    components: [
      "Rings: one for each city, with an angle that represents the share of daylight",
      "Tracks: pale circles behind the rings that represent 24 hours",
      "Percentage scale: tick marks around the outer ring",
      "Legend: the name and percentage of each city",
      "Tooltip: the duration of daylight in hours and minutes",
    ],
    bestFor: [
      "Project management: completion of each project phase",
      "Compliance: share of employees with completed training, by department",
      "Consumer health: progress toward daily goals for steps and active minutes",
      "IT operations: processor and memory use of a host",
      "Education: share of the syllabus covered in each subject",
    ],
  },
  "sparkline": {
    description:
      "A sparkline is a small line chart without axes, designed to fit in a table cell or a line of text. The line shows the shape of a trend, and a few figures beside the line identify its key values.\n\nThis example shows the annual census of the Iberian lynx, a species that came close to extinction. The count increases every year, from 1,111 animals in 2020 to 2,663 in 2025.\n\nA sparkline supports a quick comparison of many trends in a list. A full line chart is a better choice when readers need the value of a specific period.",
    components: [
      "Line: the trend of the annual counts",
      "Opening value: the first count, on the left of the line",
      "Closing value: the latest count, on the right of the line",
      "High and low values: the extremes of the series, in brackets",
      "Markers: colored dots at the key points of the line",
    ],
    bestFor: [
      "Asset management: price trend of each holding over recent weeks",
      "Sales: twelve months of revenue beside each customer account",
      "Web services: response time of each endpoint over the last hour",
      "Healthcare: resting heart rate of a patient over the last month",
      "Wildlife conservation: annual population counts beside each species",
    ],
  },
  "spark-column": {
    description:
      "A spark column chart is a small column chart without axes or category labels. Each column represents one period, and separate colors identify the highest and the lowest value. The form suits series in which every period is a separate count.\n\nThis example shows orbital launch attempts in each year from 2014 to 2025. The lowest column is 2016, with 85 launches. The highest column is also the latest, with 329 launches in 2025.\n\nA spark column chart provides an overview only. A column chart with labels is a better choice for a close comparison of two periods.",
    components: [
      "Columns: one for each year, with a height that represents the launches",
      "Highest column: the maximum of the series, in its own color",
      "Lowest column: the minimum of the series, in its own color",
      "High and low values: the two extremes in figures beside the columns",
    ],
    bestFor: [
      "Retail: orders on each of the last 14 days, beside each product",
      "Publishing: articles released in each week of a quarter",
      "Manufacturing: units produced in each shift",
      "Public transport: delays per day on each route",
      "Contact centers: calls received in each hour of the day",
    ],
  },
  "win-loss": {
    description:
      "A spark win/loss chart shows a sequence of results as marks of equal size. A mark that points up represents a win, and a mark that points down represents a loss. The chart reveals streaks rather than margins.\n\nThis example shows the Boat Race between Oxford and Cambridge from the perspective of Cambridge. Oxford won three races in a row from 2013 to 2015, and Cambridge has won the last four. The small gray mark represents 2020, when no race took place.\n\nA win/loss chart does not show the size of a result. A column chart with positive and negative values is a better choice when the margin matters.",
    components: [
      "Upper marks: the years in which Cambridge won",
      "Lower marks: the years in which Oxford won",
      "Gray mark: the year without a race",
      "Tooltip: the year and the winner of the race",
    ],
    bestFor: [
      "Sports: results of a team in the current season",
      "Sales: opportunities won and lost, in order of closing date",
      "Capital markets: trading days that closed higher or lower",
      "Quality assurance: production batches that passed or failed inspection",
      "Software development: automated builds that succeeded or failed",
    ],
  },
  "multi-needle-gauge": {
    description:
      "A multi-needle gauge is an angular gauge with two or more needles on the same dial. Each needle represents a separate value on a shared scale. Differences in color and width distinguish the needles.\n\nThis example compares two land speed records. The thin needle shows Thrust2, which reached 1,019.47 km/h in 1983. The thick needle shows Thrust SSC, which reached 1,227.985 km/h in 1997 and was the first car to exceed the speed of sound.\n\nA multi-needle gauge remains readable with up to three needles. A bar chart is a better choice for a larger number of values.",
    components: [
      "Thick needle: the record of Thrust SSC from 1997",
      "Thin needle: the record of Thrust2 from 1983",
      "Colored bands: the range up to the earlier record and the gain beyond it",
      "Scale: speeds from 0 to 1,400 km/h",
      "Needle labels: the name and speed of each car below the pivot",
    ],
    bestFor: [
      "Chemical industry: actual and set temperature of a reactor",
      "Utilities: current load and the peak load of the day",
      "Automotive: current and average fuel consumption of a vehicle",
      "Building management: indoor and outdoor temperature",
      "Finance: revenue this month and in the same month last year",
    ],
  },
  "pictogram": {
    description:
      "A pictogram represents a quantity with repeated icons of equal size. Each icon stands for a fixed number of people or objects, and a different color identifies the counted group. The form makes a proportion concrete for a general audience.\n\nThis example shows 40 people, of whom 4 are left-handed. The studies behind the chart report shares of 9.6% and 10.6%, so the value of 10% is rounded.\n\nA pictogram is suitable for one share of a round total, such as 10 or 100. An isotype chart is a better choice for several shares, because it arranges the icons in rows.",
    components: [
      "Icons: 40 figures, each of which represents 1 in 40 people",
      "Highlighted icons: the people who are left-handed, in color",
      "Gray icons: the people who are right-handed or use both hands",
      "Headline: the counted share in words above the icons",
      "Legend: the two groups with the number of icons in each",
    ],
    bestFor: [
      "Public health: share of a population with a chronic condition",
      "Market research: share of respondents who recommend a brand",
      "International development: share of children who attend school",
      "Safety campaigns: share of accidents that happen at home",
      "Museums: a key figure on an exhibition panel for visitors of all ages",
    ],
  },
  "clock": {
    description:
      "A clock gauge is an angular gauge with a scale that covers the full circle. Three needles represent the hands of a clock, and a live feed moves them every second. The same technique applies to any gauge that needs several needles or continuous updates.\n\nThis example shows the time at the prime meridian in Greenwich, which a conference in Washington selected in 1884. London uses this time only in winter. In summer, the clock is therefore one hour behind local time in London.\n\nA clock gauge is suitable for displays that are read from a distance. A digital display is a better choice when the exact minute is required.",
    components: [
      "Hour hand: a short, wide needle that completes one turn in 12 hours",
      "Minute hand: a longer needle that completes one turn in an hour",
      "Second hand: a thin needle that completes one turn in a minute",
      "Clock face: a circular scale with the numbers 1 to 12",
      "Tick marks: the hours and the minutes between them",
    ],
    bestFor: [
      "Network operations: local time at each data center site",
      "Foreign exchange: time in the city of each open market",
      "Broadcasting: studio clock with a second hand",
      "Rail transport: current time on a departure board",
      "Primary education: exercises in reading an analog clock",
    ],
  },
  "compass": {
    description:
      "A compass gauge shows a direction with a needle on a full-circle dial. The scale runs clockwise from north through 360°, so 359° and 1° appear next to each other. A straight scale cannot show that relationship.\n\nThis example shows the alignment of Stonehenge. The red needle points to the midsummer sunrise at 50°, and the gray needle points in the opposite direction, to the midwinter sunset. The stones are aligned with both.\n\nA compass gauge shows the direction at one moment. A wind rose is a better choice for the frequency of each direction over a whole year.",
    components: [
      "Red needle: the direction of the midsummer sunrise",
      "Gray needle: the direction of the midwinter sunset",
      "Compass points: the letters of eight directions around the dial",
      "Tick marks: steps of 15° around the circle",
      "Reading: the main direction in degrees and as a compass point",
    ],
    bestFor: [
      "Meteorology: current wind direction at a weather station",
      "Shipping: heading of a vessel on the bridge display",
      "Drone operations: orientation of an aircraft during flight",
      "Solar energy: orientation of a tracking panel relative to the Sun",
      "Architecture: orientation of a facade in a daylight study",
    ],
  },
};
