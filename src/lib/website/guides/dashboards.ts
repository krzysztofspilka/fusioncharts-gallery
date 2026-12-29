import { chartHref } from "@/lib/catalog";
import { dashboardHref } from "@/lib/dashboards";
import { ROUTES } from "@/lib/routes";
import { guideHref, guidePages, type Guide } from "@/lib/website/guides/shared";
import { docs } from "@/lib/website/links";
import type { Action, WebsitePage } from "@/lib/website/types";

/** The guides to planning and building a dashboard, and what two companies learned from theirs. */

const DASHBOARDS: Action = { label: "Explore the dashboards", href: ROUTES.dashboards };
const CLOSING: WebsitePage["closing"] = { heading: { first: "See it", second: "at work" }, line: "Our live dashboards show their charts and their code.", action: DASHBOARDS };
const guide = (slug: string, label: string): Action => ({ label, href: guideHref("dashboard-primers", slug) });

const GUIDES: readonly Guide[] = [
  {
    slug: "conceptualizing-an-effective-business-dashboard",
    description: "How to plan a business dashboard in three layers, from the overview down to a single order, before you draw the first chart.",
    hero: {
      heading: "Plan the dashboard before you draw it",
      line: "People don't want all the data. They want the right piece at the right moment.",
      shape: "stairs",
      actions: [{ label: "See the three layers", href: "#layers" }, DASHBOARDS],
    },
    parts: [
      {
        kind: "points",
        id: "layers",
        heading: "Three layers",
        text: "Wayne Eckerson, who writes about business dashboards, describes them as layers. Each one answers a different question.",
        items: [
          { title: "Overview: is everything all right?", text: "A few charts show how the business is doing. Most days, people stop here." },
          { title: "Analysis: where is the problem?", text: "Split the number by region or by product. The part that fell stands out." },
          { title: "Detail: what happened?", text: "The single orders behind the number. This is where people find the cause." },
        ],
      },
      {
        kind: "text",
        id: "example",
        heading: "From a warning to its cause",
        paragraphs: [
          "Say the overview shows that fewer orders arrive on time. A click opens the same number by warehouse, and one of them is far behind. Another click lists its late orders. They all left with the same carrier.",
          "It took three screens and two clicks. No one had to ask for a report.",
        ],
        link: { label: "Click through a live one", href: dashboardHref("revenue-drilldown") },
      },
      {
        kind: "points",
        id: "ask",
        heading: "Ask this first",
        items: [
          { title: "Who will use it?", text: "A manager looks once a day. Someone in support looks all day long." },
          { title: "What will they decide?", text: "If a chart doesn't help with a decision, leave it out." },
          { title: "Where does the data live?", text: "Find out who owns each source, and how often it changes." },
          { title: "What does good look like?", text: "Every number needs a target or a past value beside it." },
        ],
      },
    ],
    closing: CLOSING,
  },
  {
    slug: "ten-commandments-of-designing-information-dashboard",
    description: "Ten short rules for a dashboard people keep using, from knowing the reader to putting related charts together.",
    hero: {
      heading: "Ten rules for a good dashboard",
      line: "Go through them before you start, and once more before you ship.",
      shape: "book",
      actions: [{ label: "See the ten rules", href: "#rules" }, guide("conceptualizing-an-effective-business-dashboard", "Plan it in layers")],
    },
    parts: [
      {
        kind: "points",
        id: "rules",
        heading: "The rules",
        items: [
          { title: "Know your reader", text: "Talk to the people who will use it. Build what they need, and not what is easy to show." },
          { title: "Keep it simple", text: "One look should be enough to see how things are." },
          { title: "Give it a purpose", text: "Write down in one sentence what the dashboard is for. Drop what doesn't fit." },
          { title: "Meet the date", text: "Ship a small one on time. You can add to it once people use it." },
          { title: "Get the data right", text: "One wrong number, and people stop trusting the rest. Show units and labels too." },
          { title: "Use color with care", text: "Keep strong colors for what needs attention." },
          { title: "Pick the right chart", text: "Columns compare, and lines show time. A pie shows shares.", link: { label: "Choose a chart", href: guideHref("charting-best-practices", "selecting-the-right-chart-type-for-your-data") } },
          { title: "Warn people early", text: "Don't wait for them to notice. Send an alert when a number leaves its range." },
          { title: "Give context", text: "Show the target or last year's value. Let people click for the detail.", link: { label: "Design a drill-down", href: guideHref("charting-best-practices", "drill-down-interface") } },
          { title: "Keep related things together", text: "People forget a number when they scroll. Put the charts they compare side by side." },
        ],
      },
    ],
    closing: CLOSING,
  },
  {
    slug: "google-analytics-dashboard",
    description: "How to build a responsive dashboard with CSS grid and FusionCharts, and show new dates without a reload. With the code to copy.",
    hero: {
      heading: "One dashboard for every screen",
      line: "Let the page place the charts. Each chart fills the space it gets.",
      shape: "weave",
      actions: [{ label: "Get the code", href: "#code" }, docs("dashboards", "overview")],
    },
    parts: [
      {
        kind: "text",
        id: "idea",
        heading: "The idea",
        paragraphs: [
          "A dashboard works best when people see all of it at once. That is easy on a desk, and hard on a phone. The answer is a layout that moves its charts by itself.",
          "It takes two things. The page has a grid that decides how many charts fit in a row. The charts have a width of 100 percent, so they follow the grid.",
          "Here we use CSS grid, which every current browser has. If your app already uses a framework with a grid, such as Bootstrap, use that one. The charts don't mind.",
        ],
      },
      {
        kind: "code",
        id: "code",
        heading: "Build it",
        text: "Start with the page, then draw the charts in it. The last tab shows how to load other dates.",
        samples: [
          {
            label: "Page",
            lead: "On a phone, the charts stand under each other. From 700 pixels on, two of them share a row.",
            lang: "html",
            code: `<style>
  .dashboard {
    display: grid;
    gap: 16px;
    grid-template-columns: minmax(0, 1fr);
  }
  @media (min-width: 700px) {
    .dashboard {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .wide {
      grid-column: 1 / -1;
    }
  }
</style>

<div class="dashboard">
  <div class="wide" id="visitors"></div>
  <div id="devices"></div>
  <div id="pages"></div>
</div>`,
          },
          {
            label: "Charts",
            lead: "Every chart gets a width of 100%, so it redraws itself when its box changes size.",
            lang: "js",
            code: `import FusionCharts from "fusioncharts";
import Charts from "fusioncharts/fusioncharts.charts";
import NovaLight from "fusioncharts/themes/fusioncharts.theme.nova-light";

Charts(FusionCharts);
NovaLight(FusionCharts);

function draw(id, type, caption, data) {
  const chart = new FusionCharts({
    type,
    renderAt: id,
    width: "100%",
    height: "300",
    dataFormat: "json",
    dataSource: { chart: { caption, theme: "nova-light" }, data },
  });
  chart.render();
  return chart;
}

const visitors = draw("visitors", "line", "Visitors by day", [
  { label: "Mon", value: "5470" },
  { label: "Tue", value: "5938" },
  { label: "Wed", value: "6457" },
]);
draw("devices", "doughnut2d", "Visitors by device", [
  { label: "Phone", value: "11200" },
  { label: "Computer", value: "6665" },
]);
draw("pages", "bar2d", "Most visited pages", [
  { label: "Home", value: "9120" },
  { label: "Pricing", value: "4310" },
]);`,
          },
          {
            label: "New dates",
            lead: "When people pick another date, load its numbers and give them to the chart. It moves to the new values.",
            lang: "js",
            code: `document.querySelector("#from").addEventListener("change", async (event) => {
  const response = await fetch(\`/api/visitors?from=\${event.target.value}\`);
  const data = await response.json();

  visitors.setJSONData({ ...visitors.getJSONData(), data });
});`,
          },
        ],
        link: docs("dashboards", "overview", "Read about dashboards in the docs"),
      },
      {
        kind: "points",
        id: "small",
        heading: "On a small screen",
        items: [
          { title: "Put the main chart first", text: "On a phone, the top of the page is all people see. Start with the number they came for." },
          { title: "Swap columns for bars", text: "Names under narrow columns run into each other. Beside a bar they have room.", link: { label: "See a bar chart", href: chartHref({ slug: "bar-chart" }) } },
          { title: "Drop what isn't needed", text: "A legend with one entry takes space and says nothing." },
        ],
      },
    ],
    closing: CLOSING,
  },
  {
    slug: "collaboration-dashboard",
    description: "How to let people comment on a point in a chart, right on the dashboard, and which FusionCharts features make it work.",
    hero: {
      heading: "Talk about the data where it is",
      line: "Questions about a chart end up in email. Put them on the chart.",
      shape: "knot",
      actions: [{ label: "See how it works", href: "#build" }, docs("interactivity", "events")],
    },
    parts: [
      {
        kind: "text",
        id: "problem",
        heading: "The problem",
        paragraphs: [
          "Someone notices that sales jumped in August. They take a screenshot, and send it around with a question. The answer comes back by email.",
          "A month later, no one can find it. A new colleague who asks the same question starts again from nothing.",
          "The answer belongs beside the number. When anyone opens the dashboard, they should see that August has a story, and be able to read it.",
        ],
      },
      {
        kind: "points",
        id: "needs",
        heading: "What people need",
        items: [
          { title: "See what is known", text: "A mark on the point shows that someone has written about it." },
          { title: "Ask on the spot", text: "A click on the point opens the comments. It should feel like any chat they already use." },
          { title: "Look closer", text: "People can open the detail before they ask." },
          { title: "Keep it", text: "Comments stay with the data, so everyone who can see the dashboard can read them." },
        ],
      },
      {
        kind: "points",
        id: "build",
        heading: "How to build it",
        text: "We built one with a column chart and a combination chart. Three features did most of the work.",
        items: [
          { title: "Events", text: "The chart tells your code which point someone clicked. Your code opens the comments for it.", link: docs("interactivity", "events", "Read about events") },
          { title: "Annotations", text: "Draw a small mark with the number of comments right on the chart.", link: docs("customization", "annotations", "Read about annotations") },
          { title: "Themes", text: "One theme gives every chart the same look, so the marks stand out.", link: docs("themes", "overview", "Read about themes") },
        ],
      },
      {
        kind: "text",
        id: "store",
        heading: "Where to keep the comments",
        paragraphs: ["For a first try, the browser's own storage is enough. For a team, save them in your database. Store the name of the chart and the label of the point with each one. When the chart opens, load them and draw the marks."],
      },
    ],
    closing: CLOSING,
  },
  {
    slug: "how-cleartrip-tracks-payment-failure-in-milliseconds",
    description: "How the travel site Cleartrip used four live dashboards to watch its bookings and catch failed payments as they happened.",
    hero: {
      heading: "How Cleartrip caught failed payments in milliseconds",
      line: "The travel site used four dashboards, and FusionCharts drew them.",
      shape: "rope",
      actions: [{ label: "See the four dashboards", href: "#dashboards" }, { label: "Read customer stories", href: ROUTES.customers }],
    },
    parts: [
      {
        kind: "text",
        id: "why",
        heading: "Why they watched every step",
        paragraphs: [
          "A trip on Cleartrip starts with a search. The traveler picks a flight or a hotel, and then pays. If any step fails, the booking is lost.",
          "So the analytics team watched the whole path, all day long. When we wrote this story, they showed us the four dashboards they used.",
        ],
      },
      {
        kind: "points",
        id: "dashboards",
        heading: "Four dashboards, one path",
        items: [
          { title: "How is today going?", text: "Bars compared today's bookings with yesterday and with last week. A dotted part showed where the day would probably end." },
          { title: "What did we expect?", text: "A light band showed the forecast for every hour. A darker line showed the real bookings, and most of the time it stayed inside." },
          { title: "When did it start?", text: "A chart set each half hour against the same time last week, in green or red. It showed the moment things went wrong." },
          { title: "Which payments fail?", text: "The last one listed failed payments from the past two hours. A new one appeared within milliseconds." },
        ],
      },
      {
        kind: "text",
        id: "color",
        heading: "Colors that call for attention",
        paragraphs: [
          "The forecast also set the colors of the first dashboard. Green meant better than expected, and orange meant worse. Gray meant all was as planned.",
          "One morning a new version of the website went live, and bookings dropped within the hour. The bars turned orange, and the team knew where to look.",
        ],
      },
      {
        kind: "points",
        id: "lessons",
        heading: "What you can take from it",
        items: [
          { title: "Choose what is live", text: "Data in real time costs effort. Keep it for the numbers your income depends on." },
          { title: "Never show a number alone", text: "Today means more beside yesterday, and more still beside the forecast." },
          { title: "Join your sources", text: "The payment data came from another system. Seeing it beside the bookings showed the cause." },
        ],
        link: { label: "See a live chart that updates", href: chartHref({ slug: "realtime-line" }) },
      },
    ],
    closing: CLOSING,
  },
  {
    slug: "server-density-dashboard",
    description: "What the makers of Server Density learned when they added dashboards to a tool that watches servers, told as lessons you can use.",
    hero: {
      heading: "What Server Density learned from its dashboards",
      line: "The company made a tool that watches websites and servers. We asked how its dashboards came about.",
      shape: "columns",
      actions: [{ label: "Read what they learned", href: "#learned" }, { label: "See an operations dashboard", href: dashboardHref("ops-center") }],
    },
    parts: [
      {
        kind: "text",
        id: "before",
        heading: "From alerts to an overview",
        paragraphs: [
          "At first, people opened Server Density when something had already gone wrong. An alert came in, and they went looking through the graphs.",
          "Dashboards changed that. A team could see a bad trend and act on it before it became a problem.",
        ],
      },
      {
        kind: "points",
        id: "learned",
        heading: "What they learned",
        items: [
          { title: "Let people arrange it", text: "Their users knew their own systems best. Everyone could move the parts of a dashboard into the order they liked." },
          { title: "Allow more than one", text: "A team needs several dashboards with names, and each person needs their own." },
          { title: "Show other services too", text: "A fault often starts at a cloud provider. With its status beside your own numbers, you know whose problem it is." },
          { title: "Put it on the wall", text: "On a screen in the office, the whole team sees a change. It no longer depends on one person who has the right page open." },
          { title: "Build a base that can grow", text: "They started with a layout that could take new parts later, because they knew requests would come." },
        ],
      },
      {
        kind: "text",
        id: "result",
        heading: "Did it pay off?",
        paragraphs: ["They were careful with their answer, because many things changed in those months. But they saw more people move to a paid plan after the dashboards arrived."],
      },
    ],
    closing: CLOSING,
  },
];

export const DASHBOARD_GUIDES: readonly WebsitePage[] = guidePages("dashboard-primers", GUIDES);
