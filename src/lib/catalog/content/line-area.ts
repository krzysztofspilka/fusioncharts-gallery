import type { ChartContent } from "@/lib/catalog/types";

export const lineAreaContent: Record<string, ChartContent> = {
  "line-chart": {
    description:
      "A line chart connects data points in order with a single line, so you read direction and turning points at a glance. It is the default choice for one measure over a continuous sequence such as days or months. When you need to compare several measures, move to a multi-series line; when volume matters more than shape, use an area chart.",
    bestFor: {
      intro: "Best for showing how one measure moves across an ordered sequence, usually time, where the shape of the movement matters more than exact values.",
      points: [
        "Data: one measure recorded at regular intervals along a time or ordered axis",
        "Finance: daily closing price or month-end account balance",
        "Operations: server response time or daily order volume",
        "Marketing: weekly website visits or newsletter sign-ups",
        "Sales: monthly revenue trend against the previous year",
      ],
    },
  },
  "multi-series-line": {
    description:
      "Multi-series lines overlay several trends on one shared scale, making it easy to compare their shape and crossover points over time. The go-to chart for comparing cohorts or regions as they evolve.",
    bestFor: {
      intro: "Best for comparing how several measures or groups change over the same period, and spotting where they cross or diverge.",
      points: [
        "Data: two to six measures sharing one time axis and one unit",
        "Sales: monthly revenue by region",
        "Product: weekly active users by plan tier",
        "Finance: interest rates across several currencies",
        "Operations: delivery times by warehouse over the year",
      ],
    },
  },
  "area-chart": {
    description:
      "An area chart is a line chart with the space beneath the line filled, which gives the measure a sense of volume or accumulation. Read it like a line for direction and turning points, and use the filled area to judge magnitude. Choose it over a plain line when the size of the total matters, and over columns when the data is continuous rather than discrete periods.",
    bestFor: {
      intro: "Best for one measure where the amount, not just the direction, is the story, such as cumulative totals or a running volume.",
      points: [
        "Data: one non-negative measure recorded across a continuous time axis",
        "Sales: cumulative revenue through the quarter",
        "Operations: daily website traffic volume",
        "Energy: electricity demand across a day",
        "Finance: assets under management by month",
      ],
    },
  },
  "multi-series-area": {
    description:
      "A multi-series area chart draws several filled areas on a common scale, with each series starting from the same baseline. It shows how the groups compare in size and how their totals change over time. Because areas overlap, it works best with a small number of series or semi-transparent fills; for a combined total, use a stacked area instead.",
    bestFor: {
      intro: "Best for comparing the size of a few groups over time when you want the volume of each to stay visible.",
      points: [
        "Data: two to four non-negative series on a shared time axis and unit",
        "Marketing: traffic from organic search versus paid campaigns",
        "Operations: orders received versus orders shipped each week",
        "Finance: revenue versus cost over several years",
        "Support: tickets opened versus tickets closed per month",
      ],
    },
  },
  "stacked-area": {
    description:
      "A stacked area chart sums its series into a single filled band, so you read the total and each layer's contribution as they evolve. Best when the cumulative total matters as much as the mix.",
    bestFor: {
      intro: "Best for showing how a total is built from parts and how each part's share and the overall total change over time.",
      points: [
        "Data: several additive series that sum to a meaningful total over time",
        "Finance: revenue split by product line",
        "Energy: electricity generation by source",
        "Marketing: sessions by traffic channel",
        "Support: ticket volume by category",
      ],
    },
  },
  "spline": {
    description:
      "A spline chart plots a single series and joins the points with a smooth curve instead of straight segments. The curve makes gradual trends easier on the eye and suits measures that change continuously. The curve is an interpolation, so it can suggest values between points that were not measured; use a line chart when strict accuracy between points matters.",
    bestFor: {
      intro: "Best for one measure with a gradual, continuous change, where a smooth curve communicates the overall pattern better than angular segments.",
      points: [
        "Data: one continuous measure sampled at regular intervals",
        "Environment: temperature or humidity through the day",
        "Health: patient heart rate or glucose readings over time",
        "Sales: seasonal demand curve across the year",
        "Engineering: sensor output or load over a test run",
      ],
    },
  },
  "multi-series-spline": {
    description:
      "A multi-series spline chart draws several series as smooth curves over a common scale, so you can compare their overall shape and timing. It reads like a multi-series line with softer corners, which suits gradual, continuous measures. As with any curved line, the shape between data points is interpolated, so switch to a straight line when exact in-between values matter.",
    bestFor: {
      intro: "Best for comparing the overall pattern of several continuous measures, where smooth curves make the trends easier to follow.",
      points: [
        "Data: two to six continuous series over one time axis and unit",
        "Environment: temperature by city across the year",
        "Sales: seasonal demand for several product lines",
        "Health: vital signs for several patients over a day",
        "Energy: consumption profiles for several sites",
      ],
    },
  },
  "spline-area": {
    description:
      "A spline area chart joins a single series with a smooth curve and fills the space beneath it. The fill conveys volume, and the curve softens the shape for measures that change gradually. It suits continuous quantities such as load or demand. Use a regular area chart when you want straight segments that match the recorded points exactly.",
    bestFor: {
      intro: "Best for one continuous measure where both the smooth shape and the volume under the curve carry meaning.",
      points: [
        "Data: one non-negative continuous measure over a time axis",
        "Energy: power demand across a day",
        "Operations: concurrent users or request load by hour",
        "Environment: rainfall or river flow through the season",
        "Sales: footfall through opening hours",
      ],
    },
  },
  "multi-series-spline-area": {
    description:
      "A multi-series spline area chart fills the space under several smooth curves that share one scale. It shows both the shape and the relative size of each series over time. Fills overlap, so it works best with two to four series and some transparency. For a combined total, use a stacked area; for exact in-between values, use straight segments.",
    bestFor: {
      intro: "Best for comparing the volume and smooth trend of a few continuous series at once.",
      points: [
        "Data: two to four non-negative continuous series on a shared axis",
        "Energy: demand versus supply across a day",
        "Operations: requests handled by several servers over time",
        "Environment: rainfall at several stations through the year",
        "Marketing: traffic from two or three channels by week",
      ],
    },
  },
  "stepped-line": {
    description:
      "A stepped line holds each value until the next change, drawing right-angled steps rather than slopes. Ideal for quantities that stay constant between discrete events, such as pricing tiers or rates.",
    bestFor: {
      intro: "Best for quantities that stay fixed between events and then change in a single move, where a sloped line would mislead.",
      points: [
        "Data: values that hold between discrete change events on a time axis",
        "Finance: interest rates or fee schedules over time",
        "Retail: product price changes",
        "Operations: inventory or stock levels between deliveries",
        "Utilities: tariff tiers or service plan levels",
      ],
    },
  },
  "log-axis-line": {
    description:
      "A logarithmic-axis line chart compresses a Y scale spanning several orders of magnitude so series that differ by 100x or 1000x stay readable on one plot. Each decade occupies equal vertical space, so proportional change reads by slope rather than absolute height. Here the record digits of π and of the largest known prime span thirteen orders of magnitude. On a linear axis everything before 2000 would sit flat on the baseline.",
    bestFor: {
      intro: "Best for series that differ by orders of magnitude, or where proportional change matters more than absolute change.",
      points: [
        "Data: several series spanning two or more orders of magnitude",
        "Engineering: request volume across cache and database tiers",
        "Finance: compound growth of investments or prices",
        "Science: population growth or decay over time",
        "Product: user growth from launch through scale",
      ],
    },
  },
  "inverse-line": {
    description:
      "An inverse Y-axis line chart reverses the vertical scale so that the smallest values sit at the top and the largest at the bottom. This matches measures where a lower number is better, so improvement reads as a rise. It is common for rankings and response times. Label the axis clearly, because the reversed direction is unusual.",
    bestFor: {
      intro: "Best for measures where a lower value is better and you want improvement to appear as upward movement.",
      points: [
        "Data: one or more series where a smaller number means a better result",
        "Sports: league position of teams across a season",
        "Operations: latency or page load time by release",
        "Quality: error or defect counts by week",
        "SEO: search ranking of keywords over time",
      ],
    },
  },
  "inverse-area": {
    description:
      "An inverse Y-axis area chart reverses the vertical scale and fills the area, which hangs from the top of the plot rather than rising from the bottom. It suits measures where lower is better, so the shorter the fill the better the result. It is a good fit for latency or rankings when you also want to convey volume.",
    bestFor: {
      intro: "Best for lower-is-better measures where you want improvement to read upward and the filled area to show magnitude.",
      points: [
        "Data: non-negative series where smaller values mean better performance",
        "Operations: response time by hour of day",
        "Quality: defects or incidents per week",
        "Support: ticket resolution time by month",
        "Sports: team ranking across a season",
      ],
    },
  },
  "trend-zones": {
    description:
      "Trend zones shade bands of the value axis behind a line, so the reader sees at once which side of a target each point falls on. Here the zones meet at China's air-quality standard for fine particles: green below it and amber above. Each zone is a translucent region with a start and an end value. A goal becomes visible context without a second axis or a separate legend.",
    bestFor: {
      intro: "Best for judging a metric against target bands or control limits that the reader should see directly behind the data.",
      points: [
        "Data: a measure over time with defined target ranges",
        "Operations: uptime against an SLA target",
        "Manufacturing: process readings against control limits",
        "Finance: spend against budget guardrails",
        "Health: clinical readings against normal ranges",
      ],
    },
  },
  "100-stacked-area": {
    description:
      "A 100% stacked area chart shows how shares shift over time while the total stays fixed at 100%. A band that widens is gaining share, and a band that narrows is losing it, whatever happens to the overall volume.",
    bestFor: {
      intro: "Use it for a gradual change in the mix across many periods.",
      points: [
        "Data: three to six parts over many periods",
        "Technology: browser or device share by month",
        "Energy: generation mix by year",
        "Media: viewing time by platform",
        "Sales: channel mix over several quarters",
      ],
    },
  },
  "control-chart": {
    description:
      "A control chart plots a measure over time with lines for the mean and the upper and lower limits. Points inside the limits are normal variation. A point outside them is highlighted, because it suggests that something changed.",
    bestFor: {
      intro: "Use it to tell normal variation from a problem worth investigating.",
      points: [
        "Data: repeated measurements with a mean and two limits",
        "Manufacturing: part dimensions from each batch",
        "Healthcare: waiting times by week",
        "IT: error rates after each release",
        "Laboratory: instrument checks over time",
      ],
    },
  },
  "line-with-legend-highlight": {
    description:
      "Hovering over a name in the legend fades every other line, so one series can be followed from start to finish. All the data stays on the chart, which keeps the context while making a crowded view readable. The highlight needs a mouse, so it does not work on touch screens.",
    bestFor: {
      intro: "Use it when a line chart has too many series to follow at once.",
      points: [
        "Data: four or more series over the same periods",
        "Sales: revenue by region",
        "Web: traffic by source",
        "Finance: performance of several funds",
        "Product: usage of different features",
      ],
    },
  },
  "line-with-missing-data": {
    description:
      "This line chart breaks where a value doesn't exist, rather than joining the points on either side or dropping to zero. Here each gap is a day with no sunrise at all, in a town north of the Arctic Circle. When a gap only means a missed reading, connectNullData joins the points across it instead.",
    bestFor: {
      intro: "Use it when some readings are missing and readers should know it.",
      points: [
        "Data: one measure over time with some empty values",
        "IT: sensors or servers that went offline",
        "Healthcare: missed measurements",
        "Retail: days when a store was closed",
        "Research: incomplete records",
      ],
    },
  },
  "bump-chart": {
    description:
      "A bump chart shows position, not value. Each line follows one competitor from period to period, and crossings mark the moment one overtakes another. First place sits at the top, so a rising line always means a better rank.",
    bestFor: {
      intro: "Use it when the order matters more than the size of the gap.",
      points: [
        "Data: a rank for each item in each period",
        "Sport: league positions through a season",
        "Sales: best-selling products by quarter",
        "Marketing: brand rankings by year",
        "Music: chart positions by week",
      ],
    },
  },
  "slope-chart": {
    description:
      "A slope chart joins two values for each item with a straight line. The angle shows the direction and size of the change, so gains, losses and crossings are clear without reading the numbers.",
    bestFor: {
      intro: "Use it for a before-and-after comparison of a few items.",
      points: [
        "Data: two values for each item",
        "Finance: spending by department last year and this year",
        "HR: engagement by team before and after a change",
        "Healthcare: results before and after treatment",
        "Marketing: channel share at two dates",
      ],
    },
  },
  "streamgraph": {
    description:
      "A streamgraph stacks its bands around a middle line instead of a flat base. The shape swells and narrows with the total, while each band shows how one part grows and fades. It trades precise reading for a strong sense of movement.",
    bestFor: {
      intro: "Use it to show the rise and fall of several parts over a long period.",
      points: [
        "Data: five or more parts over many periods",
        "Music: listening by genre",
        "News: coverage of topics over a year",
        "Social media: mentions by theme",
        "Retail: demand by product line through the seasons",
      ],
    },
  },
  "vertical-line-chart": {
    description:
      "A vertical line chart puts the measure across and the sequence up the side, so the line climbs the page. It suits anything measured by height or depth, where up on the chart means up in the world. Each point joins the next one in order, not the next one to the right.",
    bestFor: {
      intro: "Use it when the sequence is a height or a depth.",
      points: [
        "Data: one value at each height or depth",
        "Weather: temperature through the air above a place",
        "Oceans: temperature down a column of water",
        "Geology: rock layers down a borehole",
        "Buildings: energy use floor by floor",
      ],
    },
  },
  "positive-negative-area": {
    description:
      "A positive and negative area fills the space between a line and a baseline. Values above it take one color and values below take another, so you see at once when the measure is ahead and when it falls behind. The baseline can be zero or any target, such as 12 hours of daylight.",
    bestFor: {
      intro: "Use it when crossing a baseline matters more than the exact value.",
      points: [
        "Data: one value per period, above or below a baseline",
        "Finance: monthly profit and loss",
        "Climate: temperature against a long-term average",
        "Energy: power sold to the grid and bought from it",
        "Sales: results against target by week",
      ],
    },
  },
};
