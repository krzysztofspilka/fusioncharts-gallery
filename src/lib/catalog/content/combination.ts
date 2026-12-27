import type { ChartContent } from "@/lib/catalog/types";

export const combinationContent: Record<string, ChartContent> = {
  "combination-chart": {
    description:
      "A combination chart draws two types of marks, such as columns and a line, on one shared axis. The columns usually show the amount for each period, and the line shows a related total or average.\n\nThis example shows the recovery of the kākāpō, a flightless parrot from New Zealand. The population rises from 51 birds in 1995 to 325 in 2026. The 2026 breeding season adds 90 chicks, more than the other seasons in the chart.\n\nBoth series need the same unit and a similar range of values. A dual-axis combination chart is a better choice for different units, such as dollars and percentages.",
    components: [
      "Columns: the number of chicks that each breeding season adds",
      "Line: the total population after each season",
      "Category axis: the breeding seasons with available figures",
      "Value axis: one scale in birds, shared by the columns and the line",
      "Legend: the series that each mark represents",
    ],
    bestFor: [
      "Sales: monthly revenue with the average of the year to date",
      "Human resources: new hires by quarter with the total headcount",
      "Software: new subscribers by month with the total number of subscribers",
      "Fundraising: donations by week with the cumulative amount",
      "Manufacturing: daily output with the average of the last 30 days",
    ],
  },
  "dual-axis": {
    description:
      "A dual-axis combination chart shows two measures with different units in one plot. The columns are read against the left axis, and the line is read against the right axis.\n\nThis example shows new battery-electric cars in Norway and their share of all new cars. The number of electric cars falls from 138,000 in 2022 to 105,000 in 2023. The share rises from 79.3% to 82.4% in the same period, because the whole market contracted.\n\nThe points where the line crosses the columns have no meaning, because the two scales are independent. Two charts, one above the other, are a better choice for readers who are not familiar with dual axes.",
    components: [
      "Columns: the number of new electric cars in each year",
      "Line: the share of electric cars in the whole market",
      "Left axis: the scale of the columns, in thousands of cars",
      "Right axis: the scale of the line, from 0 to 100%",
      "Category axis: the years, common to both measures",
      "Legend: the measure that each mark represents",
    ],
    bestFor: [
      "E-commerce: number of orders and conversion rate by month",
      "Corporate finance: revenue and profit margin by quarter",
      "Customer support: number of tickets and share resolved on the same day",
      "Advertising: campaign spend and cost per lead by week",
      "Hotels: number of guests and occupancy rate by season",
    ],
  },
  "combination-3d": {
    description:
      "A combination 3D chart draws several types of marks on one axis and adds depth to the plot. Each type of mark represents a different role in the data, such as a part or a total.\n\nThis example shows how each breeding season contributes to the population of the kākāpō, a parrot from New Zealand. In 2026 the 235 birds from earlier seasons and the 90 new chicks form a total of 325.\n\nThe depth reduces precision, because the front of a column does not align with the gridlines on the back wall. A flat combination chart is a better choice when readers need exact values.",
    components: [
      "3D columns: the chicks added in each season",
      "Area: the birds that remain from earlier seasons",
      "Line: the sum of both groups",
      "Category axis: three breeding seasons between 2019 and 2026",
      "Value axis: the number of birds",
      "Legend: the group behind each color",
    ],
    bestFor: [
      "Wildlife conservation: young animals and the total population by season",
      "Insurance: new policies and the total portfolio by year",
      "Professional associations: new members and total membership by year",
      "Higher education: first-year students and total enrollment by year",
      "Commercial real estate: newly leased space and total leased space by quarter",
    ],
  },
  "dual-axis-3d": {
    description:
      "A dual-axis combination 3D chart combines columns with depth and a line on a second value axis. The columns show amounts on the left axis, and the line shows a share or a rate on the right axis.\n\nThis example compares new battery-electric cars in Norway with all other new cars. The other cars fall from 65,000 in 2020 to 7,000 in 2025. The electric share rises from 54.3% to 95.9% in the same period.\n\nThe chart suits presentations in which the line expresses the change in the columns as a percentage. The flat dual-axis combination chart is a better choice for a detailed report, because its columns are easier to measure.",
    components: [
      "3D columns: two for each year, one for electric cars and one for the rest",
      "Line: electric cars as a percentage of all new cars",
      "Left axis: the number of cars, in thousands",
      "Right axis: the electric share, from 0 to 100%",
      "Category axis: the years from 2020 to 2025",
      "Legend: the type of car behind each color",
    ],
    bestFor: [
      "Automotive: sales of hybrid and gasoline models with the hybrid share",
      "Energy: renewable and fossil generation with the renewable share",
      "Digital marketing: paid and organic visits with the paid share",
      "Human resources: office-based and remote employees with the remote share",
      "Banking: branch and mobile payments with the mobile share",
    ],
  },
  "column-line-3d": {
    description:
      "A column 3D + line chart compares groups of 3D columns with a line on the same axis. The line serves as a benchmark, and the columns show the difference from the benchmark in each category.\n\nThis example shows the hours of daylight in Tromsø and Edinburgh in each month, with Singapore as the benchmark. The line for Singapore stays at about 12 hours all year. Both northern cities exceed the line from March to September and remain below the line in the other months.\n\nTwo series across 12 categories is a practical maximum for 3D columns. A column chart with a target line is a better choice when the benchmark is one fixed number.",
    components: [
      "3D columns: two for each month, one for each northern city",
      "Benchmark line: the hours of daylight near the equator",
      "Category axis: the 21st day of each month",
      "Value axis: one scale for all three cities, from 0 to 24 hours",
      "Legend: the city that each color represents",
    ],
    bestFor: [
      "Retail: monthly sales of two stores against the average of the chain",
      "Property management: energy use of two buildings against the city average",
      "Meteorology: monthly rainfall in two cities against the national average",
      "Manufacturing: weekly output of two production lines against the plan",
      "Education: exam results of two classes by subject against the district average",
    ],
  },
  "column-line-3d-dual-axis": {
    description:
      "A dual-axis column 3D + line chart shows amounts as 3D columns and a related share as a line on a second axis. The line gives the scale of the amounts in relation to a larger total.\n\nThis example shows electricity from wind and solar power in the United Kingdom. In 2025 wind supplies 86.5 TWh and solar power 20.1 TWh. Their combined share of all generation rises from 2.7% in 2010 to 36.3% in 2025.\n\nThe perspective of 3D columns makes small differences difficult to measure. A flat chart with two axes is a better choice when readers need the exact numbers.",
    components: [
      "3D columns: the annual output of wind and of solar power",
      "Line: the combined share of both sources in the total",
      "Left axis: the amount of electricity, in TWh",
      "Right axis: the share of all generation, in percent",
      "Category axis: every third year from 2010 to 2025",
      "Legend: the names of the two sources and of the share",
    ],
    bestFor: [
      "Utilities: output of hydro and biomass plants with their share of generation",
      "Retail: online and mobile orders by quarter with their share of all orders",
      "Media: podcast and video hours by month with their share of audience time",
      "Tourism: rail and bus arrivals by season with their share of all visitors",
      "Consumer electronics: sales of two new products with their share of revenue",
    ],
  },
  "stacked-column-line": {
    description:
      "A stacked column + line chart shows the composition of a total as stacked columns and a related count as a line. Both use the same value axis, so the top of each stack can be compared with the line.\n\nThis example shows the results of games in 11 world chess title matches. Each column stacks the wins with White and with Black, and the line shows the draws. Draws outnumber decisive games in every match, and all 12 games of the 2018 match are drawn.\n\nThe columns and the line must have the same unit. A dual-axis stacked column + line chart is a better choice when the line shows a rate or a price.",
    components: [
      "Stacked columns: the decisive games of each match",
      "Segments: the wins with each color of pieces",
      "Line: the number of drawn games",
      "Category axis: the matches, by year",
      "Value axis: the number of games, for the stacks and the line",
      "Legend: the result that each color represents",
    ],
    bestFor: [
      "Sales: orders by channel with the monthly target",
      "Customer support: opened tickets by priority with resolved tickets",
      "Energy: hourly generation by source with the demand",
      "Human resources: employees by contract type with the planned headcount",
      "Logistics: daily parcels by service with the capacity of the depot",
    ],
  },
  "stacked-column-line-dual-axis": {
    description:
      "A dual-axis stacked column + line chart shows the parts of a total on the left axis and a rate on the right axis. The chart indicates whether growth of the total also changes its composition.\n\nThis example shows the number of women and men aged 100 or over in Japan. The total grows by about a third between 2020 and 2026. The share of women changes little and remains between 87.6% and 88.6%.\n\nTwo or three segments in each stack keep the chart readable. A separate line chart is a better choice when the rate is the main subject.",
    components: [
      "Stacked columns: the total number of people in each year",
      "Segments: the women and the men within the total",
      "Line: women as a percentage of the total",
      "Left axis: the number of people",
      "Right axis: the percentage, from 0 to 100",
      "Category axis: the year of each count",
    ],
    bestFor: [
      "Insurance: claims by type with the loss ratio",
      "Healthcare: patients by ward with the readmission rate",
      "Retail: sales by category with the return rate",
      "Telecommunications: subscribers by plan with the cancellation rate",
      "Higher education: students by program with the graduation rate",
    ],
  },
  "stacked-column-3d-line": {
    description:
      "A stacked column 3D + line chart presents stacked columns with depth and a line on the same value axis. The segments divide each total into parts, and the line adds a second count.\n\nThis example divides the decisive games of 11 world chess title matches by the winning color. In 2012 and 2014 White wins every decisive game. In 2026 Black wins three of the four decisive games.\n\nThe tops of 3D blocks do not align with the gridlines, so a difference of one game is difficult to read. The flat stacked column + line chart is a better choice for documents that are read rather than presented.",
    components: [
      "3D stacks: the games of each match that ended with a winner",
      "Blocks: the games won by White and by Black",
      "Line: the games without a winner",
      "Category axis: the years of the title matches",
      "Value axis: the number of classical games",
      "Legend: the colors of wins and draws",
    ],
    bestFor: [
      "Professional sports: wins and losses by season with the number of draws",
      "Business development: signed deals by size with the number of lost deals",
      "Events: sold tickets by type with the capacity of the venue",
      "IT service desks: requests by priority with the number of closed requests",
      "Construction: tasks by status with the number of planned tasks",
    ],
  },
  "stacked-column-3d-line-dual-axis": {
    description:
      "A dual-axis stacked column 3D + line chart combines 3D stacks on the left axis with a rate on the right axis. The chart presents a growing total and one related percentage in a single view.\n\nThis example shows people aged 100 or over in Japan by sex. In 2026 women account for 94,298 of them. The number of men grows by 41% between 2020 and 2026, which lowers the share of women slightly.\n\nA small change in the rate is difficult to see in a 3D chart. The flat version, with a narrower range on the right axis, is a better choice when the rate is the main finding.",
    components: [
      "3D stacks: all the people counted in each year",
      "Blocks: the number of women and the number of men",
      "Line: the share of women, year by year",
      "Left axis: the scale of the stacks, in people",
      "Right axis: the scale of the line, in percent",
      "Legend: the group or the share behind each color",
    ],
    bestFor: [
      "Manufacturing: production cost by type with the cost per unit",
      "Healthcare: visits by clinic with the average waiting time",
      "Hospitality: guests by country of origin with the occupancy rate",
      "Human resources: employees by office with the turnover rate",
      "Energy trading: generation by source with the wholesale price",
    ],
  },
  "stacked-area-line-dual-axis": {
    description:
      "A dual-axis stacked area + line chart shows how the parts of a total change over time, with a rate on a second axis. The bands show amounts on the left axis, and the line shows one share on the right axis.\n\nThis example shows electricity generation in the United Kingdom from 2010 to 2025. Fossil and other sources fall from 294 to 105 TWh, while renewable sources rise from 26 to 153 TWh. The renewable share passes half of the total in 2025.\n\nContinuous bands suit a long sequence of periods. Stacked columns with a line are a better choice for a few separate periods, because each value is then shown individually.",
    components: [
      "Bands: the output of each type of source, stacked to the total",
      "Line: the renewable share of all generation",
      "Left axis: the output, in TWh",
      "Right axis: the renewable share, in percent",
      "Category axis: the years, at intervals of three years",
      "Legend: the name of each band and of the line",
    ],
    bestFor: [
      "Energy policy: generation by source with the low-carbon share",
      "Asset management: assets by class with the annual return",
      "Digital media: hours watched by format with the share of paid content",
      "E-commerce: visits by device with the conversion rate",
      "Agriculture: cultivated land by crop with the average yield",
    ],
  },
  "stacked-grouped-column-line": {
    description:
      "A stacked grouped column + line chart places several stacked columns side by side in each category. A line on a second axis summarizes the stacks as one rate.\n\nThis example shows Nobel laureates in three sciences by decade, with each column divided into women and men. In the 1990s one of the 60 laureates is a woman. Between 2020 and 2026 the number is 7 of 52, a share of 13.5%.\n\nThe chart holds a large amount of information and requires careful reading. A line chart of the rate beside a stacked column chart is a better choice for readers with limited time.",
    components: [
      "Groups: the decades, each with one column for every prize",
      "Stacked columns: the laureates in one science",
      "Segments: the women and the men among the laureates",
      "Line: the share of women across the three sciences",
      "Value axes: the number of laureates on the left and the share on the right",
      "Legend: the science and the sex behind each color",
    ],
    bestFor: [
      "Human resources: hires by department and gender with the share of women",
      "Retail: sales by store and category with the profit margin",
      "Healthcare: cases by hospital and type with the recovery rate",
      "Education: students by school and level with the pass rate",
      "Energy: installed capacity by country and source with the renewable share",
    ],
  },
  "stacked-grouped-column-spline": {
    description:
      "A stacked grouped column + spline chart combines groups of stacked columns with a smooth curve on a second axis. The curve suits a rate that changes gradually from one period to the next.\n\nThis example shows women among Nobel laureates in science since the 1990s. The share of women falls from 6.3% in the 2000s to 5.2% in the 2010s. For the years 2020 to 2026 the share rises to 13.5%.\n\nOnly four values define this curve, and the shape between them is interpolated. The version with straight line segments is a better choice for so few values.",
    components: [
      "Groups: three stacked columns for each decade",
      "Segments: women in full color and men in a lighter shade",
      "Curve: the share of women, smoothed between the decades",
      "Left axis: the number of laureates",
      "Right axis: the share of women, from 0 to 20%",
      "Category axis: the decades, with 2020 to 2026 as the last period",
    ],
    bestFor: [
      "Meteorology: precipitation by region and type with the average temperature",
      "Energy: demand by sector and source with the average price",
      "Public administration: employees by office and contract with the average age",
      "Tourism: guests by resort and origin with the occupancy rate",
      "Banking: loans by branch and type with the average interest rate",
    ],
  },
  "dual-axis-spline": {
    description:
      "A dual-axis spline chart compares two measures with different units as smooth curves, each with its own value axis. The chart shows whether the measures peak at the same time or one after the other.\n\nThis example compares the distance between the Earth and the Sun with the hours of daylight in Edinburgh. Both curves reach their highest monthly value in July. The distance does not cause the long days, because the seasons result from the tilt of the Earth's axis.\n\nTwo independent scales can make unrelated curves appear to match. A scatter plot is a better choice for testing the relationship between two measures.",
    components: [
      "Curves: the distance from the Sun and the length of the day",
      "Left axis: the distance, in millions of kilometers",
      "Right axis: the daylight, in hours",
      "Category axis: the months of 2026",
      "Legend: the measure that each curve represents",
    ],
    bestFor: [
      "Beverage industry: average temperature and sales of cold drinks by week",
      "Energy: daylight hours and electricity demand by month",
      "Mortgage lending: interest rate and number of new mortgages by quarter",
      "Sleep medicine: hours of sleep and resting heart rate by night",
      "Agriculture: rainfall and soil moisture by week",
    ],
  },
  "multi-axis-line": {
    description:
      "A multi-axis line chart gives each line its own value axis, with a separate unit and scale. The chart shows whether several measures change direction at the same point, even when their values differ greatly.\n\nThis example shows three measures of the eight planets, in order from the Sun. The distance from the Sun and the length of the year rise together. The density falls sharply after Mars, from 3.93 g/cm³ to 1.33 g/cm³ at Jupiter.\n\nThe heights of two lines cannot be compared, because each scale is independent. Small charts with a common horizontal axis are a better choice for more than three measures.",
    components: [
      "Lines: one for each measure, such as distance or density",
      "Left axes: the scales of the distance and of the length of the year",
      "Right axis: the scale of the mean density",
      "Axis colors: the link between each scale and its line",
      "Category axis: the planets, from Mercury to Neptune",
      "Legend: the names of the measures",
    ],
    bestFor: [
      "IT operations: requests per second and response time of a server",
      "Meteorology: air pressure and wind speed by hour during a storm",
      "Manufacturing: speed and vibration of a machine by shift",
      "Sports medicine: body weight and resting pulse during a training plan",
      "Economics: a share index and the interest rate by month",
    ],
  },
};
