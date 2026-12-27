import type { ChartContent } from "@/lib/catalog/types";

export const xyContent: Record<string, ChartContent> = {
  "scatter-plot": {
    description:
      "A scatter plot shows the relationship between two measures, with one point for each observation. The horizontal position of a point represents the first measure, and the vertical position the second. A cloud that rises or falls indicates a relationship, while separate clusters indicate distinct groups.\n\nThis example places 342 penguins by flipper length and body mass. Birds with longer flippers are generally heavier. The Gentoo penguins form a separate cluster and weigh on average over 1,300 g more than the other two species.\n\nA scatter plot shows that two measures are related, not that one causes the other. When one of the measures is time, a line chart is a better choice.",
    components: [
      "Points: one for each penguin, placed by its two measurements",
      "Colors: the species of each penguin",
      "Horizontal axis: flipper length in millimeters",
      "Vertical axis: body mass in grams",
      "Legend: the names of the three species",
    ],
    bestFor: [
      "Marketing: advertising spend against sales for each campaign",
      "Real estate: floor area against sale price for each property",
      "Manufacturing: machine speed against reject rate for each batch",
      "Education: hours of study against exam score for each student",
      "Healthcare: age against blood pressure for each patient",
    ],
  },
  "bubble-chart": {
    description:
      "A bubble chart is a scatter plot in which the size of each point represents a third measure. The position of a bubble on the two axes gives the first two values, and its area gives the third.\n\nThis example compares five North American lakes by surface area and maximum depth, with the volume of water as the bubble size. Lake Erie has a larger surface than Lake Ontario, but is so shallow that it holds less than a third as much water.\n\nReaders can estimate the size of a circle only roughly, so the third measure should be one that does not require precision. With more than 20 to 30 bubbles, the circles begin to overlap. A scatter plot without the third measure is then clearer.",
    components: [
      "Bubbles: one for each lake",
      "Bubble size: the volume of water in the lake",
      "Horizontal axis: surface area in square kilometers",
      "Vertical axis: the deepest point in meters",
      "Legend: the name and color of each lake",
    ],
    bestFor: [
      "Sales: customers by margin and growth, sized by revenue",
      "Project management: initiatives by effort and expected value, sized by cost",
      "Retail: products by price and customer rating, sized by units sold",
      "Public health: countries by income and life expectancy, sized by population",
      "Investment management: holdings by risk and return, sized by amount invested",
    ],
  },
  "zoom-scatter": {
    description:
      "A zoom scatter chart is a scatter plot for thousands of points in which readers can magnify any part of the plot. Dragging a box around an area enlarges that area, and the buttons above the plot restore the full view.\n\nThis example shows the orbits of the first 2,000 numbered asteroids. Most of them lie in the main belt, where magnification reveals narrow empty bands at certain distances from the Sun. A small group on the right, the Jupiter trojans, shares the orbit of Jupiter.\n\nA zoom scatter chart suits the examination of individual points. When only the overall density matters, a heat map shows the pattern faster.",
    components: [
      "Points: one for each asteroid",
      "Colors: the orbit class, such as the main belt or the Jupiter trojans",
      "Horizontal axis: average distance from the Sun in astronomical units",
      "Vertical axis: the tilt of the orbit in degrees",
      "Toolbar: buttons to zoom, to move the view and to restore it",
      "Legend: the names of the five orbit classes",
    ],
    bestFor: [
      "Laboratory research: thousands of samples by two measured properties",
      "IT operations: requests by payload size and response time",
      "Trading: every trade of a day by price and volume",
      "Semiconductors: each chip by clock speed and power consumption",
      "E-commerce: products by price and number of orders",
    ],
  },
  "box-plot": {
    description:
      "A box and whisker plot summarizes how the values of a group are distributed. The box spans the middle half of the values, and the line across it marks the median. The whiskers extend to the smallest and the largest value.\n\nThis example shows the heights of maize plants that Charles Darwin grew from cross-fertilized and self-fertilized seed. The median of the cross-fertilized group, 21.5 inches, exceeds the height of the tallest plant in the other group.\n\nA box and whisker plot does not show how many values each group contains. When a group has only a few values, a strip plot that shows every value is a better choice.",
    components: [
      "Box: the middle half of the values in a group",
      "Median line: the value that divides the group into two equal halves",
      "Whiskers: the range from the smallest value to the largest",
      "Category axis: the two ways in which the seed was produced",
      "Value axis: plant height in inches",
    ],
    bestFor: [
      "Human resources: salaries by job level",
      "Healthcare: patient waiting times by clinic",
      "Precision engineering: part diameters by machine",
      "Education: test scores by class",
      "Logistics: delivery times by carrier",
    ],
  },
  "error-bar": {
    description:
      "An error bar chart compares estimated values and shows the uncertainty of each one. The height of a column represents the estimate, and the thin line through its top marks the range in which the true value probably lies. When two ranges overlap, the difference between the estimates may be due to chance.\n\nThis example compares four measurements of how fast the universe expands. The microwave background gives a value of 67.4, and the Cepheid stars give 73.04. The error bars of these two methods do not overlap, and the reason is not yet understood.\n\nEvery error bar chart should state what its bars represent. For estimates that lie far from zero, points show small differences more clearly than columns.",
    components: [
      "Columns: the estimate from each method",
      "Error bars: one standard uncertainty on each side of the estimate",
      "Category axis: the four methods, each with its value and uncertainty",
      "Value axis: the Hubble constant in km/s per megaparsec",
    ],
    bestFor: [
      "Digital marketing: conversion rates of two page versions with their confidence intervals",
      "Analytical chemistry: the mean of repeated measurements for each sample",
      "Opinion research: support for each candidate with the margin of error",
      "Pharmaceuticals: the average effect of each dose in a clinical trial",
      "Construction: the average strength of each concrete batch with its standard deviation",
    ],
  },
  "error-line": {
    description:
      "An error line chart shows how an estimate changes over time, together with the uncertainty of each value. The line connects the estimates, and the vertical bar at each point marks the range of possible values. A long bar indicates a less certain estimate.\n\nThis example shows the estimated number of wild tigers in India in five national surveys. The range for 2022 starts at 3,167, above the upper limit of 2,491 for 2014, so the increase exceeds the uncertainty. The surveys of 2010 and 2018 have no error bar because the sources disagree about the range.\n\nAn error line chart suits separate measurements at known dates. When the uncertainty is continuous, as in a forecast, an area range chart is easier to read.",
    components: [
      "Points: the estimated number of tigers in each survey",
      "Line: the change from one survey to the next",
      "Error bars: the published range of an estimate",
      "Category axis: the survey years",
      "Value axis: the estimated number of wild tigers",
    ],
    bestFor: [
      "Conservation: the population of a protected species by survey year",
      "Economics: unemployment estimates by quarter with their sampling error",
      "Public health: estimated infections by week with the plausible range",
      "Water management: nitrate levels in a river by month with the spread between samples",
      "Agriculture: average crop yield by season with the variation between test plots",
    ],
  },
  "error-scatter": {
    description:
      "An error scatter chart places each point by two measured values and shows the uncertainty of both. A horizontal bar represents the uncertainty of the first measure, and a vertical bar that of the second. The true position of a point probably lies within the area that the two bars span.\n\nThis example compares the seven planets of the star TRAPPIST-1 by radius and mass. Planets b and g have almost the same radius, and their error bars overlap. The measurements therefore do not show with certainty which of the two is larger.\n\nAn error scatter chart assumes that readers understand measurement uncertainty. For a general audience, a scatter plot with a note about accuracy is a better choice.",
    components: [
      "Points: the seven planets, each labeled with its letter",
      "Horizontal error bars: the uncertainty of the radius",
      "Vertical error bars: the uncertainty of the mass",
      "Axes: radius and mass in relation to Earth, which equals 1",
      "Legend: the colors of the inner and the outer planets",
    ],
    bestFor: [
      "Materials science: density and hardness of each alloy sample",
      "Chemistry: concentration against reaction rate for each run",
      "Astronomy: the size and mass of distant objects",
      "Mechanical engineering: load against deflection for each test piece",
      "Pharmacology: dose against response in small patient groups",
    ],
  },
  "scatter-with-regression-line": {
    description:
      "A scatter plot with a regression line summarizes the relationship between two measures with the straight line that fits the points best. The slope of the line shows how much one measure changes with the other. The closer the points lie to the line, the stronger the relationship.\n\nThis example uses the data that Edwin Hubble published in 1929 for 24 galaxies. The more distant a galaxy is, the faster it moves away, which was early evidence that the universe expands. Five galaxies, shown in blue, move closer instead.\n\nA regression line is meaningful only when the relationship is approximately straight. For a cloud that bends, a scatter plot with a polynomial trend is a better choice.",
    components: [
      "Points: one for each galaxy",
      "Regression line: the straight line of best fit, calculated by the chart",
      "Point colors: the direction of movement, with approaching galaxies in blue",
      "Horizontal axis: distance in million parsecs",
      "Vertical axis: velocity in km/s, negative for approaching galaxies",
    ],
    bestFor: [
      "Food and beverage: daily temperature against ice cream sales",
      "Property management: distance from the city center against monthly rent",
      "Human resources: years of experience against salary",
      "Maintenance: machine age against repair hours per year",
      "Sports medicine: weekly exercise against resting heart rate",
    ],
  },
  "histogram": {
    description:
      "A histogram shows the distribution of one measure by dividing its values into equal ranges. The height of each column represents the number of values in that range. The columns touch because each range starts where the previous one ends.\n\nThis example groups the 67 total solar eclipses of the 21st century by the length of totality. A duration of two to three minutes is the most common, with 18 eclipses. Only four eclipses last longer than six minutes.\n\nThe width of the ranges affects the shape of a histogram, so a comparison of several widths is advisable. For the distributions of several groups, box plots require less space.",
    components: [
      "Columns: one for each range of one minute",
      "Category axis: the ranges of totality in minutes",
      "Value axis: the number of eclipses",
      "Data labels: the exact count above each column",
      "Column colors: a gradual change from short to long eclipses",
    ],
    bestFor: [
      "IT operations: response times of all requests in one hour",
      "Workforce planning: employees by age range",
      "E-commerce: orders by basket value",
      "Food production: filled packages by weight",
      "Education: exam scores of one year group",
      "Insurance: claims by amount",
    ],
  },
  "scatter-with-polynomial-trend": {
    description:
      "A scatter plot with a polynomial trend shows a relationship that follows a curve, and fits that curve to the points. The highest or lowest point of the curve marks the value at which the trend changes direction.\n\nThis example shows the density of water at temperatures up to 8 °C. The density is highest at about 4 °C, which is why a lake freezes from the top while the water below stays liquid. The values differ by only about 0.1 kg/m³, which the narrow vertical axis makes visible.\n\nA fitted curve is not reliable beyond the last measured point. When a straight line fits almost as well, a scatter plot with a regression line is a better choice.",
    components: [
      "Points: the density of water at each temperature",
      "Fitted curve: the polynomial that the chart calculates from the points",
      "Point colors: a gradual change from cold to warm water",
      "Horizontal axis: temperature in degrees Celsius",
      "Vertical axis: density in kg/m³, on a narrow scale",
    ],
    bestFor: [
      "Pricing: unit price against profit, to find the most profitable price",
      "Agriculture: fertilizer per hectare against crop yield",
      "Automotive engineering: engine speed against fuel consumption",
      "Email marketing: messages per month against orders",
      "Sports science: weekly training hours against performance",
    ],
  },
  "histogram-with-normal-curve": {
    description:
      "A histogram with a normal curve compares a measured distribution with the normal distribution that has the same mean and spread. Columns that follow the curve indicate data suitable for statistical methods that assume a normal distribution. Clear deviations indicate that other methods are necessary.\n\nThis example shows the annual rainfall in Durham, England, over 118 years. The columns follow the curve closely. Rainfall was between 600 and 650 mm in 23 years, and the curve predicts 23.6.\n\nA normal curve does not suit skewed measures such as income or waiting time. For such data, a histogram without the curve and with the median stated is a better choice.",
    components: [
      "Columns: the number of years in each rainfall range",
      "Normal curve: the number of years expected from the mean and the spread",
      "Category axis: the rainfall ranges in millimeters",
      "Value axis: the number of years",
      "Legend: the colors of the measured counts and the curve",
    ],
    bestFor: [
      "Quality control: part dimensions against the expected spread",
      "Calibration laboratories: repeated readings of one measuring device",
      "Educational testing: standardized test results of a large group",
      "Risk management: daily fund returns against the assumption of a risk model",
      "Meteorology: annual rainfall or temperature over many decades",
    ],
  },
  "box-plot-with-mean-and-outliers": {
    description:
      "A box plot with mean and outliers is a box plot that also marks the average of each group and every unusual value. A mean that lies far from the median indicates that extreme values pull the average to one side.\n\nThis example shows 100 measurements of the speed of light by Albert Michelson from 1879, as the difference from 299,000 km/s. In the first experiment the median is 940 km/s and the mean only 909 km/s. One outlier below the whisker lowers the mean.\n\nOutliers require investigation before any decision to remove them. For a general audience, a histogram needs less explanation.",
    components: [
      "Box: the middle half of the values, divided by the median",
      "Whiskers: the range of the values that are not outliers",
      "Diamonds: the mean of each experiment",
      "Circles: outliers, which lie more than one and a half box heights beyond the box",
      "Axes: the five experiments, and the speed above 299,000 km/s",
      "Legend: the markers for the mean and the outliers",
    ],
    bestFor: [
      "Laboratory research: repeated runs of one experiment, to detect deviating results",
      "Compensation analysis: pay by department, with the highest salaries marked",
      "Site reliability: response times by server, with the slowest requests marked",
      "Hospital management: length of stay by ward, to identify exceptional cases",
      "Real estate: sale prices by district, including luxury properties",
    ],
  },
  "ridgeline-chart": {
    description:
      "A ridgeline chart compares the distributions of many groups with a series of curves that partly overlap. Each curve shows where the values of one group lie, and a narrow curve indicates little variation. The overlap saves space and makes a shift from group to group visible.\n\nThis example shows the average daily high temperature in Armagh, Northern Ireland, for each month. The peaks move toward higher temperatures until July, at 19.6 °C, and then return. The narrow curve for September means that this month differs little from year to year.\n\nThe heights of the curves serve to compare shapes, not to read exact counts. For two or three groups, separate histograms are clearer.",
    components: [
      "Curves: a normal curve for each month, drawn from its mean and spread over 30 years",
      "Month labels: the name beside each curve",
      "Colors: a gradual change from cold to warm months",
      "Horizontal axis: the average daily high in degrees Celsius",
      "Vertical position: the order of the months, without a scale of values",
    ],
    bestFor: [
      "Climate research: daily temperatures by month",
      "Software engineering: response times by release",
      "Media: the age of the audience by channel",
      "Retail banking: transaction amounts by year",
      "Urban planning: commuting times by city district",
    ],
  },
  "parliament-chart": {
    description:
      "A parliament chart represents every seat of an assembly as one dot, arranged in rows that form a half circle. Each color represents one party or group. The size of the colored sections shows whether a group holds a majority.\n\nThis example assigns the 206 National Olympic Committees to their continents. Africa has the most with 54, ahead of Europe with 50. No continent comes close to half of the seats, so none can decide alone.\n\nA parliament chart is suitable for about 50 to several hundred seats. For exact shares, or for a vote with two outcomes, a single stacked bar is clearer.",
    components: [
      "Dots: one for each National Olympic Committee",
      "Colors: the continent of the committee",
      "Rows: the curved lines on which the seats are arranged",
      "Center label: the total number of seats",
      "Legend: the continents, each with its number of seats",
    ],
    bestFor: [
      "Government: seats by party after an election",
      "Corporate governance: board votes by shareholder group",
      "Sports federations: member associations by region",
      "Trade unions: congress delegates by sector",
      "Journalism: possible coalitions and their number of seats",
    ],
  },
  "beeswarm-plot": {
    description:
      "A beeswarm plot shows the distribution of a measure with one dot for each observation. Dots with similar values move sideways until none overlap, so a swarm is widest where values are most frequent. The sideways position carries no data.\n\nThis example shows the age of Nobel laureates on award day since 2010, in four prize categories. Most laureates are between 60 and 80 years old. The youngest was 36 and the oldest 97.\n\nA beeswarm plot is suitable for up to a few hundred values. For thousands of values, a violin plot is a better choice.",
    components: [
      "Dots: one for each laureate",
      "Swarm width: the number of laureates of a similar age",
      "Category axis: the four prizes",
      "Value axis: the age on award day in years",
      "Tooltips: the name and age of each laureate",
    ],
    bestFor: [
      "Clinical research: the change in blood pressure of each patient by treatment",
      "Human resources: the pay of each employee by grade",
      "School administration: the score of each student by school",
      "Professional sports: the age of each player by position",
      "Biotechnology: each cell measurement by sample",
    ],
  },
  "polar-scatter": {
    description:
      "A polar scatter plot places each point by an angle and a distance from the center. The angle represents a direction, and the distance represents the strength of the measurement.\n\nThis example shows the daily wind at Mumbai airport in December and July 2025. The points for December lie near the center in the east, which indicates light wind from the land. The points for July lie farther out in the west, because the monsoon brings wind from the sea at 19 km/h on average.\n\nA polar scatter plot requires data with a real direction or a daily cycle. For totals over many days, a wind rose is a better choice.",
    components: [
      "Points: one for each day",
      "Angle: the direction from which the wind came",
      "Distance from the center: the mean wind speed of the day",
      "Rings: wind speeds in steps of 10 km/h",
      "Compass labels: the eight main directions",
      "Legend: the colors of the two months",
    ],
    bestFor: [
      "Aviation: daily wind direction and speed at an airport",
      "Soccer analysis: the direction and distance of each shot on goal",
      "Ornithology: the flight direction and distance of tagged birds",
      "Telecommunications: signal strength around an antenna",
      "Geology: the direction and slope of fractures in rock",
    ],
  },
  "spiral-plot": {
    description:
      "A spiral plot shows a long time series on a line that winds outward from the center. Each turn represents one full cycle, so the same season always lies in the same direction. Values that recur in every cycle therefore appear on the same side of the spiral.\n\nThis example shows the weekly temperature in De Bilt, the Netherlands, over five years, with one turn for each year. The warm colors gather in the lower part of the spiral, in summer. The coldest week, in February 2021, averaged −4.3 °C.\n\nA spiral plot shows a seasonal pattern well but a long-term trend poorly. For the change from year to year, a line chart is a better choice.",
    components: [
      "Dots: the mean temperature of one week",
      "Spiral line: the order of the weeks, from the center outward",
      "Dot color and size: the temperature range of the week",
      "Month labels: the position of each month around the spiral",
      "Legend: the four temperature ranges",
    ],
    bestFor: [
      "Retail: weekly sales of seasonal products over several years",
      "Epidemiology: weekly influenza cases across several winters",
      "District heating: weekly heat demand over several years",
      "Ecology: sightings of migratory birds by week",
      "Tourism: weekly hotel occupancy over several seasons",
    ],
  },
  "strip-plot": {
    description:
      "A strip plot shows every value of a group as a separate dot along one axis. Each group has its own row, and small vertical shifts keep dots with close values visible. Only the horizontal position carries data.\n\nThis example shows every finishing time in five women's Olympic 100 m finals. Most finalists finish within a few tenths of a second of each other. The dot at 13.84 s in 2024 belongs to a runner who slowed down during the race, and this one value would distort an average.\n\nA strip plot is suitable for up to about 50 dots in a row. For larger groups, a box plot is a better choice.",
    components: [
      "Dots: the finishing time of each finalist",
      "Rows: the five finals, from 2008 to 2024",
      "Row labels: the year of each final",
      "Row lines: thin guides through the middle of each row",
      "Horizontal axis: the finishing time in seconds",
    ],
    bestFor: [
      "Athletics: finishing times by race",
      "Pharmaceutical testing: the result of each potency test by production batch",
      "Small businesses: individual salaries by team",
      "Education: essay marks by examiner",
      "Physiotherapy: recovery days of each patient by treatment",
    ],
  },
  "forest-plot": {
    description:
      "A forest plot compares the results of several studies that measure the same quantity. Each row represents one study, with a marker for its result and a horizontal line for its uncertainty. A short line indicates a precise study.\n\nThis example compares five measurements of the gravitational constant with the CODATA 2022 value. The two measurements from 2018 come from the same university, HUST, yet their uncertainty lines do not overlap. The constant therefore remains difficult to determine precisely.\n\nThe rows of a forest plot should follow a clear order, such as date or size of the study. For only two or three results, a sentence or a small table is sufficient.",
    components: [
      "Circles: the result of each measurement",
      "Horizontal lines: one standard uncertainty on each side of the result",
      "Diamond: the CODATA 2022 value",
      "Dashed vertical line: the CODATA 2022 value as a reference for all rows",
      "Row labels: the laboratory or method, and the year",
      "Horizontal axis: the value of the gravitational constant",
    ],
    bestFor: [
      "Medicine: the effect of one drug across clinical trials",
      "Marketing analytics: the uplift of each A/B test in a program",
      "Psychology: replications of one experiment in many laboratories",
      "Education research: the effect of one teaching method across schools",
      "Physics: one constant measured by different laboratories",
    ],
  },
  "connected-scatter": {
    description:
      "A connected scatter plot shows how two measures change together over time. Each point represents one period, and a line connects the points in chronological order. The direction of the path shows whether the measures move in the same direction or in opposite ones.\n\nThis example follows life expectancy and births per woman worldwide from 1960 to 2023. The path starts at 47.8 years and 4.7 births, and leads to longer lives and smaller families. The path turns back in 2020 and 2021, when life expectancy fell, before it continues.\n\nA connected scatter plot requires more explanation than most charts. For readers without guidance, two line charts placed one above the other are easier to understand.",
    components: [
      "Points: one for each year",
      "Line: the order of the years",
      "Year labels: selected years along the path",
      "Point colors: a gradual change from early to recent years",
      "Horizontal axis: life expectancy at birth in years",
      "Vertical axis: births per woman",
    ],
    bestFor: [
      "Economics: unemployment against inflation by year",
      "Energy policy: income against electricity use per person by year",
      "Product management: price against units sold over the life of a product",
      "Public health: health spending against life expectancy by year",
      "Climate research: CO₂ concentration against temperature by decade",
    ],
  },
  "quadrant-chart": {
    description:
      "A quadrant chart is a scatter plot that two lines divide into four named fields. The field in which a point lies assigns the item to a category, which supports decisions about priorities.\n\nThis example sorts ten fruits by vitamin C and fiber, with the lines at the median of each measure. Guava stands apart with 228 mg of vitamin C, over four times as much as an orange. The apple and the pear lie in different fields although their values are similar.\n\nItems close to a dividing line require careful interpretation. When the exact ranking matters, a bar chart is a better choice.",
    components: [
      "Points: one for each fruit, labeled with its name",
      "Dividing lines: the median of each measure",
      "Field names: the meaning of each field, such as more of both",
      "Point colors: the field in which the fruit lies",
      "Horizontal axis: fiber in grams per 100 g",
      "Vertical axis: vitamin C in milligrams per 100 g",
    ],
    bestFor: [
      "Corporate strategy: business units by market share and market growth",
      "Product management: features by importance and customer satisfaction",
      "Customer success: accounts by product usage and contract value",
      "Procurement: suppliers by cost and delivery reliability",
      "Training: skills by demand and availability in the workforce",
    ],
  },
  "scatter-with-labels": {
    description:
      "A scatter plot with labels displays the name of each item beside its point. Readers can identify every item directly, so the chart suits data in which the individual items matter more than the overall pattern.\n\nThis example places the eight planets by density and gravity, with one color for each type of planet. Saturn is the only planet to the left of the dashed line, which marks the density of water. The gravity of Saturn, 10.4 m/s², is nevertheless close to the 9.8 m/s² of Earth.\n\nLabels remain legible for up to about 20 points. In a larger data set, only the most important points should have a label.",
    components: [
      "Points: one for each planet",
      "Labels: the name of the planet beside its point",
      "Dashed line: the density of water as a reference",
      "Horizontal axis: mean density in g/cm³",
      "Vertical axis: gravity at the equator in m/s²",
      "Legend: the three types of planet",
    ],
    bestFor: [
      "Brand management: competing brands by price and perceived quality",
      "Sales management: representatives by calls made and contracts won",
      "Fund management: funds by volatility and annual return",
      "Sports journalism: players by goals and assists",
      "Public administration: municipalities by population and budget per resident",
    ],
  },
};
