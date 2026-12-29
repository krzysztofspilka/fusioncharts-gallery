import { RELEASES } from "@/lib/report";
import { ROUTES } from "@/lib/routes";
import { PLANS, PLATINUM, priceOf } from "@/lib/plans";
import { FORUM_URL } from "@/lib/site";
import { docs, LINKS, SALES, TRIAL } from "@/lib/website/links";
import { BRANDS } from "@/lib/website/proof";
import type { WebsitePage } from "@/lib/website/types";

const CLOSING = { line: "Tell us what your review needs, and we'll help you through it.", action: SALES } as const;

/** What a plan costs with each kind of license. */
const priceRow = (name: string) => {
  const plan = PLANS.find((one) => one.name === name)!;
  return [`${name}, up to ${plan.developers} developers`, `${priceOf(plan, "annual")} a year`, `${priceOf(plan, "perpetual")} once`];
};

/**
 * The Enterprise page, for the person who has to get FusionCharts approved. Each screen answers one question of a large
 * company: a short answer, one picture that shows it, and a link to the page with the details.
 */
export const ENTERPRISE: WebsitePage = {
  path: ROUTES.enterprise,
  title: "Enterprise",
  description: "How FusionCharts meets the needs of a large company, from a security review to yearly upgrades. Pick your team, and start with its questions.",
  hero: {
    heading: "Charts your whole company can approve",
    line: "Get the answers your reviewers need, from people who help you through the process.",
    shape: "knot",
    actions: [SALES, { label: "See pricing", href: ROUTES.pricing }],
  },
  parts: [
    {
      kind: "map",
      id: "map",
      items: [
        { title: "Security", text: "Where your data goes", href: "#security" },
        { title: "Licensing", text: "What you sign and pay", href: "#licensing" },
        { title: "Accessibility", text: "Who can use the charts", href: "#accessibility" },
        { title: "Support", text: "Who helps your team", href: "#support" },
        { title: "Releases", text: "How you stay up to date", href: "#releases" },
        { title: "Company", text: "Who you work with", href: "#company" },
      ],
    },
    {
      kind: "path",
      id: "security",
      heading: "Your data stays in your app",
      text: "FusionCharts draws in your user's browser, with files you host yourself. Drawing a chart sends us nothing.",
      carries: "Your data",
      steps: [
        { name: "Your server", does: "Sends the data to your page", picture: "server" },
        { name: "Your user's browser", does: "Draws the chart", picture: "browser" },
        { name: "FusionCharts", does: "Receives nothing", picture: "zero" },
      ],
      links: [
        { label: "Read about security", href: ROUTES.security },
        { label: "Get the security papers", href: `${ROUTES.security}#papers` },
      ],
      tone: "mint",
    },
    {
      kind: "table",
      id: "licensing",
      heading: "Terms you can read today",
      text: "Our agreements are public, and we explain them in plain words. Every plan comes with either kind of license.",
      head: ["", "Annual", "Perpetual"],
      rows: [
        ["You can use FusionCharts", "While you subscribe", "For good"],
        ["Updates and support", "Always included", "12 months, then optional"],
        priceRow("Pro"),
        priceRow("Enterprise"),
      ],
      link: { label: "Read the terms in plain words", href: ROUTES.licensing },
    },
    {
      kind: "keyboard",
      id: "accessibility",
      heading: "Charts everyone can read",
      text: "Put the mouse away and try this one. Go in with Tab, then move with the arrow keys.",
      data: "World records in five field events, for men and women, with patterns as well as colors",
      link: { label: "Read about accessibility", href: ROUTES.accessibility },
      tone: "sky",
    },
    {
      kind: "points",
      id: "support",
      heading: "Help at every stage",
      text: "Support and updates come with every plan you buy.",
      items: [
        { title: "When you start", text: "We help you set up FusionCharts, and share what makes a good dashboard." },
        { title: "While you build", text: "Ask our support team. Enterprise plans get priority, and Platinum Support adds live chat." },
        { title: "When you grow", text: "Our experts work on your design, and on backends with millions of points." },
      ],
      link: { label: "See what support covers", href: ROUTES.support },
    },
    {
      kind: "timeline",
      id: "releases",
      heading: "Upgrade when you are ready",
      text: "Test versions come out before each release. New style options stay off until you set them.",
      items: RELEASES.slice(0, 4)
        .map(({ version, date, points }) => ({ title: version, date, text: points[0] }))
        .reverse(),
      links: [{ label: "See what changed", href: ROUTES.releases }],
      tone: "peach",
    },
    {
      kind: "numbers",
      id: "company",
      heading: "In business since 2002",
      text: "FusionCharts is part of Idera, Inc. Companies of every size build with it.",
      items: [
        { value: "28,000", label: "customers" },
        { value: "118", label: "countries" },
        { value: "800,000", label: "developers" },
      ],
      brands: BRANDS,
      links: [
        { label: "Meet our customers", href: ROUTES.customers },
        { label: "Read about the company", href: ROUTES.company },
      ],
    },
    {
      kind: "questions",
      id: "questions",
      items: [
        { q: "Can one license cover several applications?", a: "Yes. Pro and Enterprise cover one application each. Enterprise+ covers as many as you agree with us." },
        { q: "Can we use it in a product we sell?", a: "Yes. The Enterprise plan covers SaaS products and software you resell." },
        { q: "Does the price depend on how many people see the charts?", a: "No. It depends on your developers and applications, never on your viewers." },
        { q: "Can we buy through a reseller?", a: "Yes. More than 100 partners sell our products around the world. You can also buy from us, and pay online or by bank transfer." },
        { q: "Do you fill in security questionnaires?", a: "Two standard ones are already answered: SIG Lite and CAIQ. Ask sales for a copy." },
        { q: "Can we read the source code?", a: "Yes. Enterprise+ includes the full source, so your team can read every line." },
        { q: "What can your AI tools do in our projects?", a: "Our MCP server only reads. It can't change your code or your data. Our skills are plain text, so you can review each one before you share it." },
      ],
      tone: "sun",
    },
  ],
  closing: { heading: { first: "Bring us", second: "your hardest question" }, ...CLOSING },
};

