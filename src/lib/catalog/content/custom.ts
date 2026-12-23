import type { ChartContent } from "@/lib/catalog/types";

export const customContent: Record<string, ChartContent> = {
  "choropleth-globe": {
    description:
      "A choropleth globe colors each country by its value, in steps from low to high. Here it shows how much of each country's electricity came from renewables in 2024. It shows one side of the world at a time, so it works best with a clear region in focus. Rotate it to compare another part of the world.",
    bestFor: {
      intro: "Use it when the story centers on one region in its global setting.",
      points: [
        "Data: country name and one value",
        "Economics: growth by country",
        "Health: vaccination rates",
        "Climate: emissions per person",
        "Business: sales by market",
      ],
    },
  },
  "violin-plot": {
    description:
      "A violin is wide where values are common and narrow where they are rare. The bar inside marks the middle half of the data, and the dot marks the median. Two bulges mean two typical values, which a box plot would hide. Here the Gentoo violin has two, because females and males differ in size.",
    bestFor: {
      intro: "Use it to compare groups that may have more than one peak.",
      points: [
        "Data: many raw values per group",
        "Performance: response times by page",
        "Science: results by treatment",
        "Human Resources: salaries by role",
        "Education: scores by class",
      ],
    },
  },
  "candlevolume": {
    description:
      "CandleVolume makes each candle as wide as a second measure for that day. On a price chart that measure is trading volume. Here it is rainfall, so wet days take up more room and dry days stay narrow. The date axis is uneven because time gives way to width.",
    bestFor: {
      intro: "Use it to read a daily range and a second measure in one look.",
      points: [
        "Data: four values per day and a measure for the width",
        "Weather: daily temperatures and rainfall",
        "Trading: price moves and their volume",
        "Crypto: busy and quiet sessions",
        "Energy: daily price ranges and demand",
      ],
    },
  },
  "flame-chart": {
    description:
      "Each block is one part of a whole, and its width shows how long it took. Blocks sit on top of the part they belong to. Here Apollo 11's long coasts to the Moon and back dwarf the moonwalk, a thin sliver in the middle.",
    bestFor: {
      intro: "Use it to find slow code or any nested use of time.",
      points: [
        "Data: nested names with a duration",
        "Software: CPU profiling",
        "Web: rendering cost",
        "Databases: time inside a query",
        "Cloud: cost by service and task",
      ],
    },
  },
  "partition-chart": {
    description:
      "A partition chart reads from left to right, from the whole to its smallest parts. Block height shows the value at every level. Here Earth's history splits into four eons, and three of them split again into eras. The eon of visible life is only the last thin block. It shows the same data as a sunburst, with labels that are easier to read.",
    bestFor: {
      intro: "Use it when a sunburst has too many labels to fit.",
      points: [
        "Data: nested categories with values",
        "Sales: product families and models",
        "Finance: budget by department",
        "Storage: folders and files",
        "Education: courses and topics",
      ],
    },
  },
  "wind-rose": {
    description:
      "Each petal points to a direction. Its length shows how often the wind comes from there, and its colors show the speed. One glance tells you the main direction and where strong winds start. At Gibraltar the strait funnels the wind, so the petals point east and west.",
    bestFor: {
      intro: "Use it for any measure that depends on direction.",
      points: [
        "Data: a direction, a speed range and a share",
        "Weather: wind at a station",
        "Aviation: runway planning",
        "Energy: wind farm siting",
        "Construction: building and crane safety",
      ],
    },
  },
  "dotted-globe": {
    description:
      "A dotted globe draws land as evenly spaced dots on a dark ball. Dots near the edge get smaller, which gives a sense of depth. Each dot stands for the same area, so the share of dots on land matches land's share of Earth, about 29%. It works well behind headline numbers. Drag the globe to turn it.",
    bestFor: {
      intro: "Use it as a striking background for global figures.",
      points: [
        "Data: a list of land points",
        "Marketing: a hero image for a global product",
        "Telecom: network coverage",
        "Finance: worldwide payments",
        "Events: a stage or lobby screen",
      ],
    },
  },
  "globe-with-flight-arcs": {
    description:
      "Arcs lift off the surface and land at their destination, so long routes stand out from short ones. The path follows the shortest line between two cities. Dots mark each stop. Here the arcs trace the first flight around the world on solar power alone, leg by leg. Drag the globe to turn it.",
    bestFor: {
      intro: "Use it for connections across long distances.",
      points: [
        "Data: start and end coordinates",
        "Aviation: an airline route network",
        "Logistics: shipping lanes",
        "Telecom: data cable traffic",
        "Finance: money transfers between countries",
      ],
    },
  },
  "globe-with-bubbles": {
    description:
      "Each circle marks a place, and its size shows the value. Here each circle is one of the world's most-visited art museums. Circles keep small places visible, while a colored map would hide them. Hover over a circle for the exact number. Drag the globe to turn it.",
    bestFor: {
      intro: "Use it for values tied to cities or sites, not whole countries.",
      points: [
        "Data: coordinates and one value",
        "Population: largest cities",
        "Retail: store revenue",
        "Science: earthquake strength",
        "Technology: users by data center",
      ],
    },
  },
  "globe-with-3d-columns": {
    description:
      "Columns rise from the globe, and their length shows the value. Here each column is the tallest building in its city. Columns near the edge look long and those facing you look short, so compare them with care. Color or hover text helps with exact values. Drag the globe to turn it.",
    bestFor: {
      intro: "Use it for impact, when rough size is enough.",
      points: [
        "Data: coordinates and one value",
        "Population: people per city",
        "Energy: power output by plant",
        "Retail: orders by city",
        "Media: audience by country",
      ],
    },
  },
  "day-and-night-globe": {
    description:
      "A dark shape covers the half of the world where it is night. The edge between light and dark moves through the day and tilts with the seasons. Read it to see which countries are awake. This one shows the December solstice of 2026, when the Arctic stays dark all day. Drag the globe to turn it.",
    bestFor: {
      intro: "Use it next to world clocks or live global activity.",
      points: [
        "Data: a date and time",
        "Support: which teams are working",
        "Aviation: night flights",
        "Energy: solar output",
        "Education: why seasons happen",
      ],
    },
  },
  "day-and-night-map": {
    description:
      "The whole world is visible at once, with a curved shadow over the places where it is night. This one shows the June solstice of 2026, when the shadow stops short of the Arctic and the sun does not set there. Redraw it every minute for a live view.",
    bestFor: {
      intro: "Use it to plan calls, launches or support hours across time zones.",
      points: [
        "Data: a date and time",
        "Support: follow-the-sun shifts",
        "Meetings: hours that suit two regions",
        "Aviation: day and night operations",
        "Gaming: when players are online",
      ],
    },
  },
  "pixel-map": {
    description:
      "A pixel map replaces coastlines with a simple grid of squares. Small details disappear and the pattern becomes the focus. Color the squares to show regions or intensity. Here they show hours of daylight on the June solstice, which depend only on latitude.",
    bestFor: {
      intro: "Use it as a clean, lightweight look for global data.",
      points: [
        "Data: a grid of land cells",
        "Marketing: a background for global numbers",
        "Climate: average temperature by cell",
        "Telecom: signal coverage",
        "Reporting: a simple world illustration",
      ],
    },
  },
  "world-map-projections": {
    description:
      "Every flat map stretches something. This demo redraws the same countries in another projection, so visitors can see how size and shape change. Greenland is a good one to watch: Africa is 14 times its size, yet Mercator draws them almost alike.",
    bestFor: {
      intro: "Use it to explain map choices, or to pick a fairer projection for your data.",
      points: [
        "Data: country shapes",
        "Education: how projections distort size",
        "Journalism: choosing a fair world map",
        "Science: equal-area maps for density",
        "Design: comparing map styles",
      ],
    },
  },
  "word-cloud": {
    description:
      "Bigger words appear more often. The cloud gives a quick feel for a text, here the Universal Declaration of Human Rights, where right and everyone lead. For exact comparison, use a bar chart instead.",
    bestFor: {
      intro: "Use it for a first impression of a large amount of text.",
      points: [
        "Data: words and how often they appear",
        "Marketing: customer reviews",
        "Research: open survey answers",
        "Support: common ticket topics",
        "Education: key terms in a chapter",
      ],
    },
  },
  "radar-heat-map": {
    description:
      "The circle works like a 24-hour clock, and each ring is one month. Strong colors mark the busiest hours. Here thunder over Singapore gathers in the afternoon all year, and most of all in April and November. Midnight joins up with the next evening, so patterns that cross midnight stay in one piece.",
    bestFor: {
      intro: "Use it for activity that repeats every day or week.",
      points: [
        "Data: day, hour and one value",
        "Web: visits by hour",
        "Transport: rush hour traffic",
        "Support: call volume",
        "Health: sleep and activity",
      ],
    },
  },
  "voronoi-treemap": {
    description:
      "Cells of different shapes fill the whole area, and each cell's size shows its value. Colors group related cells, here the coffee-growing countries of each region. It looks livelier than a standard treemap, but sizes are harder to compare.",
    bestFor: {
      intro: "Use it when attention matters more than exact comparison.",
      points: [
        "Data: groups, items and values",
        "Finance: company spending",
        "Economy: price index parts",
        "Technology: cloud costs",
        "Food: a flavor or ingredient map",
      ],
    },
  },
  "curved-columns": {
    description:
      "Each column swells at the base and narrows to a point, so the highest peak on each continent looks like a mountain. The height still shows the value, and the overlaps add color. The shape is decorative, so labels carry the exact numbers.",
    bestFor: {
      intro: "Use it for a softer look with a handful of values.",
      points: [
        "Data: a category and one value",
        "Marketing: campaign highlights",
        "Infographics: one simple comparison",
        "Events: visitors by month",
        "Music: plays by track",
      ],
    },
  },
  "pictorial-stacked": {
    description:
      "A pictorial stacked chart fills a shape with bands, one for each part of a whole. Here two human figures split the body into its elements, first by weight and then by number of atoms. Band heights follow the shares, and the labels give the exact numbers.",
    bestFor: {
      intro: "Use it when the shape itself tells the reader what the whole is.",
      points: [
        "Data: a few parts that add up to 100%",
        "Health: body composition",
        "Energy: the mix inside a fuel tank",
        "Food: what a meal is made of",
        "Infographics: one striking comparison",
      ],
    },
  },
  "isotype-chart": {
    description:
      "An isotype chart, or pictograph, shows a share as a row of small figures. Each row has ten people, and the filled ones show the value, such as 7 in 10. A part figure shows the rest, so 74% reads as seven and a bit.",
    bestFor: {
      intro: "Use it to make a share feel human for a general audience.",
      points: [
        "Data: a share out of 100 for each group",
        "Surveys: how many people do something",
        "Health: how many are vaccinated",
        "Education: how many finish a course",
        "Public reports: facts for a wide audience",
      ],
    },
  },
  "pictorial-bar": {
    description:
      "A pictorial bar chart draws each bar as an object that holds the value. Here each country is a battery, filled to the share of its new cars that were battery-electric in 2025. The level reads like a bar, and the shape says what is measured without a legend.",
    bestFor: {
      intro: "Use it for a few values with an obvious physical meaning.",
      points: [
        "Data: a category and one value out of a full amount",
        "Devices: battery left by device",
        "Storage: how full each tank or disk is",
        "Fundraising: progress toward each goal",
        "Infographics: levels people grasp at a glance",
      ],
    },
  },
  "honeycomb-tile-map": {
    description:
      "A honeycomb tile map gives every region the same hexagon, placed roughly where it lies on the map. Small regions are as easy to see as large ones, so color can be compared without size getting in the way. Here Malta's tile is as big as France's, colored by when each country joined the European Union. Built from: Drag Node.",
    bestFor: {
      intro: "Use it when every region counts equally, whatever its real area.",
      points: [
        "Data: One value for each region and a position in the grid",
        "Politics: Results by district",
        "Health: Rates by region",
        "Education: Scores by state",
        "Retail: Performance by sales area",
      ],
    },
  },
};
