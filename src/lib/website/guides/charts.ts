import { chartHref } from "@/lib/catalog";
import { ROUTES } from "@/lib/routes";
import { CLOSING, guideHref, guidePages, type Guide } from "@/lib/website/guides/shared";
import { docs } from "@/lib/website/links";
import type { Part, Point, WebsitePage } from "@/lib/website/types";

/*
 * The chart guides: what each chart shows, when to use it and when to pick another. Every one opens with our live demo
 * of the chart, and its words describe the data that demo draws. Change both together.
 */

/** A title and its text, and the demo it leads to if it has one: a slug from the catalog, or an address. */
type Row = readonly [title: string, text: string, demo?: string];

interface ChartGuide {
  slug: string;
  /** The demo that opens the guide, by its slug in the catalog. */
  chart: string;
  /** The page of the docs about the chart: its section, then its name. */
  docs: readonly [section: string, slug: string];
  description: string;
  heading: string;
  line: string;
  shape: WebsitePage["hero"]["shape"];
  /** What the demo shows. */
  live: { heading: string; text: string };
  read: { heading?: string; paragraphs: readonly string[] };
  use: readonly Row[];
  avoid: readonly Row[];
  tips: readonly Row[];
  /** Parts that only this guide has, after "How to read it". */
  more?: readonly Part[];
}

const points = (rows: readonly Row[]): Point[] =>
  rows.map(([title, text, demo]) => ({ title, text, ...(demo && { link: { label: "See the demo", href: demo.startsWith("/") ? demo : chartHref({ slug: demo }) } }) }));

const chartGuide = (guide: ChartGuide): Guide => ({
  slug: guide.slug,
  description: guide.description,
  hero: {
    heading: guide.heading,
    line: guide.line,
    shape: guide.shape,
    actions: [{ label: "Open the live demo", href: chartHref({ slug: guide.chart }) }, docs(...guide.docs)],
  },
  parts: [
    { kind: "live", id: "live", slug: guide.chart, ...guide.live, link: { label: "See the data and the code", href: chartHref({ slug: guide.chart }) } },
    { kind: "text", id: "read", heading: guide.read.heading ?? "How to read it", paragraphs: guide.read.paragraphs },
    ...(guide.more ?? []),
    { kind: "points", id: "use", heading: "When to use it", items: points(guide.use) },
    { kind: "points", id: "avoid", heading: "When another chart is better", items: points(guide.avoid) },
    { kind: "points", id: "tips", heading: "Make it easy to read", items: points(guide.tips) },
  ],
  closing: CLOSING,
});