export const SECURITY: WebsitePage = {
  path: ROUTES.security,
  title: "Security",
  description: "See how FusionCharts handles your data, and which security papers you can read today. Charts draw in the browser, so drawing one sends us nothing.",
  hero: {
    heading: "Your data stays in your app",
    line: "FusionCharts draws in the browser, from data your app already has. Drawing a chart sends us nothing.",
    shape: "orbit",
    actions: [
      { label: "Get the security papers", href: "#papers" },
      SALES,
    ],
  },
  parts: [
    {
      kind: "points",
      id: "data",
      heading: "In your app",
      items: [
        { title: "No server in between", text: "Your app hands its data straight to the chart, in your user's browser." },
        { title: "Exports can stay local too", text: "Set the export mode to client, and charts turn into images in the browser. In the default mode, a browser that can't do that uses our export server.", link: { label: "Read the export guide", href: LINKS.exporting } },
        { title: "Files you host", text: "Install from npm and serve everything from your own domain." },
        { title: "Your security policy", text: "FusionCharts works with a Content Security Policy. This site runs one." },
      ],
    },
    {
      kind: "points",
      id: "company",
      heading: "In our company",
      text: "FusionCharts follows the security program of its parent company, Idera.",
      items: [
        { title: "A written program", text: "It follows guidance from NIST and OWASP, and is reviewed every year." },
        { title: "Outside testers", text: "Independent experts run a penetration test each year. Scans for weak spots run all year round." },
        { title: "Reviewed code", text: "Code and security reviews are part of how software gets built. An inventory tracks every component, open source included." },
        { title: "Trained people", text: "Everyone passes a background check, then takes security training when they join and every year after." },
        { title: "A plan for bad days", text: "If a breach affects your data, we tell you without undue delay. Recovery plans are reviewed every year." },
      ],
    },
    {
      kind: "papers",
      id: "papers",
      heading: "For your files",
      text: "Read these now, without a form to fill in.",
      items: [
        { title: "Security and risk overview", text: "The whole program in one document", href: LINKS.securityOverview },
        { title: "Security statement", text: "How FusionCharts protects personal data", href: LINKS.securityStatement },
        { title: "GDPR", text: "Our commitments under European privacy law", href: LINKS.gdpr },
        { title: "Data transfer assessment", text: "How data may move between countries", href: LINKS.transfers },
        { title: "SIG Lite and CAIQ", text: "Standard security questionnaires, already answered. Ask sales for a copy." },
        { title: "Certificate of insurance", text: "Ask sales for a copy." },
      ],
      link: SALES,
    },
  ],
  closing: { heading: { first: "Need something", second: "for your review?" }, ...CLOSING },
};

