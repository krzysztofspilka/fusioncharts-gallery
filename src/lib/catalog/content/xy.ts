import type { ChartContent } from "@/lib/catalog/types";

export const xyContent: Record<string, ChartContent> = {
  "scatter-plot": {
    description:
      "A scatter plot maps two measures to the x and y axes. It reveals correlation and outliers that aggregates hide. It's the first chart to reach for when you're asking whether two variables move together — and where the exceptions are.",
    bestFor: {
      intro: "Best for testing whether two measures move together and for spotting clusters and outliers across many observations.",
      points: [
        "Data: many observations, each with two numeric measures",
        "Marketing: ad spend against leads generated",
        "Sales: deal size against sales cycle length",
        "HR: tenure against salary",
        "Product: session length against purchases",
      ],
    },
  },
  "bubble-chart": {
    description:
      "A bubble chart extends the scatter plot with a third measure encoded as marker size, so each point carries a position and a magnitude at once. Perfect for weighing two measures against a volume, such as lakes placed by area and depth and sized by the water they hold.",
    bestFor: {
      intro: "Best for comparing items on two measures while a third, such as size or volume, shows how much each one matters.",
      points: [
        "Data: items with two numeric axis values and one size value",
        "Finance: risk against return, sized by position",
        "Marketing: spend against ROI, sized by reach",
        "Sales: deal count against win rate, sized by revenue",
        "Public sector: income against life expectancy, sized by population",
      ],
    },
  },
  "zoom-scatter": {
    description:
      "Zoom Scatter plots two measures as x/y points across several colour-coded series and lets you drag-select any region to zoom in, then reset — built for dense point clouds that a static scatter would smear into an unreadable blob. Each series renders as a separate cluster (here, asteroids grouped by the kind of orbit they follow), so you can spot correlation and outliers while still drilling into a crowded corner of the plot.",
    bestFor: {
      intro: "Best for dense point clouds with several groups, where users need to zoom into a crowded area to see individual points.",
      points: [
        "Data: hundreds or thousands of x/y points across several series",
        "Marketing: spend against conversion by customer segment",
        "Science: measurement readings from several experiments",
        "IoT: sensor readings from several device types",
        "Finance: price against volume across many instruments",
      ],
    },
  },
  "box-plot": {
    description:
      "A box-and-whisker plot summarises a distribution through its median and quartiles, so you can compare spread and skew across groups, not just averages. Essential for understanding variability, and a better choice than a column chart of averages when outliers matter.",
    bestFor: {
      intro: "Best for comparing how values are spread across groups, including the median and outliers.",
      points: [
        "Data: many raw values per group, summarised as quartiles and range",
        "Operations: delivery times by carrier",
        "HR: salary spread by job level",
        "Quality: part measurements by production line",
        "Education: exam scores by class",
      ],
    },
  },
  "error-bar": {
    description:
      "An error-bar chart plots a point estimate for each category and draws a whisker showing its uncertainty, such as a confidence interval, so you can see not just which value is highest but whether the difference is statistically meaningful. Each point carries its own error magnitude, making it the standard view for measurements reported with a margin of error, from lab results to A/B tests. Overlapping whiskers immediately flag when two variants are not reliably different.",
    bestFor: {
      intro: "Best for presenting estimates together with their uncertainty, so readers can judge whether differences are meaningful.",
      points: [
        "Data: one estimate per category with a margin of error",
        "Product: A/B test conversion rate by variant",
        "Science: lab measurements with tolerance",
        "Research: survey results with margin of error",
        "Engineering: benchmark timings with run-to-run variation",
      ],
    },
  },
  "error-line": {
    description:
      "An error line chart plots a line over time or categories and adds an error band or whisker at each point to show uncertainty. You read the line for the trend and the whiskers for how reliable each value is. Use it instead of a plain line when each point is an estimate, such as a forecast with a margin.",
    bestFor: {
      intro: "Best for showing a trend where every point carries a margin of error, so readers can judge how firm the trend is.",
      points: [
        "Data: a series over time or categories, each point with an upper and lower error value",
        "Science: repeated measurements over time with standard deviation",
        "Finance: forecast with confidence range by month",
        "Research: survey tracking results with margin of error",
        "Quality: process mean with variation by batch",
      ],
    },
  },
  "error-scatter": {
    description:
      "An error scatter chart plots points on x and y axes and draws error bars in both directions, showing the uncertainty in each measure. Use it when both coordinates are estimates, so you can see whether apparent clusters or correlations hold up once the margins are considered. It is a standard view for experimental data.",
    bestFor: {
      intro: "Best for comparing two uncertain measures at once, where the margin in both x and y affects the conclusion.",
      points: [
        "Data: x/y points, each with an error value for both axes",
        "Science: paired lab measurements with tolerance on each",
        "Engineering: calibration readings against reference values",
        "Research: group means on two outcomes with intervals",
        "Quality: measured against specified dimensions with tolerance",
      ],
    },
  },
  "scatter-with-regression-line": {
    description:
      "This scatter plot adds a straight line fitted through the points. The line is calculated by the chart, so there is no trend data to prepare. Its slope shows the direction of the relationship, and the distance of points from it shows how loose that relationship is.",
    bestFor: {
      intro: "Use it to check whether two measures rise or fall together, and to spot points that break the pattern.",
      points: [
        "Data: pairs of numeric values, ideally 20 or more",
        "Marketing: ad spend against revenue",
        "Real estate: floor area against price",
        "HR: years of experience against salary",
        "Energy: temperature against consumption",
      ],
    },
  },
  "histogram": {
    description:
      "A histogram groups values into equal ranges and shows how many fall into each one. The bars touch because the ranges follow on from each other. The shape shows where values cluster, how far they spread and whether one side has a longer tail.",
    bestFor: {
      intro: "Use it to see the shape of a single measure before relying on its average.",
      points: [
        "Data: one numeric measure grouped into equal ranges",
        "IT: response times by 50 ms range",
        "Education: exam scores by band",
        "Manufacturing: part sizes against tolerance",
        "HR: employees by age range",
      ],
    },
  },
  "scatter-with-polynomial-trend": {
    description:
      "This scatter plot fits a curve through the points instead of a straight line. It suits relationships that rise and then fall, or fall and then rise, where a straight trend would hide the turning point.",
    bestFor: {
      intro: "Use it when the best value sits somewhere in the middle of the range.",
      points: [
        "Data: pairs of numeric values that follow a bend",
        "Pricing: price against profit",
        "Agriculture: fertilizer against yield",
        "Engineering: speed against fuel efficiency",
        "Sport: training load against performance",
      ],
    },
  },
  "histogram-with-normal-curve": {
    description:
      "This chart lays a normal curve over a histogram. Where bars and curve agree, the data behaves like a normal distribution. Where they part, the chart shows skew, extra peaks or long tails that an average would hide.",
    bestFor: {
      intro: "Use it to check whether a measure is close enough to normal for the method you plan to use.",
      points: [
        "Data: grouped counts plus a calculated curve value for each range",
        "Quality: process measurements against the expected spread",
        "Education: test scores against a normal distribution",
        "Finance: daily returns and their tails",
        "Research: checking assumptions before a test",
      ],
    },
  },
  "box-plot-with-mean-and-outliers": {
    description:
      "This box plot adds a marker for the mean and separate points for outliers. Comparing the mean with the median shows whether the data leans to one side, and the outliers show values that an average would hide.",
    bestFor: {
      intro: "Use it when unusual values matter as much as the typical range.",
      points: [
        "Data: a set of raw values for each group",
        "IT: response times by day",
        "Healthcare: length of stay by ward",
        "Education: test scores by class",
        "Manufacturing: measurements by machine",
      ],
    },
  },
  "ridgeline-chart": {
    description:
      "A ridgeline chart stacks smooth curves one behind another, each on its own baseline. The overlap saves space and turns many distributions into one picture, where a peak that moves from group to group is easy to follow.",
    bestFor: {
      intro: "Use it to compare the shape of many groups when exact values matter less.",
      points: [
        "Data: a calculated curve for each group",
        "Weather: temperature by month",
        "Web: visit times by weekday",
        "Research: answers by age group",
        "Transport: journey times by hour of departure",
      ],
    },
  },
  "parliament-chart": {
    description:
      "A parliament chart draws one dot for every seat and arranges them in rows, like a chamber. Each color is a party or group. Readers can see who holds a majority and count the seats, which a pie chart cannot offer.",
    bestFor: {
      intro: "Use it when each unit counts and the balance between groups is the point.",
      points: [
        "Data: a whole number of seats for each group",
        "Politics: seats by party",
        "Company: board members by background",
        "Events: places by ticket type",
        "Unions: delegates by region",
      ],
    },
  },
  "beeswarm-plot": {
    description:
      "A beeswarm plot shows each value as its own dot and moves dots sideways where they would overlap. The width of the swarm shows where values are common, and single dots at the edges show the exceptions.",
    bestFor: {
      intro: "Use it for up to a few hundred values per group when individuals matter.",
      points: [
        "Data: raw values for two or more groups",
        "HR: salaries by department",
        "Education: marks by class",
        "Science: measurements by treatment",
        "Sport: times by age group",
      ],
    },
  },
  "polar-scatter": {
    description:
      "A polar scatter places each point by its angle and its distance from the center. Direction becomes part of the picture, so groups that point the same way stand out in a way that ordinary axes would hide.",
    bestFor: {
      intro: "Use it when one of the two measures is a direction or a time on a cycle.",
      points: [
        "Data: an angle and a distance for each point",
        "Weather: wind direction and speed",
        "Sport: shots by angle and distance",
        "Astronomy: objects by bearing and distance",
        "Operations: events by time of day and length",
      ],
    },
  },
  "spiral-plot": {
    description:
      "A spiral plot winds time around a center, one turn for each cycle. Points at the same angle belong to the same time of year, so a seasonal pattern shows up as a cluster on one side that repeats on every turn.",
    bestFor: {
      intro: "Use it to reveal a repeating pattern across several years.",
      points: [
        "Data: one value for each step over several cycles",
        "Climate: weekly temperature over five years",
        "Health: seasonal illness by week",
        "Retail: demand by week over several years",
        "Energy: consumption by day and hour",
      ],
    },
  },
  "strip-plot": {
    description:
      "A strip plot shows each value as a dot in its group's row. Dots are nudged up or down a little so they do not hide each other. Dense areas and outliers are visible right away.",
    bestFor: {
      intro: "Use it when the individual values matter as much as the average.",
      points: [
        "Data: one value and one group per dot",
        "Logistics: delivery times by weekday",
        "Medicine: patient results",
        "Sports: race times",
        "Quality: measurements by machine",
      ],
    },
  },
  "forest-plot": {
    description:
      "Each row is one study. The marker shows its result and the line shows how certain it is. Where a line crosses the dashed reference, the study agrees with it. The last row combines them all.",
    bestFor: {
      intro: "Use it to compare estimates with their uncertainty.",
      points: [
        "Data: an estimate and its interval",
        "Medicine: results across trials",
        "Social science: survey effects",
        "Product: A/B tests side by side",
        "Economics: model estimates",
      ],
    },
  },
  "connected-scatter": {
    description:
      "A connected scatter plots two measures against each other and joins the points in time order. The path shows where the two moved fast together and where they turned. A label on every tenth point keeps the years easy to follow.",
    bestFor: {
      intro: "Use it to show how two measures changed together over time.",
      points: [
        "Data: two values for each period, in order",
        "Economics: unemployment against inflation by year",
        "Health: life expectancy against spending",
        "Climate: emissions against economic growth",
        "Sport: a team's goals for and against by season",
      ],
    },
  },
  "quadrant-chart": {
    description:
      "A quadrant chart splits a scatter plot into four with one line across and one line down. Each quarter is a group with its own meaning, such as high on both measures or low on both. Splitting at the medians puts about half the items on each side of each line.",
    bestFor: {
      intro: "Use it to sort items into four groups by two measures.",
      points: [
        "Data: two values for each item, and a split for each",
        "Product: features by effort and value",
        "Marketing: channels by reach and cost",
        "Strategy: projects by risk and return",
        "Nutrition: foods by two nutrients",
      ],
    },
  },
  "scatter-with-labels": {
    description:
      "A scatter with labels names every point beside its marker, so readers find one item without hovering. It works best with a few dozen points or fewer, where the names have room. A color for each kind of item shows the groups, and a dashed line gives a value to compare with.",
    bestFor: {
      intro: "Use it when readers look for each point by name.",
      points: [
        "Data: two values and a name for each item",
        "Science: planets on two properties",
        "Economics: countries by income and growth",
        "Sport: players by two statistics",
        "Retail: stores by size and sales",
      ],
    },
  },
};
