import { ROUTES } from "@/lib/routes";
import { DEMOS, LINKS, TRIAL } from "@/lib/website/links";
import { STORIES, storyHref } from "@/lib/website/stories";
import type { WebsitePage } from "@/lib/website/types";

const story = (slug: string) => ({ label: "Read the story", href: storyHref(slug) });

export const CUSTOMERS: WebsitePage = {
  path: ROUTES.customers,
  title: "Customers",
  description: "Who uses FusionCharts and what they built with it, from network monitoring to bank training. Read the stories of 17 of its 28,000 customers.",
  hero: {
    heading: "28,000 customers in 118 countries",
    line: "Here is what some of them built.",
    shape: "globe",
    actions: [{ label: "Read their stories", href: "#stories" }, TRIAL],
  },
  parts: [
    {
      kind: "quote",
      id: "paessler",
      text: "It had all the functionality we needed together with a nice look and feel.",
      name: "Dirk Paessler",
      from: "CEO of Paessler, the makers of PRTG Network Monitor",
      link: story("paessler"),
    },
    {
      kind: "points",
      id: "stories",
      heading: "What they built",
      items: STORIES.map(({ slug, company, built }) => ({ title: company, text: built, link: story(slug) })),
    },
    {
      kind: "quote",
      id: "spider-strategies",
      text: "Visualizing data in the software is absolutely critical, and charting is at the core of this requirement.",
      name: "Scott O'Reilly",
      from: "Software Architect at Spider Strategies",
      link: story("spider-strategies"),
    },
    {
      kind: "names",
      id: "names",
      heading: "In good company",
      names: ["Google", "Microsoft", "IBM", "Oracle", "Adobe", "Facebook", "Intel", "Cisco", "LinkedIn", "Deloitte", "Philips", "Walmart"],
    },
  ],
  closing: { heading: { first: "Build", second: "the next story" }, line: "Try FusionCharts free for 14 days.", action: TRIAL },
};

export const COMPANY: WebsitePage = {
  path: ROUTES.company,
  title: "Company",
  description: "FusionCharts has made charts for developers since 2002, when it had six of them. Read our story, and find out how to work with us.",
  hero: {
    heading: "Making data clear since 2002",
    line: "By developers, for developers. It was true for our first six charts, and it still is.",
    shape: "columns",
    actions: [{ label: "Meet our customers", href: ROUTES.customers }, { label: "Contact us", href: ROUTES.contact }],
  },
  parts: [
    {
      kind: "points",
      id: "story",
      heading: "How we got here",
      items: [
        { title: "2002", text: "FusionCharts starts with six charts, drawn in Flash." },
        { title: "Then the web changed", text: "We moved every chart to JavaScript and SVG, so they run in any browser with nothing to install." },
        { title: "2020", text: "We join Idera, Inc., home to other tools for developers." },
        { title: "Today", text: "Over 100 chart types and 2,000 maps, used in 118 countries.", link: { label: "Explore the products", href: ROUTES.products } },
      ],
    },
    {
      kind: "points",
      id: "work",
      heading: "Work with us",
      items: [
        { title: "Resell FusionCharts", text: "More than 100 partners sell our products around the world.", link: { label: "Become a partner", href: ROUTES.partners } },
        { title: "Join the team", text: "Open roles are on the Idera careers page.", link: { label: "See open roles", href: LINKS.careers } },
        { title: "Know our rules", text: "Our code of conduct covers everyone who works here.", link: { label: "Read the code of conduct", href: LINKS.conduct } },
      ],
    },
  ],
  closing: { heading: { first: "Say hello", second: "to your data" }, line: "Try FusionCharts free for 14 days.", action: TRIAL },
};

export const CONTACT: WebsitePage = {
  path: ROUTES.contact,
  title: "Contact",
  description: "Reach FusionCharts sales or support, or find our office in Austin, Texas. Ask for a quote, or for help with a chart you are building.",
  hero: {
    heading: "Talk to a person",
    line: "Tell us which one you need.",
    shape: "sound",
    rows: [
      { title: "Email sales", text: "sales@fusioncharts.com, for a quote or a larger plan", href: LINKS.salesMail, shape: "columns" },
      { title: "Email support", text: "support@fusioncharts.com, for help with a chart", href: LINKS.supportMail, shape: "rope" },
      { title: "Email about anything else", text: "hello@fusioncharts.com, and we'll pass it on", href: LINKS.helloMail, shape: "book" },
      { title: "Partners", text: "Resell FusionCharts in your country", href: ROUTES.partners, shape: "globe" },
      { title: "+1 512 226 8080", text: "Call our office in Austin, Texas", href: "tel:+15122268080", shape: "sound" },
    ],
  },
  parts: [
    {
      kind: "points",
      id: "customers",
      heading: "Already a customer?",
      items: [
        { title: "Report an issue", text: "Sign in to the support portal, and tell us what you see.", link: { label: "Open the support portal", href: LINKS.supportPortal } },
        { title: "Get your updates", text: "Your account and the latest downloads are in the Product Update Center.", link: { label: "Sign in for updates", href: LINKS.updateCenter } },
        { title: "Have an older license?", text: "Here is where to find its updates, and how to move to a newer plan.", link: { label: "See your options", href: `${ROUTES.support}#older` } },
      ],
    },
    {
      kind: "points",
      id: "office",
      heading: "Find us",
      items: [
        { title: "Our office", text: "6805 N Capital of Texas Hwy, Suite 275, Austin, TX 78731, USA" },
        { title: "A reseller near you", text: "Buy from a company in your own country.", link: { label: "Find a reseller", href: ROUTES.resellers } },
        { title: "Your privacy", text: "We use what you send us to answer you. The privacy notice has the details.", link: { label: "Read the privacy notice", href: LINKS.privacy } },
      ],
    },
  ],
  closing: { heading: { first: "Rather look around", second: "on your own?" }, line: "Every demo is open, with its code.", action: DEMOS },
};