/** The setup, once for a page with script tags and once for a project with a bundler. */
const ACCESSIBLE_PAGE = `<script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.js"></script>
<script src="https://cdn.fusioncharts.com/fusioncharts/latest/fusioncharts.accessibility.js"></script>

<div id="chart"></div>

<script>
  new FusionCharts({
    type: "column2d",
    renderAt: "chart",
    width: "100%",
    height: 400,
    dataFormat: "json",
    dataSource: {
      chart: {
        caption: "The highest mountains of three continents",
        xAxisName: "Continent",
        yAxisName: "Height in meters",
        formatNumberScale: 0,
        accessibility: 1,
      },
      data: [
        { label: "Asia", value: 8849 },
        { label: "South America", value: 6961 },
        { label: "North America", value: 6190 },
      ],
    },
  }).render();
</script>`;
const ACCESSIBLE_PROJECT = `import FusionCharts from "fusioncharts";
import Charts from "fusioncharts/fusioncharts.charts";
import Accessibility from "fusioncharts/fusioncharts.accessibility";

Charts(FusionCharts);
Accessibility(FusionCharts);

export default FusionCharts;`;

/** A place in the accessibility section of the docs. */
const a11y = (place: string, label: string) => docs("accessibility", place, label);

export const ACCESSIBILITY: WebsitePage = {
  path: ROUTES.accessibility,
  title: "Accessibility",
  description: "Which FusionCharts charts work with a keyboard, and which screen readers read them aloud. Built to follow Section 508 and WCAG 2.0.",
  hero: {
    heading: "Charts everyone can read",
    line: "Add one extension, and a chart works from the keyboard and describes itself to screen readers.",
    shape: "sound",
    actions: [{ label: "Read the setup guide", href: LINKS.accessibilityGuide }, TRIAL],
  },
  parts: [
    {
      kind: "keyboard",
      id: "try",
      heading: "Put the mouse away",
      text: "Go into this chart with Tab, then move with the arrow keys. The line below shows the words for each stop.",
      data: "World records in five field events, for men and women, with patterns as well as colors",
    },
    {
      kind: "points",
      id: "features",
      heading: "Accessibility features",
      text: "Each one links to the guide that shows how to use it.",
      items: [
        { title: "Keyboard navigation", text: "Move from point to point with the arrow keys. Enter does what a click does, drill-down included.", link: a11y("keyboard", "See how keys work") },
        { title: "Screen reader text", text: "The chart gets a description, and so does each point. Both come from your titles and values.", link: a11y("screen-readers", "Hear what readers say") },
        { title: "Your words, your language", text: "Replace the built-in sentences with your own, or translate them.", link: a11y("screen-readers#speak-another-language", "Change the language") },
        { title: "Patterns", text: "Fill each series with a pattern, so nobody has to tell colors apart.", link: a11y("color-and-contrast#never-rely-on-color-alone", "Go beyond color") },
        { title: "Contrast", text: "On their own backgrounds, the Nova themes reach WCAG AA contrast for text and shapes.", link: a11y("color-and-contrast#the-numbers-to-reach", "See the numbers") },
        { title: "Accessible palettes", text: "The Theme Editor has presets for color blindness and low vision. Each one is tested for contrast.", link: { label: "Open the Theme Editor", href: ROUTES.themeEditor } },
        { title: "Reduced motion", text: "Some people ask their device for less movement. One line turns the animation off for them.", link: a11y("motion-and-zoom#respect-the-wish-for-less-motion", "Turn animation off") },
        { title: "Data tables", text: "Put the numbers in a table beside the chart. Our guide builds it from the same data.", link: a11y("text-and-tables", "Add a table") },
        { title: "Export", text: "Save an image or the data from the keyboard. An SVG file is also a starting point for tactile graphics.", link: { label: "Read the export guide", href: LINKS.exporting } },
      ],
    },
    {
      kind: "table",
      id: "keyboard",
      heading: "Keyboard shortcuts",
      text: "In a chart with one series, every arrow key goes to the next or the previous point.",
      head: ["Where you are", "Key", "What it does"],
      rows: [
        ["Anywhere", "Tab", "Goes to the next part of the chart"],
        ["Anywhere", "Shift + Tab", "Goes back one part"],
        ["Points", "Left and right arrows", "Move along the series"],
        ["Points", "Up and down arrows", "Move to another series"],
        ["Points", "Enter or Space", "Does what a click does"],
        ["Legend", "Arrow keys", "Move between entries"],
        ["Legend", "Enter or Space", "Hides a series, or shows it again"],
        ["Export button", "Enter or Space", "Opens the menu"],
        ["Export menu", "Up and down arrows", "Move between formats"],
        ["Export menu", "Enter", "Saves the file"],
        ["Export menu", "Esc", "Closes the menu"],
        ["Back button", "Enter", "Returns from a detail chart"],
      ],
      link: a11y("keyboard", "Read the keyboard guide"),
    },
    {
      kind: "table",
      id: "readers",
      heading: "Screen readers and browsers",
      text: "The extension supports these pairs.",
      head: ["Screen reader", "Chrome", "Edge", "Firefox", "Safari"],
      rows: [
        ["JAWS on Windows", "Yes", "Yes", "Yes", "–"],
        ["Narrator on Windows", "Yes", "Yes", "Yes", "–"],
        ["NVDA on Windows", "Yes", "–", "Yes", "–"],
        ["VoiceOver on macOS", "Yes", "–", "–", "Yes"],
      ],
      link: a11y("test-your-charts#listen-to-it", "Test with a screen reader"),
    },
    {
      kind: "code",
      id: "setup",
      heading: "Set it up",
      text: "Load the extension once, then turn it on in each chart. If your page has other links or fields, add the small function that keeps Tab in page order.",
      samples: [
        { label: "Script tags", lead: "Load the extension after FusionCharts, and set accessibility to 1.", code: ACCESSIBLE_PAGE, lang: "html" },
        { label: "npm", lead: "Register the extension in one file, and import FusionCharts from there. Then set accessibility to 1 in each chart.", code: ACCESSIBLE_PROJECT, lang: "js" },
      ],
      link: a11y("keyboard#keep-the-order-of-your-page", "Keep Tab in page order"),
    },
    {
      kind: "table",
      id: "coverage",
      heading: "Which charts it covers",
      text: "The extension is in beta and covers more than 50 chart types. For the others, a name and a table carry the same facts.",
      head: ["Charts", "How people read them"],
      rows: [
        ["Column and bar", "Keyboard and screen reader"],
        ["Line and area", "Keyboard and screen reader, except spline areas"],
        ["Combination", "Keyboard and screen reader"],
        ["Pie and doughnut", "Keyboard and screen reader"],
        ["Funnel and pyramid", "Keyboard and screen reader"],
        ["Scatter and bubble", "Keyboard and screen reader"],
        ["Heat map and radar", "Keyboard and screen reader"],
        ["Gauges", "Keyboard and screen reader, except cylinders and thermometers"],
        ["Scroll and zoom charts", "A name and a table you add"],
        ["Maps", "A name and a table you add"],
        ["FusionStock", "A name and a table you add"],
      ],
      link: a11y("screen-readers#chart-types-with-sentences", "See every chart type"),
    },
    {
      kind: "points",
      id: "standards",
      heading: "Standards and reports",
      items: [
        { title: "WCAG 2.0 and Section 508", text: "The extension is built to follow both. Our guide shows which rules touch a chart, and who takes care of each.", link: a11y("standards", "Go through the rules") },
        { title: "European Accessibility Act", text: "It covers many services sold to consumers in the EU. The guide explains how it relates to WCAG.", link: a11y("standards#which-rules-apply-where", "Compare the standards") },
        { title: "A VPAT for your records", text: "Idera provides these reports for many of its products. Ask us about the one you need.", link: SALES },
      ],
    },
    {
      kind: "questions",
      id: "questions",
      items: [
        { q: "Are charts accessible by default?", a: "Colors and sharp text are there from the start. Keyboard and screen reader support begin when you load the extension and turn it on in a chart." },
        { q: "Does the extension cost extra?", a: "No. It is part of the FusionCharts package." },
        { q: "Will it make my site compliant?", a: "No library can promise that, because the rules apply to whole pages. FusionCharts covers its part of the chart. Your text and colors do the rest." },
        { q: "Does it work with React and other frameworks?", a: "Yes. Register it with FusionCharts once, and your components use it. The chart on this page runs in React." },
        { q: "How do I test my charts?", a: "Start with the keyboard, then listen with a screen reader. Our guide has the steps, and an automatic test to copy." },
      ],
    },
  ],
  closing: { heading: { first: "Let everyone in", second: "on the data" }, line: "Start with one chart, and try it without a mouse.", action: { label: "Read the setup guide", href: LINKS.accessibilityGuide } },
};

