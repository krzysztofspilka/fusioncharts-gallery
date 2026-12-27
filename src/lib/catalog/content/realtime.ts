import type { ChartContent } from "@/lib/catalog/types";

export const realtimeContent: Record<string, ChartContent> = {
  "realtime-line": {
    description:
      "A real-time line chart shows a continuous measure that updates while the chart is open. New values enter on the right and the oldest values leave on the left, so the chart always shows the most recent period.\n\nThis example shows the speed of the solar wind that reaches the Earth. The values are simulated between 300 and 800 km/s, the range of the real solar wind.\n\nAn application supplies new values through the feedData method or a data URL. The chart does not retain values that have left the screen. A time series chart is a better choice for the analysis of past weeks.",
    components: [
      "Line: the sequence of the most recent values",
      "Markers: the individual readings on the line",
      "Value axis: the speed in kilometers per second",
      "Time axis: the time at which each value arrived",
    ],
    bestFor: [
      "IT operations: requests per second on a web service",
      "Oil and gas: pressure in a pipeline",
      "Capital markets: price of a security during the trading day",
      "Healthcare: heart rate of a monitored patient",
      "Telecommunications: packet loss on a network link",
    ],
  },
  "realtime-line-dual-axis": {
    description:
      "A dual-axis real-time line chart shows two live measures with separate scales. Each line has its own vertical axis, so a measure with small values remains visible beside one with large values. Both lines share one time axis.\n\nThis example replays the ascent of Apollo 11 to orbit, ten seconds of flight at a time. After about eight minutes, the altitude hardly increases, while the speed continues to rise. The key moments are measured, and the points between them are interpolated in straight lines.\n\nTwo scales require additional attention from the reader. A single axis is a better choice when both measures share a unit.",
    components: [
      "Altitude line: the height of the rocket, read on the left axis",
      "Speed line: the speed of the rocket, read on the right axis",
      "Left axis: altitude in kilometers",
      "Right axis: speed in kilometers per second",
      "Time axis: minutes and seconds after liftoff",
      "Legend: the color of each line",
    ],
    bestFor: [
      "Web services: request rate and response time of an API",
      "Manufacturing: speed and temperature of a motor",
      "Wind energy: wind speed and power output of a turbine",
      "Contact centers: waiting calls and available agents",
      "Sports science: speed and heart rate of a cyclist",
    ],
  },
  "realtime-area": {
    description:
      "A real-time area chart shows a live quantity as a filled area that scrolls as new values arrive. The fill emphasizes volume, so the form suits flows and loads.\n\nThis example replays a summer day at Niagara Falls in steps of 15 minutes. At 22:00 the flow falls by half, because a treaty of 1950 allows power stations to take more water at night. The flow levels are real, and the small variations around them are simulated.\n\nThe value axis must start at zero, because the filled area otherwise misrepresents the quantity. A real-time line chart is a better choice when only the shape of the trend matters.",
    components: [
      "Filled area: the volume of water over the falls",
      "Upper edge: the flow at each moment",
      "Value axis: the flow in cubic meters per second",
      "Time axis: the local time of the replayed day",
    ],
    bestFor: [
      "Telecommunications: bandwidth in use on a backbone link",
      "Water management: discharge through a dam",
      "Media streaming: concurrent viewers of a live event",
      "Solar energy: output of a solar park during the day",
      "Road traffic: vehicles per minute on a bridge",
    ],
  },
  "realtime-column": {
    description:
      "A real-time column chart counts events in equal intervals of time. Each column represents one interval, and a new column appears on the right when the next interval ends. Unlike the points of a line, the columns are independent counts.\n\nThis example counts births worldwide, with one column for every five seconds. At 4.2 births per second, a column represents about 21 births. The count in each column is simulated around that real rate.\n\nIndividual columns lose their meaning when readings arrive in rapid succession. A real-time line chart is a better choice for such data.",
    components: [
      "Columns: one for each interval, with a height that represents the births",
      "Column colors: a visual separation of the intervals, without a value of their own",
      "Value axis: the number of births in five seconds",
      "Time axis: the time at which each interval ended",
    ],
    bestFor: [
      "E-commerce: orders placed per minute",
      "Software operations: errors logged every ten seconds",
      "Emergency services: calls received every five minutes",
      "Manufacturing: units completed per minute",
      "Social media: mentions of a brand per minute",
    ],
  },
  "realtime-stacked-area": {
    description:
      "A real-time stacked area chart shows several live streams and their total. Each band represents one stream, and the upper edge of the stack represents the sum. The chart shows whether the total changes or only its composition.\n\nThis example replays the flow of the Niagara River on a summer day. The total stays close to 6,000 m³/s, with small simulated variations. At 22:00 the band for the falls shrinks to half, and the two bands for the power stations together gain the same amount.\n\nOnly the lowest band has a level base, so the most important stream belongs there. Separate real-time lines are a better choice for a comparison of the streams.",
    components: [
      "Bands: one for each destination of the water, with a height that represents its flow",
      "Upper edge: the total flow of the river",
      "Lowest band: the flow over the falls, measured from zero",
      "Value axis: cubic meters of water per second",
      "Time axis: the local time, in steps of 15 minutes",
      "Legend: the destination that each color represents",
    ],
    bestFor: [
      "Power grids: electricity generation by source",
      "Cloud operations: network traffic by service",
      "Web analytics: active visitors by device type",
      "Manufacturing: output by production line",
      "Contact centers: calls in progress by subject",
    ],
  },
  "realtime-stacked-column": {
    description:
      "A real-time stacked column chart counts live events by type. The height of a column shows the total for one interval, and the segments show how that total divides. Older columns move to the left until they leave the chart.\n\nThis example shows births by region, with a new column every five seconds. Of about 21 births, approximately ten are in Asia and seven in Africa. The counts vary from column to column and are simulated around the real rates.\n\nEach column is visible for a limited time, so three or four segments are the practical maximum. A real-time column chart is a better choice when only the total matters.",
    components: [
      "Segments: the births in each region during one interval",
      "Column height: the total number of births in the interval",
      "Value axis: births in five seconds, across all regions",
      "Time axis: the time of each interval",
      "Legend: the region that each color represents",
    ],
    bestFor: [
      "Retail: orders per minute by sales channel",
      "IT security: log messages per minute by severity",
      "Customer support: new tickets per hour by priority",
      "Quality control: accepted and rejected parts per minute",
      "Payment services: transactions per minute by payment method",
    ],
  },
  "realtime-angular-gauge": {
    description:
      "A real-time angular gauge is a dial with a needle that follows a live value. Colored bands mark the ranges of the scale, so a change of state is visible when the needle crosses a boundary.\n\nThis example replays the 100 m world record of Usain Bolt, 9.58 seconds, at one 10 m stretch per second. The needle reaches 44.4 km/h between 60 and 70 m and then falls slightly before the finish. Each speed is an average over its stretch, based on laser timing.\n\nThe gauge shows only the present value. A small real-time line chart beside the gauge provides the history.",
    components: [
      "Needle: the average speed over the current stretch",
      "Colored bands: the phases of the race, from the start to top speed",
      "Scale: speeds from 0 to 50 km/h",
      "Value label: the current speed in figures below the pivot",
    ],
    bestFor: [
      "Manufacturing: rotational speed of a spindle",
      "Data centers: processor load of a database server",
      "Energy management: power drawn by a factory hall",
      "Fleet management: speed of a vehicle on the road",
      "Contact centers: current average waiting time",
    ],
  },
  "realtime-linear-gauge": {
    description:
      "A real-time linear gauge shows a live value with a pointer that moves along a straight track. Colored bands divide the track, which makes the distance to a limit or a deadline visible. The gauge needs less height than a dial.\n\nThis example shows the minutes since the last eruption of the geyser Old Faithful. One band marks the official forecast, from 84 to 104 minutes. The pointer advances by one minute every second until a simulated eruption returns it to zero.\n\nThe gauge shows a position without a history. A real-time line chart is a better choice for trends.",
    components: [
      "Pointer: the minutes that have passed since the last eruption",
      "Colored bands: how close the next eruption is, from too soon to any minute now",
      "Scale: minutes from 0 to 140 below the track",
      "Value label: the current number of minutes at the pointer",
    ],
    bestFor: [
      "Maintenance: operating hours of a machine since the last service",
      "Software development: elapsed time of a build against its limit",
      "Venue safety: number of visitors against the permitted maximum",
      "Electric mobility: battery charge of a vehicle at a charging station",
      "Airports: minutes until a gate closes",
    ],
  },
  "realtime-thermometer": {
    description:
      "A real-time thermometer gauge shows a live temperature as the level in a tube. The level rises and falls with each new reading, and the scale beside the tube gives the temperature.\n\nThis example shows a day on Mars at Gale crater. The air warms to about 0 °C in the early afternoon and cools to about −70 °C before dawn. A Martian day passes in 48 seconds, as a smooth wave that simplifies the real curve.\n\nThe gauge shows the present temperature, not the direction of change. A line chart beside the gauge is necessary where the start of a change matters, for example in a freezer.",
    components: [
      "Fill level: the current air temperature",
      "Tube: the range of the scale, from −90 to 10 °C",
      "Scale: temperatures in degrees Celsius beside the tube",
      "Value label: the current temperature in figures",
    ],
    bestFor: [
      "Pharmaceutical storage: temperature of a vaccine freezer",
      "Food processing: temperature of a cooling tank",
      "Horticulture: air temperature in a greenhouse",
      "Laboratories: temperature of a cell culture incubator",
      "Data centers: temperature of a server room",
    ],
  },
  "realtime-bulb": {
    description:
      "A real-time bulb gauge shows the state of a live value as the color of a single light. Each color represents a range of values, and the gauge has no scale. The form suits large sets of indicators where only the status matters.\n\nThis example shows an alert for the northern lights, based on the Kp index of disturbance in the Earth's magnetic field. A value of 5 or more counts as a storm, when the lights can be visible far from the poles. The value is simulated and changes at random every second.\n\nSome readers cannot distinguish the colors, so the bulb also needs a value or a status in text. An angular gauge is a better choice when the severity matters.",
    components: [
      "Bulb: a single light that represents the current state",
      "Bulb color: the range of the value, from quiet to storm",
      "Value label: the current Kp value inside the bulb",
      "Tooltip: the status in words",
    ],
    bestFor: [
      "Web hosting: availability of each customer site",
      "Manufacturing: running state of a machine on the shop floor",
      "Building security: open or closed state of each door",
      "Healthcare: vital signs of a patient inside or outside the normal range",
      "Logistics: delivery status of a shipment, on schedule or delayed",
    ],
  },
  "realtime-cylinder": {
    description:
      "A real-time cylinder gauge shows a live value as the level of liquid in a cylinder. The height of the cylinder represents a fixed maximum, such as the capacity of a tank.\n\nThis example shows the tide at Burntcoat Head in Canada, which has the highest tides in the world. The water rises by 14.5 m in a little over six hours and then falls again. The gauge shows each rise in less than half a minute, with a smooth wave in place of the measured tide.\n\nA cylinder gauge does not suit values below zero or values with a relevant history. A line chart is a better choice in both cases.",
    components: [
      "Liquid level: the current height of the water above low tide",
      "Cylinder: the full scale, from 0 to 16 m",
      "Tick marks: heights in meters beside the cylinder",
      "Value label: the current height in figures",
    ],
    bestFor: [
      "Fuel retail: volume in the underground tank of a station",
      "Heating plants: water level in a boiler",
      "Warehousing: stock level of a bulk material bin",
      "IT administration: used capacity of a disk",
      "Dairy farming: volume of milk in a cooling tank",
    ],
  },
  "bar-chart-race": {
    description:
      "A bar chart race is an animated bar chart that shows how a ranking changes over time. The bars grow and exchange positions from year to year. A large figure in the corner states the current year.\n\nThis example shows solar power generation in eight countries from 2014 to 2024. Germany leads in 2014, and both China and the United States pass it a year later. In 2024, China generates 839 TWh, more than the other seven countries combined.\n\nA bar chart race suits presentation rather than analysis, because the values change constantly. A line chart of the same data is a better choice for a comparison of two years.",
    components: [
      "Bars: one for each country, with a length that represents its annual generation",
      "Bar order: the ranking of the countries in the current year",
      "Country labels: the names at the base of the bars",
      "Data labels: the generation in terawatt-hours at the end of each bar",
      "Year figure: the year that the bars represent",
      "Playback controls: a play button and a slider for the year",
    ],
    bestFor: [
      "Media: most used apps by year in a video report",
      "Urban studies: population of the largest cities through the centuries",
      "Marketing: market share of competing brands over a decade",
      "Product management: revenue by product since the launch",
      "Sports: career goals of the leading scorers, season by season",
    ],
  },
  "animated-bubble-chart": {
    description:
      "An animated bubble chart shows how three measures change over time for several items. The position of a bubble represents two measures, and its size represents the third. The path of a bubble shows the development of one item.\n\nThis example follows four comets and Pluto from 1980 to 2030. Comet Hale–Bopp accelerates toward the Sun until 1997, then moves away and slows down every year. Pluto changes far less in both distance and speed.\n\nAn animation conveys direction and pace but not exact values. A few static years side by side, or a connected scatter plot, are a better choice for detailed reading.",
    components: [
      "Bubbles: one for each comet and one for Pluto",
      "Horizontal axis: the distance from the Sun",
      "Vertical axis: the speed away from the Sun, negative for a body that approaches",
      "Bubble size: the time that one orbit takes",
      "Legend: the color of each body",
      "Playback controls: a button and a slider that move the bubbles through the years",
    ],
    bestFor: [
      "Public health: income and life expectancy by country",
      "Fund management: risk and return of each fund by year",
      "Retail: price and sales volume of each product during a season",
      "Human resources: size and satisfaction score of each team by year",
      "Education: size and exam results of each school over ten years",
    ],
  },
};