const GUIDES: readonly ChartGuide[] = [
  {
    slug: "area-chart",
    chart: "area-chart",
    docs: ["charts", "line-and-area"],
    description: "When an area chart is the right choice, and when a line or a column does the job better. Opens with a live area chart of real data.",
    heading: "Show how much, not only which way",
    line: "An area chart is a line chart with the space under the line filled in.",
    shape: "ribbon",
    live: { heading: "Japan's centenarians pass 100,000", text: "Each point is one year's count of people aged 100 or over. The filled space gives the total its weight." },
    read: {
      paragraphs: [
        "Time runs along the bottom, and the height of the edge is the value. A line alone shows direction. The filled space adds a sense of amount.",
        "With more than one series, there are two ways to draw them. Overlapping areas all start from the same base, so you can read each one on its own. Stacked areas sit on top of each other, so the upper edge is the total.",
      ],
    },
    use: [
      ["The amount matters", "Energy use or website visits across a year, where the size of the total is part of the story."],
      ["Parts of a total over time", "Stack the areas to show what the total is made of, and how the mix changes.", "stacked-area"],
      ["Few series", "Two or three areas stay clear. With more, they start to hide each other."],
    ],
    avoid: [
      ["You need exact values", "People read the height of a column more easily than a point on an edge.", "column-chart"],
      ["You have many series", "Lines can cross without covering each other.", "multi-series-line"],
      ["The values are far apart", "A small series disappears under a large one. Give each its own scale.", "dual-axis"],
    ],
    tips: [
      ["Start at zero", "The filled space stands for the amount. An axis that starts higher makes a small change look big."],
      ["Use light fills", "Where areas overlap, a see-through color keeps the one behind in view."],
      ["Put the steadiest series lowest", "In a stack, only the bottom one has a flat base. It carries the ones above."],
    ],
  },
  {
    slug: "box-and-whisker-chart",
    chart: "box-plot",
    docs: ["charts", "box-and-whisker"],
    description: "How to read a box and whisker plot, and how to find the five numbers behind it. Follow along on a live plot of real data.",
    heading: "See the spread behind the average",
    line: "A box and whisker plot shows how a set of values is spread, in five numbers.",
    shape: "columns",
    live: { heading: "Did crossed plants grow taller?", text: "This is Darwin's own maize experiment. The box of the crossed plants sits higher, so the typical one grew taller." },
    read: {
      paragraphs: [
        "The box holds the middle half of the values. A tall box means they differ a lot, and a short one means they agree.",
        "The line inside the box is the median. Half of the values are above it. If the line sits close to one end of the box, the values lean to that side.",
        "The whiskers reach out to the rest. A value far from all the others is an outlier. It can have a point of its own, so one odd reading doesn't stretch the whole chart.",
      ],
    },
    more: [
      {
        kind: "table",
        id: "example",
        heading: "Find the five numbers",
        text: "Say seven students take two tests. Sort each list from low to high, and take the middle score. Then take the middle of each half that is left.",
        head: ["", "Math", "Physics"],
        rows: [
          ["Scores, sorted", "35, 42, 56, 66, 71, 78, 91", "30, 45, 68, 70, 78, 83, 85"],
          ["Lowest, the end of the lower whisker", "35", "30"],
          ["Lower quartile, the bottom of the box", "42", "45"],
          ["Median, the line in the box", "66", "70"],
          ["Upper quartile, the top of the box", "78", "83"],
          ["Highest, the end of the upper whisker", "91", "85"],
        ],
      },
    ],
    use: [
      ["Compare groups", "Put several boxes side by side. You see at once which group is higher, and which one varies more."],
      ["Look for outliers", "A flight that left hours late, or a part made far too thick, stands apart from the box."],
      ["Check an average", "Two groups can share an average and still look nothing alike."],
    ],
    avoid: [
      ["You have a handful of values", "Show every one of them instead.", "strip-plot"],
      ["The shape matters", "A box hides two peaks in the data. A histogram shows them.", "histogram"],
      ["Your readers are new to it", "A few columns with error bars need less explaining.", "error-bar"],
    ],
    tips: [
      ["Mark the mean", "A second mark shows the average beside the median.", "box-plot-with-mean-and-outliers"],
      ["Say how many", "Add the size of each group to its label. A box looks the same for ten values as for ten thousand."],
      ["Sort the boxes", "Put them in order of their median, unless the groups have an order of their own."],
    ],
  },
  {
    slug: "bubble-chart",
    chart: "bubble-chart",
    docs: ["charts", "scatter-and-bubble"],
    description: "How a bubble chart shows three numbers at once, and how to keep it clear. See one at work on real data before you build your own.",
    heading: "Three numbers in one mark",
    line: "A bubble chart places each item by two numbers, and a third one sets its size.",
    shape: "bloom",
    live: { heading: "The five Great Lakes", text: "Every lake has a position from its area and its depth. The bubble grows with the water the lake holds." },
    read: {
      paragraphs: [
        "Most charts have names on one axis and numbers on the other. A bubble chart has numbers on both. Its place gives you two values, and its size gives you the third.",
        "It helps to cut the chart into four with a line across the middle of each axis. Every corner then has a meaning. Take a set of investments, with their age across and their return upward. The top left holds quick wins. The bottom right holds money that has waited long for little.",
      ],
    },
    use: [
      ["Three numbers for each item", "Shops by visitors and by promotion cost, with the size showing what they sold."],
      ["Groups to compare", "Give each group a color, and see where it gathers."],
      ["Decisions about many items", "Four corners turn a long list into four short ones.", "quadrant-chart"],
    ],
    avoid: [
      ["You have two numbers", "Leave the size out, and draw plain points.", "scatter-plot"],
      ["Exact sizes matter", "People judge lengths well and circles badly. Use bars.", "bar-chart"],
      ["You have thousands of items", "Let people zoom into a crowded corner.", "zoom-scatter"],
    ],
    tips: [
      ["Say what the size means", "Nothing on the chart gives it away. Put it in the caption or the tooltip."],
      ["Let them overlap", "See-through fills keep a small bubble visible behind a big one."],
      ["Label the ones that matter", "Name the few bubbles you talk about. The tooltip can name the rest."],
    ],
  },
  {
    slug: "bullet-graph",
    chart: "bullet-graph",
    docs: ["gauges", "bullet"],
    description: "How a bullet graph shows one number against its target and its ranges, in very little space. Try a live one, drawn from real data.",
    heading: "One number, and whether it is good",
    line: "A bullet graph sets a value against its target, in the space of a single bar.",
    shape: "stairs",
    live: { heading: "How much of the planet's land is protected?", text: "The bar is the share today. The mark is the goal for 2030, and the bands behind them show each step on the way." },
    read: {
      paragraphs: [
        "Stephen Few designed the bullet graph for dashboards, as a smaller answer to the round gauge. It reads like a bar chart with one bar.",
        "It can lie flat or stand up. Pick the direction that fits the space you have.",
      ],
    },
    more: [
      {
        kind: "table",
        id: "parts",
        heading: "The five parts",
        head: ["Part", "What it tells you"],
        rows: [
          ["Label", "What is measured, and in which unit"],
          ["Scale", "The values from one end to the other"],
          ["Bar", "The value now"],
          ["Mark", "The target to reach"],
          ["Bands", "Which values count as poor, and which as good"],
        ],
      },
    ],
    use: [
      ["One number with a target", "Revenue this year against the plan, or calls answered against the promise."],
      ["Many targets on one screen", "Stack a graph for each measure. They line up, so the one that falls short stands out."],
      ["Little space", "A bullet graph fits in a row of a table."],
    ],
    avoid: [
      ["You want the history", "A small line shows how you got here.", "sparkline"],
      ["Your readers have never seen one", "Everybody can read a dial.", "angular-gauge"],
      ["You compare things with each other", "Plain bars do that better.", "bar-chart"],
    ],
    tips: [
      ["Shade the bands in one color", "Go from dark for poor to light for good, so the bar stays the strongest thing in view."],
      ["Turn the bands around when low is good", "For costs or defects, the good band belongs at the low end. Say so in the label too."],
      ["Use two or three bands", "Each one needs a meaning people can name."],
    ],
  },
  {
    slug: "candlestick-chart",
    chart: "candlestick",
    docs: ["charts", "candlestick"],
    description: "How to read a candlestick chart, one candle at a time, and what the best-known patterns tell you. Practice on real prices.",
    heading: "A price's whole day in one mark",
    line: "Each candle shows where the price opened and closed, and how far it moved in between.",
    shape: "candles",
    live: { heading: "The US dollar in Japanese yen", text: "One candle is one week of 2026. Its color tells you whether the dollar rose or fell." },
    read: {
      paragraphs: [
        "The thick part of a candle is its body. It runs from the opening price to the closing price. The color says which of the two was higher.",
        "The thin lines are the wicks. They reach up to the highest price and down to the lowest. A long wick means the price went far, and came back.",
        "One candle can stand for a minute or for a month. The way you read it stays the same.",
      ],
    },
    more: [
      {
        kind: "points",
        id: "patterns",
        heading: "Five patterns traders look for",
        text: "A pattern describes what has happened. It doesn't promise what comes next.",
        items: [
          { title: "Bullish engulfing", text: "A falling candle, then a bigger rising one that covers its body. Buyers took over." },
          { title: "Bearish engulfing", text: "A rising candle, then a bigger falling one that covers its body. Sellers took over." },
          { title: "Hammer", text: "The price fell a long way, then came back to close near its open. The lower wick is long." },
          { title: "Shooting star", text: "The price climbed a long way, then fell back to close near its open. The upper wick is long." },
          { title: "Doji", text: "The price closed almost where it opened. Neither side won." },
        ],
        link: { label: "See the patterns on a live chart", href: chartHref({ slug: "candlestick-patterns" }) },
      },
    ],
    use: [
      ["Prices that move all day", "Shares and currencies have an open and a close, with a range in between."],
      ["Short and long views", "Use the same chart for the last hour or the last ten years."],
      ["Price with volume", "Columns under the candles show how much was traded.", "stock-chart-with-volume"],
    ],
    avoid: [
      ["Only the closing price matters", "A line is calmer.", "line-chart"],
      ["You compare several shares", "Start them all at the same point, and draw one line each.", "performance-comparison"],
      ["You follow the big moves only", "A Kagi chart leaves out the time and the small changes.", "kagi"],
    ],
    tips: [
      ["Pick the period for the reader", "Someone who trades today needs minutes. Someone who saves for years needs weeks."],
      ["Don't rely on color alone", "Hollow candles show the direction even without color.", "hollow-candlestick"],
      ["Let people zoom", "Years of candles need a way in. FusionStock regroups them as you zoom."],
    ],
  },
  {
    slug: "chord-diagram",
    chart: "chord-diagram",
    docs: ["charts", "chord"],
    description: "When two-way flows call for a chord diagram, and how to keep it from getting crowded. Explore a live one drawn from real data.",
    heading: "Who gives, and who gets back",
    line: "A chord diagram shows what a group of places or people send to each other.",
    shape: "ring",
    live: { heading: "Electricity between Nordic neighbors", text: "The longer a country's arc, the more it receives. Sweden has the shortest one, because it sends far more than it takes back." },
    read: {
      paragraphs: [
        "The groups sit around a circle, and each has an arc. The longer the arc, the more that group receives from all the others.",
        "A band joins two groups, and its width can differ at each end. Each end shows what the group there receives from the other. So one shape shows both directions.",
      ],
    },
    use: [
      ["Flows go both ways", "Trade between countries, or people who move from one city to another."],
      ["You look for the strongest link", "The widest band draws the eye first."],
      ["Every group can meet every other", "The circle has no first or last, so no group looks more important."],
    ],
    avoid: [
      ["Things move in one direction", "A Sankey diagram shows steps from start to finish.", "sankey-diagram"],
      ["You have many groups", "A grid of colors has room for all of the pairs.", "heat-map"],
      ["Exact numbers matter", "Pairs of bars are easier to compare.", "multi-series-bar"],
    ],
    tips: [
      ["Order the groups with care", "Put those that trade most next to each other, and fewer bands cross."],
      ["Leave out the smallest flows", "Thin bands add clutter. Keep them in the data table."],
      ["Say how to read it", "Most people see this chart rarely. One sentence above it helps."],
    ],
  },
  {
    slug: "funnel-chart",
    chart: "funnel",
    docs: ["charts", "funnel-and-pyramid"],
    description: "How a funnel chart shows where people drop out of a process, and when a bar chart is the better pick. With a live example to try.",
    heading: "Find the step where people leave",
    line: "A funnel chart shows how many are left after every step.",
    shape: "stairs",
    live: { heading: "People who reached the Moon", text: "28 people traveled there, and 12 of them walked on it. Half of those rode the lunar rover." },
    read: {
      paragraphs: [
        "The first step is the widest, because everybody starts there. Each step below holds only those who went on. Where the funnel narrows most, most of them left.",
        "Take a company that sells software. It writes to a thousand people, and some of them answer. Fewer ask for a price, and a few of those buy. The funnel shows which of these steps to work on first.",
      ],
    },
    use: [
      ["Steps in a fixed order", "Everyone passes the same steps, one after another."],
      ["Sales and sign-ups", "See how many visitors turn into customers, and where the rest stop."],
      ["Hiring", "Follow the applicants from the first letter to the first day."],
    ],
    avoid: [
      ["The steps have no order", "Use bars, and sort them.", "bar-chart"],
      ["You compare two periods", "Put the bars of each step side by side.", "multi-series-bar"],
      ["Numbers can rise again", "A waterfall shows steps up as well as down.", "waterfall"],
    ],
    tips: [
      ["Show the share", "A percentage beside each count tells the story faster."],
      ["Name what people did", "\"Asked for a price\" is clearer than \"Stage 3\"."],
      ["Keep it short", "Four to six steps are enough. Join the ones where nothing changes."],
    ],
  },
  {
    slug: "heat-map-chart",
    chart: "heat-map",
    docs: ["charts", "heat-map"],
    description: "How a heat map turns a table of numbers into colors, and how to pick those colors well. See the pattern appear in real data.",
    heading: "See the pattern in a table",
    line: "A heat map colors every cell by its value, so highs and lows stand out.",
    shape: "weave",
    live: { heading: "When were the elements discovered?", text: "Rows are the blocks of the periodic table, and columns are the years. The strongest color marks the busiest time." },
    read: {
      paragraphs: [
        "Read it like a table. Find a row and a column, and the cell where they meet holds the value. The color saves you from reading every number.",
        "There are two ways to set the colors. Fixed ranges, such as low and high, give each range one color. A gradient moves smoothly from one color to the next, so small differences show as well.",
      ],
    },
    use: [
      ["Two lists and a number", "Restaurants down the side and the magazines that rated them across the top."],
      ["More values than bars can hold", "The load on dozens of computers for every day of the week fits in one chart."],
      ["Something is off, and you want to know where", "One dark cell in a pale row is easy to find."],
    ],
    avoid: [
      ["Exact differences matter", "Color shows more or less. Bars show how much.", "bar-chart"],
      ["You have days of one year", "A calendar keeps the weeks together.", "calendar-heat-map"],
      ["The values belong to places", "Color a map instead.", ROUTES.maps],
    ],
    tips: [
      ["Use few colors", "Light to dark in one color works for most data. Add a second color when there is a middle, such as zero."],
      ["Write the numbers in", "If the cells have room, show the value too."],
      ["Let people filter", "A click on a range in the legend hides its cells, so only the ones you need remain."],
    ],
  },
  {
    slug: "marimekko-chart",
    chart: "marimekko",
    docs: ["charts", "marimekko"],
    description: "How a Marimekko chart shows two breakdowns at once, and how to order its columns. Read a live one first, drawn from real data.",
    heading: "Two breakdowns in one chart",
    line: "In a Marimekko chart, the width of a column means something too.",
    shape: "weave",
    live: { heading: "World Heritage sites in four countries", text: "A wider column means the country has more sites. The blocks inside show how many are natural and how many are cultural." },
    read: {
      paragraphs: [
        "It starts as a stacked column chart. Every column is split into its parts, and each part takes its share of the height.",
        "Then the columns change their width. A group with a bigger share of the total gets a wider column. So the area of a block is its share of everything.",
        "A shop that sells three kinds of computers can see two things at once: how much of its sales comes from laptops, and which brand leads among them.",
      ],
    },
    use: [
      ["Markets by size and by brand", "The width is the size of the market, and the blocks are the brands in it."],
      ["Money across regions", "See which region holds most of an investment, and what it is spent on."],
      ["Groups with different parts", "The parts don't have to be the same in every column."],
    ],
    avoid: [
      ["The totals don't matter", "Give all columns the same width.", "100-stacked-column"],
      ["You show change over time", "Stacked areas follow the parts from year to year.", "stacked-area"],
      ["You have many small parts", "A tree map uses the space better.", "tree-map"],
    ],
    tips: [
      ["Order the columns by width", "The biggest group comes first, and the eye follows."],
      ["Keep one color for one name", "A brand that appears in two columns has the same color in both."],
      ["Label the shares", "Heights in different columns are hard to compare without a number."],
    ],
  },
  {
    slug: "multi-level-pie-chart",
    chart: "multi-level-pie",
    docs: ["charts", "sunburst"],
    description: "How a multi-level pie chart shows a total and its parts in rings, with ideas for where to use one and a live example to open.",
    heading: "A pie that answers the next question",
    line: "A multi-level pie splits a total into rings, and each ring breaks down the one inside it.",
    shape: "ring",
    live: { heading: "The length of every human chromosome", text: "The inner ring holds the groups. The outer ring gives each chromosome a slice as long as its DNA." },
    read: {
      paragraphs: [
        "Start in the middle, with the total. The first ring divides it into groups. The next ring divides each group again, right beside its parent.",
        "Say a web agency pays for ads. The middle is all of the clicks. The first ring shows which service they were for, and the outer ring shows which ad brought them. One look tells the agency where its money works.",
      ],
    },
    use: [
      ["Two or three levels", "A travel site can show its income by product, and then by class of ticket."],
      ["The share of each part matters", "Every slice keeps its share of the whole."],
      ["A structure without numbers", "Give every slice the same size, and the rings become a picture of a team."],
    ],
    avoid: [
      ["You have more than three levels", "A sunburst is made for deeper data.", "sunburst"],
      ["There are many small items", "Boxes hold more than rings do.", "tree-map"],
      ["You show who reports to whom", "An org chart has room for names.", "org-chart"],
    ],
    tips: [
      ["Color by group", "Give a group one color, and its parts lighter shades of it."],
      ["Join the small slices", "Put the smallest ones together as \"Other\"."],
      ["Use the tooltip", "Labels rarely fit in the outer ring. The tooltip can hold the name and the share."],
    ],
  },
  {
    slug: "pie-and-doughnut-charts",
    chart: "pie-chart",
    docs: ["charts", "pie-and-doughnut"],
    description: "When a pie or a doughnut chart works well, and when bars are the better choice. Judge for yourself on a live chart of real data.",
    heading: "Good for one question: how much of the whole?",
    line: "A pie chart divides a total into slices. Used for the right data, few charts are faster to read.",
    shape: "ring",
    live: { heading: "What is Earth's crust made of?", text: "Oxygen alone is almost half of its weight. You can see that without reading a number." },
    read: {
      paragraphs: [
        "The whole circle is the total, and each slice is one part of it. People see at once whether a slice is more than a half or less than a quarter.",
        "That is also the limit of a pie. It answers questions about shares. For questions about amounts, a column answers faster.",
      ],
    },
    more: [
      {
        kind: "text",
        id: "doughnut",
        heading: "Pie or doughnut?",
        paragraphs: [
          "A doughnut chart is a pie with a hole in it, and you read both in the same way. The hole is useful. It can hold the total, or the value of the slice you point at.",
          "Pick the doughnut when the total is part of the message. Pick the pie when the chart is small.",
        ],
        link: { label: "See a doughnut chart", href: chartHref({ slug: "donut-chart" }) },
      },
    ],
    use: [
      ["The parts make a whole", "The shares add up to 100 percent, and nothing is counted twice."],
      ["There are few parts", "Up to about six slices stay easy to tell apart."],
      ["A rough share is enough", "The results of a survey are a good example. Half said yes, and that is the news."],
    ],
    avoid: [
      ["The slices are close in size", "Bars show which of two similar values is larger.", "bar-chart"],
      ["You compare two totals", "Put two stacked columns side by side.", "100-stacked-column"],
      ["The values change with time", "Follow each part with stacked areas.", "stacked-area"],
    ],
    tips: [
      ["Begin at the top", "Put the largest slice first, from twelve o'clock."],
      ["Join the smallest slices", "Call them \"Other\", and list them in a table if people need them."],
      ["Write on the slices", "A label beside its slice is quicker to read than a legend."],
    ],
  },
  {
    slug: "radar-chart",
    chart: "radar",
    docs: ["charts", "radar"],
    description: "How to read a radar chart, and the three ways it can mislead people. Learn to spot them on a live chart of real data.",
    heading: "Compare the shape of two things",
    line: "A radar chart draws many scores around a center, so each item gets an outline of its own.",
    shape: "orbit",
    live: { heading: "Two decathlon world records", text: "Each axis is one event. Ashton Eaton's shape reaches further in the races, and Kevin Mayer's in the throws." },
    read: {
      paragraphs: [
        "Each axis is one quality, and they all start from the center. The further out a point lies, the higher the score. A line joins the points of one item into a shape.",
        "Look at the whole shape first. A round one is good at everything. One with a spike has a clear strength. Then see where two shapes part.",
        "You may know it under another name. People also call it a spider chart or a web chart.",
      ],
    },
    more: [
      {
        kind: "points",
        id: "mislead",
        heading: "Three ways it can mislead",
        items: [
          { title: "The filled area looks like a score", text: "It grows faster than the values do. Read the outline, not the surface." },
          { title: "Neighbors look related", text: "Two axes sit side by side only because of the order you chose." },
          { title: "Distances are hard to judge", text: "You see which point is further out, but not by how much. Show the values as well." },
        ],
      },
    ],
    use: [
      ["Skills in a team", "Set a person's skills against what a role needs, and plan the training from the gaps."],
      ["Products side by side", "Two phones scored on the same qualities show where each one wins."],
      ["Many qualities at once", "Eight columns for each item look crowded. One outline doesn't."],
    ],
    avoid: [
      ["You need exact differences", "Grouped bars put the values next to each other.", "multi-series-bar"],
      ["You have many items", "A heat map has a row for each.", "heat-map"],
      ["The units differ", "Turn them into scores first, or draw one chart for each unit."],
    ],
    tips: [
      ["Use five to eight axes", "With fewer there is no shape, and with many more it gets crowded."],
      ["Keep one scale", "Every axis should run from the same lowest value to the same highest one."],
      ["Show two or three items", "Use light fills, or no fill at all, so every outline stays visible."],
    ],
  },
  {
    slug: "sankey-diagram",
    chart: "sankey-diagram",
    docs: ["charts", "sankey"],
    description: "How a Sankey diagram shows where energy or money goes, and when a simpler chart is enough. Follow the flows in a live one.",
    heading: "Follow it from start to finish",
    line: "A Sankey diagram shows where something comes from and where it ends up.",
    shape: "rope",
    live: { heading: "How all 28 men of the Endurance survived", text: "Every band's width is a number of men. Shackleton's crew split up to fetch help, and all of them came home." },
    read: {
      paragraphs: [
        "The blocks are places or stages. The bands between them are flows. A band twice as wide carries twice as much.",
        "Your eye goes to the widest band first. That is why the chart works so well for losses. If half of the energy leaves as heat, nobody can miss it.",
        "It also checks your data for you. What flows into a block should flow out of it again. If it doesn't, a number is missing.",
      ],
    },
    use: [
      ["Energy and materials", "See what goes into a machine or a country, and what gets lost on the way."],
      ["Money", "Follow each source of income to what it pays for."],
      ["Visitors", "See which pages people came from, and where they went next."],
    ],
    avoid: [
      ["Flows go both ways", "A chord diagram shows what each side sends.", "chord-diagram"],
      ["There is one path", "A funnel is enough when people only stay or leave.", "funnel"],
      ["All flows are about equal", "Bars show small differences better.", "bar-chart"],
    ],
    tips: [
      ["Tell people what to look for", "Put the main point in the caption, because many will see this chart for the first time."],
      ["Color one flow", "Give the path you talk about a strong color, and keep the rest pale."],
      ["Mind the direction", "Left to right suits a wide screen. On a phone, top to bottom fits better.", "vertical-sankey"],
    ],
  },
  {
    slug: "spark-charts",
    chart: "sparkline",
    docs: ["charts", "sparklines"],
    description: "Meet the three kinds of spark chart, and learn how to use them in tables and dashboards. See each trend at a glance in a live demo.",
    heading: "A chart the size of a word",
    line: "A spark chart puts the history of a number right beside it.",
    shape: "sound",
    live: { heading: "The lynx is back", text: "The number of Iberian lynx in the wild, year by year. It more than doubled between 2020 and 2024." },
    read: {
      paragraphs: [
        "\"10,000 visitors this month\" says little on its own. Is that a good month? A small line beside the number answers it, because it shows the months before.",
        "Edward Tufte gave these charts their name. He wanted graphics that sit inside a sentence, as small and as natural as a word. That is why they have no axes.",
      ],
    },
    more: [
      {
        kind: "points",
        id: "kinds",
        heading: "Three kinds",
        items: [
          { title: "Sparkline", text: "A tiny line, for values that move all the time. Website visits are a good example.", link: { label: "See the demo", href: chartHref({ slug: "sparkline" }) } },
          { title: "Spark column", text: "Tiny columns, for amounts you compare. Think of the income of every month.", link: { label: "See the demo", href: chartHref({ slug: "spark-column" }) } },
          { title: "Win/loss", text: "Up for a win and down for a loss. A flat mark is a draw.", link: { label: "See the demo", href: chartHref({ slug: "win-loss" }) } },
        ],
      },
    ],
    use: [
      ["In a table", "One line in every row shows how each product or shop is doing."],
      ["Beside a big number", "A dashboard tile with a trend tells more than the number alone."],
      ["Many trends at once", "Twenty small lines take less space than one large chart."],
    ],
    avoid: [
      ["People need the values", "Use a line chart with its axes.", "line-chart"],
      ["You set series against each other", "Put them in one chart.", "multi-series-line"],
      ["There is a target", "A bullet graph has a mark for it.", "bullet-graph"],
    ],
    tips: [
      ["Make it wide and low", "A line is easiest to judge when its slopes are near 45 degrees. The rule comes from William Cleveland's work on graphs."],
      ["Mark a few points", "Color the highest and the lowest, or the first and the last."],
      ["Watch the scales", "Lines in one column of a table look comparable. If each has its own scale, say so."],
    ],
  },
  {
    slug: "sunburst-chart",
    chart: "sunburst",
    docs: ["charts", "sunburst"],
    description: "How a sunburst chart shows data with many levels, and how it differs from a tree map and a multi-level pie. Open the rings live.",
    heading: "Every level of a hierarchy, ring by ring",
    line: "A sunburst chart starts with the whole in the middle, and each ring goes one level deeper.",
    shape: "bloom",
    live: { heading: "The 206 bones of an adult", text: "The skeleton splits into two groups, and then into regions of the body. More than half of our bones are in the limbs." },
    read: {
      paragraphs: [
        "Each ring is one level. A slice sits outside its parent, and never reaches past it. So you can trace any slice back to the middle.",
        "The width of a slice is its share of the parent. A slice that fills half of its parent is half of that group.",
      ],
    },
    more: [
      {
        kind: "table",
        id: "compare",
        heading: "Sunburst or tree map?",
        text: "Both show data with levels. They are good at different things.",
        head: ["", "Sunburst", "Tree map"],
        rows: [
          ["Best at", "The levels, and how they connect", "The sizes, and which is biggest"],
          ["Deeper levels", "Outer rings have more room", "Inner boxes get smaller"],
          ["Many items", "Slices get thin", "Small boxes still fit"],
          ["You read size by", "Angle", "Area"],
        ],
        link: { label: "Read the tree map guide", href: guideHref("chart-primers", "treemap-chart") },
      },
    ],
    use: [
      ["Paths through a website", "The middle is where people arrive. Each ring is their next page."],
      ["Files and folders", "See which part of a program takes up the most room."],
      ["Where money comes from", "Go from a company to its regions, and then to single shops."],
    ],
    avoid: [
      ["There is only one level", "A pie chart says the same with less.", "pie-chart"],
      ["You compare sizes closely", "Bars are easier to judge than angles.", "bar-chart"],
      ["There are hundreds of items", "A tree map keeps small ones visible.", "tree-map"],
    ],
    tips: [
      ["Stop at three or four rings", "Let a click open the next level instead."],
      ["One color for each branch", "Lighter shades further out keep a family together."],
      ["Label the inner rings", "They have the space. Leave the outer ones to the tooltip."],
    ],
  },
  {
    slug: "treemap-chart",
    chart: "tree-map",
    docs: ["charts", "treemap"],
    description: "How a tree map fits a large hierarchy into a small space, and what it can't show. Explore a live tree map of real data first.",
    heading: "A thousand items in one rectangle",
    line: "A tree map fills a rectangle with boxes, and a bigger box means a bigger value.",
    shape: "weave",
    live: { heading: "The known moons of every planet", text: "Every box is a planet, in a group with others of its kind. Saturn has more moons than all the rest together." },
    read: {
      paragraphs: [
        "A box can hold smaller boxes. The outer ones are groups, and the inner ones are the items in them. The biggest come first, so your eye starts with what matters most.",
        "Size is one number. Color can be a second one. A shop can size each product by its sales, and color it by how much those sales grew. A large box in a warning color is worth a meeting.",
      ],
    },
    use: [
      ["Many items in little space", "Hundreds of products or shares fit on a screen, and none is left out."],
      ["Two numbers for each item", "A market map shows the size of a company, and its color is the change today.", "market-map"],
      ["People who want to go deeper", "A click on a group opens it and fills the chart with its items."],
    ],
    avoid: [
      ["Some values are negative", "A box can't be smaller than nothing. Use columns that go below zero.", "negative-columns"],
      ["The levels are the story", "A sunburst shows them more clearly.", "sunburst"],
      ["You compare a few items", "Bars are more exact.", "bar-chart"],
    ],
    tips: [
      ["Keep the levels few", "Two are easy to read. Let a click open the third."],
      ["Choose a calm middle", "When color shows change, use a pale color for zero and two strong ones for the ends."],
      ["Skip the small labels", "Name the boxes that have room. The tooltip names the others."],
    ],
  },
  {
    slug: "waterfall-chart",
    chart: "waterfall",
    docs: ["charts", "waterfall"],
    description: "How a waterfall chart explains the way from one total to another, and how to color it. Walk through a live one, step by step.",
    heading: "Explain what changed in between",
    line: "A waterfall chart goes from a first number to a last one, step by step.",
    shape: "stairs",
    live: { heading: "What replaced coal in Britain's power?", text: "The first column is the electricity made in 2012, and the last is 2025. The steps between them show what each source gained or lost." },
    read: {
      paragraphs: [
        "The first and the last column stand on the ground, because they are totals. The ones between them float. Each starts where the one before it ended.",
        "Two colors tell you the direction. One is for steps up, and the other for steps down. The longest step is what changed the total most.",
        "In finance it is often called a bridge chart, because it joins two totals.",
      ],
    },
    use: [
      ["From income to profit", "Start with what came in, and take off each cost until the profit is left."],
      ["Stock in a shop", "Begin with the shirts on the shelf. Subtract the damaged ones, and add those you could repair."],
      ["Contracts through a year", "New ones push the total up, and finished ones bring it down."],
    ],
    avoid: [
      ["The parts don't add up", "Use plain columns for values that have nothing to do with each other.", "column-chart"],
      ["You look ahead", "A line with a forecast shows where things are going.", "line-chart"],
      ["You only care about the shares", "A pie shows what a total is made of.", "pie-chart"],
    ],
    tips: [
      ["Give totals a color of their own", "People then find the start and the end at once."],
      ["Add subtotals", "With many steps, stop halfway and show where you are."],
      ["Join the small steps", "Ten tiny changes say less than one called \"Other\"."],
    ],
  },
  {
    slug: "zoom-charts",
    chart: "zoom-line",
    docs: ["charts", "zoom-line"],
    description: "How zoom line and zoom scatter charts keep thousands of points readable, and when you need one. Zoom into real data yourself.",
    heading: "Show it all, then look closer",
    line: "A zoom chart draws thousands of points, and lets people open the part they want.",
    shape: "sound",
    live: { heading: "Sunspots, month by month", text: "Drag across a few years to open them. The numbers come from two observatories, so you can check one against the other." },
    read: {
      heading: "How it works",
      paragraphs: [
        "The first view shows everything, and that is where people see the trend. Then they drag across a stretch, and the chart opens it. They can go on until they reach single points, and step back at any time.",
        "A chart that scrolls holds as many points, but it only ever shows one piece. By the time you reach the end, you have forgotten the start.",
        "A zoom line has one more trick. You can pin a stretch, then slide it along the rest to compare the two.",
      ],
    },
    more: [
      {
        kind: "points",
        id: "kinds",
        heading: "Two kinds",
        items: [
          { title: "Zoom line", text: "For values that follow each other in time, such as visits for every day of a year.", link: { label: "See the demo", href: chartHref({ slug: "zoom-line" }) } },
          { title: "Zoom scatter", text: "For the link between two numbers, when there are too many points for a plain scatter chart.", link: { label: "See the demo", href: chartHref({ slug: "zoom-scatter" }) } },
        ],
      },
    ],
    use: [
      ["Many points", "A year of daily values, or the readings of a machine for every minute."],
      ["The trend and the detail both matter", "One chart answers \"how was the year?\" and \"what happened on Tuesday?\"."],
      ["Something hides in a crowd", "Open the thick part of a scatter chart, and see the single points."],
    ],
    avoid: [
      ["You have a few dozen points", "A plain line shows them all.", "line-chart"],
      ["The units differ", "Use the zoom line with a second axis.", "zoom-line-dual-axis"],
      ["There are millions of points", "FusionStock regroups them as you zoom.", "large-time-series"],
    ],
    tips: [
      ["Say that it zooms", "Nothing about a line tells people to drag it. Add a short note under the caption."],
      ["Open on the whole", "Start with the full range, so people know where they are."],
      ["Draw few series", "Two or three lines are enough when each has thousands of points."],
    ],
  },
];

export const CHART_GUIDES: readonly WebsitePage[] = guidePages("chart-primers", GUIDES.map(chartGuide));
