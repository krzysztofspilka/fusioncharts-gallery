import type { ChartContent } from "@/lib/catalog/types";

export const timeFinanceContent: Record<string, ChartContent> = {
  "time-series": {
    description:
      "A time series chart plots values against a calendar-based time axis. The chart groups dates to match the visible period, so a series with thousands of points remains readable. Users can zoom from the full period to a few days.\n\nThis example shows the hours of daylight in Tromsø, in the north of Norway, during 2026. The value is zero in midwinter and 24 hours in midsummer. Between these periods, the day length changes by several minutes per day.\n\nA line chart is a better choice for a small number of values, such as 12 months, which do not require zoom controls.",
    components: [
      "Line: the hours of daylight through the year",
      "Time axis: a calendar that adapts to the visible period",
      "Value axis: hours per day, from 0 to 24",
      "Time navigator: a small copy of the series with handles for the visible period",
      "Range buttons: preset periods, such as one month",
    ],
    bestFor: [
      "Site reliability: response time of a service over a year",
      "Capital markets: closing price of a share since its listing",
      "Utilities: electricity use per hour across the seasons",
      "Preventive care: blood pressure readings over several years",
      "Publishing: daily visits to a news site",
    ],
  },
  "zoom-line": {
    description:
      "A zoom line chart is a line chart for series with hundreds of points, in which users enlarge the section that they need. Dragging across the plot expands that section to the full width. Buttons at the top right return to the wider view.\n\nThis example shows 30 years of sunspot numbers from two independent counts. The activity of the Sun rises and falls in a cycle of about 11 years. The peak of 2014 was weak compared with the peaks of 2000 and 2024.\n\nA time series chart is a better choice when the axis must group dates into months and years automatically.",
    components: [
      "Lines: one for each of the two counts",
      "Zoom area: the section that expands when a user drags across the plot",
      "Zoom buttons: the return to the previous or the full view",
      "Month axis: the period from 1997 to 2026",
      "Value axis: the sunspot number",
      "Legend: the organization behind each line",
    ],
    bestFor: [
      "Laboratories: long recordings from a measuring instrument",
      "Process control: readings of one sensor over a week",
      "Foreign exchange: daily rates over many years",
      "Oceanography: tide levels by hour over a season",
      "Web operations: hourly traffic over a month",
    ],
  },
  "zoom-line-dual-axis": {
    description:
      "A dual-axis zoom line chart combines two long series with different units in one zoomable plot. The left axis applies to the first series, and the right axis applies to the second.\n\nThis example shows the euro and the yen against the dollar, by month since 2004. The right axis shows yen per dollar, so a rising line means a weaker yen. The yen was at its weakest in July 2026.\n\nThe points where the two lines cross have no meaning, because the scales differ. Two separate panels are a better choice when readers could misinterpret the crossings.",
    components: [
      "Euro line: the number of dollars for one euro",
      "Yen line: the number of yen for one dollar",
      "Left axis: the scale for the euro",
      "Right axis: the scale for the yen",
      "Zoom controls: the enlargement of a selected period",
      "Legend: the currency and the source of each line",
    ],
    bestFor: [
      "Investment banking: share price and interest rate over ten years",
      "Electricity markets: hourly price and demand",
      "Agronomy: daily temperature and rainfall in a growing season",
      "Plant operation: speed and temperature of a machine",
      "Web performance: number of visits and response time by minute",
    ],
  },
  "waterfall": {
    description:
      "A waterfall chart shows how a sequence of increases and decreases leads from one total to another. The first and the last column represent totals. The floating columns between them represent the changes.\n\nThis example explains the change in British electricity generation between 2012 and 2025. Coal fell by 143 TWh, and wind replaced almost half of that amount with 67 TWh. Total generation decreased by 70 TWh.\n\nThe largest changes should come first, and small ones can form a category named other. A bar chart is a better choice for a ranking of changes without a sequence.",
    components: [
      "Total columns: the electricity generated in 2012 and in 2025",
      "Floating columns: the change in each source",
      "Colors: green for increases and red for decreases",
      "Connector lines: the running total between two columns",
      "Data labels: the size of each change",
      "Value axis: electricity generated in TWh",
    ],
    bestFor: [
      "Corporate finance: steps from revenue to net profit",
      "Human resources: change in headcount between two years",
      "Sales: difference between two forecasts by cause",
      "Project controlling: steps from the approved budget to the final cost",
      "Retail: change from opening to closing stock",
    ],
  },
  "area-range": {
    description:
      "An area range chart shows the interval between a low and a high value over time as a shaded band. The edges of the band represent the two values, and its thickness represents the difference between them.\n\nThis example shows sunrise and sunset in Ushuaia, one of the southernmost towns in the world. The day lasts 7 hours 12 minutes in June and more than 17 hours in December, because the seasons are reversed in the south.\n\nThe band does not show a typical value within the interval. A line for the average can be added when readers need that value.",
    components: [
      "Band: the period of daylight on each day of 2026",
      "Lower edge: the time of sunrise",
      "Upper edge: the time of sunset",
      "Value axis: the hours of the day",
      "Time axis: the days of the year",
      "Time navigator: an overview with handles for the visible period",
    ],
    bestFor: [
      "Weather services: lowest and highest temperature of each day",
      "Stock markets: weekly low and high price of a share",
      "Financial planning: pessimistic and optimistic revenue forecasts",
      "Cardiology: systolic and diastolic blood pressure of a patient",
      "Network monitoring: fastest and slowest response by hour",
    ],
  },
  "multi-panel-time-series": {
    description:
      "A multi-panel time series chart stacks several plots above one shared time axis. Each panel has its own scale, and a zoom applies to all panels at the same time.\n\nThis example follows the Moon over half a year. The top panel shows its distance, and the middle panel shows the share of its disk that is lit. In October 2024, the full Moon fell close to the nearest point, an event known as a supermoon.\n\nEach panel requires height, so three or four panels are a practical limit. A single panel with two lines is a better choice for two values in the same unit.",
    components: [
      "Distance panel: a line for the distance from Earth in kilometers",
      "Illumination panel: an area for the lit share of the disk",
      "Position panel: columns for the declination, north or south",
      "Shared time axis: the same dates for all panels",
      "Time navigator: the control for the visible period of every panel",
    ],
    bestFor: [
      "Securities trading: share price with volume in a separate panel",
      "Server monitoring: processor load above memory use",
      "Hydrology: river level above daily rainfall",
      "Sleep medicine: pulse and blood oxygen during one night",
      "Industrial maintenance: readings of several sensors on one machine",
    ],
  },
  "time-series-with-events": {
    description:
      "A time series chart with events adds markers that explain changes in the data. Pins identify single events, and a shaded area identifies a longer period. A horizontal line can mark an important level.\n\nThis example shows the distance of Voyager 1 from Earth since 1977. The distance grows each year by about 3.6 times the distance between Earth and the Sun. In November 2026, light from Earth needs a whole day to reach the spacecraft.\n\nFive or six markers are a practical limit. A timeline is a better choice when the values matter less than the events.",
    components: [
      "Line: the distance from Earth in astronomical units",
      "Pins: events of the mission, such as the visit to Jupiter",
      "Shaded period: the years in interstellar space",
      "Reference line: the distance that light covers in one day",
      "Tooltip: the name and the exact date of an event",
    ],
    bestFor: [
      "Product analytics: releases marked on the number of active users",
      "Brand marketing: campaign dates marked on weekly sales",
      "Incident management: outages marked on response time",
      "Investor relations: earnings dates marked on the share price",
      "Disease control: new measures marked on the number of cases",
    ],
  },
  "column-range": {
    description:
      "A column range chart represents the span between a low and a high value as a floating column. The lower end marks the lowest value of a period, and the upper end marks the highest. The length of the column represents the difference.\n\nThis example shows the orbits of the Moon in 2026, from the nearest point to the farthest. The farthest distance is almost constant, at 404,000 km to 406,000 km. The nearest distance varies more, between about 357,000 km and 370,000 km.\n\nThe columns do not show how values are distributed within the span. A box plot is a better choice when the distribution matters.",
    components: [
      "Columns: one for each orbit of the Moon",
      "Lower ends: the perigee, which is the point nearest to Earth",
      "Upper ends: the apogee, which is the point farthest from Earth",
      "Value axis: the distance in kilometers, which starts above zero",
      "Time axis: the dates of 2026",
    ],
    bestFor: [
      "Viticulture: coldest and warmest hour of each day in the vineyard",
      "Compensation management: lowest and highest salary by grade",
      "Stock analysis: monthly low and high of a share",
      "Grid operation: smallest and largest load of each day",
      "Housing market reports: price range of homes by district",
    ],
  },
  "half-a-million-points": {
    description:
      "A chart with half a million points displays a series that has far more values than the screen has pixels. The chart groups the values into intervals. A band between the lowest and the highest value of each interval keeps short peaks visible.\n\nThis example covers the 527,040 minutes of 2024 with measurements of X-rays from the Sun. The peaks are solar flares, and the largest occurred on 3 October. The average line barely shows this flare, while the band shows its full height.\n\nZooming in divides the band into single minutes. A summary in a small file is a better choice for a monthly report.",
    components: [
      "Band: the range from the lowest to the highest value of each interval",
      "Average line: the mean of each interval",
      "Logarithmic axis: the X-ray flux in microwatts per square meter",
      "Reference lines: the levels at which the flare classes begin",
      "Pin: the largest flare of the year",
      "Time navigator: the selection of a shorter period",
    ],
    bestFor: [
      "Cloud infrastructure: metrics sampled every few seconds",
      "Machine monitoring: vibration measured many times per second",
      "Smart metering: electricity readings by minute over a year",
      "Physics research: continuous readings from a detector",
      "Market data: every trade of a liquid share in one day",
    ],
  },
  "large-time-series": {
    description:
      "A large time series chart displays tens of thousands of dates and adapts its level of detail to the visible period. The full period appears as averages of whole years. Zooming in replaces them with shorter intervals, down to single days.\n\nThis example shows the length of the day on Earth for 23,702 days since 1962. In 1972, the day was about 3 ms longer than 24 hours. Since 2020, the average day has been slightly shorter in most years, and the shortest day was 5 July 2024.\n\nAn average hides single peaks, so a band of the lowest and highest values is a better choice for finding them. A line chart is sufficient for a few hundred points.",
    components: [
      "Line: the difference from 24 hours in milliseconds",
      "Reference line: a day of exactly 86,400 seconds",
      "Time axis: intervals from years down to days",
      "Time navigator: the full period since 1962 with handles for the visible part",
    ],
    bestFor: [
      "Geophysics: decades of readings from one observatory",
      "Financial history: every trading day of an index since its start",
      "Energy planning: hourly consumption over several years",
      "IT compliance: volume of logs that are kept for audits",
      "Climate research: complete temperature record of a station",
    ],
  },
  "stacked-waterfall": {
    description:
      "A stacked waterfall chart divides each step of a waterfall chart into its components. The chart shows the path from one total to the next and the composition of every change.\n\nThis example shows the federal budget of the United States for fiscal 2026. Revenue reaches 5.4 trillion dollars, and more than half of it is income tax. Spending exceeds revenue, which leaves a deficit of nearly 2 trillion dollars.\n\nThree or four components per step are a practical limit. A standard waterfall chart is a better choice when only the totals matter.",
    components: [
      "Steps: columns for revenue and for two groups of spending",
      "Segments: the components of a step, such as income tax",
      "Final column: the deficit, in gray",
      "Zero line: the boundary between surplus and deficit",
      "Value axis: billions of dollars",
      "Legend: the name of each component",
    ],
    bestFor: [
      "Public finance: revenue and spending by category",
      "Cost control: additional project costs by supplier",
      "Workforce reporting: new hires and departures by team",
      "Inventory management: goods received and issued by product group",
      "Gas supply: production and consumption by source",
    ],
  },
};
