import { chartHref } from "@/lib/catalog";
import { dashboardHref } from "@/lib/dashboards";
import { ROUTES } from "@/lib/routes";
import { guideHref, guidePages, type Guide } from "@/lib/website/guides/shared";
import { LINKS, docs } from "@/lib/website/links";
import type { Action, Point, WebsitePage } from "@/lib/website/types";

/**
 * The white papers. We have what the old pages said about each paper, and not the paper, so these pages say what is in
 * it and how to ask for it. Once we have the files, host them and link to them instead.
 */

const ask = (paper: string): Action => ({ label: "Ask for the paper", href: `${LINKS.helloMail}?subject=${encodeURIComponent(`White paper: ${paper}`)}` });
const READ: Action = { label: "See what it covers", href: "#covers" };
const practice = (slug: string) => guideHref("charting-best-practices", slug);

interface Paper {
  slug: string;
  name: string;
  description: string;
  heading: string;
  line: string;
  shape: WebsitePage["hero"]["shape"];
  about: readonly string[];
  covers: { text?: string; items: readonly Point[] };
  /** Pages of ours on the same subject. */
  next: readonly Point[];
}

const paper = ({ slug, name, description, heading, line, shape, about, covers, next }: Paper): Guide => ({
  slug,
  description,
  hero: { heading, line, shape, actions: [ask(name), READ] },
  parts: [
    { kind: "text", id: "about", heading: "What it is about", paragraphs: about },
    { kind: "points", id: "covers", heading: "What it covers", ...covers },
    { kind: "points", id: "next", heading: "Read now, right here", items: next },
  ],
  closing: { heading: { first: "Want the", second: "full paper?" }, line: "Write to us, and we'll send it to you.", action: ask(name) },
});