export const SUPPORT: WebsitePage = {
  path: ROUTES.support,
  title: "Support and maintenance",
  description: "What support comes with each FusionCharts plan, and what Platinum Support adds. Compare Standard and Platinum side by side.",
  hero: {
    heading: "Help from people who know charts",
    line: "Support and updates come with every plan you buy.",
    shape: "rope",
    actions: [{ label: "Email support", href: LINKS.supportMail }, { label: "Compare the plans", href: ROUTES.pricing }],
  },
  parts: [
    {
      kind: "table",
      id: "levels",
      heading: "Two levels of support",
      text: `Standard comes with every plan, and Enterprise plans get priority. Platinum costs ${PLATINUM.price} more a year.`,
      head: ["", "Standard", "Platinum"],
      rows: [
        ["Report an issue in the support portal", "Yes", "Yes"],
        ["Community forum, open day and night", "Yes", "Yes"],
        ["Try new versions before release", "Yes", "Yes"],
        ["Free upgrade to the next major version", "Yes", "Yes"],
        ["Live chat with our team", "–", "Yes"],
        ["Your issues go first", "–", "Yes"],
        ["Your say in the roadmap goes first", "–", "Yes"],
      ],
      link: SALES,
    },
    {
      kind: "points",
      id: "maintenance",
      heading: "What maintenance covers",
      items: [
        { title: "Finding the cause", text: "We work out what went wrong and how to fix it." },
        { title: "Fixes on the way", text: "You can get a temporary fix while the full one is made." },
        { title: "Every update", text: "New releases cost nothing extra while your subscription or maintenance runs." },
        { title: "Security updates", text: "Recent releases updated the libraries FusionCharts builds on, as fixes for them came out.", link: { label: "See the releases", href: ROUTES.releases } },
      ],
    },
    {
      kind: "points",
      id: "places",
      heading: "Where to ask",
      items: [
        { title: "Support portal", text: "Report an issue to our support team.", link: { label: "Open the support portal", href: LINKS.supportPortal } },
        { title: "Email", text: "Describe what you see, and add your chart's code.", link: { label: "support@fusioncharts.com", href: LINKS.supportMail } },
        { title: "Forum", text: "Ask other developers, or read what they solved before you.", link: { label: "Visit the forum", href: FORUM_URL } },
      ],
    },
    {
      kind: "points",
      id: "older",
      heading: "If you have an older license",
      items: [
        { title: "Get your updates", text: "Your account and downloads are in the Product Update Center. Sign up with the email you bought the license with.", link: { label: "Sign in for updates", href: LINKS.updateCenter } },
        { title: "Keep using it", text: "A perpetual license lets you use your version for good." },
        { title: "Move to a newer plan", text: "Our sales team can tell you what your license covers, and how to move up.", link: SALES },
      ],
    },
    {
      kind: "points",
      id: "hands-on",
      heading: "More than answers",
      items: [
        { title: "Onboarding", text: "New to FusionCharts? We help you set it up and share what makes a good dashboard." },
        { title: "Dashboard consulting", text: "Our experts help with your design, and with backends that handle millions of points.", link: SALES },
        { title: "Custom maps", text: "We draw maps to order, from a sales territory to a stadium.", link: SALES },
      ],
    },
  ],
  closing: { heading: { first: "Stuck on something?", second: "We're here" }, line: "Tell us what you see, and we'll take it from there.", action: { label: "Email support", href: LINKS.supportMail } },
};

