import type { ChartContent } from "@/lib/catalog/types";

export const timeFinanceContent: Record<string, ChartContent> = {
  "time-series": {
    description:
      "A time series chart is a line with a real calendar under it. You can feed it thousands of dates and it stays readable, because it groups them and lets you zoom. The small strip at the bottom is the map: pull its handles to choose a period. The example shows daylight in Tromsø, in the north of Norway, through 2026. The line lies at zero in deep winter and at 24 hours in summer. In between it changes by several minutes every day. Hover the line to read any date. For six or twelve points all this is too much, and a normal line chart is enough.",
    bestFor: {
      intro: "It answers how something changed over months or years, down to a single day.",
      points: [
        "IT: response time over a year",
        "Finance: a price since the company started",
        "Energy: use per hour through the seasons",
        "Health: weight or blood pressure over years",
        "Web: visits per day",
      ],
    },
  },
  "zoom-line": {
    description:
      "Drag across a part of this line chart, and that part fills the whole width. It's made for lines with hundreds of points, where the interesting piece is short. The buttons at the top right take you back. The example has 30 years of sunspots, counted by two groups on their own. The Sun gets busy and calm again about every eleven years, and 2014 was a weak peak compared with 2000 and 2024. Zoom into one of them to see how closely the two counts agree. If you want months and years handled for you, take a time series chart.",
    bestFor: {
      intro: "It shows the whole history, and any short piece of it on request.",
      points: [
        "Labs: a long recording from an instrument",
        "Factories: a sensor over a week",
        "Finance: daily rates over many years",
        "Weather: temperature day by day for decades",
        "Web: visits per hour over a month",
      ],
    },
  },
  "zoom-line-dual-axis": {
    description:
      "The zoom line again, now with a second scale on the right. It takes two long series in different units, and you drag to look closer at any stretch. The example sets the euro and the yen against the dollar, month by month since 2004. Take care when reading it. The left axis is dollars for one euro, the right one yen for one dollar. So when the purple line climbs, the yen is losing. It was at its weakest in July 2026. Wherever two scales meet, crossings mean nothing, and only the turns count. If that invites wrong ideas, stack the two lines in separate panels.",
    bestFor: {
      intro: "It answers whether two long series turned at the same time.",
      points: [
        "Finance: a share price and an interest rate",
        "Energy: price and demand by hour",
        "Weather: temperature and rain by day",
        "Factories: speed and heat of a machine",
        "Web: visits and response time",
      ],
    },
  },
  "waterfall": {
    description:
      "A waterfall walks you from one total to another. The first bar is where you started, the last is where you ended, and the floating bars between are the reasons. Red ones take away and green ones add. The example explains what happened to Britain's electricity after coal. Between 2012 and 2025 coal lost 143 TWh. Wind gave back almost half of that, 67 TWh, and everything together still ends 70 lower. Without the steps you would only see that drop. Put the big reasons first and fold the tiny ones into \"other\". If the order means nothing and you only want to rank the changes, use plain bars.",
    bestFor: {
      intro: "It explains how you got from one number to another.",
      points: [
        "Finance: from revenue to profit",
        "HR: from last year's head count to this year's",
        "Sales: from the old forecast to the new one",
        "Projects: from the budget to the final cost",
        "Retail: from opening to closing stock",
      ],
    },
  },
  "area-range": {
    description:
      "This area has two edges that matter. The bottom is the low value, the top is the high one, and the thickness is the distance between them. The example is the Sun over Ushuaia, one of the southernmost towns in the world. The lower edge is sunrise and the upper one sunset. The band is thin in June, when the day lasts 7 hours and 12 minutes. It swells to more than 17 hours in December, since the seasons are turned around down there. The band can't say what is typical, so add a line for the average if you need it.",
    bestFor: {
      intro: "It answers how wide something ranged, and how that changed over time.",
      points: [
        "Weather: lowest and highest temperature of the day",
        "Finance: low and high price of each week",
        "Forecasting: the pessimistic and the optimistic case",
        "Health: the two values of blood pressure",
        "IT: fastest and slowest response",
      ],
    },
  },
  "multi-panel-time-series": {
    description:
      "Several charts above each other share one calendar. Each has its own scale, and a zoom moves them all. Run your eye down one date to compare. The example is the Moon over half a year. The top panel is its distance, the middle one shows how much of it is lit, and the bottom one how far north or south it stands. In October the full Moon fell close to the nearest point, which people call a supermoon. Every panel takes height, so stop at three or four. For two values in the same unit, one panel with two lines is easier.",
    bestFor: {
      intro: "It shows what the other measures did at the moment one of them changed.",
      points: [
        "Finance: price above and volume below",
        "IT: load and memory of a server",
        "Weather: rain below, temperature above",
        "Medicine: pulse and oxygen during a night",
        "Factories: the sensors of one machine",
      ],
    },
  },
  "time-series-with-events": {
    description:
      "A line tells you that something changed, and the marks on this one tell you why. Pins are single events, the gray area is a period, and the horizontal line is a level worth knowing. The example follows Voyager 1 since 1977. The first pins are its visits to Jupiter and Saturn. After that the line is almost straight. Every year adds about 3.6 times the distance between the Earth and the Sun. In November 2026 it crosses the level where light from Earth needs a whole day to arrive. Mark five or six events, not thirty. If the values hardly matter, a timeline is a better choice.",
    bestFor: {
      intro: "It connects a change in the numbers with what was going on.",
      points: [
        "Web: releases on the chart of visits",
        "Marketing: campaigns on the chart of sales",
        "IT: outages on the chart of response time",
        "Finance: earnings days on a share price",
        "Public health: new rules on the chart of cases",
      ],
    },
  },
  "column-range": {
    description:
      "Each column here floats. Its foot is the lowest value of the period and its head the highest, so you see where it started, where it stopped and how long it is. In the example each column is one trip of the Moon, from its nearest point to its farthest. The tops are almost level, a little above 404,000 km each time. The feet move a lot more, between about 357,000 and 370,000. The far point is steady and the near one isn't. The columns say nothing about what happened inside them. If it matters where the values gathered, use a box plot.",
    bestFor: {
      intro: "It compares the span from low to high in one period with the next.",
      points: [
        "Weather: coldest and warmest hour of each day",
        "HR: lowest and highest salary per grade",
        "Finance: low and high of each month",
        "Energy: smallest and largest load of the day",
        "Real estate: price range of homes by district",
      ],
    },
  },
  "half-a-million-points": {
    description:
      "Here you have one value for every minute of a year, 527,040 of them, on a chart that still reacts at once. Nobody has that many pixels. So the chart groups the minutes and shades everything between their lowest and highest value, and short spikes stay visible. The line is the average. The example shows X-rays from the Sun in 2024. The spikes are flares, and the largest came on 3 October. In the average you would hardly notice it. Zoom in, and the band falls apart into single minutes. For a monthly report, summarize the data first and send a small file.",
    bestFor: {
      intro: "It finds the short, sharp thing that happened somewhere in a huge record.",
      points: [
        "IT: a metric sampled every few seconds",
        "Factories: vibration measured many times a second",
        "Energy: readings from a smart meter",
        "Science: a detector running day and night",
        "Finance: every trade in a busy market",
      ],
    },
  },
  "large-time-series": {
    description:
      "This chart has tens of thousands of days in it and still opens fast. It first shows averages for whole years. As you zoom in, they split into months, weeks and at last single days. The example measures how long the Earth takes to turn, on 23,702 days since 1962. In 1972 the day was about 3 milliseconds longer than 24 hours. Since 2020 most years came out slightly shorter. The shortest day so far was 5 July 2024. An average hides single spikes, so if you hunt for those, show the lowest and highest values as a band. For a few hundred points a simple line will do.",
    bestFor: {
      intro: "It shows decades of daily data and lets you go down to one day.",
      points: [
        "Science: long records from an instrument",
        "Finance: every trading day of a share",
        "Energy: hourly use over many years",
        "IT: logs kept for audits",
        "Weather: a station's full history",
      ],
    },
  },
  "stacked-waterfall": {
    description:
      "A waterfall whose steps are made of parts. It answers the question that always comes after a waterfall: \"and what's inside that block?\" The example is the US federal budget of 2026. Revenue climbs to 5.4 trillion dollars, and more than half of it is income tax. Benefits take away 3.4 trillion and the other costs almost 4. That leads below zero, and the gray column at the end is the deficit of nearly 2 trillion. Interest on the debt alone is larger than defense. Three or four parts per step are plenty. If only the totals matter, the plain waterfall is quicker to read.",
    bestFor: {
      intro: "It shows how you got from one total to the next, and what each step is made of.",
      points: [
        "Finance: income and costs by type",
        "Projects: extra costs by supplier",
        "HR: people who joined and left, by team",
        "Retail: stock in and out, by category",
        "Energy: production and use, by source",
      ],
    },
  },
};
