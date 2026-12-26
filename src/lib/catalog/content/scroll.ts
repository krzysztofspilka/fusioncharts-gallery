import type { ChartContent } from "@/lib/catalog/types";

export const scrollContent: Record<string, ChartContent> = {
  "scroll-column": {
    description:
      "When a column chart has too many columns for the screen, let the reader slide through them. The chart shows a comfortable part and keeps the rest behind a scroll bar under the axis. This one has the hours of daylight in Tromsø and Singapore, twice a month for a year. Scroll on, and from 1 June to 15 July the Arctic columns stay at 24 hours, then sink to nothing in December. The catch is that nobody sees the whole year at once. If the overall shape is your point, a line chart fits all of it on one screen.",
    bestFor: {
      intro: "Use it when every column deserves its label and there are more of them than the page can hold.",
      points: [
        "Retail: daily sales for a full quarter",
        "HR: headcount for every branch",
        "Finance: results of forty or fifty cost centers",
        "Education: scores for each school in a region",
        "Web: visits for each day since the launch",
      ],
    },
  },
  "scroll-bar": {
    description:
      "Some lists are just long. This bar chart keeps its height and lets you scroll down the names, so the bars stay thick enough to read. Sort the list, because the reader begins at the top and may never reach the end. The example ranks 24 metals by the temperature at which they melt, with the boiling point next to it. Osmium leads at 3,033 °C. All the way down sits mercury, the only one with a bar below zero, which is why it is liquid in a thermometer. If only the first ten matter, show ten in a plain bar chart and say so in the title.",
    bestFor: {
      intro: "It shows a long ranking in full, with every name still readable.",
      points: [
        "Sales: all your accounts by revenue",
        "Retail: every product in a category by units sold",
        "Procurement: suppliers by delivery time",
        "Healthcare: clinics by waiting time",
        "Web: pages by number of visits",
      ],
    },
  },
  "scroll-line": {
    description:
      "Long series get squeezed flat on a normal page. Here the line keeps its proportions and you move along the time axis with a scroll bar. The example follows the distance from Earth to Venus and to Mars, twice a month through 2026. At the start both lines hardly move. Scroll to the end of October, and Venus swings in to about 42 million km, a sixth of where it was in January. That turn is off screen when the chart opens, so mention it in the title. When readers need to zoom in and out as well, a zoom line chart is the better tool.",
    bestFor: {
      intro: "It follows a trend over many dates without crowding the points.",
      points: [
        "IT: hourly load of a server over a week",
        "Finance: a daily price over a year",
        "Health: glucose readings over a few weeks",
        "Energy: power use for each day of a season",
        "Manufacturing: temperature of a line, shift by shift",
      ],
    },
  },
  "scroll-area": {
    description:
      "A scroll area chart is for amounts with a long history. The filled shapes keep their width per year, and you scroll through the decades. This one starts in 1961 with the countries of the Antarctic Treaty. For the first sixteen years the group that makes the decisions doesn't change at all: twelve members, year after year. Then it grows, and by 2025 both groups have 29. The two areas lie over each other and start from the same floor, so don't add them up by eye. If the total is what you want to show, stack them.",
    bestFor: {
      intro: "Pick it for an amount that built up over a long stretch of years.",
      points: [
        "Associations: members since the founding year",
        "Energy: installed capacity, month by month",
        "Banking: savings balance over decades",
        "Web: registered users since the first day",
        "Environment: protected land, year by year",
      ],
    },
  },
  "scroll-stacked-column": {
    description:
      "Every column is a stack here, and there are many of them, so you scroll. It is for the case where you can't drop a single category. The periodic table is such a case. The example has one column for each of the first 36 elements, stacked by the electrons in each shell. You watch the shells fill up one by one. Potassium is the odd step: it opens the fourth shell although the third is only at 8 of its 18 electrons. Keep the number of parts small, since the colors have to be remembered while you scroll. With fewer than a dozen columns, take the normal stacked chart.",
    bestFor: {
      intro: "It shows the makeup of many items in a row, with room for all of them.",
      points: [
        "Finance: costs by type for every month of three years",
        "Logistics: shipments by status for each day",
        "Retail: sales by category for every store",
        "Support: tickets by priority, week after week",
        "Healthcare: beds by ward for each hospital",
      ],
    },
  },
  "scroll-stacked-bar": {
    description:
      "Think of a stacked bar chart with more rows than fit on the page. The names stay readable on the left, and you scroll down for the rest. The example lists the 25 best nations at the 2024 Olympics in Paris, with their medals by color. The order follows gold, as in the official table. That is why France, with 64 medals in all, stands below Japan with 45. Long lists hide such things well, so tell the reader how the rows are sorted. When people come to look up a single row, give them a table with a search box instead.",
    bestFor: {
      intro: "It compares both the size and the makeup of many named rows.",
      points: [
        "Sales: accounts by revenue, split by product",
        "HR: departments by headcount, split by contract",
        "IT: servers by storage, split by file type",
        "Retail: stores by sales, split by category",
        "Public sector: districts by budget, split by service",
      ],
    },
  },
  "scroll-stacked-grouped-column": {
    description:
      "Two or more stacks for each period, and more periods than fit on the screen. It is a dense chart, so give the colors a system. Here blue and orange are two gases that harm the ozone layer, and the pale versions of the same colors come from a second measuring network. That makes the main point easy to check: the pairs are almost the same height, year after year, because two independent teams measured the same air. As you scroll to 2025, both slowly come down. If the two groups agree this well in your data, you could also show just one of them and mention the other.",
    bestFor: {
      intro: "It checks two sources or two groups against each other over a long period, parts included.",
      points: [
        "Finance: budget and actual by cost type, month by month",
        "Labs: results of two instruments, split by substance",
        "Sales: this year and last by channel, for every week",
        "Energy: forecast and real output by source",
        "HR: two sites by contract type, quarter by quarter",
      ],
    },
  },
  "scroll-stacked-grouped-column-line": {
    description:
      "The columns are the same as in the version without a line: two networks, two gases, 24 years. What's new is the line with its own axis on the right. It does the arithmetic for the reader. The columns shrink so slowly that you hardly notice it from one year to the next, but the line says the total has fallen by 13.8% since 2002. That line goes up while the news is good, because it measures the fall, so name it clearly. A chart like this asks for patience. For a wider audience the line alone is enough. Keep the columns for the people who want proof.",
    bestFor: {
      intro: "It adds one telling rate to a long and detailed breakdown.",
      points: [
        "Finance: costs by site and type, with the change since the start",
        "Retail: sales by region and category, with the margin",
        "Energy: output by plant and source, with the clean share",
        "Support: tickets by team and type, with the share solved in time",
        "Manufacturing: units by line and product, with the reject rate",
      ],
    },
  },
  "scroll-combination": {
    description:
      "Columns for the single periods, a line to calm them down, and a scroll bar because there are so many. The example has 216 months of sunshine in Oxford. The columns jump from dark winters to bright summers, and June 1975 is the best of them all with 301 hours. The line is the average of the last twelve months, which takes the seasons out. That pairing works for anything with a strong season. Both series must share the same unit. If you want people to spot a long trend, let them see the line for all years at once, without scrolling.",
    bestFor: {
      intro: "It shows each period as it was and the trend behind it.",
      points: [
        "Retail: weekly sales with the average of the last year",
        "Energy: monthly heating use with a yearly average",
        "Tourism: monthly guests with the trend behind the seasons",
        "Web: daily visits with a seven-day average",
        "Agriculture: monthly rain with the long-term mean",
      ],
    },
  },
  "scroll-dual-axis": {
    description:
      "Counts on the left axis, a rate on the right, and a history that is too long for one screen. The example goes through every men's World Cup since 1930. The columns are teams and matches, the line is goals per match. In 1954 there were 5.38 goals in an average game, the most of any tournament. Scroll to 2026 and the columns shoot up to 104 matches, while the rate reaches 2.96, its best since 1970. More games and more goals in each of them don't have to go together, and here you can check. Name both axes well. With only a few periods, use the normal dual-axis chart.",
    bestFor: {
      intro: "It shows whether quality kept up while the numbers grew.",
      points: [
        "Sport: games played and points per game, season by season",
        "E-commerce: orders and average basket, week by week",
        "Support: calls and average length, day by day",
        "Finance: number of loans and interest rate, by month",
        "Education: students and pass rate, year by year",
      ],
    },
  },
};
