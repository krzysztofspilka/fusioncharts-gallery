import type { ChartContent } from "@/lib/catalog/types";

export const scrollContent: Record<string, ChartContent> = {
  "scroll-column": {
    description:
      "A scroll column chart is a column chart with a horizontal scroll bar for data that does not fit on one screen. The chart shows part of the categories at a readable width, and the scroll bar moves to the rest.\n\nThis example shows the hours of daylight in Tromsø and Singapore on two dates in each month of 2026. The Tromsø columns stay at 24 hours from 1 June to 15 July and fall to zero in December. The Singapore columns remain close to 12 hours all year.\n\nReaders never see all columns at the same time. A line chart is a better choice when the shape of the whole year matters.",
    components: [
      "Columns: one for each city on every date",
      "Scroll bar: the control below the plot that moves the visible range",
      "Category axis: the dates, which move together with the columns",
      "Value axis: a fixed scale from 0 to 24 hours",
      "Legend: the two cities and their latitude",
    ],
    bestFor: [
      "Retail: daily sales of one store for a full quarter",
      "Human resources: headcount by branch in a large network",
      "Accounting: results of forty or more cost centers",
      "Education: average scores by school in a district",
      "Hospitality: occupied rooms by day for a whole season",
    ],
  },
  "scroll-bar": {
    description:
      "A scroll bar chart is a horizontal bar chart with a vertical scroll bar for long lists of categories. The bars keep a readable thickness, and the reader scrolls to the rows that are not visible.\n\nThis example lists 24 metals by melting point, with the boiling point in a second bar. Osmium has the highest melting point, at 3,033 °C. Mercury, in the last row, is the only metal in the list that melts below 0 °C.\n\nThe list should be sorted, because readers start at the top and may not reach the end. A standard bar chart is sufficient when only the first ten rows matter.",
    components: [
      "Bars: the melting point and the boiling point of each metal",
      "Scroll bar: the vertical control that moves through the list",
      "Category axis: the names of the metals, sorted by melting point",
      "Value axis: the temperature scale, which extends below zero",
      "Legend: the colors of the two temperatures",
    ],
    bestFor: [
      "Sales: all customer accounts by annual revenue",
      "Grocery retail: every product in a category by units sold",
      "Procurement: suppliers by average delivery time",
      "Healthcare: clinics by average waiting time",
      "Materials engineering: metals and alloys by melting point",
    ],
  },
  "scroll-line": {
    description:
      "A scroll line chart shows a long time series as a line in a fixed plot area with a horizontal scroll bar. The points keep their spacing, so the line is not compressed to fit the page.\n\nThis example shows the distance from Earth to Venus and Mars on two dates in each month of 2026. Both lines change little in January and February. By 1 November, Venus is about 42 million km away, one sixth of its distance in January.\n\nImportant changes can be outside the visible range when the chart opens, so the title should mention them. A zoom line chart is a better choice when readers need both an overview and detail.",
    components: [
      "Lines: the distance of each planet over time",
      "Data points: one marker on the line for each date",
      "Scroll bar: the control that moves along the time axis",
      "Time axis: the 1st and the 15th day of each month",
      "Value axis: the distance from Earth in millions of kilometers",
      "Legend: the planet that each color represents",
    ],
    bestFor: [
      "Information technology: hourly server load over one week",
      "Banking: daily exchange rate over one year",
      "Healthcare: glucose readings over several weeks",
      "Utilities: daily water consumption over one season",
      "Manufacturing: furnace temperature by shift over one month",
    ],
  },
  "scroll-area": {
    description:
      "A scroll area chart shows amounts over a long period as filled areas, with a scroll bar that moves along the time axis. The height of an area represents the amount at each date.\n\nThis example shows the number of countries in the Antarctic Treaty from 1961 to 2025. The number of consultative parties, which make the decisions, stays at 12 for the first sixteen years. Both groups have 29 members in 2025.\n\nThe two areas overlap and start from the same baseline, so their heights are not added together. A stacked area chart is a better choice when the total matters.",
    components: [
      "Areas: one for each group of countries, filled from zero to the value",
      "Overlap: the transparent region where both areas are visible",
      "Scroll bar: the control that moves the chart through the decades",
      "Time axis: one label for each year",
      "Value axis: the number of countries",
      "Legend: the colors of consultative and non-consultative parties",
    ],
    bestFor: [
      "Associations: members by type since the founding year",
      "Renewable energy: installed capacity by month over many years",
      "Banking: total savings deposits over several decades",
      "Software: registered users since the launch of a product",
      "Environmental protection: protected land and sea area by year",
    ],
  },
  "scroll-stacked-column": {
    description:
      "A scroll stacked column chart divides many columns into their parts and uses a scroll bar to show them in sections. The height of a column represents the total, and each segment represents one part.\n\nThis example has one column for each of the first 36 chemical elements, divided by the electrons in each shell. Potassium starts the fourth shell when the third shell contains only 8 of its 18 possible electrons.\n\nA small number of parts is important, because readers have to remember the colors while they scroll. A stacked column chart without a scroll bar is sufficient for fewer than 12 columns.",
    components: [
      "Columns: one for each element, with a height that represents all of its electrons",
      "Segments: the electrons in each shell, with the first shell at the bottom",
      "Total labels: the number of electrons above each column",
      "Scroll bar: the control that moves to the next elements",
      "Category axis: the chemical symbols of the elements",
      "Legend: the shell that each color represents",
    ],
    bestFor: [
      "Finance: monthly costs by type over three years",
      "Logistics: daily shipments by status",
      "Retail: sales by category for every store in a chain",
      "Hospital management: beds by ward for each hospital in a region",
      "Chemistry: electrons by shell for a series of elements",
    ],
  },
  "scroll-stacked-bar": {
    description:
      "A scroll stacked bar chart shows a long list of totals and their parts as horizontal bars with a vertical scroll bar. The names remain readable on the left, and the segments show the composition of each row.\n\nThis example lists the 25 leading nations at the 2024 Olympic Games in Paris, with their medals by type. The rows are sorted by gold medals, as in the official table. France therefore stands below Japan, although the French team won 64 medals and the Japanese team 45.\n\nThe title or a note should state the sort order, because a long list can hide such cases. A table with a search field is a better choice when readers look for a single row.",
    components: [
      "Bars: one for each nation, with a length that represents all medals",
      "Segments: the medals of each type, in the color of the medal",
      "Total labels: the number of medals at the end of each bar",
      "Scroll bar: the vertical control that moves to the lower ranks",
      "Category axis: the names of the nations, sorted by gold medals",
      "Legend: the medal type behind each color",
    ],
    bestFor: [
      "Sales: customer accounts by revenue, divided by product",
      "Human resources: departments by headcount, divided by contract type",
      "Information technology: applications by number of incidents, divided by severity",
      "Insurance: regions by value of claims, divided by type of damage",
      "Publishing: titles by copies sold, divided by format",
    ],
  },
  "scroll-stacked-grouped-column": {
    description:
      "A scroll stacked grouped column chart places two or more stacks side by side in each period and adds a scroll bar for long series. Each stack represents one group, and its segments represent the parts.\n\nThis example compares the concentration of two gases that damage the ozone layer, as measured by two independent networks. The stacks of both networks have almost the same height in every year from 2002 to 2025. The concentration decreases slowly over the period.\n\nThe chart contains many elements, so a consistent color system is necessary. A scroll stacked column chart of one group is sufficient when both groups show the same result.",
    components: [
      "Stacks: one for each measuring network, side by side in every year",
      "Segments: the concentration of each gas",
      "Color system: one hue for each gas, paler for the second network",
      "Scroll bar: the control that moves to later years",
      "Value axis: the concentration in parts per trillion",
      "Legend: the network and the gas behind each color",
    ],
    bestFor: [
      "Finance: budget and actual costs by type, for each month",
      "Laboratories: results of two instruments by substance, for each test date",
      "Retail: sales by channel for two years, compared week by week",
      "Energy: forecast and actual output by source, for each day",
      "Human resources: staff at two sites by contract type, for each quarter",
    ],
  },
  "scroll-stacked-grouped-column-line": {
    description:
      "A scroll stacked grouped column + line chart adds a line with its own axis to groups of stacked columns. The columns show detailed amounts, and the line shows one rate that summarizes them. A scroll bar gives access to the periods that are not visible.\n\nThis example shows two gases that damage the ozone layer, measured by two networks over 24 years. The columns change little from one year to the next. The line shows that the combined concentration has fallen by 13.8% since 2002.\n\nThe line rises while the concentration falls, so its name must state what it measures. A line chart alone is sufficient for readers who need only the trend.",
    components: [
      "Stacks: the total concentration measured by each network in a year",
      "Segments: the two gases within each stack",
      "Line: the fall in the combined concentration since 2002",
      "Left axis: the concentration in parts per trillion, for the columns",
      "Right axis: the percentage scale for the line",
      "Scroll bar: the control that moves the columns and the line together",
    ],
    bestFor: [
      "Finance: costs by site and type, with the cumulative change as a line",
      "Retail: sales by region and category, with the gross margin as a line",
      "Energy: output by plant and source, with the share of clean power as a line",
      "Customer support: tickets by team and type, with the share solved on time as a line",
      "Manufacturing: units by line and product, with the reject rate as a line",
    ],
  },
  "scroll-combination": {
    description:
      "A scroll combination chart draws columns and a line on the same axis and uses a scroll bar for long series. The columns usually show individual periods, and the line shows an average or another reference.\n\nThis example shows the hours of sunshine in Oxford for 216 months, from 1967 to 1984. The columns follow the seasons, and June 1975 has the highest value with 301 hours. The line shows the average of the last twelve months, which removes the seasonal pattern.\n\nBoth series must have the same unit. A line chart without a scroll bar is a better choice for a long-term trend, because the whole period is visible at once.",
    components: [
      "Columns: the hours of sunshine in each month",
      "Line: the average of a month and the eleven months before it",
      "Scroll bar: the control that moves through the 18 years",
      "Time axis: the months, with a label for every third one",
      "Value axis: one scale in hours for the columns and the line",
      "Legend: the names of the two series",
    ],
    bestFor: [
      "Retail: weekly sales with a 52-week average",
      "Energy: monthly heating demand with a yearly average",
      "Tourism: monthly overnight stays with a twelve-month average",
      "Web analytics: daily visits with a seven-day average",
      "Agriculture: monthly rainfall with the long-term mean",
    ],
  },
  "scroll-dual-axis": {
    description:
      "A scroll dual-axis combination chart shows columns and a line on two value axes, with a scroll bar for long series. The left axis measures the amounts in the columns. The right axis measures the line, which has a different unit.\n\nThis example covers every men's FIFA World Cup from 1930 to 2026. The highest rate was 5.38 goals per match, in 1954. The tournament of 2026 had 104 matches and a rate of 2.96, the highest since 1970.\n\nBoth axes need a clear title, because the two scales are independent. A dual-axis chart without a scroll bar is sufficient for a few periods.",
    components: [
      "Columns: the number of teams and matches at each tournament",
      "Line: the average number of goals per match",
      "Left axis: the scale for teams and matches",
      "Right axis: the scale for goals per match",
      "Scroll bar: the control that moves to later tournaments",
      "Legend: the color of each column series and of the line",
    ],
    bestFor: [
      "Sports: matches played by season, with the average attendance as a line",
      "E-commerce: weekly orders with the average order value",
      "Call centers: daily calls with the average call length",
      "Lending: monthly loans with the average interest rate",
      "Education: students by year with the pass rate",
    ],
  },
};
