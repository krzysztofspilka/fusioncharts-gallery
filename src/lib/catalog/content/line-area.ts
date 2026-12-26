import type { ChartContent } from "@/lib/catalog/types";

export const lineAreaContent: Record<string, ChartContent> = {
  "line-chart": {
    description:
      "When you have one number that changes over time, start with a line chart. Points are joined in order, so your eye picks up the direction before it reads any value. Look at the slope first, then at the places where it changes. This line follows women's share of the athletes at the Summer Olympics, from 21.5% in 1980 to 49% in 2024. The dashed line marks parity, so you can see how little is left. A line suggests that something happens between the points. For categories without an order, such as countries, that is misleading. Columns are the right choice there.",
    bestFor: {
      intro: "It answers where a number is heading, and when it turned.",
      points: [
        "Sales: monthly revenue over two years",
        "Web: daily visitors since the launch",
        "Finance: an exchange rate over a year",
        "Support: average reply time week by week",
        "Health: resting heart rate over a season",
      ],
    },
  },
  "multi-series-line": {
    description:
      "Several lines on one scale, each in its own color. The point is the space between them: does the gap close, or does it open up? The example follows India's literacy rate through seven censuses, for women and for men. Both lines rise all the way. The gap was widest in 1981, at almost 27 points, and by 2011 it was down to 16. You would not see that from two separate charts. Four or five lines are a sensible limit. After that, gray out most of them and color the one you talk about, or give each its own small chart.",
    bestFor: {
      intro: "Use it to see whether two or more trends move together, and whether the gap between them grows.",
      points: [
        "Sales: revenue of each region over the year",
        "Product: weekly active users of each plan",
        "Education: pass rates of two schools over ten years",
        "Finance: your share price against the market index",
        "HR: people joining and people leaving, month by month",
      ],
    },
  },
  "area-chart": {
    description:
      "Fill the space under a line and it becomes an area chart. The direction is as clear as before, and the filled part makes it feel like an amount, something you could pile up. That suits counts of people, as in this example. Japan had about 61,600 people aged 100 or over in 2015 and more than 107,000 in 2026. The axis starts at zero, and with an area it has to, because the eye judges the whole fill. For a rate or a temperature the fill means nothing, so leave it out and draw a line.",
    bestFor: {
      intro: "It shows how an amount grows or shrinks over time, with a sense of its size.",
      points: [
        "Web: page views per day",
        "IT: storage in use over the year",
        "Finance: cash in the bank, week by week",
        "Tourism: overnight stays by month",
        "Charity: total raised since the campaign began",
      ],
    },
  },
  "multi-series-area": {
    description:
      "Here two filled areas share the same floor, one in front of the other, and both are see-through. You read each top edge against the axis, and the overlap shows where the two are close. Germany's power from wind and sun is a nice case, because they take turns. In December wind gave 15.9 TWh and solar 1.5. In June they were level at 10.5. This only works with two series, perhaps three, since a fourth one turns the colors to mud. If you want to know what they add up to, stack them. If they cross all the time, use plain lines.",
    bestFor: {
      intro: "It compares two amounts over time and shows where one takes over from the other.",
      points: [
        "Energy: power from two sources through the year",
        "Web: visits from phones and from computers",
        "Retail: online and in-store sales by month",
        "Finance: money coming in against money going out",
        "Transport: passengers on two routes by month",
      ],
    },
  },
  "stacked-area": {
    description:
      "A stacked area chart lays the parts on top of each other, so the top edge is the total and each band is one part of it. Read the top edge first, then see which bands get thicker. In this chart of UK electricity the gray band at the bottom is coal. It is a thick layer in 2012 and gone by 2025, and wind and solar have grown from 10 to 107 TWh. The bottom band is easy to read, since its base is flat. The others ride on whatever is below them. If one of those upper bands is your story, give it a line of its own.",
    bestFor: {
      intro: "It answers how a total has changed and which part was behind it.",
      points: [
        "Finance: revenue by product line over the years",
        "Energy: power generation by source",
        "Web: traffic by channel, month by month",
        "Support: open tickets by team over time",
        "HR: headcount by office as the company grows",
      ],
    },
  },
  "spline": {
    description:
      "A spline is a line chart with the corners rounded off. It suits things that change slowly and evenly in real life, where a zigzag between monthly points would look wrong. Earth's distance from the Sun is such a thing. The curve starts at 147.1 million km in January, reaches 152.1 million in July and comes back down. So the planet is closest to the Sun in the middle of the northern winter. Mind that the axis starts at 146 million, which makes a 3% change look big. The curve between the points is a guess. For orders and other things that jump, use straight lines.",
    bestFor: {
      intro: "Pick it for one value that changes smoothly, when the overall shape matters more than each point.",
      points: [
        "Weather: average temperature through the year",
        "Energy: demand over the hours of a day",
        "Biology: growth of a plant or an animal",
        "Physics: a sensor reading that drifts slowly",
        "Tourism: interest in a place over the seasons",
      ],
    },
  },
  "multi-series-spline": {
    description:
      "Smooth curves on the same scale, drawn so you can compare their shapes. Look for where they cross and where they are furthest apart. This example shows hours of daylight in three cities. Singapore stays at 12 hours all year. Tromsø, in the Arctic, swings from no daylight in December to 24 hours in summer. All three meet in March and in September, at the equinoxes. The curve between two months is drawn, not measured. When readers will check single points, choose the version with straight lines.",
    bestFor: {
      intro: "It compares the rhythm of a few things that rise and fall gradually.",
      points: [
        "Weather: temperatures of three cities over a year",
        "Energy: demand on a workday and at the weekend",
        "Tourism: visitors to the coast and to the mountains",
        "Health: heart rate during two kinds of training",
        "Retail: footfall by hour in two stores",
      ],
    },
  },
  "spline-area": {
    description:
      "This chart fills the space under a smooth curve, so a value that swells and fades looks the way it feels. The example follows the Moon through December 2026. On the 9th only 0.2% of its disk is lit, and by the 24th it is full, which makes it a full Moon on Christmas Eve. You read the height for the value and the width of the hill for how long it lasts. Keep it to one series and start the axis at zero. If the data jumps from day to day, a plain area is more truthful.",
    bestFor: {
      intro: "It shows one amount that builds up and dies away again.",
      points: [
        "Energy: solar output over one day",
        "Transport: people on the network, hour by hour",
        "Events: ticket sales up to the day of the show",
        "Health: the level of a medicine after a dose",
        "Web: visitors on the day of a launch",
      ],
    },
  },
  "multi-series-spline-area": {
    description:
      "Picture smooth hills on a shared floor, each see-through where another one overlaps it. That gives a quick feeling for size and season together. The two hills here are nights spent in Finland, by residents and by visitors from abroad. Residents peak in July with 2.5 million nights. Visitors come for the dark: December is their best month, and the only one in which they pass the locals. The overlap hides part of the data, so keep the smaller group in front. If you need exact months, use grouped columns.",
    bestFor: {
      intro: "Use it to compare the seasons of two groups and how large they are.",
      points: [
        "Tourism: local and foreign guests by month",
        "Retail: sales of ice cream and of hot chocolate",
        "Energy: gas and electricity use through the year",
        "Media: viewers on weekdays and at weekends",
        "Agriculture: harvest of two crops by week",
      ],
    },
  },
  "stepped-line": {
    description:
      "A step line stays flat until something changes, then goes straight up or down. Records and interest rates behave like that: they hold until the day somebody sets a new one. Look at the length of the flat parts and the height of the steps. The world record in the pole vault climbs one short step after another, while the Olympic record waits from 2016 to 2024 and then jumps 22 cm. A normal line would draw a slope between two records, as if the bar had been rising every day. If your value really does drift between readings, that slope is right, and so is a line chart.",
    bestFor: {
      intro: "It answers what the value was at any given time, and exactly when it changed.",
      points: [
        "Banking: the interest rate set by a central bank",
        "Retail: the price of a product over the year",
        "SaaS: the number of seats on a contract",
        "Warehousing: stock level after every delivery",
        "Sport: a record and the dates it was broken",
      ],
    },
  },
  "log-axis-line": {
    description:
      "Each main gridline stands for ten times the one below, so equal steps up mean equal growth in percent, not in units. A straight line here means steady growth, and a steeper one means faster growth. The example compares two records: the digits of pi that have been computed and the digits of the largest known prime. In 1950 those were 2,037 and 39. Now pi stands at 314 trillion, and on a normal axis everything before 2000 would lie flat on the floor. Tell your reader about the scale. When they need to feel how big the jump is, a normal axis does that better.",
    bestFor: {
      intro: "It compares growth rates when the values run from tiny to enormous.",
      points: [
        "Startups: users from the first hundred to the first million",
        "Finance: an investment over several decades",
        "Public health: cases during an outbreak",
        "Computing: storage or speed over the years",
        "Science: bacteria counted hour by hour",
      ],
    },
  },
  "inverse-line": {
    description:
      "The axis is turned upside down here, so a smaller number sits higher and an improvement looks like a climb. That feels right for race times. The example shows the winning times in the Olympic 100 m freestyle since 2000. The men have gone from 48.30 to 46.40 seconds. The women's line rises too, but it dips in Paris in 2024, where the winning time was slightly slower. Put a hint in the axis title, as this chart does with \"faster is higher\". Without it, half of your readers will take a rise for more seconds. With a mixed audience, stay with the normal axis.",
    bestFor: {
      intro: "It shows progress in something you want to bring down.",
      points: [
        "Sport: finishing times from season to season",
        "IT: page load time after each release",
        "Search: the rank of a page over the months",
        "Support: average waiting time by week",
        "Manufacturing: defects per thousand units",
      ],
    },
  },
  "inverse-area": {
    description:
      "The fill hangs from the top of this chart, because zero is up there and the axis runs down. The less it fills, the better. The example shows how many days it takes to sail around the world. The solo winners needed 110 days in 1993 and under 65 in 2025, so their edge climbs toward the top. The blue area is the record for crewed boats, which has stood at 41 days since 2017. It looks striking, and it takes a moment to understand. For a quick message, an ordinary line that goes down is something everybody can read.",
    bestFor: {
      intro: "It gives weight to a number you are trying to shrink.",
      points: [
        "Logistics: days from order to delivery",
        "IT: response time of a service under load",
        "Mining or diving: depth below the surface over time",
        "Construction: days a repair takes, year by year",
        "Support: tickets waiting at the end of each day",
      ],
    },
  },
  "trend-zones": {
    description:
      "Trend zones are colored bands behind a line. They tell the reader what counts as good, so nobody has to remember a limit. In this chart the green band is air that meets China's standard for fine particles, and amber is everything above it. Beijing starts at 89.5 in 2013, far up in the amber, and crosses into the green in 2021. The markers take the color of their zone too. Keep it to two or three bands in pale colors, or they shout louder than the line. When there is only one limit and no \"good\" or \"bad\" side, a single target line is enough.",
    bestFor: {
      intro: "It answers whether a value is where it should be, and since when.",
      points: [
        "Health: blood pressure with a normal range",
        "Manufacturing: oven temperature with its safe band",
        "IT: server load with a warning level",
        "Finance: cash reserve against the agreed minimum",
        "Environment: river level with a flood zone",
      ],
    },
  },
  "100-stacked-area": {
    description:
      "All bands together always fill the chart from 0 to 100%, so what you see is how the shares move. A band that gets thicker is winning ground, even in a year when the total falls. The example is the UK's electricity from 2010 to 2025. Coal still gained in 2012, when it made up 39%, and within a few years it had almost gone. By 2025 more than half came from renewables. Remember what this view leaves out: it can't tell you that the total went down. Use a normal stacked area when that is part of the story, and lines when only one share matters.",
    bestFor: {
      intro: "It shows who is gaining share, and at whose expense.",
      points: [
        "Marketing: the share of each channel in all visits",
        "Retail: product groups as a share of sales",
        "IT: phone and computer use among your visitors",
        "Politics: seats held by each party over the decades",
        "Finance: how the makeup of a portfolio shifted",
      ],
    },
  },
  "control-chart": {
    description:
      "A control chart tells you when to worry and when to leave things alone. It draws a line for the average and limits around it, worked out from normal days. As long as the points stay inside, the ups and downs are just noise. A point outside means something has changed, so go and look. The example uses the magnetic activity of May 2024. On 2 May it reached 42, close to the limit of 45.5 but still inside. On 10 May it hit 105, and that weekend people far to the south saw auroras. If you have a promised target rather than normal variation, use a target line instead.",
    bestFor: {
      intro: "It separates a real change from everyday ups and downs.",
      points: [
        "Manufacturing: the weight of a filled package",
        "Hospitals: waiting time in the emergency room",
        "IT: errors per hour on a service",
        "Call centers: average length of a call",
        "Labs: repeated readings of the same sample",
      ],
    },
  },
  "line-with-legend-highlight": {
    description:
      "With several lines on one chart, it's hard to follow a single one from start to finish. Here you point at a name in the legend and the other lines fade, so you can walk along the one you chose. The example follows the Grand Slam titles of four tennis players. Point at Novak Djokovic: he had none in 2007, and by the end of 2023 he had 24 and led them all. The highlight needs a mouse, so it won't help people on a phone or a printed page. For them, color one line and leave the rest gray.",
    bestFor: {
      intro: "It keeps every line in view and still lets the reader follow just one.",
      points: [
        "Sales: one region among eight",
        "Finance: a fund among its rivals",
        "Sport: one player's career against the others",
        "Education: one school against the rest of the district",
        "Product: one feature among all that you track",
      ],
    },
  },
  "line-with-missing-data": {
    description:
      "Sometimes there is no value, and a good chart admits it. This line stops and starts again instead of dropping to zero or drawing a guess. The example marks the time of sunrise in Narvik on the first of each month. In January there is no sunrise because the Sun stays below the horizon, and in June and July it never sets. Zero would be wrong for all three. When a gap only means that a reading was missed, you may join the points across it with the connectNullData setting. If most of the values are missing, show dots without a line.",
    bestFor: {
      intro: "It makes clear where the data ends, so nobody mistakes a gap for a zero.",
      points: [
        "Sensors: readings with an hour of downtime",
        "Surveys: a question that was skipped one year",
        "Healthcare: measurements only on the days of a visit",
        "Finance: a share that was suspended from trading",
        "Environment: water samples that weren't taken in winter",
      ],
    },
  },
  "bump-chart": {
    description:
      "A bump chart is about position, and it leaves the points or the money out. First place is at the top and every line is one competitor. Where two lines cross, one has overtaken the other. The example follows six rugby teams through eight Six Nations championships. Wales is the one to watch: champions in 2019 and again in 2021, then last three years in a row. France went the other way. You can't see how close a finish was, because a win by one point looks like a win by ten. When margins matter, show the points themselves in a line chart.",
    bestFor: {
      intro: "It answers who moved up the table and who got overtaken.",
      points: [
        "Sport: league places over several seasons",
        "Sales: your products ranked by quarter",
        "Search: a handful of pages and their rank by month",
        "Media: the top shows week by week",
        "Education: universities in a yearly ranking",
      ],
    },
  },
  "slope-chart": {
    description:
      "Two moments and one straight line for each item, that's all there is to a slope chart. The left end is before and the right end is after. You look for the lines that go against the rest. In this one, six rugby teams go from the 2025 table to the 2026 table. Three of them climb by three to five points. England drops from 20 to 8. No table of numbers makes that stand out so well. The chart says nothing about what happened in between. With three or more dates, draw a normal line chart.",
    bestFor: {
      intro: "It shows who went up and who went down between two dates.",
      points: [
        "Sales: revenue per region, last year and this year",
        "HR: survey scores before and after a change",
        "Education: results at the start and end of a year",
        "Politics: a party's share in two elections",
        "Marketing: brand awareness before and after a campaign",
      ],
    },
  },
  "streamgraph": {
    description:
      "In a streamgraph the bands flow around a middle line instead of standing on a floor. A wide stream means a lot was going on, a thin one means little. This one shows when the chemical elements were discovered, colored by their block in the periodic table. The bulge in the 1800s is 14 elements in ten years. The green one in the 1940s is mostly new, heavy elements made in laboratories. It is a chart to look at rather than to measure, because no band has a flat edge to read from. When people will ask \"how many exactly?\", use a stacked area or stacked columns.",
    bestFor: {
      intro: "It gives a feeling for how many things rose and faded over a long time.",
      points: [
        "Media: topics in the news over the years",
        "Music: genres in the charts, decade by decade",
        "Research: papers published in each field",
        "Web: search interest in several subjects",
        "History: ships or patents by country, over a century",
      ],
    },
  },
  "vertical-line-chart": {
    description:
      "Turn a line chart upright when \"up\" means up in the real world. Altitude or depth goes on the vertical axis, and you read the line from the ground upward. This one climbs through the air to 86 km. The temperature falls to −56.5 °C at 11 km, where airliners fly. Higher up it gets warmer again, and at 47 km it is almost back at freezing point. The colored bands mark the layers. Most readers expect time on the horizontal axis, so don't use this layout for dates. For those, a normal line chart is still the right one.",
    bestFor: {
      intro: "It shows how something changes as you go up or down.",
      points: [
        "Weather: temperature and wind from a balloon",
        "Oceans: salt or temperature by depth",
        "Geology: rock hardness along a borehole",
        "Construction: load on each floor of a tower",
        "Diving: light left at every 10 meters",
      ],
    },
  },
  "positive-negative-area": {
    description:
      "Here the area is measured from a line in the middle, and the color tells you the side. Above the line is one color, below is another, so you see both how far and for how long. The example takes 12 hours of daylight as its middle line and follows Reykjavík through 2026. In June the day lasts more than nine hours longer than that, and in December almost eight hours less. The line is crossed in March and again in September. Say clearly what the middle line stands for. If you have only a dozen values, columns above and below zero are easier to read off.",
    bestFor: {
      intro: "It answers how long and how far you were above or below the mark.",
      points: [
        "Finance: the account balance above and below zero",
        "Energy: power sent to the grid or taken from it",
        "Weather: warmer or colder than the average year",
        "Projects: hours ahead of plan or behind it",
        "Retail: sales over or under last year, day by day",
      ],
    },
  },
};