const GUIDES: readonly Guide[] = [
  paper({
    slug: "principles-of-data-visualization",
    name: "Principles of Data Visualization",
    description: "A white paper on why charts work: what the eye notices first, and how people see patterns. See what it covers, then ask for your copy.",
    heading: "Why we understand charts so quickly",
    line: "A white paper on what the eye and the mind do with a picture of data.",
    shape: "sound",
    about: [
      "We look at charts every day, and rarely stop to ask why they work. This paper explains what happens between the eye and the memory when you look at one.",
      "It is for people who design products and for those who build them. You don't need to know any theory first.",
    ],
    covers: {
      items: [
        { title: "Two goals", text: "Every chart has a purpose. The paper names the two most common ones, so you can start with the right one." },
        { title: "Eye and memory", text: "Both work on many things at the same time. That is why a picture is quicker than a table." },
        { title: "What we notice first", text: "Some features catch the eye before we think. They are the building blocks of every chart." },
        { title: "Patterns", text: "People look for order everywhere. See which patterns we find in a chart." },
        { title: "The Gestalt principles", text: "These rules explain why things look like they belong together, and how to use that to make a point." },
        { title: "A real example", text: "The paper ends with a visualization from Recorded Future, and applies every idea to it." },
      ],
    },
    next: [
      { title: "Choose the right chart", text: "Start from the question you want to answer.", link: { label: "Read the guide", href: practice("selecting-the-right-chart-type-for-your-data") } },
      { title: "Make it easy to read", text: "Six changes that most charts need.", link: { label: "Read the guide", href: practice("6-usability-tips-for-charts") } },
    ],
  }),
  paper({
    slug: "real-time-data-visualization-guide",
    name: "The Ultimate Guide to Real-time Data Visualization",
    description: "A white paper on real-time analytics, from who uses it to what a live chart needs. See what it covers, then ask for your copy.",
    heading: "Data that is only seconds old",
    line: "A white paper on real-time analytics, from the first reading to the moving chart.",
    shape: "rope",
    about: [
      "Many companies have more data than they can use. Real-time analytics is about the part that can't wait, and this paper explains it from the beginning.",
      "Product managers will learn what it can do for their users. Developers will see the whole path the data takes.",
    ],
    covers: {
      items: [
        { title: "Where it came from", text: "How companies moved from one database to systems spread over many machines." },
        { title: "Who uses it", text: "Examples from businesses large and small." },
        { title: "How it works", text: "The two kinds of real-time analytics, and the steps the data goes through on its way to a dashboard." },
        { title: "What a chart needs", text: "Four features that separate a chart made for live data from one that isn't." },
      ],
    },
    next: [
      { title: "See one run", text: "A live line that grows as new values come in.", link: { label: "Open the demo", href: chartHref({ slug: "realtime-line" }) } },
      { title: "Connect your data", text: "Send new values from your server, or ask for them every few seconds.", link: docs("interactivity", "live-data") },
      { title: "Learn from Cleartrip", text: "How a travel site watched its payments as they happened.", link: { label: "Read the story", href: guideHref("dashboard-primers", "how-cleartrip-tracks-payment-failure-in-milliseconds") } },
    ],
  }),
  paper({
    slug: "effective-decision-making-through-data-visualization",
    name: "Towards Effective Decision-Making Through Data Visualization",
    description: "A white paper on how six large companies used data visualization to answer questions they face every day. Ask us for your copy.",
    heading: "How six companies decide with data",
    line: "A white paper with six examples, from a supermarket to a social network.",
    shape: "globe",
    about: [
      "Every click adds to the data a company has. Plain numbers don't tell people much, but a picture of the same numbers can.",
      "This paper looks at six well-known companies, and at the question each of them answered with a chart.",
    ],
    covers: {
      items: [
        { title: "Walmart", text: "Turning what people say on social media into goods on the shelf." },
        { title: "Netflix", text: "Seeing more of how its own systems run, with charts that change as they do." },
        { title: "P&G", text: "Finding new places to grow." },
        { title: "MailChimp", text: "Helping its users send the right email to the right people." },
        { title: "Twitter", text: "Following workflows with many steps." },
        { title: "Airbnb", text: "Making its search better at finding the right place to stay." },
      ],
    },
    next: [
      { title: "Meet our customers", text: "See what other companies built with FusionCharts.", link: { label: "Read their stories", href: ROUTES.customers } },
      { title: "Plan your dashboard", text: "Three layers that lead from a number to its cause.", link: { label: "Read the guide", href: guideHref("dashboard-primers", "conceptualizing-an-effective-business-dashboard") } },
    ],
  }),
  paper({
    slug: "dashboards-as-competitive-advantage-for-isvs",
    name: "Dashboards: Helping ISVs Create a Competitive Advantage",
    description: "A white paper for software companies on what they gain when their product has dashboards of its own. Ask us for your copy.",
    heading: "What a dashboard does for your product",
    line: "A white paper for companies that make software for other companies.",
    shape: "columns",
    about: [
      "Your customers already keep their data in your product. They want to see what it says, without moving it to another tool.",
      "The paper shows what a software company gains when it adds dashboards, and how to add them without slowing down its releases.",
    ],
    covers: {
      items: [
        { title: "What customers ask for", text: "Better reports, and faster answers from the software they use every day." },
        { title: "A stronger product", text: "Dashboards give people a reason to choose you, and a reason to stay." },
        { title: "More to sell", text: "They can raise the price of a sale, and open the way to a larger plan." },
        { title: "The same pace", text: "How to add them and still ship as often as before." },
      ],
    },
    next: [
      { title: "See what is possible", text: "Live dashboards for finance, transport and more.", link: { label: "Explore the dashboards", href: ROUTES.dashboards } },
      { title: "Check the license", text: "The Enterprise plan covers software you sell to others.", link: { label: "See the plans", href: ROUTES.pricing } },
      { title: "Learn from others", text: "What the makers of Server Density learned from theirs.", link: { label: "Read the story", href: guideHref("dashboard-primers", "server-density-dashboard") } },
    ],
  }),
  paper({
    slug: "design-as-differentiator-for-software-products",
    name: "Designed to Succeed",
    description: "A white paper on how good design helped six software products win people over, with one idea from each. Ask us for your copy.",
    heading: "When design is why people choose you",
    line: "A white paper on six products that won people over with design.",
    shape: "bloom",
    about: [
      "Good design used to come last, once the product worked. In the products this paper looks at, it solved a business problem.",
      "Each example starts with the problem a team had, and shows the design that answered it.",
    ],
    covers: {
      items: [
        { title: "Mint", text: "Asking people for their bank details, and earning their trust." },
        { title: "Google Maps for iOS", text: "Being useful and pleasant to use at the same time." },
        { title: "Flipboard", text: "Taking ideas from print to make something new." },
        { title: "Airbnb", text: "Changing one small icon, and watching people do more." },
        { title: "MailChimp", text: "Helping people in a team work together." },
        { title: "Wufoo", text: "Treating customers like people you want to keep." },
      ],
    },
    next: [
      { title: "Give your charts your look", text: "Pick your colors and fonts, and take the theme with you.", link: { label: "Open the Theme Editor", href: ROUTES.themeEditor } },
      { title: "See how Wufoo uses charts", text: "It turns the answers in a web form into reports.", link: { label: "Read the story", href: `${ROUTES.customers}/wufoo` } },
    ],
  }),
  paper({
    slug: "emerging-dashboard-design-trends",
    name: "10 Emerging Trends in Dashboard Design",
    description: "A white paper on ten ways dashboards have changed, with products that show each of them at work. Ask us for your copy.",
    heading: "How dashboards have changed",
    line: "A white paper on ten trends in dashboard design, with a product for each.",
    shape: "stairs",
    about: [
      "A dashboard used to be a page of numbers for managers. Now people expect to follow a goal on it, and to look ahead.",
      "The paper describes ten trends behind that change, and shows digital products that follow them.",
    ],
    covers: {
      items: [
        { title: "Every screen", text: "How one design can feel the same on a phone and on a desk." },
        { title: "Old ideas that return", text: "Which design elements are back in today's dashboards." },
        { title: "Depth without clutter", text: "How to give people the detail without burying them in it." },
      ],
    },
    next: [
      { title: "Fit every screen", text: "Build a dashboard that rearranges itself, with the code.", link: { label: "Read the guide", href: guideHref("dashboard-primers", "google-analytics-dashboard") } },
      { title: "Follow ten rules", text: "A short list to check before you ship.", link: { label: "Read the rules", href: guideHref("dashboard-primers", "ten-commandments-of-designing-information-dashboard") } },
      { title: "See a live one", text: "Every filter and click changes the whole page.", link: { label: "Open the dashboard", href: dashboardHref("revenue-drilldown") } },
    ],
  }),
];

export const PAPER_GUIDES: readonly WebsitePage[] = guidePages("whitepapers", GUIDES);