export const LICENSING: WebsitePage = {
  path: ROUTES.licensing,
  title: "Licensing",
  description: "The FusionCharts license agreement in plain words, from what you can build to how renewal works. The full agreements are one click away.",
  hero: {
    heading: "The agreement, in plain words",
    line: "A short guide for busy people. The signed agreement is the one that counts.",
    shape: "book",
    actions: [
      { label: "Read the full agreement", href: LINKS.subscription },
      { label: "See pricing", href: ROUTES.pricing },
    ],
  },
  parts: [
    {
      kind: "table",
      id: "ways",
      heading: "Two ways to buy",
      head: ["", "Annual", "Perpetual"],
      rows: [
        ["How long you can use it", "While you subscribe", "For good"],
        ["Updates and support", "Always included", "First 12 months, then optional"],
        ["Renewal", "Every 12 months", "Maintenance only, every 12 months"],
        ["Notice to stop", "30 days", "60 days, for maintenance"],
      ],
      link: { label: "See pricing", href: ROUTES.pricing },
    },
    {
      kind: "points",
      id: "promises",
      heading: "What we promise",
      items: [
        { title: "It works as documented", text: "You have a 30-day warranty. If we can't fix a fault, we replace the software or refund what you have left." },
        { title: "We stand behind our code", text: "If someone claims it infringes their patent or copyright, we defend you. Tell us within 30 days." },
        { title: "Your secrets stay secret", text: "Confidentiality runs both ways." },
      ],
    },
    {
      kind: "points",
      id: "rights",
      heading: "What you can do",
      items: [
        { title: "Bring in contractors", text: "People who work on your behalf can use your license." },
        { title: "Change developers", text: "Someone left the team? Tell us in writing, and pass their place on." },
        { title: "Keep a backup", text: "You can keep backup copies, and run one in a disaster recovery site." },
      ],
    },
    {
      kind: "points",
      id: "limits",
      heading: "Good to know",
      items: [
        { title: "One application, by name", text: "A Pro or Enterprise license belongs to the application you name in it." },
        { title: "Invoices", text: "They are due in 30 days. Prices don't include tax." },
        { title: "Limits on liability", text: "Our liability stops at the amount you paid." },
        { title: "Renewal", text: "A subscription renews by itself, at the list price of the day." },
        { title: "Older licenses", text: "The agreement you signed is the one that counts. Your updates have a page of their own.", link: { label: "See your options", href: `${ROUTES.support}#older` } },
      ],
    },
    {
      kind: "papers",
      id: "papers",
      heading: "The full documents",
      items: [
        { title: "Annual agreement", text: "The master subscription agreement", href: LINKS.subscription },
        { title: "Perpetual agreement", text: "The master license agreement", href: LINKS.perpetual },
        { title: "Export compliance", text: "Where the software can go", href: LINKS.exportCompliance },
        { title: "All legal documents", text: "Everything Idera publishes for FusionCharts", href: LINKS.legal },
      ],
    },
  ],
  closing: { heading: { first: "Need other terms?", second: "Let's talk" }, line: "Our sales team handles quotes and special terms.", action: SALES },
};

