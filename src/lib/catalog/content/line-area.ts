import type { ChartContent } from "@/lib/catalog/types";

export const lineAreaContent: Record<string, ChartContent> = {
  "line-chart": {
    description:
      "A line chart shows how one measure changes over time by joining its values in date order. The slope of the line gives the direction and the speed of the change between two dates.\n\nThis example shows the share of women among athletes at the Summer Olympics. The share rises from 21.5% in 1980 to 49% in 2024, one percentage point below parity.\n\nA line chart requires categories with a natural order, such as dates. A column chart is a better choice for categories without an order, such as countries.",
    components: [
      "Line: the values of the measure, joined from the earliest date to the latest",
      "Category axis: the dates of the measurements, at equal intervals",
      "Value axis: the scale that the height of the line is read against",
      "Reference line: a fixed value for comparison, such as parity at 50%",
      "Markers: the lowest and highest values, each with its label",
    ],
    bestFor: [
      "Sales: monthly revenue over two years",
      "Web analytics: daily visitors since the launch of a website",
      "Banking: the exchange rate between two currencies over a year",
      "Customer support: average response time by week",
      "Healthcare: resting heart rate of a patient during rehabilitation",
    ],
  },
  "multi-series-line": {
    description:
      "A multi-series line chart draws several lines on one shared scale, with a separate color for each series. The vertical distance between two lines shows the difference between the series at each date.\n\nThis example shows the literacy rate of women and men in India at seven censuses, with a third line for the whole population. The widest gap between women and men, almost 27 percentage points, occurs in 1981. By 2011 the gap has narrowed to 16 points.\n\nFour or five lines remain readable on one chart. Beyond that number, a separate small chart for each series is a better choice.",
    components: [
      "Lines: one for each series, all measured in the same unit",
      "Category axis: the dates that the series have in common",
      "Value axis: one scale for all the lines, so that their heights can be compared",
      "Legend: the name and the color of each series",
    ],
    bestFor: [
      "Retail: revenue of each region over 12 months",
      "Software: weekly active users by subscription plan",
      "Education: pass rates of two schools over ten years",
      "Investment: the price of a share against a market index",
      "Human resources: employees who join and employees who leave, by month",
    ],
  },
  "area-chart": {
    description:
      "An area chart shows how one quantity changes over time as a line with the space below it filled. The fill emphasizes the size of the quantity, while the upper edge shows its direction.\n\nThis example shows the number of people aged 100 or over in Japan from 2015 to 2026. The count rises from about 61,600 to more than 107,000 and passes 100,000 in the final year.\n\nThe value axis must start at zero, because readers judge the size of the whole filled area. A line chart is a better choice for rates and temperatures, where the fill has no meaning.",
    components: [
      "Filled area: the size of the quantity, measured from zero",
      "Upper edge: the value of the quantity in each year",
      "Category axis: the years of the count",
      "Value axis: the number of people, starting at zero",
      "Threshold line: a dashed line at a round figure, such as 100,000",
      "Point labels: the smallest and the largest count in the period",
    ],
    bestFor: [
      "Online publishing: page views per day over a quarter",
      "IT operations: storage in use at a data center over a year",
      "Treasury: cash balance of a company by week",
      "Tourism: overnight stays in a region by month",
      "Nonprofit organizations: total donations since the start of a campaign",
    ],
  },
  "multi-series-area": {
    description:
      "A multi-series area chart draws several transparent areas on one common baseline. Each upper edge is read against the value axis, and two edges cross where their series have equal values.\n\nThis example compares the electricity that wind and solar power fed into the German grid in each month of 2025. In December wind supplies 15.9 TWh and solar power 1.5 TWh. In June both supply 10.5 TWh.\n\nThe chart suits two or three series, because further overlapping colors are difficult to separate. A stacked area chart is a better choice for a combined total, and a multi-series line chart for series that cross often.",
    components: [
      "Areas: one for each series, with a transparent fill that keeps the area behind it visible",
      "Edges: the monthly values of each series",
      "Category axis: the months of the year",
      "Value axis: the amount of electricity in TWh, measured from zero",
      "Legend: the color of each energy source",
    ],
    bestFor: [
      "Energy: monthly output of two power sources that complement each other",
      "Retail: online and in-store revenue by month",
      "Web analytics: visits from phones and from computers by week",
      "Accounting: cash received and cash paid by month",
      "Public transportation: passengers on two routes by season",
    ],
  },
  "stacked-area": {
    description:
      "A stacked area chart shows how a total and its parts change over time. Each band represents one part, and the upper edge of the stack represents the total.\n\nThis example shows electricity generation in the United Kingdom by source. Coal, the lowest band, falls from 142.8 TWh in 2012 to zero in 2025. Wind and solar power rise from 10 TWh in 2010 to 107 TWh in 2025.\n\nOnly the lowest band has a flat base, so changes in the upper bands are difficult to measure. A multi-series line chart is a better choice when one of those bands is the main subject.",
    components: [
      "Bands: one for each energy source, with a thickness that represents its output",
      "Top edge: the total output of all the sources",
      "Category axis: the years from 2010 to 2025",
      "Value axis: the cumulative output in TWh",
      "Legend: the energy source that each color represents",
    ],
    bestFor: [
      "Finance: annual revenue by product line",
      "Utilities: power generation by source over 15 years",
      "Digital marketing: website sessions by channel and month",
      "Customer support: open tickets by team and week",
      "Human resources: headcount by office as a company expands",
    ],
  },
  "spline": {
    description:
      "A spline chart is a line chart that joins its points with a smooth curve instead of straight segments. The curve suits measures that change gradually, such as temperature or distance.\n\nThis example shows the distance between the Earth and the Sun on the first day of each month in 2026. The distance rises from 147.1 million km in January to 152.1 million km in July. The value axis starts at 146 million km, so a change of about 3% fills most of the chart.\n\nThe curve between two points is an interpolation, not a measurement. A line chart is a better choice for values that change suddenly, such as orders.",
    components: [
      "Curve: a smooth path through all the values of the measure",
      "Category axis: the first day of each month",
      "Value axis: a range close to the data, which makes a small change visible",
      "Average line: the mean distance, drawn as a dashed line",
      "Extreme points: the shortest and the longest distance, each with a label",
    ],
    bestFor: [
      "Meteorology: average daily temperature through the year",
      "Energy: electricity demand by hour of the day",
      "Agriculture: height of a crop by week of growth",
      "Engineering: the reading of a sensor that drifts slowly",
      "Tourism: search interest in a destination over the seasons",
    ],
  },
  "multi-series-spline": {
    description:
      "A multi-series spline chart compares several gradual trends as smooth curves on one shared scale. The curves show differences in rhythm and range, as well as the dates on which the series meet.\n\nThis example shows the hours of daylight in three cities on the 21st day of each month. Tromsø ranges from no daylight in December to 24 hours in summer, while Singapore stays at about 12 hours all year. The three curves meet in March and in September, near the equinoxes.\n\nThe curve between two months is drawn, not measured. A multi-series line chart is a better choice when readers need to check individual values.",
    components: [
      "Curves: one for each city, with a smooth transition between the monthly values",
      "Category axis: the months, shared by all the curves",
      "Value axis: the hours of daylight, from 0 to 24",
      "Legend: the color and the latitude of each city",
    ],
    bestFor: [
      "Climate science: mean temperature of three cities by month",
      "Power distribution: hourly demand on workdays and at weekends",
      "Tourism: visitors to coastal and mountain resorts over a year",
      "Sports science: heart rate during two types of training",
      "Retail: footfall by hour in two stores",
    ],
  },
  "spline-area": {
    description:
      "A spline area chart shows one quantity over time as a smooth curve with the space below it filled. The height of the curve represents the value, and the width of a peak shows how long high values last.\n\nThis example shows the lit share of the Moon's disk on each day of December 2026. The share falls to 0.2% on 9 December and reaches 99.9% on 24 December, the date of the full Moon.\n\nThe chart suits a single series and a value axis that starts at zero. An area chart with straight edges is a better choice for values that change abruptly from day to day.",
    components: [
      "Smooth edge: the lit share of the disk, day by day",
      "Fill: the space between the curve and zero, which emphasizes the size of the value",
      "Category axis: the days of the month",
      "Value axis: the lit share, from 0 to 100%",
      "Labeled points: the darkest and the brightest day",
    ],
    bestFor: [
      "Renewable energy: output of a solar farm by hour of the day",
      "Public transportation: number of passengers in the network by hour",
      "Events: daily ticket sales before a concert",
      "Pharmacology: concentration of a drug in the blood after one dose",
      "E-commerce: visitors per hour on the day of a product launch",
    ],
  },
  "multi-series-spline-area": {
    description:
      "A multi-series spline area chart compares several quantities as smooth, transparent areas on one baseline. The chart shows both the size of each series and the timing of its peaks.\n\nThis example shows the nights spent in Finland in 2025 by residents and by visitors from abroad. Stays by residents peak in July, at 2.5 million nights. December is the only month in which visitors from abroad account for more nights than residents.\n\nOverlapping areas hide part of the data, so the smaller series belongs in front. A grouped column chart is a better choice for the comparison of exact monthly values.",
    components: [
      "Smooth areas: one for each group of guests",
      "Transparent fill: the color of a group, light enough to show the area behind it",
      "Category axis: the months of 2025",
      "Value axis: the number of nights, in thousands",
      "Legend: the group that each color represents",
    ],
    bestFor: [
      "Hospitality: domestic and foreign guests by month",
      "Food retail: sales of ice cream and of hot chocolate by week",
      "Utilities: household consumption of gas and electricity by month",
      "Broadcasting: number of viewers by hour, on weekdays and at weekends",
      "Agriculture: harvested volume of two crops by week",
    ],
  },
  "stepped-line": {
    description:
      "A step line chart shows a value that stays constant until a specific change. Horizontal segments show how long each value applies, and vertical segments show the size of each change.\n\nThis example shows the world record and the Olympic record in the pole vault at the end of each year. The world record rises in small steps from 6.16 m to 6.31 m between 2014 and 2026. The Olympic record stays at 6.03 m from 2016 to 2023, then rises by 22 cm in 2024.\n\nA line chart is a better choice for values that change continuously, because its slopes then represent real intermediate values.",
    components: [
      "Horizontal segments: the periods in which a record remains unchanged",
      "Vertical segments: the difference between an old record and a new one",
      "Category axis: the years, each with the record valid on its last day",
      "Value axis: the height of the bar, in meters",
      "Legend: the color of the world record and of the Olympic record",
    ],
    bestFor: [
      "Banking: the base interest rate of a central bank over ten years",
      "Retail: the list price of a product over a year",
      "Software: the number of licensed seats on a contract by month",
      "Warehousing: the stock level after each delivery",
      "Sports: a record and the dates on which it changed",
    ],
  },
  "log-axis-line": {
    description:
      "A logarithmic line chart shows series on a scale where each main gridline represents ten times the value of the one below. Equal vertical distances represent equal percentage growth, so a straight line indicates a constant growth rate.\n\nThis example compares two records: the number of computed digits of π and the number of digits in the largest known Mersenne prime. In 1950 the records are 2,037 and 39 digits. By 2025 they reach 314 trillion and 41 million digits.\n\nThe axis title must state that the scale is logarithmic. A line chart with a linear scale is a better choice when the absolute size of an increase matters.",
    components: [
      "Lines: one for each record, with a slope that represents its growth rate",
      "Logarithmic axis: a scale on which each main gridline multiplies the value by ten",
      "Axis title: the measure, with a note that the scale is logarithmic",
      "Category axis: the years from 1950 to 2025",
      "Legend: the color of each record",
    ],
    bestFor: [
      "Venture capital: users of a startup, from the first hundred to the first million",
      "Wealth management: the value of an investment over several decades",
      "Epidemiology: confirmed cases by day during an outbreak",
      "Computing: storage capacity by generation of hardware",
      "Microbiology: number of bacteria in a culture by hour",
    ],
  },
  "inverse-line": {
    description:
      "An inverse Y-axis line chart reverses the value axis, so lower values appear higher on the chart. An improvement in a measure such as race time therefore appears as a rising line.\n\nThis example shows the winning times in the Olympic 100 m freestyle since 2000. The men's time improves from 48.30 to 46.40 seconds. The women's line falls at the last Games, from 51.96 seconds in 2020 to a slower 52.16 seconds in 2024.\n\nThe axis title must state the direction, because a rising line normally means a higher value. A standard line chart is a better choice for an audience that does not expect a reversed axis.",
    components: [
      "Lines: the winning times of men and of women",
      "Reversed value axis: the time in seconds, with the fastest times at the top",
      'Axis title: a note on the direction, such as "faster is higher"',
      "Category axis: the Olympic Games since 2000, along the top edge",
      "Legend: the color of each event",
    ],
    bestFor: [
      "Athletics: finishing times of a runner by season",
      "Web development: page load time after each release",
      "Search marketing: position of a page in search results by month",
      "Public services: average waiting time for an appointment by week",
      "Manufacturing: defects per thousand units by month",
    ],
  },
  "inverse-area": {
    description:
      "An inverse Y-axis area chart reverses the value axis and fills the space between each line and zero at the top. A smaller filled area represents a lower value.\n\nThis example shows the number of days needed to sail around the world. The winning time of the solo race falls from 110 days in 1993 to under 65 days in 2025. The record for crewed boats remains at 41 days from 2017 to 2025.\n\nThe reversed fill takes time to understand, so the chart suits readers who know the format. A descending line on a standard axis is a better choice for a presentation or a public report.",
    components: [
      "Areas: the number of days for each type of voyage, filled from the top",
      "Lower edges: the exact value for each year",
      "Reversed value axis: the number of days, increasing from top to bottom",
      "Category axis: the finishing years of the solo race, along the zero line",
      "Legend: the color of the solo race and of the crewed record",
    ],
    bestFor: [
      "Logistics: days from order to delivery by month",
      "IT operations: response time of a service by hour under load",
      "Commercial diving: depth below the surface during a dive",
      "Road maintenance: days required for a repair by year",
      "Customer support: unanswered tickets at the end of each day",
    ],
  },
  "trend-zones": {
    description:
      "Trend zones are shaded bands behind a line chart that divide the value axis into ranges with a defined meaning. The position of the line shows whether a value is within the accepted range.\n\nThis example shows the annual mean concentration of fine particles (PM2.5) in the air of Beijing. The two zones are divided at 35 µg/m³, the national standard until March 2026, when the limit became 30 µg/m³. The concentration falls from 89.5 µg/m³ in 2013 and meets the standard of 35 from 2021.\n\nTwo or three zones in pale colors keep the line visible. A line chart with one target line is a better choice when the data has a single limit and no ranges to name.",
    components: [
      "Line: the concentration over the years, joined across years without a value",
      "Shaded zones: the ranges that meet or exceed the standard",
      "Zone labels: the meaning of each range, at the right edge",
      "Markers: the measured values, each in the color of its zone",
      "Value axis: the concentration in µg/m³, where a lower value is better",
      "Category axis: the years from 2013 to 2025",
    ],
    bestFor: [
      "Cardiology: blood pressure of a patient against the normal range",
      "Food production: oven temperature with its safe operating band",
      "Cloud hosting: server load with a warning level and a critical level",
      "Finance: cash reserves against the agreed minimum",
      "Flood management: river level by hour with its flood stage",
    ],
  },
  "100-stacked-area": {
    description:
      "A 100% stacked area chart shows how the composition of a total changes over time. The bands always fill the range from 0 to 100%, so the thickness of a band represents a share and not an amount.\n\nThis example shows the share of each source in the electricity of the United Kingdom from 2010 to 2025. Coal reaches its highest share, 39%, in 2012 and has no share in 2025. Renewable sources supply more than half of the electricity in 2025.\n\nThe chart does not show whether the total has increased or decreased. A stacked area chart is a better choice when the total matters, and a line chart when only one share matters.",
    components: [
      "Bands: one for each source, with a thickness that represents its share",
      "Boundaries: the combined share of all the bands below each line",
      "Percentage axis: a fixed range from 0 to 100% for every year",
      "Category axis: the years, in chronological order",
      "Legend: the name of the source behind each color",
    ],
    bestFor: [
      "Digital marketing: share of each channel in website visits by month",
      "Grocery retail: product groups as a share of sales by quarter",
      "Telecommunications: share of subscribers by network generation and year",
      "Political science: share of seats held by each party over several decades",
      "Asset management: composition of a portfolio by asset class and year",
    ],
  },
  "control-chart": {
    description:
      "A control chart shows whether a process stays within its normal variation. The chart compares each reading with a mean and with limits that are calculated from a stable period.\n\nThis example shows the daily Ap index of magnetic activity from 30 April to 11 May 2024. The reading of 42 on 2 May is close to the upper limit of 45.5 but remains below the limit. The readings of 105 on 10 May and 271 on 11 May exceed the limit and indicate an exceptional event.\n\nControl limits describe past variation, not a goal. A line chart with a target line is a better choice for the comparison of results with an agreed target.",
    components: [
      "Line: the readings, in the order in which they were taken",
      "Center line: the mean of the first ten readings",
      "Upper control limit: three standard deviations above the mean",
      "Markers: one for each reading, larger and in another color outside the limits",
      "Category axis: the day of each reading",
      "Value axis: the scale of the index",
    ],
    bestFor: [
      "Manufacturing: weight of filled packages by batch",
      "Hospitals: waiting time in the emergency department by day",
      "IT operations: errors per hour on a web service",
      "Call centers: average call duration by shift",
      "Laboratories: repeated measurements of a reference sample",
    ],
  },
  "line-with-legend-highlight": {
    description:
      "A line chart with a legend highlight is a multi-series line chart that emphasizes one line on request. When the pointer rests on a name in the legend, all the other lines fade.\n\nThis example shows the career totals of Grand Slam singles titles for four tennis players. Novak Djokovic has no titles at the end of 2007 and leads with 24 at the end of 2023.\n\nThe highlight requires a pointer, so the effect is not available on phones or in print. A chart with one colored line among gray lines is a better choice for those formats.",
    components: [
      "Lines: the career total of each player over time",
      "Interactive legend: a list of names, each of which isolates its own line",
      "Legend caption: a short instruction for the highlight",
      "Category axis: the years, each with the totals at its end",
      "Value axis: the number of titles",
      "Tooltip: the total of one player in one year",
    ],
    bestFor: [
      "Sales management: revenue of one region among eight",
      "Fund management: performance of one fund against competing funds",
      "Professional sports: career statistics of one player among rivals",
      "School administration: exam results of one school within its district",
      "Product management: adoption of one feature among all tracked features",
    ],
  },
  "line-with-missing-data": {
    description:
      "A line chart with missing data interrupts its line wherever no value exists. The gap prevents readers from interpreting an absent value as zero or as an estimate.\n\nThis example shows the time of sunrise in Narvik on the first day of each month in 2026. January has no sunrise, because the Sun stays below the horizon. June and July have no sunrise either, because the Sun does not set.\n\nThe connectNullData setting joins the line across a gap that results only from a missed reading. Markers without a line are a better choice when most of the values are missing.",
    components: [
      "Line segments: the values of consecutive months",
      "Gaps: the months without a value",
      "Gap labels: the reason for each gap, beside a dashed vertical line",
      "Markers: the sunrise on each recorded day",
      "Category axis: all the months, including those without a value",
      "Value axis: the hour of sunrise in Norwegian time",
    ],
    bestFor: [
      "Industrial monitoring: sensor readings with periods of downtime",
      "Market research: answers to a question that one annual survey omitted",
      "Clinical research: measurements of a patient with missed visits",
      "Securities trading: the price of a share with a suspension of trading",
      "Environmental monitoring: water quality by month, without winter samples",
    ],
  },
  "bump-chart": {
    description:
      "A bump chart shows how the ranking of several competitors changes over time. First place is at the top, and a crossing of two lines shows that one competitor has overtaken another.\n\nThis example shows the final positions of six rugby teams in the Six Nations championship from 2019 to 2026. Wales finishes first in 2019 and 2021, then last in each championship from 2024. France rises from fourth place in 2019 to first place in 2025 and 2026.\n\nThe chart shows the order of the teams, not the margin between them. A line chart of the points is a better choice when the size of a lead matters.",
    components: [
      "Lines: one for each team, in a color that identifies the team",
      "Markers: the final position of a team in one championship",
      "Position axis: the ranks, with first place at the top",
      "Category axis: the championships by year",
      "Legend: the color of each team",
      "Tooltip: the table points behind a position",
    ],
    bestFor: [
      "Sports media: league positions of clubs over several seasons",
      "Consumer goods: rank of products by sales in each quarter",
      "Search marketing: rank of a group of pages by month",
      "Television: weekly rank of the most watched programs",
      "Higher education: positions of universities in an annual ranking",
    ],
  },
  "slope-chart": {
    description:
      "A slope chart compares the values of several items at two points in time. One straight line connects the two values of each item, and its slope shows the direction and the size of the change.\n\nThis example shows the table points of six rugby teams in the 2025 and 2026 Six Nations championships. Three teams gain between three and five points, while England falls from 20 points to 8.\n\nThe chart shows no information about the period between the two dates. A line chart is a better choice for three or more dates.",
    components: [
      "Lines: one for each team, in a color that shows a gain or a loss",
      "Left end points: the values at the first date",
      "Right end points: the values at the second date",
      "End labels: the value at each end, with the name of the team on the right",
      "Category axis: the two dates under comparison",
    ],
    bestFor: [
      "Sales management: revenue by region in two consecutive years",
      "Human resources: survey scores by department before and after a reorganization",
      "Education: average grade by class at the start and at the end of a year",
      "Electoral analysis: vote share by party in two elections",
      "Marketing: brand awareness by market before and after a campaign",
    ],
  },
  "streamgraph": {
    description:
      "A streamgraph shows how the volume and the composition of several series change over a long period. The bands are stacked around a central line instead of a flat baseline, and their combined width represents the total.\n\nThis example shows the number of chemical elements discovered in each decade, by block of the periodic table. The widest point is the 1800s, with 14 elements. In the 1940s the f-block dominates, mostly with heavy elements made in laboratories.\n\nA streamgraph conveys an overall pattern and does not support exact readings, because no band has a flat edge. A stacked area or stacked column chart is a better choice for precise values.",
    components: [
      "Bands: one for each block, with a width that represents the number of elements",
      "Outline: the total number of discoveries, spread evenly above and below the center",
      "Category axis: the decades from the 1730s to the 2010s",
      "Legend: the color of each block of the periodic table",
      "Tooltip: the number of elements in one block and decade",
    ],
    bestFor: [
      "News media: number of articles by topic over several years",
      "Music industry: chart entries by genre and decade",
      "Academic publishing: papers by research field and year",
      "Search analytics: interest in a group of related subjects by month",
      "Intellectual property: patents by country over a century",
    ],
  },
  "vertical-line-chart": {
    description:
      "A vertical line chart places the independent variable, such as altitude or depth, on the vertical axis. The line runs from the bottom of the chart to the top, which matches the physical direction of the measurement.\n\nThis example shows the air temperature from the ground up to an altitude of 86 km. The temperature falls to −56.5 °C at 11 km, then rises to −2.5 °C at about 47 km. Above 51 km the temperature falls again.\n\nReaders expect dates on the horizontal axis, so this layout is not suitable for time. A line chart is a better choice for changes over time.",
    components: [
      "Line: the temperature at each altitude, with one color for each layer of the air",
      "Vertical axis: the altitude in kilometers, from the ground upward",
      "Horizontal axis: the temperature in °C",
      "Shaded bands: the altitude range of each layer",
      "Markers: the altitudes for which the data gives a temperature",
      "Legend: the names of the layers",
    ],
    bestFor: [
      "Meteorology: temperature and humidity by altitude from a weather balloon",
      "Oceanography: salinity by depth at a sampling station",
      "Geology: rock hardness by depth along a borehole",
      "Structural engineering: load by floor of a high-rise building",
      "Marine biology: light intensity at every 10 meters of depth",
    ],
  },
  "positive-negative-area": {
    description:
      "A positive and negative area chart shows how far a measure lies above or below a reference value over time. Each side has its own color, and the width of an area shows how long the difference lasts.\n\nThis example compares the length of each day of 2026 in Reykjavík with 12 hours. In June the day is more than nine hours longer than the reference, and in December almost eight hours shorter. The areas change sides in March and in September.\n\nThe chart must state what the reference value represents. A column chart with positive and negative values is a better choice for a dozen values or fewer.",
    components: [
      "Upper area: the days with more than 12 hours of daylight",
      "Lower area: the days with less than 12 hours of daylight",
      "Baseline: the reference value, drawn as zero",
      "Value axis: the difference from the reference, in hours",
      "Category axis: the days of the year, labeled by month",
      "Legend: the color of the longer days and of the shorter days",
    ],
    bestFor: [
      "Banking: the balance of an account above and below zero by day",
      "Energy: power exported to the grid or imported from the grid by hour",
      "Climatology: difference from the long-term average temperature by month",
      "Project management: hours ahead of schedule or behind schedule by week",
      "Retail: daily sales against the same day of the previous year",
    ],
  },
};
