import type { ChartContent } from "@/lib/catalog/types";

export const relationshipContent: Record<string, ChartContent> = {
  "heat-map": {
    description:
      "A heat map shows a value as colour across a grid of two categories, so patterns that a table of numbers would bury stand out. This one counts the chemical elements by periodic-table block and by the era they were found. The 1800s found 50 of the 118, more than any other era.",
    bestFor: {
      intro: "Best for dense grids where position gives context and colour reveals patterns and gaps at a glance.",
      points: [
        "Data: a value for every combination of two categories, such as a matrix",
        "Web: traffic by day of week and hour",
        "Product: cohort retention by sign-up month",
        "Operations: incident counts by service and week",
        "Analytics: correlation between metrics",
      ],
    },
  },
  "advanced-heat-map": {
    description:
      "This heat map shows solar power's share of electricity in 25 countries from 2010 to 2024, one row each. Colour follows a log scale, so 0.01% and 10% are both easy to tell apart. Countries are sorted by the year solar first gave them 1% of their power, so the take-off runs down the grid as a diagonal. Two sources agree on every cell. A dashed line marks the Paris Agreement.",
    bestFor: {
      intro: "Best for showing one change spread across many groups over the years.",
      points: [
        "Data: one value for each group and year, with gaps allowed",
        "Energy: the share of a power source by country",
        "Climate: monthly temperature by station over decades",
        "Product: weekly errors by service across releases",
        "Economics: price change by region over many years",
      ],
    },
  },
  "tree-map": {
    description:
      "A tree map nests rectangles sized by value, packing a hierarchy into a fixed space. It trades pinpoint precision for density, so the biggest parts stand out among many small ones. Here each tile is a planet's known moons, grouped by type of planet. Saturn alone has more than all the other planets together.",
    bestFor: {
      intro: "Best for showing how a total divides across many items and nested groups, and where the biggest contributors sit.",
      points: [
        "Data: a hierarchy with a positive size value for each leaf item",
        "Finance: portfolio weighting by sector and holding",
        "Retail: revenue by category and product",
        "IT: disk or storage usage by folder",
        "Marketing: spend by channel and campaign",
      ],
    },
  },
  "sunburst": {
    description:
      "A sunburst chart shows a hierarchy as concentric rings, with the root at the centre and each outer ring a deeper level. The angle of each segment shows its share of its parent, so you can read proportion and structure together. Here the 206 bones of an adult skeleton split into two groups, then into regions of the body. Use it for two to four levels; for exact comparisons, a tree map or bar chart is easier to read.",
    bestFor: {
      intro: "Best for showing how a whole divides across several levels. Structure and proportion appear in a single view.",
      points: [
        "Data: a hierarchy of two to four levels with a value for each leaf",
        "Finance: expenses by department and team",
        "Retail: sales by region and country",
        "IT: storage by drive and folder",
        "Web: site traffic by section and page",
      ],
    },
  },
  "sankey-diagram": {
    description:
      "A Sankey diagram draws flows as links whose width matches their size, so it's easy to see where volume concentrates and where it leaks across a process. This one follows the 28 men of Shackleton's Endurance after their ship sank in the Antarctic ice in 1915. The crew split to fetch help, and the flows meet again because every man came home alive.",
    bestFor: {
      intro: "Best for tracing how a quantity moves between stages, and where it concentrates or drops out.",
      points: [
        "Data: one value for each flow between a source and a target node",
        "Marketing: visitors from channel to conversion",
        "Energy: supply sources to end uses",
        "Finance: income streams to spending categories",
        "HR: hiring pipeline from applicants to hires",
      ],
    },
  },
  "advanced-sankey-diagram": {
    description:
      "This Sankey diagram follows Sweden's energy in 2024, from its sources to its final use. It has four stages, and some links skip a stage: fuel that homes and industry burn goes straight to them. Width always shows terawatt-hours, so the biggest flows stand out. Nuclear plants, for example, lose about two thirds of their energy as heat.",
    bestFor: {
      intro: "Use it when a flow branches, merges and loses volume over several stages.",
      points: [
        "Data: one value for each flow, across four or more stages",
        "Energy: a national energy balance",
        "Finance: where a company's revenue ends up",
        "Supply chain: raw materials to finished goods",
        "Water: from reservoirs to taps, with the leaks",
      ],
    },
  },
  "chord-diagram": {
    description:
      "A chord diagram arranges entities around a circle and joins them with ribbons. Ribbon width shows the volume between two entities in each direction, so you can see how strongly each pair is connected. Here the ribbons carry the electricity the Nordic countries traded in 2025, and Sweden sends far more to each neighbour than it takes back. For one-way flows through stages, a Sankey diagram is usually clearer.",
    bestFor: {
      intro: "Best for showing how strongly a set of entities connect to each other, when flows run in both directions.",
      points: [
        "Data: a matrix of volumes between a handful of entities",
        "Trade: imports and exports between countries or regions",
        "Migration: movement of people between cities",
        "Telecom: call volume between regions",
        "Business: shared customers between product lines",
      ],
    },
  },
  "radar": {
    description:
      "A radar chart, or spider chart, plots several measures on axes that radiate from a centre, so each series forms a shape you can compare at a glance. Here each axis is one decathlon event, and each ring adds 100 points, from 600 at the centre. The two shapes are the last two world records. Each event's name takes the colour of the athlete who scored more there: Eaton won the four races and the long jump, Mayer the three throws and both vertical jumps.",
    bestFor: {
      intro: "Best for comparing the overall profile of items across several attributes that share a scale.",
      points: [
        "Data: several items each scored on five to ten attributes with a common scale",
        "HR: skills assessment of a candidate against a role profile",
        "Product: feature ratings across competing products",
        "Sports: player attributes compared across players",
        "Quality: supplier scorecards across criteria",
      ],
    },
  },
  "marimekko": {
    description:
      "A Marimekko chart shows two dimensions at once: column width shows one share and segment height another. Here each column is one of the four countries with the most World Heritage sites, as wide as its total. Its segments show the share of each type of site, so China's many natural sites stand out. It works best with a small number of columns and segments.",
    bestFor: {
      intro: "Best for showing two levels of share at once, such as segment size and the mix inside each segment.",
      points: [
        "Data: two categorical dimensions with a value for each combination",
        "Strategy: market share by region and competitor",
        "Retail: revenue by store type and product category",
        "Finance: portfolio by asset class and holding",
        "Marketing: customer segments by size and product mix",
      ],
    },
  },
  "calendar-heat-map": {
    description:
      "A calendar heat map gives each day its own cell, with weeks as columns and weekdays as rows. Colour shows the value, so weekly rhythms and unusual days show up at a glance, even across half a year. This one shows US births per day in the second half of 2003. They dip every weekend, and further on holidays such as Christmas Day.",
    bestFor: {
      intro: "Use it for daily data when the day of the week matters as much as the trend.",
      points: [
        "Data: one value a day for a few months to a year",
        "Software: commits or releases by day",
        "Support: tickets opened by day",
        "Fitness: workouts or steps by day",
        "Retail: orders by day, with holidays visible",
      ],
    },
  },
  "correlation-matrix": {
    description:
      "A correlation matrix compares every measure with every other one. Colour runs from one end of the scale at -1, through white at 0, to the other end at +1, so strong links stand out in both directions. Each cell also prints its value. Here the measures are four body measurements of 342 penguins from the Palmer Archipelago in Antarctica.",
    bestFor: {
      intro: "Use it early in an analysis to find the pairs worth a closer look.",
      points: [
        "Data: correlation values from -1 to +1 for a handful of measures",
        "Marketing: spend, visits, leads and sales",
        "Finance: returns of assets in a portfolio",
        "Product: usage of different features",
        "Research: survey answers that move together",
      ],
    },
  },
  "confusion-matrix": {
    description:
      "A confusion matrix compares what was predicted with what happened. Correct calls sit on the diagonal, and every other cell is one kind of mistake, which a single accuracy figure cannot show. Here the forecaster is Punxsutawney Phil, the groundhog, graded by NOAA over ten years. His most common mistake was calling for more winter before an early spring.",
    bestFor: {
      intro: "Use it to review a classifier when some mistakes cost more than others.",
      points: [
        "Data: counts for each pair of actual and predicted class",
        "Machine learning: image or text classification results",
        "Banking: fraud alerts against confirmed fraud",
        "Support: automatic ticket routing against the right team",
        "Quality: inspection results against lab results",
      ],
    },
  },
  "vertical-sankey": {
    description:
      "A vertical Sankey runs from top to bottom, with each band as wide as the amount it carries. It reads like a process going down the page, and it can suit narrow layouts such as phones better than the horizontal version. This one follows the sunlight that reaches Earth. About 30% is reflected back to space, and the rest warms the air and the ground.",
    bestFor: {
      intro: "Use it when a flow has clear stages and there is more height than width.",
      points: [
        "Data: source, target and amount for each flow",
        "Marketing: visits to signups to paid plans",
        "Finance: income to costs to profit",
        "Energy: sources to uses",
        "HR: applicants through hiring stages",
      ],
    },
  },
  "org-chart": {
    description:
      "An org chart shows a hierarchy as boxes joined by lines, each box under the one it belongs to. It is built on the drag node chart, so boxes and lines can be styled, and boxes can hold images as well as text. Here the boxes are families of carnivores, and the tree shows where cats and dogs sit. Hyenas, for one, belong with the cats.",
    bestFor: {
      intro: "Use it for small teams or simple hierarchies where each box needs to be readable.",
      points: [
        "Data: a box for each person and a line for each reporting link",
        "HR: team structure for new starters",
        "Projects: roles and escalation paths",
        "Product: features grouped under areas",
        "IT: services and what they depend on",
      ],
    },
  },
  "risk-matrix": {
    description:
      "A risk matrix places one category on each axis and colours each cell by its level. Each cell belongs to a named category, so the legend reads in words and not in numbers. Here the axes are a space mission's target and its type. Each cell gives the planetary protection category that applies, from no rules to the strictest.",
    bestFor: {
      intro: "Use it to agree which risks need action first.",
      points: [
        "Data: a category for each pair of likelihood and impact",
        "Projects: delivery risks at the start of a phase",
        "IT: security threats by likelihood and damage",
        "Finance: exposure by type of event",
        "Safety: workplace hazards by severity",
      ],
    },
  },
  "packed-bubble": {
    description:
      "A packed bubble chart fits circles together as closely as they will go. Size shows the value, and here each circle wears its team's flag. With no axes to read, attention goes straight to the largest items.",
    bestFor: {
      intro: "Use it for an engaging overview where rough size is enough.",
      points: [
        "Data: a name, a value and a group for each item",
        "Business: companies by market value and sector",
        "Marketing: campaigns by spend and channel",
        "IT: folders by size and owner",
        "Retail: products by sales and category",
      ],
    },
  },
  "network-graph": {
    description:
      "A network graph shows items as circles and their links as lines. Connected items sit close together, so clusters form by themselves and the few items that join them stand out.",
    bestFor: {
      intro: "Use it to explore who or what is connected, and through whom.",
      points: [
        "Data: a list of items and a list of links",
        "Social: people and who they know",
        "IT: servers and services",
        "Finance: accounts and transfers",
        "Research: authors who publish together",
      ],
    },
  },
  "venn-diagram": {
    description:
      "A Venn diagram shows groups as circles that overlap where they share members. It explains the logic of what belongs to one group, to two or to all three, without asking anyone to read an axis.",
    bestFor: {
      intro: "Use it to explain the overlap between two or three groups.",
      points: [
        "Data: two or three groups with something in common",
        "Marketing: customers who use more than one channel",
        "HR: skills shared between teams",
        "Product: features in different plans",
        "Research: findings shared by studies",
      ],
    },
  },
  "arc-diagram": {
    description:
      "An arc diagram puts every item on one line and draws links as arcs above it. Long arcs join distant items and short ones join neighbors, so it is easy to see whether links are local or reach across the whole order.",
    bestFor: {
      intro: "Use it for connections between items that have a natural order.",
      points: [
        "Data: an ordered list of items and the links between them",
        "Books: characters who appear together, by chapter",
        "Transport: trips between stops on one route",
        "Software: modules that depend on each other",
        "Email: messages between teams",
      ],
    },
  },
  "radial-tree": {
    description:
      "A radial tree places the starting point in the middle and each level on a wider ring. It holds more branches than a top-down tree in the same space and shows at once which branches are the fullest.",
    bestFor: {
      intro: "Use it for hierarchies with many end points and few levels.",
      points: [
        "Data: items that each have one parent",
        "IT: folders and files",
        "Biology: species by family",
        "Company: divisions, teams and roles",
        "Content: topics and subtopics",
      ],
    },
  },
};