export const RELEASES_PAGE: WebsitePage = {
  path: ROUTES.releases,
  title: "Releases",
  description: "What changed in each recent FusionCharts release, and how to move to the latest one. Each release has its date and its main changes.",
  hero: {
    heading: "Every release, step by step",
    line: "What changed, and what it means for your charts.",
    shape: "stairs",
    actions: [
      { label: "Read the full change log", href: LINKS.changeLog },
      docs("getting-started", "quick-start", "Install the latest version"),
    ],
  },
  parts: [
    {
      kind: "points",
      id: "recent",
      heading: "Recent releases",
      items: RELEASES.map(({ version, date, points }) => ({ title: version, note: date, text: `${points.join(". ")}.` })),
    },
    {
      kind: "points",
      id: "upgrade",
      heading: "Upgrade with confidence",
      items: [
        { title: "Try it first", text: "Test versions come out before a release, so you can check your charts early." },
        { title: "Nothing changes by surprise", text: "New style options stay off until you set them." },
        { title: "Your upgrade is covered", text: "An annual plan always has the latest version. A perpetual one has 12 months of updates.", link: { label: "Compare the plans", href: ROUTES.pricing } },
      ],
    },
  ],
  closing: { heading: { first: "See what's new", second: "in a live chart" }, line: "Every demo here runs the latest release.", action: { label: "Explore the demos", href: ROUTES.charts } },
};
