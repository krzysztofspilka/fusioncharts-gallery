import { chartHref } from "@/lib/catalog";
import { ROUTES } from "@/lib/routes";
import { CLOSING, guideHref, guidePages, type Guide } from "@/lib/website/guides/shared";
import { docs } from "@/lib/website/links";
import type { Action, WebsitePage } from "@/lib/website/types";

/** The guides to choosing a chart, and to making one that is easy to read. */

const demo = (slug: string, label = "See the demo"): Action => ({ label, href: chartHref({ slug }) });
const guide = (slug: string, label: string): Action => ({ label, href: guideHref("charting-best-practices", slug) });

const GUIDES: readonly Guide[] = [
  {
    slug: "selecting-the-right-chart-type-for-your-data",
    description: "Start from the question you want to answer, and find the chart type that answers it best. A short guide with live examples.",
    hero: {
      heading: "Start with the question, not the chart",
      line: "Decide what people need to find out. The right chart follows from that.",
      shape: "bloom",
      actions: [{ label: "Find your question", href: "#questions" }, docs("getting-started", "choose-a-chart")],
    },
    parts: [
      {
        kind: "points",
        id: "questions",
        heading: "What do you want to show?",
        text: "The first three cover most charts at work.",
        items: [
          { title: "Which one is bigger?", text: "Compare things with columns or bars. This is the most common chart, and the easiest to read.", link: demo("column-chart", "See a column chart") },
          { title: "Is it going up or down?", text: "Follow time with a line. Fill the space under it when the amount matters too.", link: demo("line-chart", "See a line chart") },
          { title: "What is it made of?", text: "Show the parts of a total with a pie. If the parts add and subtract, use a waterfall.", link: demo("pie-chart", "See a pie chart") },
          { title: "Are the two linked?", text: "Put one number on each axis, and look for a pattern in the points.", link: demo("scatter-plot", "See a scatter chart") },
          { title: "How far apart are the values?", text: "A box plot shows the spread that an average hides.", link: demo("box-plot", "See a box plot") },
          { title: "Did we reach the target?", text: "A bullet graph sets the value against its goal in very little space.", link: demo("bullet-graph", "See a bullet graph") },
          { title: "Where does it go?", text: "Use a Sankey diagram to follow money or energy from its source to its end.", link: demo("sankey-diagram", "See a Sankey diagram") },
          { title: "Where on the map?", text: "Color regions by their value when the place is part of the answer.", link: { label: "See the maps", href: ROUTES.maps } },
        ],
      },
      {
        kind: "live",
        id: "live",
        slug: "bar-chart",
        heading: "Which mammal sleeps the most?",
        text: "The question is about size, so bars answer it. They are sorted, and lie flat to give the names room.",
        link: demo("bar-chart", "See the data and the code"),
      },
      {
        kind: "points",
        id: "choices",
        heading: "Small choices that help",
        items: [
          { title: "Columns or bars?", text: "They do the same job. Long names fit better beside a bar than under a column." },
          { title: "Line or area?", text: "If you aren't sure, take the line. Sharp jumps are hard on the eye when they are filled in." },
          { title: "Too many slices?", text: "Above six, join the smallest ones and call them \"Other\"." },
        ],
      },
    ],
    closing: { heading: { first: "Know the question?", second: "See the charts" }, line: "Every type has a live demo with its code.", action: { label: "Browse all charts", href: ROUTES.charts } },
  },
  {
    slug: "5-tips-for-writing-chart-captions",
    description: "Five tips for a chart caption that people understand at a glance, with examples to copy for your own reports and dashboards.",
    hero: {
      heading: "Say what the chart shows, in one line",
      line: "The caption is what people read first. A clear one saves them from working it out.",
      shape: "book",
      actions: [{ label: "See the five tips", href: "#tips" }, docs("customization", "titles")],
    },
    parts: [
      {
        kind: "points",
        id: "tips",
        heading: "Five tips",
        items: [
          { title: "Name what you measured", text: "\"Sales\" could mean money or boxes. \"Revenue by region\" can't be misread." },
          { title: "Give the unit", text: "Say whether the numbers are dollars or thousands of dollars. The subtitle is a good place for it." },
          { title: "Give the period", text: "A trend means little without its dates. Add the year, or the first month and the last." },
          { title: "Cut the small words", text: "A caption isn't a full sentence. It is quicker to read without \"the\" and \"a\"." },
          { title: "Leave out the praise", text: "\"Amazing\" tells people how to feel. Let the numbers do it." },
        ],
      },
      {
        kind: "table",
        id: "examples",
        heading: "Before and after",
        head: ["Before", "After"],
        rows: [
          ["Sales", "Monthly revenue in Europe"],
          ["The annual revenue of the last two years", "Annual revenue, 2025 and 2026"],
          ["Amazing growth in sign-ups", "Sign-ups by month"],
          ["Q3 numbers", "Orders shipped, July to September"],
        ],
      },
      {
        kind: "code",
        id: "code",
        heading: "The settings",
        text: "Put the main words in the caption, and the unit and the period under it.",
        samples: [
          {
            label: "JSON",
            lead: "This goes in the chart's data source.",
            lang: "json",
            code: `{
  "chart": {
    "caption": "Monthly revenue in Europe",
    "subCaption": "2026, in thousands of US dollars",
    "numberPrefix": "$",
    "numberSuffix": "K"
  }
}`,
          },
        ],
        link: docs("customization", "titles", "Read about titles in the docs"),
      },
    ],
    closing: CLOSING,
  },
  {
    slug: "6-usability-tips-for-charts",
    description: "Six simple changes that make any chart easier to understand, with live examples so you can see the difference for yourself.",
    hero: {
      heading: "Six ways to make a chart easier to read",
      line: "None of them needs new data. Most take one setting.",
      shape: "columns",
      actions: [{ label: "See the six tips", href: "#tips" }, guide("advanced-chart-usability-tips", "Read three more")],
    },
    parts: [
      {
        kind: "points",
        id: "tips",
        heading: "Six tips",
        items: [
          { title: "Write a full caption", text: "Say what the chart measures, and in which unit. People shouldn't need the axis to find out.", link: guide("5-tips-for-writing-chart-captions", "Read about captions") },
          { title: "Sort the values", text: "Put the biggest first, unless the labels are dates. The best and the worst are then easy to find.", link: demo("bar-chart") },
          { title: "Make room for labels", text: "Turn long labels a little, or switch to bars. If they are months, you can leave out every second one.", link: demo("rotated-labels") },
          { title: "Move details to the tooltip", text: "Orders fell in September because a new shop opened nearby. That belongs in the tooltip, not on the chart.", link: docs("customization", "tooltips", "Read about tooltips") },
          { title: "Draw the target", text: "A line at the target turns \"we sold this much\" into \"we sold enough\".", link: demo("column-with-target-line") },
          { title: "Say that it opens", text: "If a click shows more, write it under the caption. Most people won't try it on their own.", link: demo("drill-down-column") },
        ],
      },
      {
        kind: "live",
        id: "live",
        slug: "column-with-target-line",
        heading: "One line changes the question",
        text: "These are the tallest known trees of five kinds. Without the line, you see which one is taller. With it, you also see which ones pass 100 meters.",
        link: demo("column-with-target-line", "See the data and the code"),
      },
    ],
    closing: CLOSING,
  },
  {
    slug: "advanced-chart-usability-tips",
    description: "Three finer touches for the charts in your reports, from rounded numbers to clear dates, with the settings that make them.",
    hero: {
      heading: "Three finer touches",
      line: "Your chart is clear already. These make it hard to misread.",
      shape: "knot",
      actions: [{ label: "See the three tips", href: "#round" }, guide("6-usability-tips-for-charts", "Start with the first six")],
    },
    parts: [
      {
        kind: "text",
        id: "round",
        heading: "Round the numbers",
        paragraphs: [
          "Nobody needs the cents in a profit of four million dollars. They make the label longer, and the point harder to see.",
          "Round to the size that people talk about. If they say \"four million\" in the meeting, the chart should say \"4M\".",
        ],
        link: docs("customization", "numbers", "Read about number formats"),
      },
      {
        kind: "text",
        id: "forecast",
        heading: "Mark what hasn't happened yet",
        paragraphs: [
          "A plan and a result look the same when both are solid columns. Give the forecast a dashed edge or a lighter fill, and nobody will mix them up.",
          "Then say what the dashes mean. A few words in the subtitle are enough.",
        ],
      },
      {
        kind: "text",
        id: "separate",
        heading: "Show where the year ends",
        paragraphs: [
          "People expect a chart of months to run from January to December. Yours may start in November and end in August.",
          "Draw a thin upright line between December and January. The data stays the same, and people see at once which months belong to which year.",
        ],
      },
      {
        kind: "code",
        id: "code",
        heading: "All three in one chart",
        samples: [
          {
            label: "JSON",
            lead: "A line divides the years, and the last column has a dashed edge. The chart rounds the values itself.",
            lang: "json",
            code: `{
  "chart": {
    "caption": "Revenue by month",
    "subCaption": "Dashed: forecast",
    "numberPrefix": "$",
    "decimals": "0",
    "showPlotBorder": "1"
  },
  "data": [
    { "label": "Nov", "value": "812400" },
    { "label": "Dec", "value": "934100" },
    { "vLine": "true", "label": "2027", "color": "#69648a" },
    { "label": "Jan", "value": "701900" },
    { "label": "Feb", "value": "748000", "dashed": "1", "alpha": "50" }
  ]
}`,
          },
        ],
        link: docs("charts", "column-and-bar", "Read about column charts"),
      },
    ],
    closing: CLOSING,
  },
  {
    slug: "drill-down-interface",
    description: "How to build a drill-down chart that people notice and never get lost in, from the first hint that it opens to the way back.",
    hero: {
      heading: "Let people go deeper without getting lost",
      line: "A drill-down chart starts simple, and opens the detail on a click.",
      shape: "orbit",
      actions: [{ label: "Try it live", href: "#live" }, docs("interactivity", "drill-down")],
    },
    parts: [
      {
        kind: "live",
        id: "live",
        slug: "drill-down-column",
        heading: "Click a column",
        text: "Each one is a century of solar eclipses. A click shows them by type, and a button takes you back.",
        link: demo("drill-down-column", "See the data and the code"),
      },
      {
        kind: "text",
        id: "plan",
        heading: "Plan the levels first",
        paragraphs: [
          "Write down the path. It may go from years to months, or from countries to shops. Two or three levels are enough for most reports.",
          "Then pick a chart for each level. Columns are good for comparing years. Once people open one year, the months inside it are a trend, so a line may suit them better.",
          "Count the items as well. A year always has twelve months, but a country can have three shops or three hundred. Leave room for the largest group.",
        ],
      },
      {
        kind: "points",
        id: "rules",
        heading: "Three rules for the design",
        items: [
          { title: "Say that it opens", text: "Put a short line under the caption, such as \"Click a year to see its months\". If the detail appears in another chart, say where." },
          { title: "Show where people are", text: "Let the caption carry the path: \"Europe, France, Paris\". For dates, \"January 2026\" says it all." },
          { title: "Keep the look", text: "Use the same colors and number formats on every level. People then read the data, and not the chart." },
        ],
      },
    ],
    closing: CLOSING,
  },
  {
    slug: "how-to-report-poor-performance",
    description: "Seven ways a chart can make bad news look good, so you can spot them in a meeting and keep your own reports honest.",
    hero: {
      heading: "How charts hide bad news",
      line: "The numbers can be right and the picture still wrong. Here is what to look for.",
      shape: "knot",
      actions: [{ label: "See the seven tricks", href: "#tricks" }, guide("6-usability-tips-for-charts", "Make a clear chart")],
    },
    parts: [
      {
        kind: "points",
        id: "tricks",
        heading: "Seven tricks to watch for",
        items: [
          { title: "A scale that is too tall", text: "Sales fell by a third, but the axis goes up to ten times their size. The drop almost disappears. Let the axis end just above the highest value." },
          { title: "A scale that starts high", text: "The reverse trick makes tiny growth look huge. Columns should always start at zero." },
          { title: "The wrong chart", text: "A weak last quarter is hard to find in a stack of four. Put the quarters side by side." },
          { title: "Only percentages", text: "Growing by 12 percent sounds better than 6. But from $1 million, 12 percent is $120,000. From $500 million, 6 percent is $30 million. Show both." },
          { title: "No target", text: "If the report shows no goal, ask what it was. A line at the target answers the question." },
          { title: "Loud decoration", text: "Heavy lines and bright backgrounds pull the eye away. The data should be the strongest thing in the chart." },
          { title: "No values", text: "If a chart leaves its numbers out, find out why. A label or a tooltip is easy to add." },
        ],
      },
      {
        kind: "text",
        id: "honest",
        heading: "If the bad news is yours",
        paragraphs: [
          "Show it plainly, and show it first. People trust a report more when it doesn't make them search.",
          "Then add what they will ask next. Mark the month when it happened, and say what you will do about it. A target line for the coming months turns bad news into a plan.",
        ],
        link: demo("column-with-target-line", "See a chart with a target line"),
      },
    ],
    closing: CLOSING,
  },
  {
    slug: "choosing-a-charting-library",
    description: "Five questions to ask before you choose a JavaScript charting library, and how FusionCharts answers each one of them.",
    hero: {
      heading: "Choose a charting library you can keep",
      line: "Ask these five questions of every library on your list, ours included.",
      shape: "orbit",
      actions: [{ label: "See the five questions", href: "#questions-to-ask" }, { label: "Compare the libraries", href: ROUTES.comparisons }],
    },
    parts: [
      {
        kind: "points",
        id: "questions-to-ask",
        heading: "Five questions",
        items: [
          { title: "Where will it run?", text: "List the browsers and devices your users have. Then list the framework you work in.", link: { label: "See our frameworks", href: `${ROUTES.docs}/frameworks` } },
          { title: "How hard is it to add?", text: "Try it before you decide. Draw one chart with your own data, and see how long it takes.", link: docs("getting-started", "quick-start", "Follow our quick start") },
          { title: "Does it have your charts?", text: "Think of next year too. You may need a map or a Gantt chart by then.", link: { label: "Browse our charts", href: ROUTES.charts } },
          { title: "Can people work with it?", text: "They will want to click for detail, and to save a chart for a report.", link: docs("export", "in-the-browser", "Read about export") },
          { title: "Who helps when you are stuck?", text: "Look at the docs first. Then find out who answers, and how soon.", link: { label: "See our support", href: ROUTES.support } },
        ],
      },
      {
        kind: "text",
        id: "why",
        heading: "Why it is worth a day",
        paragraphs: [
          "Charts end up all over a product. Changing the library later means going back to every one of them.",
          "So spend a day on it now. Build the same screen with two libraries, and let the people who will use it tell you which one is clearer.",
        ],
      },
    ],
    closing: CLOSING,
  },
];

export const PRACTICE_GUIDES: readonly WebsitePage[] = guidePages("charting-best-practices", GUIDES);
