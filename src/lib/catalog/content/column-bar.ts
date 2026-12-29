import type { ChartContent } from "@/lib/catalog/types";

export const columnBarContent: Record<string, ChartContent> = {
  "column-chart": {
    description:
      "A column chart compares values across categories with vertical bars, called columns. The height of each column represents one value, measured from a common baseline.\n\nThis example compares the highest peaks of the seven continents. Mount Everest is nearly 1,900 m higher than Aconcagua, the second highest. The last two peaks, Vinson and Puncak Jaya, differ by only 8 m.\n\nA column chart is suitable for up to about 12 categories. A bar chart is a better choice for long names, and a line chart for a long series of dates.",
    components: [
      "Columns: one for each category, with a height that represents the value",
      "Baseline: the zero line from which all heights are measured",
      "Category axis: the names of the categories along the bottom",
      "Value axis: the scale that the heights are read against",
      "Tooltip: the name of the peak and its exact height, shown when the pointer is over a column",
    ],
    bestFor: [
      "Retail: sales by product line in one quarter",
      "Healthcare: admissions by hospital department",
      "Manufacturing: monthly output by plant",
      "Education: student enrollment by faculty",
      "Government: annual spending by department",
    ],
  },
  "bar-chart": {
    description:
      "A bar chart compares values across categories with horizontal bars. The length of each bar represents the value, and the left side has room for long names. Bars sorted by length form a ranking.\n\nThis example ranks eight mammals by their average sleep per day. The little brown bat sleeps almost 20 hours, while the horse sleeps fewer than three. Humans are between these extremes, with eight hours.\n\nA column chart is more suitable for periods such as months, because readers expect time to run from left to right.",
    components: [
      "Bars: one for each category, with a length that represents the value",
      "Sort order: the longest bar at the top, so that the position shows the rank",
      "Category axis: the names on the left, written horizontally",
      "Value axis: the scale along the bottom that the lengths are read against",
    ],
    bestFor: [
      "Sales: the ten largest customers by annual revenue",
      "Market research: answers to a survey question, from the most common to the least",
      "Web analytics: pages ranked by number of visits",
      "Procurement: suppliers ranked by number of late deliveries",
      "Media: television programs ranked by audience size",
    ],
  },
  "multi-series-column": {
    description:
      "A multi-series column chart, also called a grouped column chart, compares two or more data series across the same categories. Each category holds one column for every series, placed side by side. Readers compare the columns within a group first, and then the pattern across the groups.\n\nThis example compares the men's and women's world records in five field events. In the jumps the difference grows with the distance, from 0.35 m in the high jump to 2.55 m in the triple jump. In the shot put the records are close, because women use a lighter shot.\n\nThe chart is clearest with two or three series. A multi-series line chart is easier to read for five or more.",
    components: [
      "Column groups: one for each category, with a column for every series",
      "Series colors: one color for each series, repeated in every group",
      "Category axis: the events that the groups belong to",
      "Value axis: one scale, shared by all series",
      "Legend: the name and color of each series, which hides the series when its entry is selected",
    ],
    bestFor: [
      "Finance: budget and actual costs by quarter",
      "Retail: monthly sales for this year and the previous year",
      "Human resources: new hires and departures by department",
      "Education: average test scores before and after a course, by subject",
      "Tourism: domestic and international arrivals by season",
    ],
  },
  "multi-series-bar": {
    description:
      "A multi-series bar chart, also called a grouped bar chart, compares two or more series with horizontal bars. Each category forms a row that contains one bar for each series. The horizontal layout keeps long category names readable.\n\nThis example compares the deepest point and the average depth of five North American lakes. The deepest point of Lake Erie, at 64 m, is less than half the average depth of Lake Superior.\n\nTwo or three bars in each row are a practical limit. When only the difference between two values matters, a dumbbell chart shows it more directly.",
    components: [
      "Bar groups: one row for each lake, with a bar for every measure",
      "Series colors: the measure that each bar represents",
      "Category axis: the names of the lakes to the left of the rows",
      "Value axis: the depth scale along the bottom, shared by both measures",
      "Legend: the key to the two colors",
    ],
    bestFor: [
      "Project management: planned and actual hours by team",
      "Logistics: promised and actual delivery times by carrier",
      "Human resources: engagement scores by department for two survey years",
      "Retail: store sales by city, compared with the same month a year earlier",
      "Banking: loan applications received and approved by branch",
    ],
  },
  "stacked-column": {
    description:
      "A stacked column chart shows a total and its parts in the same column. The full height represents the total for a category, and each colored segment represents the contribution of one part.\n\nThis example shows the electricity generated in Britain from 2010 to 2025, by source. Coal fell from 107.6 TWh to zero, while renewables grew to more than half of the total. The total itself also decreased over the period.\n\nOnly the bottom segment starts from the baseline, so the segments above it are harder to compare. A multi-series column chart is a better choice when readers need to compare each part precisely.",
    components: [
      "Columns: one for each year, with a height that represents the total",
      "Segments: the parts of the total, stacked in the same order in every column",
      "Total labels: the sum of all parts, printed above each column",
      "Category axis: the years that are compared",
      "Value axis: the scale for the segments and the totals",
      "Legend: the energy source behind each color",
    ],
    bestFor: [
      "Energy: electricity generated by source, for each year",
      "Finance: quarterly revenue by product line",
      "Marketing: monthly leads by acquisition channel",
      "Human resources: annual headcount by contract type",
      "Customer support: weekly open tickets by priority",
    ],
  },
  "stacked-bar": {
    description:
      "A stacked bar chart divides horizontal bars into segments to show how each total is composed. The full length of a bar represents the total, and each segment represents one part.\n\nThis example divides the distance of five triathlon formats into the three legs of the race. The bike leg accounts for close to four fifths of the distance in every format, while the swim is only a small fraction.\n\nThe layout suits long category names. A 100% stacked bar chart is a better choice when only the proportions matter and the totals would distract.",
    components: [
      "Bars: one for each race format, with a length that represents the full distance",
      "Segments: the legs of the race, placed end to end",
      "Total labels: the sum of the segments, printed at the end of each bar",
      "Category axis: the names of the race formats on the left",
      "Value axis: the distance scale along the bottom",
      "Legend: the leg of the race behind each color",
    ],
    bestFor: [
      "Sales: open deals by stage for each sales team",
      "Logistics: shipments by status for each depot",
      "Consulting: billable hours by project phase for each client",
      "Information technology: storage by file type on each server",
      "Public sector: department budgets by type of expense",
    ],
  },
  "stacked-grouped-column": {
    description:
      "A stacked grouped column chart places two or more stacked columns side by side in each category. Each stack represents one group, and its segments represent the parts of the group total. Readers compare the totals first, and then the composition of each stack.\n\nThis example compares the Paralympic medals of five nations at Tokyo 2020 and Paris 2024. The British team won 124 medals at both Games, but eight more of them were gold in Paris.\n\nTwo stacks in each category with three segments each are a practical limit. Two separate stacked column charts are clearer for more detailed data.",
    components: [
      "Stacks: one for each Games, side by side within a nation",
      "Segments: the medals of each type, stacked in the same order",
      "Color shades: one hue for each medal type, paler for the earlier Games",
      "Total labels: the number of medals above each stack",
      "Value axis: the scale for medals won",
      "Legend: the Games and the medal type behind each color",
    ],
    bestFor: [
      "Sales: new and repeat revenue by region, for two years",
      "Manufacturing: accepted and rejected units by production line, for each shift",
      "Healthcare: planned and emergency admissions by hospital, for two years",
      "Finance: planned and actual spending by department, divided by cost type",
      "Higher education: full-time and part-time enrollment by faculty, for two semesters",
    ],
  },
  "multi-series-stacked-bar": {
    description:
      "A stacked grouped bar chart combines several stacked horizontal bars in each category. Each bar represents one group, and its segments show how the group total is composed. The horizontal layout provides space for long category names.\n\nThis example shows the titles of three tennis players at the Grand Slams and the ATP Finals, by decade. The longest bar represents the 14 titles of Rafael Nadal at Roland-Garros, eight of which date from the 2010s.\n\nThe level of detail suits a report rather than a slide. A multi-series bar chart of the totals is more suitable for a short presentation.",
    components: [
      "Bars: one for each player within a tournament",
      "Segments: the titles won in each decade",
      "Color shades: one hue for each player, with a stronger shade for each later decade",
      "Total labels: the number of titles at the end of each bar",
      "Category axis: the names of the tournaments on the left",
      "Legend: the player and the decade behind each color",
    ],
    bestFor: [
      "Sales: new and renewal revenue by region, with one bar for each product",
      "Logistics: on-time and late deliveries by warehouse, with one bar for each carrier",
      "Human resources: staff by site and contract type, with one bar for each year",
      "Sports: goals by club and competition, with one bar for each season",
      "Telecommunications: prepaid and contract subscribers by country, with one bar for each brand",
    ],
  },
  "overlapped-column": {
    description:
      "An overlapped column chart draws two series in the same position, with a narrow column in front of a wide one. The wide column represents a reference such as a target, and the narrow column represents the result. A result that rises above the reference has exceeded the target.\n\nThis example compares the share of renewable energy in five EU countries with their targets for 2020. All five countries exceeded the target. Sweden and Croatia did so by 11 percentage points, and Austria by 2.5.\n\nThe chart is suitable only for values that belong together. A multi-series column chart is a better choice for two unrelated measures.",
    components: [
      "Wide columns: the targets, in a pale color with a solid outline",
      "Narrow columns: the achieved values, in front of the targets",
      "Value labels: the exact share that each country achieved",
      "Category axis: the names of the countries",
      "Value axis: one percentage scale for targets and results",
      "Legend: the colors of target and result",
    ],
    bestFor: [
      "Sales: revenue against quota for each representative",
      "Finance: monthly spending against the approved budget",
      "Manufacturing: units produced against units planned, by plant",
      "Fundraising: donations received against the goal of each campaign",
      "Energy policy: installed renewable capacity against the national target, by country",
    ],
  },
  "overlapped-bar": {
    description:
      "An overlapped bar chart draws two horizontal bars in the same row, with the actual value in front of a thicker reference bar. The chart shows progress toward a goal. A front bar that is shorter than the reference bar has not reached the goal.\n\nThis example compares the wild tigers counted in Nepal with the goal of 250. The survey of 2018 counted 235 tigers, slightly below the goal. The survey of 2022 counted 355.\n\nA bar chart with one target line is a simpler alternative when every row has the same goal, as in this example.",
    components: [
      "Reference bars: the goal for each survey, as a thick and pale bar",
      "Progress bars: the tigers counted, as a thin and solid bar",
      "Value labels: the exact count of each survey",
      "Category axis: the surveys, from the earliest to the latest",
      "Value axis: the number of tigers along the bottom",
      "Legend: the colors of goal and count",
    ],
    bestFor: [
      "Project management: hours used against hours planned, by workstream",
      "Warehousing: occupied space against total capacity, by site",
      "Nature conservation: animals counted against the recovery goal, by survey",
      "Recruitment: positions filled against positions approved, by team",
      "Insurance: policies renewed against the annual target, by branch",
    ],
  },
  "column-3d": {
    description:
      "A column 3D chart is a column chart in which each column is drawn as a solid block with depth. The height of the front face represents the value. The depth is decorative and carries no data.\n\nThis example compares the ten tallest buildings in the world. The Burj Khalifa is 149 m taller than the second tallest building. The last three buildings differ by no more than 2 m, which is hardly visible in 3D.\n\nThe chart suits presentations of a short list with large differences. A flat column chart is a better choice when the values are close.",
    components: [
      "Front faces: one for each building, with a height that represents the value",
      "Depth: the top and side faces of each block, which carry no data",
      "Category axis: the names of the buildings, written at an angle",
      "Value axis: the height scale in meters",
    ],
    bestFor: [
      "Sales: annual revenue by region on the opening slide of a review",
      "Event management: visitors per day on a lobby display",
      "Real estate: homes sold by district in a brochure",
      "Architecture: building heights in a project proposal",
      "Higher education: graduates by program on an open-day poster",
    ],
  },
  "bar-3d": {
    description:
      "A bar 3D chart ranks categories with horizontal bars that are drawn with depth. The front edge of each bar marks its value on the scale. The names on the left are flat text, so they remain readable.\n\nThis example ranks the primary mirrors of the largest optical telescopes by diameter. Two telescopes share first place at 11 m, and the smallest mirror in the list is still more than 8 m wide.\n\nDifferences of this size are difficult to see in 3D. A flat bar chart is a better choice for a close ranking, and value labels also help.",
    components: [
      "Bars: one solid block for each telescope, with a length that represents the diameter",
      "Depth: the upper and side faces of the blocks, drawn for appearance only",
      "Category axis: the full names of the telescopes on the left",
      "Value axis: the diameter scale along the bottom",
    ],
    bestFor: [
      "Sports: team standings in a broadcast graphic",
      "Tourism: the most visited museums in a city guide",
      "Market research: the most common answers on a report cover",
      "Finance: the largest cost centers in a management summary",
      "Astronomy: instrument sizes on an exhibition panel",
    ],
  },
  "multi-series-column-3d": {
    description:
      "A multi-series column 3D chart compares several series with groups of columns drawn in 3D. Each group contains one column for each series, and the front face of a column represents its value.\n\nThis example counts three types of solar eclipse in five periods of 50 years. Annular eclipses outnumber total eclipses in every period. The difference is smallest in the 20th century, for example 37 against 36 between 1901 and 1950.\n\nDepth makes differences of this size difficult to see. A flat multi-series column chart uses the same data and is a better choice when exact values matter.",
    components: [
      "Column groups: one for each period of 50 years",
      "Columns: one solid block for each type of eclipse",
      "Depth: the top and side faces, which have no meaning in the data",
      "Category axis: the first and last year of each period",
      "Value axis: the count of eclipses in each period",
      "Legend: the type of eclipse behind each color",
    ],
    bestFor: [
      "Finance: budget and actual results by quarter in a board presentation",
      "Retail: sales of two seasons by product category at a kickoff meeting",
      "Advertising: spending and leads by channel in a client review",
      "Automotive: vehicles sold by segment for two model years, on a trade fair screen",
      "Science education: event counts by period and type in classroom material",
    ],
  },
  "multi-series-bar-3d": {
    description:
      "A multi-series bar 3D chart compares two or more values for each category with horizontal bars drawn in 3D. Each row contains one bar for every series, next to the full name of the category.\n\nThis example compares the elevation and the prominence of five mountains. Prominence is the height of a peak above the pass that connects it to higher ground. K2 is the second highest mountain on Earth, but its prominence is less than half its elevation.\n\nThe chart is suitable for large differences. A flat multi-series bar chart is more precise for values that are close.",
    components: [
      "Bar groups: one row for each mountain",
      "Bars: the elevation and the prominence, in separate colors",
      "Depth: a visual effect that adds no information",
      "Category axis: the names of the mountains on the left",
      "Value axis: the scale in meters along the bottom",
      "Legend: the measure behind each color",
    ],
    bestFor: [
      "Human resources: survey scores by department for two years, in a staff briefing",
      "Tourism: summer and winter visitors by resort, in an annual report",
      "Construction: planned and actual costs by building site, for a steering committee",
      "Geography: highest and average elevation by country, in an atlas",
      "Wholesale: orders by city for two years, in a partner presentation",
    ],
  },
  "stacked-column-3d": {
    description:
      "A stacked column 3D chart shows totals and their parts as solid columns divided into colored blocks. The full height of a column represents the total, and each block represents one part.\n\nThis example compares the permanent teeth of five species by type. A pig has 44 teeth and a rabbit has 28. The rabbit is the only one of the five without canines.\n\nDepth makes the middle blocks harder to compare. A flat stacked column chart is a better choice when readers need the size of each part.",
    components: [
      "Columns: one for each species, with a height that represents all teeth",
      "Blocks: the number of teeth of each type, stacked in a fixed order",
      "Depth: the faces beside and above each block, without a data value",
      "Total labels: the number of teeth, printed above each column",
      "Value axis: the scale for the number of teeth",
      "Legend: the type of tooth behind each color",
    ],
    bestFor: [
      "Finance: revenue by product line for four quarters, in an investor presentation",
      "Energy: power generation by source for a few years, on an exhibition screen",
      "Postal services: parcels by size class for each depot, in a management briefing",
      "Veterinary education: teeth by type for each species, in teaching material",
      "Customer support: monthly tickets by priority, in a team meeting",
    ],
  },
  "stacked-bar-3d": {
    description:
      "A stacked bar 3D chart divides horizontal bars into parts and draws them with depth. The length of a bar represents the total, and the full name of the category is on the left.\n\nThis example divides the time that six Apollo crews spent on the Moon into moonwalks and time inside the lander. The moonwalk of Apollo 11 lasted 2.5 hours. The moonwalks of Apollo 17 lasted 22.1 hours, almost nine times as long, in a stay of 75 hours.\n\nOnly the first part starts from a common line, so its values are the easiest to compare. A flat stacked bar chart is a better choice when the second part is also important.",
    components: [
      "Bars: one for each landing, with a length that represents the whole stay",
      "Segments: the moonwalks first, then the time inside the lunar module",
      "Depth: the visible sides of the bars, for appearance only",
      "Total labels: the hours on the surface, at the end of each bar",
      "Category axis: each mission with its landing site",
      "Legend: the activity behind each color",
    ],
    bestFor: [
      "Sales: deals by stage for each team, in a quarterly presentation",
      "Project management: completed and remaining work by workstream, on a status slide",
      "Aerospace: mission time by activity for each flight, in a public exhibition",
      "Distance learning: classroom and home study hours by course, in a prospectus",
      "Local government: budget by service for each district, in a citizen brochure",
    ],
  },
  "pareto": {
    description:
      "A Pareto chart ranks causes by size and adds a line with their cumulative share. The columns are sorted from the largest to the smallest, and the line rises to 100%. The point where the line becomes flat separates the few important causes from the many minor ones.\n\nThis example ranks the ions dissolved in seawater by their share of the salt. Chloride and sodium together make up 86% of the total.\n\nWhen all columns have a similar height, no small group of causes dominates. A sorted bar chart presents such data more clearly.",
    components: [
      "Columns: one for each cause, sorted from the largest to the smallest",
      "Cumulative line: the running total of all causes up to that point",
      "Left axis: the share of each individual cause",
      "Right axis: the cumulative share, from 0% to 100%",
      "Category axis: the causes in order of size",
    ],
    bestFor: [
      "Quality control: defects by type, to select the next corrective action",
      "Maintenance: hours of downtime by machine",
      "Customer support: tickets by root cause",
      "Finance: revenue by customer, to measure dependence on a few accounts",
      "Software development: errors by module after a release",
    ],
  },
  "pareto-3d": {
    description:
      "A Pareto 3D chart combines sorted columns drawn with depth and a line that shows their cumulative share. The shape of the line shows how strongly a few categories dominate the total.\n\nThis example ranks the elements in the human body by their share of body mass. Oxygen and carbon together reach 83.5%. The seven elements after nitrogen add less than 4%, so the end of the line is almost flat.\n\nDepth makes the line harder to match with the columns. A flat Pareto chart is a better choice when readers need exact percentages.",
    components: [
      "Columns: one solid block for each element, in descending order of share",
      "Cumulative line: the combined share of an element and all larger ones",
      "Depth: the top and side faces of the columns, without a data value",
      "Left axis: the share of body mass for each element",
      "Right axis: the scale of the cumulative line, up to 100%",
    ],
    bestFor: [
      "Operations: causes of downtime in a plant report",
      "Workplace safety: incidents by type in a site briefing",
      "Hospitality: guest complaints by cause in a quarterly review",
      "Wholesale: revenue by customer on a board slide",
      "Nutrition: ingredients by share of weight in training material",
    ],
  },
  "log-column": {
    description:
      "A logarithmic column chart shows values of very different size on one axis. Each main gridline represents ten times the value of the gridline below it. Equal steps in height therefore represent equal ratios, not equal differences.\n\nThis example compares the length of a day and of a year on eight planets, measured in Earth days. The values range from 0.41 for a day on Jupiter to 60,190 for a year on Neptune. On Mercury, a day lasts longer than a year.\n\nThe axis title should state that the scale is logarithmic. A standard column chart is a better choice when the largest value is less than ten times the smallest.",
    components: [
      "Columns: two for each planet, with heights read against the logarithmic scale",
      "Logarithmic axis: a scale on which each main step multiplies the value by ten",
      "Axis title: the unit, with a note that the scale is logarithmic",
      "Category axis: the names of the planets",
      "Legend: the colors of day and year",
    ],
    bestFor: [
      "Information technology: requests per service, from a few to several million",
      "Chemistry: concentrations by sample that differ by powers of ten",
      "Public health: reported cases by region, from villages to large cities",
      "Digital media: views per video, from a hundred to a million",
      "Payments: transactions by payment method, from rare to very frequent",
    ],
  },
  "log-stacked-column": {
    description:
      "A logarithmic stacked column chart stacks the parts of each total on a scale where each main gridline is ten times the previous one. Totals of very different size remain visible in one chart. The scale compresses large values, so segments of equal height do not represent equal amounts.\n\nThis example counts the stars at each level of brightness in the northern and southern sky. The totals range from the 15 brightest stars to more than 3,000 faint ones. The southern segment looks smaller in every column, although the southern sky has more stars at each level.\n\nThe full height of a column is reliable, but the size of an upper segment is not. A 100% stacked column chart is a better choice when the proportions matter.",
    components: [
      "Columns: the combined number of stars, read at the top edge",
      "Segments: the stars of each hemisphere, with heights distorted by the scale",
      "Logarithmic axis: main gridlines at 1, 10, 100 and further powers of ten",
      "Category axis: the levels of brightness, from bright to faint",
      "Legend: the colors of the northern and southern sky",
    ],
    bestFor: [
      "Astronomy: stars by brightness and hemisphere",
      "Information technology: log entries by severity, divided by data center",
      "Corporate finance: revenue by segment for companies of very different size",
      "Energy: installed capacity by source, for small and large countries",
      "Seismology: earthquakes by magnitude class, divided by region",
    ],
  },
  "inverse-column": {
    description:
      "An inverse y-axis column chart reverses the value axis, so zero is at the top and the columns extend downward. A short column represents a low value. The chart suits measures where a lower value is the better result.\n\nThis example shows speedcubing world records in five events. The single-solve records range from 0.73 seconds for the Skewb to 5.62 seconds for the standard cube solved with one hand. The average of five solves is longer than the single record in every event.\n\nReaders who see the chart only briefly can misread the reversed direction. A sorted bar chart on a standard axis is a safer choice in that case.",
    components: [
      "Columns: two for each event, extending downward from zero",
      "Reversed value axis: zero at the top and larger values below",
      "Axis title: the measure, with a note that lower is better",
      "Category axis: the events, sorted from the fastest to the slowest",
      "Legend: the colors of the single solve and the average",
    ],
    bestFor: [
      "Customer support: time to first reply by team",
      "Sports: finishing times by athlete",
      "Search marketing: position in search results by page",
      "Manufacturing: defects per thousand units by plant",
      "Web operations: response time by service",
    ],
  },
  "negative-columns": {
    description:
      "Negative columns are the columns of a column chart that extend below the zero line. Columns above the line represent positive values, and columns below it represent negative ones. A second color can repeat the direction.\n\nThis example shows the mean monthly temperature in Qiqihar, a city in northeast China. The temperature stays below freezing from November to March. From January to July, the monthly mean rises by almost 42 degrees.\n\nThe zero line must always be visible, because both directions are measured from it. An area chart is easier to read for a long series, such as daily profit over a year.",
    components: [
      "Positive columns: values above zero, in a warm color",
      "Negative columns: values below zero, in a cool color",
      "Zero line: the baseline for both directions",
      "Data labels: the temperature of each month, printed at the end of its column",
      "Category axis: the twelve months of the year",
      "Value axis: a scale with negative and positive temperatures",
    ],
    bestFor: [
      "Finance: quarterly profit and loss",
      "Retail: sales growth by region, compared with the previous year",
      "Treasury: net cash flow by month",
      "Budget control: variance from plan by department",
      "Meteorology: monthly mean temperature in regions with frost",
    ],
  },
  "population-pyramid": {
    description:
      "A population pyramid shows the age and sex structure of a population. Each row represents an age band, with a bar for men on the left and a bar for women on the right. The overall shape shows whether a population is young or aging.\n\nThis example shows the population of Iceland on 1 January 2025. The largest band is 30 to 39, so the pyramid is widest among people of working age. Men outnumber women in every band up to 59, and women outnumber men above that age.\n\nThe chart compares two groups. A histogram is sufficient for the age structure of a single group.",
    components: [
      "Left bars: the number of men in each age band",
      "Right bars: the number of women in each age band",
      "Center line: the zero point from which both sides are measured",
      "Age axis: the age bands, with the youngest at the top",
      "Value axis: the number of people, without minus signs on the left side",
      "Legend: the colors of the two groups",
    ],
    bestFor: [
      "Demography: population by age and sex, for a country or a region",
      "Human resources: workforce by age band and gender",
      "Healthcare: patients by age group and sex",
      "Urban planning: residents by age, to estimate demand for schools and care",
      "Insurance: policyholders by age and gender",
    ],
  },
  "data-labels": {
    description:
      "Data labels print the exact value of each data point on a chart, here inside the columns of a column chart. Readers do not have to estimate the values from the axis. The columns show the order, and the labels give the precise numbers.\n\nThis example compares the length of five long-distance trails. The Continental Divide Trail is 4,989 km long, almost five times the length of the Bibbulmun Track in Australia.\n\nLabels become crowded with more than about ten columns. A data table next to a chart without labels is a better choice for larger sets.",
    components: [
      "Data labels: the value and its unit, in white text inside each column",
      "Columns: one for each trail, wide enough to hold the label",
      "Category axis: the names of the trails",
      "Value axis: the length scale in kilometers",
    ],
    bestFor: [
      "Finance: quarterly revenue in a board report, where exact figures are quoted",
      "Nonprofit organizations: donations by event in an annual report",
      "Operations: output by production line on a wall display",
      "Sales: headline figures by region in a monthly email",
      "Public relations: campaign results in a printed press kit",
    ],
  },
  "rotated-labels": {
    description:
      "Rotated labels are category names that are drawn at an angle below a column chart. The angle allows long names to fit next to each other without overlap. Every name remains visible, although angled text takes longer to read.\n\nThis example shows the diameter of the twelve largest moons in the Solar System, each with its planet in brackets. Four of the six largest moons orbit Jupiter. The two largest moons have a greater diameter than the planet Mercury.\n\nRotated labels suit charts that need vertical columns. A bar chart avoids the problem, because its names are written horizontally.",
    components: [
      "Rotated labels: the full name of each moon, at an angle below the axis",
      "Columns: one for each moon, with a height that represents the diameter",
      "Value axis: the diameter scale in kilometers",
      "Axis titles: the category and the measure, printed beside each axis",
    ],
    bestFor: [
      "International trade: exports by country, with full country names",
      "Retail: turnover by store address",
      "Education: exam results by course title",
      "Procurement: order value by supplier name",
      "Broadcasting: audience by program title",
    ],
  },
  "100-stacked-column": {
    description:
      "A 100% stacked column chart shows the composition of each total as percentages. All columns have the same height, so readers compare shares instead of amounts. Periods of different size can be compared directly.\n\nThis example shows the sources of electricity in the United Kingdom from 2010 to 2025. The share of renewables increased from 7% to 52%, while the share of coal decreased from 28% to zero.\n\nThe chart does not show that total generation also fell by about a quarter. A stacked column chart is a better choice when the total matters.",
    components: [
      "Columns: one for each year, all with a height of 100%",
      "Segments: the share of each energy source in that year",
      "Percentage labels: the share, printed inside each segment of 5% or more",
      "Category axis: the years, three apart",
      "Percentage axis: a scale from 0% to 100%",
      "Legend: the sources of electricity and their colors",
    ],
    bestFor: [
      "Sales: share of revenue by channel, for each quarter",
      "Marketing: share of website traffic by source, for each month",
      "Energy policy: share of each source in the national power mix, by year",
      "Workplace planning: share of office and remote work, by month",
      "Information technology: share of browser versions in use, by month",
    ],
  },
  "100-stacked-bar": {
    description:
      "A 100% stacked bar chart divides horizontal bars of equal length into percentage shares. Each row represents one whole, and each segment represents the share of one part. Long category names fit on the left.\n\nThis example shows the chemical elements in five types of gemstone, by share of weight. Diamond consists entirely of carbon. Aluminum accounts for 53% of the weight of ruby and sapphire.\n\nSegments at the left and right edges are easy to compare, but those in the middle are not. A donut chart is sufficient for a single row.",
    components: [
      "Bars: one for each type of gemstone, all of equal length",
      "Segments: the share of each chemical element",
      "Percentage labels: the rounded share inside each segment",
      "Category axis: the names of the gemstones on the left",
      "Percentage axis: a scale from 0% to 100% along the bottom",
      "Legend: the chemical element behind each color",
    ],
    bestFor: [
      "Market research: answers to each survey question, from agree to disagree",
      "Food industry: ingredients of each product by share of weight",
      "Retail: product mix of each store by share of sales",
      "Construction: cost types of each project by share of budget",
      "Metallurgy: composition of each alloy by element",
    ],
  },
  "patterned-columns": {
    description:
      "Patterned columns identify the series of a column chart with a fill pattern as well as a color. Readers can distinguish the series in a black-and-white print. The patterns also support readers with color vision deficiency.\n\nThis example compares the length and the width of the court in six sports. A handball court is 40 m long, four times as long as a squash court. Most courts are about twice as long as they are wide.\n\nTwo or three patterns are a practical limit. A chart with more series is easier to read when it is divided into several smaller charts.",
    components: [
      "Dotted columns: the length of each court",
      "Striped columns: the width of each court",
      "Outlines: a solid border in the color of the series",
      "Category axis: the six sports, from the longest court to the shortest",
      "Value axis: the size in meters",
      "Legend: the pattern and the color of each measure",
    ],
    bestFor: [
      "Government: statistics that must meet accessibility requirements",
      "Education: worksheets that are printed in black and white",
      "Scientific publishing: figures for journals without color printing",
      "Auditing: audited and unaudited figures by year",
      "Financial planning: actual and forecast revenue by quarter",
    ],
  },
  "diverging-stacked-bar": {
    description:
      "A diverging stacked bar chart shows two opposing sides of a result on either side of a zero line. Negative responses extend to the left, and positive responses extend to the right. The longer side of a row shows which response prevails.\n\nThis example shows how eleven state conventions voted on the Constitution of the United States, in the order of ratification. Three conventions, the first of them in Delaware, had no votes against. New York ratified by three votes and Rhode Island by two.\n\nThe bars show numbers of votes, so large conventions have longer bars. Percentages are a better basis when readers need to compare opinion between rows of different size.",
    components: [
      "Left bars: the votes against, measured from zero to the left",
      "Right bars: the votes in favor, measured from zero to the right",
      "Zero line: the vertical line that separates the two sides",
      "Value labels: the number of votes, printed inside each bar that has enough space",
      "Category axis: the states, in the order of ratification",
      "Legend: the colors of the votes for and against",
    ],
    bestFor: [
      "Human resources: agreement and disagreement for each survey statement",
      "Product management: positive and negative ratings by feature",
      "Politics: votes for and against a proposal, by region",
      "Marketing: favorable and unfavorable comments by campaign",
      "Healthcare: satisfied and dissatisfied patients by ward",
    ],
  },
  "column-with-target-line": {
    description:
      "A column chart with a target line compares every category with one reference value. A horizontal line marks the target, and each column either reaches the line or stays below it.\n\nThis example compares the tallest known trees of five species with a line at 100 m. Four species reach the line, the Sitka spruce by only 20 cm. The giant sequoia is 5.1 m below it and has a different color.\n\nOne line can represent only one target. An overlapped column chart is a better choice when each category has its own target.",
    components: [
      "Columns: one for each species, with a height that represents its tallest tree",
      "Target line: a dashed line across the chart at the reference value",
      "Line label: the value of the target, printed next to the line",
      "Status colors: one color for columns that reach the target and another for the rest",
      "Category axis: the names of the trees",
      "Value axis: the scale shared by the columns and the line",
    ],
    bestFor: [
      "Sales: monthly revenue against a fixed monthly target",
      "Customer support: average reply time by team, against the agreed service level",
      "Manufacturing: daily output against the production quota",
      "Environmental monitoring: pollutant levels by station, against the legal limit",
      "Banking: capital ratio by year, against the regulatory minimum",
    ],
  },
  "highlighted-column": {
    description:
      "A highlighted column chart uses one strong color for a single column and a neutral gray for all others. The chart directs attention to one category, while the other columns provide context.\n\nThis example compares the peak rates of six meteor showers. The Geminids in December reach 150 meteors per hour, 50% more than the Perseids in August. Only the highlighted column shows its value.\n\nThe chart is suitable when it supports one clear statement, ideally repeated in the title. A standard column chart is a better choice when all categories are equally important.",
    components: [
      "Highlighted column: the category in focus, in a strong color",
      "Context columns: the other categories, in gray",
      "Data label: the value of the highlighted column",
      "Category axis: the showers and the month of their peak",
      "Value axis: the number of meteors per hour",
    ],
    bestFor: [
      "Sales: the best month of the year in a presentation",
      "Digital marketing: the channel with the most leads in a campaign report",
      "Human resources: the department with the highest staff turnover",
      "Quality control: the shift with the most defects",
      "Journalism: the country that an article describes, compared with its neighbors",
    ],
  },
  "lollipop-chart": {
    description:
      "A lollipop chart represents each value with a thin stem and a dot. The center of the dot marks the value. The chart contains the same information as a column chart, but covers less of the page when there are many categories.\n\nThis example shows the average number of foggy days per month at Milan Linate airport. December has the highest value, about 14 days. June and July have almost none.\n\nThe center of a dot is harder to compare than the flat top of a column. A column chart is a better choice when small differences matter.",
    components: [
      "Dots: one for each month, centered on the value",
      "Stems: thin lines that connect each dot with the baseline",
      "Highlight: a second color for the month with the highest value",
      "Category axis: the months from January to December",
      "Value axis: the number of days, starting from zero",
    ],
    bestFor: [
      "Aviation: days with fog at an airport, by month",
      "Web analytics: visits by landing page",
      "Market research: average score by survey question",
      "Sales: monthly revenue over two or three years",
      "Customer support: closed tickets by agent",
    ],
  },
  "dumbbell-chart": {
    description:
      "A dumbbell chart shows two values for each category as dots connected by a line. The length of the line represents the difference between the two values.\n\nThis example shows the shortest and longest day of the year in seven cities, ordered from the equator to the Arctic. The two dots almost coincide in Singapore. The difference is almost nine hours in London and 24 hours in Tromsø.\n\nThe chart is most useful when the categories are sorted. A multi-series line chart is a better choice for three or more values in each category.",
    components: [
      "Lower dots: the smaller value of each pair, here the shortest day",
      "Upper dots: the larger value of each pair, here the longest day",
      "Connecting lines: the difference between the two values",
      "Category axis: the cities with their latitude",
      "Value axis: the length of the day, from 0 to 24 hours",
      "Legend: the meaning of the two dot colors",
    ],
    bestFor: [
      "Human resources: average pay of two groups in the same role",
      "Real estate: asking price and selling price by district",
      "E-commerce: lowest and highest price of each product",
      "Healthcare: blood pressure before and after treatment, by patient group",
      "Meteorology: daily minimum and maximum temperature by city",
    ],
  },
  "variable-width-column": {
    description:
      "A variable-width column chart represents two measures with each column, one by the height and one by the width. The area of a column is therefore the product of both measures.\n\nThis example compares five oceans by average depth and share of the ocean surface, so the area of a column represents the volume of water. The Pacific holds about half of the water. The Arctic Ocean covers 4.3% of the surface but holds only 1.4% of the water.\n\nReaders rarely expect the width to carry a value, so a note should explain it. Two separate column charts are a better choice when the area has no meaning.",
    components: [
      "Column height: the average depth of each ocean",
      "Column width: the share of the ocean surface",
      "Column area: the volume of water, as the product of height and width",
      "Data labels: the depth, printed on the wider columns",
      "Category axis: the names of the oceans, with a title that explains the width",
      "Value axis: the depth scale in meters",
    ],
    bestFor: [
      "Economics: income per person by country, with population as the width",
      "Energy: cost per unit by power plant, with output as the width",
      "Retail: profit margin by category, with share of revenue as the width",
      "Human resources: average pay by department, with headcount as the width",
      "Digital marketing: conversion rate by channel, with visitors as the width",
    ],
  },
};
