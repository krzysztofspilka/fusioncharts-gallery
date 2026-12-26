import type { ChartContent } from "@/lib/catalog/types";

export const combinationContent: Record<string, ChartContent> = {
  "combination-chart": {
    description:
      "Some stories need two kinds of marks. A combination chart puts columns and a line on the same axis, usually columns for what happened in each period and a line for the running result. The example is about the kākāpō, a flightless parrot from New Zealand that nearly died out. Each column counts the chicks added in a breeding season, and the line follows all the living birds, from 51 in 1995 to 325 in 2026. You see the effort and the outcome together. Both series must share a unit and be of similar size. If one is in dollars and the other in percent, you need a second axis.",
    bestFor: {
      intro: "It shows what was added in each period and where that has brought you.",
      points: [
        "Finance: monthly sales as columns, the yearly target as a line",
        "HR: new hires per quarter and total headcount",
        "SaaS: new customers each month and customers in all",
        "Charity: gifts per week and the total raised",
        "Manufacturing: daily output and the average of the last month",
      ],
    },
  },
  "dual-axis": {
    description:
      "Two axes let a count and a percentage live on the same chart. The columns read against the left side and the line against the right, so a small number isn't crushed by a big one. This example shows why you want both. In 2023 Norway sold fewer electric cars than the year before, 105,000 after 138,000. Yet their share of all new cars went up, because the whole market shrank. One axis would have hidden that. Be careful, though: where the line crosses the columns means nothing, since you chose the scales. If your reader might stumble over two axes, draw two charts, one above the other.",
    bestFor: {
      intro: "Use it when a volume and its rate belong in the same picture but not on the same scale.",
      points: [
        "E-commerce: orders and conversion rate by month",
        "Finance: revenue and profit margin by quarter",
        "Support: number of tickets and share solved the same day",
        "Marketing: ad spend and cost per lead",
        "Hotels: guests and occupancy rate by season",
      ],
    },
  },
  "combination-3d": {
    description:
      "A combination chart with depth can mix three kinds of marks, as this one does. The columns are this season's kākāpō chicks and the pale area behind them is the older birds. The line on top is everyone together. For 2026 you can do the sum with your eyes: 235 older birds and 90 chicks make 325. It looks good on a slide about how something is built up. The depth costs you precision, since the front of a column and the back wall don't line up. When people will read values off the axis, take the flat version.",
    bestFor: {
      intro: "It presents parts and their sum to an audience that will not ask for decimals.",
      points: [
        "Conservation: young animals and the whole population",
        "Finance: new deals and the total portfolio",
        "HR: people hired this year and the whole team",
        "Sales: monthly results and the plan, on a kickoff slide",
        "Education: new students and total enrollment",
      ],
    },
  },
  "dual-axis-3d": {
    description:
      "Solid columns against the left axis, a line against the right, and some depth for the big screen. The example shows new cars in Norway. The green columns are electric cars, the gray ones are all the others, and the line is the electric share. Watch the gray ones shrink from 65,000 in 2020 to 7,000 in 2025. The line says the same thing in percent. Used like this, the second axis repeats the message instead of adding a puzzle, and that is the best use for it on a slide. For a report that people study, choose the flat dual-axis chart, which is easier to measure.",
    bestFor: {
      intro: "It tells one story twice, as an amount and as a percentage, for people watching a screen.",
      points: [
        "Sales: old and new product, with the new one's share",
        "Energy: clean and fossil power, with the clean share",
        "Marketing: paid and free visits, with the paid share",
        "HR: office and remote staff, with the remote share",
        "Banking: branch and app payments, with the app share",
      ],
    },
  },
  "column-line-3d": {
    description:
      "Here 3D columns do the comparing and a flat line gives them something to be measured against. All three series share one axis. The columns are hours of daylight in Tromsø and Edinburgh, and the line is Singapore, where the day lasts about 12 hours all year. That makes the line a natural reference: columns above it are long days, columns below it are short ones. Twelve groups of two solid columns is about as busy as this should get. If the line is just one fixed number, such as a target, draw a target line on a simpler column chart.",
    bestFor: {
      intro: "It compares groups with a benchmark that every reader understands.",
      points: [
        "Sales: two shops against the chain's average, by month",
        "Energy: two buildings against the city's average use",
        "Weather: two cities against a place with a steady climate",
        "Manufacturing: two lines against the planned output",
        "Education: two classes against the national average",
      ],
    },
  },
  "column-line-3d-dual-axis": {
    description:
      "The columns have depth, and the line in front has an axis of its own. Left is for amounts, right for percent. The example shows how much power the UK makes from wind and from sun. Wind does most of the work, with 86.5 TWh in 2025 against 20.1 for solar. The line gives their share of all electricity made in the country, which went from 2.7% to 36.3%. Without it, you couldn't tell whether 86.5 is a lot. That is the job of the second axis: it gives a size to the amounts. When the exact numbers matter, use the flat version of this chart.",
    bestFor: {
      intro: "It shows two amounts side by side and how large they are in the bigger picture.",
      points: [
        "Energy: wind and solar output with their share of the total",
        "Retail: online and app orders with their share of all orders",
        "Media: podcast and video hours with their share of audience time",
        "Tourism: rail and bus arrivals with their share of all visitors",
        "Finance: two new products with their share of revenue",
      ],
    },
  },
  "stacked-column-line": {
    description:
      "Take a stacked column chart and lay a line over it, on the same axis. Here each column is a world chess title match. It stacks the games won with White on the games won with Black, and the line counts the draws. The line stays above every column. In 2018 there is no column at all, because all twelve games were drawn. Everything here is a number of games, so one axis is right. If your line is a rate or a price, it would sit flat at the bottom, and you should take the version with two axes.",
    bestFor: {
      intro: "It puts a breakdown next to a related count or target in the same unit.",
      points: [
        "Sales: orders by channel with the monthly target",
        "Support: tickets by priority with tickets solved",
        "Energy: power by source with the demand",
        "HR: staff by contract type with the planned headcount",
        "Logistics: parcels by service with the capacity of the depot",
      ],
    },
  },
  "stacked-column-line-dual-axis": {
    description:
      "How many are there, and what share of them is this? This chart answers both. The stack reads against the left axis, the line against the right. The example counts Japanese people aged 100 or over. The columns grew by about a third between 2020 and 2026. The line, women's share, hardly moved and stays close to nine in ten. A flat line next to rising columns is a finding too: everything grew, and the balance stayed. Keep the stack to two or three parts. When the rate is the main news, give it a chart of its own.",
    bestFor: {
      intro: "It shows whether growth changed the mix or only made everything bigger.",
      points: [
        "Finance: revenue by product with the profit margin",
        "Healthcare: patients by ward with the share who come back",
        "Retail: sales by category with the return rate",
        "Support: tickets by type with the share solved in a day",
        "Education: students by program with the pass rate",
      ],
    },
  },
  "stacked-column-3d-line": {
    description:
      "The same chess data as in the flat version, here with solid blocks. Each stack is one title match, and the line runs above it with the number of draws. Look at the colors this time. In 2012 and 2014 every decisive game was won with White, and in 2026 Black won three of the four. It is a chart for a talk, where you point at a column and tell its story. The tops of 3D blocks sit a little off the gridlines, so people will misjudge a single game. Use the flat version in anything that will be read rather than presented.",
    bestFor: {
      intro: "It gives a breakdown and one more count some presence on a slide.",
      points: [
        "Sport: wins and losses with draws, by season",
        "Sales: deals by size with deals lost",
        "Events: tickets by type with the capacity of the hall",
        "Support: tickets by priority with tickets closed",
        "Projects: tasks by status with the number planned",
      ],
    },
  },
  "stacked-column-3d-line-dual-axis": {
    description:
      "Solid stacks on the left axis and a line on the right one. It is the 3D twin of the dual-axis stacked column chart, and it takes the same data. The example counts people aged 100 or over in Japan again. The stacks are mostly women, 94,298 of them in 2026. The men are catching up slowly, with 41% more than in 2020, and that is why the line eases down at the end. A change as small as that is hard to see in 3D. If it is your message, choose the flat version and narrow the range of the right axis.",
    bestFor: {
      intro: "It puts a growing total and one rate on a single slide.",
      points: [
        "Finance: costs by type with cost per customer",
        "Healthcare: visits by clinic with the average wait",
        "Tourism: guests by country with the occupancy rate",
        "HR: staff by office with the turnover rate",
        "Energy: power by source with the price",
      ],
    },
  },
  "stacked-area-line-dual-axis": {
    description:
      "Layers of area show how a total is built up over time, and a line on the right axis tells you one share or rate. In the example the layers are the UK's power sources. The bottom one is mostly fossil fuels, and it melts from 294 to 105 TWh. Renewables swell from 26 to 153. The line turns that into the number people remember: renewables passed half in 2025. An area suits this better than columns when the years flow into each other. With only a few separate periods, stacked columns with a line are easier to read, since each value stands alone.",
    bestFor: {
      intro: "It tells how a mix shifted over the years, and gives the one percentage to quote.",
      points: [
        "Energy: power by source with the clean share",
        "Finance: assets by type with the yearly return",
        "Web: visits by device with the conversion rate",
        "Media: hours by format with the paid share",
        "Agriculture: land by crop with the average yield",
      ],
    },
  },
  "stacked-grouped-column-line": {
    description:
      "Groups of stacks and a line on its own axis: this is about as much as one chart can carry. Take it in steps. Each group is a decade. Each column in it is a science prize, split into women and men. The line gives women's share across all three prizes. In the 1990s there was one woman among 60 Nobel laureates in science. Since 2020 it has been 7 out of 52. The line makes that clear long before the stacks do. If you need a minute to explain the chart, draw the line alone next to a simpler one.",
    bestFor: {
      intro: "It compares several breakdowns per period and sums them up in one rate.",
      points: [
        "HR: hires by department and gender, with the share of women",
        "Retail: sales by store and category, with the margin",
        "Healthcare: cases by hospital and type, with the recovery rate",
        "Education: students by school and level, with the pass rate",
        "Energy: power by country and source, with the clean share",
      ],
    },
  },
  "stacked-grouped-column-spline": {
    description:
      "Take the grouped stacks and the rate from the line version, but with a smooth curve in place of the straight line. The curve reads against the right axis. It suits a rate that drifts slowly, and it looks softer over all those columns. The example shows women among Nobel laureates in science. The curve dips in the 2010s, to 5.2%, and then climbs to 13.5% since 2020. Keep in mind that there are only four real points here. Everything between them is drawn by the computer. With so few points, straight segments are more honest. With many, the curve comes into its own.",
    bestFor: {
      intro: "It adds a slow-moving rate to columns that are both grouped and stacked.",
      points: [
        "Weather: rain by region and type, with the average temperature",
        "Energy: demand by sector and source, with the price",
        "HR: staff by office and contract, with the average age",
        "Tourism: guests by resort and origin, with the occupancy",
        "Finance: loans by branch and type, with the interest rate",
      ],
    },
  },
  "dual-axis-spline": {
    description:
      "Two smooth curves with an axis each, so you can compare their rhythm even though the units differ. Look at the timing: do they peak together, or does one follow the other? In this example they rise and fall almost as one. The Earth is farthest from the Sun in early July, within weeks of Edinburgh's longest day. So is it the distance that makes the summer? No, it is the tilt of the Earth's axis. That is a good warning for your own charts, because with two free scales almost any two curves can be made to match. To test a link, use a scatter plot.",
    bestFor: {
      intro: "It compares when two different things rise and fall over the same period.",
      points: [
        "Retail: temperature and sales of cold drinks",
        "Energy: daylight hours and power demand",
        "Finance: interest rate and new mortgages",
        "Health: hours of sleep and resting heart rate",
        "Agriculture: rainfall and soil moisture",
      ],
    },
  },
  "multi-axis-line": {
    description:
      "Every line here has its own axis, in its own color. That lets you put kilometers and years on one chart without either of them going flat. Match the color of a line to its axis before you read a value. In this example the planets run from Mercury to Neptune. Distance and length of year climb together, while density drops sharply after Mars, where the giants begin. Compare the shapes and the turning points, never the heights, because each scale is separate. Three axes are plenty. Beyond that, small charts stacked above each other with the same horizontal axis are much kinder.",
    bestFor: {
      intro: "It answers whether several measures in different units turn at the same moment.",
      points: [
        "IT: requests to a server and the time it takes to answer",
        "Weather: air pressure and wind on the day of a storm",
        "Factories: the speed of a machine and how much it vibrates",
        "Health: weight and resting pulse during a training plan",
        "Finance: a share price and the interest rate",
      ],
    },
  },
};
