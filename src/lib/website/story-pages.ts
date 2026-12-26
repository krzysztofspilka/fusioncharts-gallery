import { ROUTES } from "@/lib/routes";
import type { WebsiteEntry } from "@/lib/website/pages";

/**
 * The customer stories as pages, for `pages.ts`. The stories themselves are in `stories.ts`. They are kept apart because
 * the site's search loads this list in the browser, and has no use for every story's words.
 */
const story = (slug: string, name: string, line: string, title: string, ...extras: string[]): WebsiteEntry => ({
  path: `${ROUTES.customers}/${slug}`,
  name: `${name}: customer story`,
  line,
  title,
  extras: [...extras, "Read the story, with quotes from the team.", "Try it free for 14 days."],
});

export const STORY_PAGES: readonly WebsiteEntry[] = [
  story("paessler", "Paessler", "Live charts of a network in PRTG", "Paessler: live charts of a whole network", "The charts show live and past results."),
  story("spider-strategies", "Spider Strategies", "Scorecards for large organizations", "Spider Strategies: strategy in charts"),
  story("sinequa", "Sinequa", "Dashboards over enterprise search", "Sinequa: dashboards over company search"),
  story("sysaid", "SysAid", "A live view of IT for managers", "SysAid: a live dashboard for IT managers", "The dashboard changes in real time."),
  story("bankers-lab", "BankersLab", "Games that teach lending", "BankersLab: learn banking with charts"),
  story("practo", "Practo", "Analytics for clinics in India", "Practo: charts for doctors and clinics"),
  story("clicktale", "ClickTale", "Reports on what visitors do", "ClickTale: what website visitors do", "Its reports use graphs and maps."),
  story("solarworld", "SolarWorld", "What solar panels produce, by the hour or the year", "SolarWorld: solar power in clear charts"),
  story("giveindia", "GiveIndia", "A map of where donors' money went", "GiveIndia: a map of where the gifts go"),
  story("wufoo", "Wufoo", "Charts from the answers in a web form", "Wufoo: web form answers turned to charts"),
  story("avangate", "Avangate", "Sales reports for software companies", "Avangate: sales reports clients can use"),
  story("deskaway", "DeskAway", "Gantt charts for teams online", "DeskAway: Gantt charts for online teams"),
  story("opteq", "Opteq", "Live dashboards of network traffic", "Opteq: network traffic on live gauges"),
  story("its-tertiary-software", "ITS Tertiary Software", "Dashboards for universities in Africa", "ITS: dashboards for African universities"),
  story("rhinocarhire", "RhinoCarHire.com", "Rental prices in travel guides", "RhinoCarHire: rental prices in charts"),
  story("enterprise-software-solutions", "Enterprise Software Solutions", "Charts and maps for large reports", "BI Companion: big reports made readable"),
  story("intelestream", "Intelestream", "Charts in the reports of a CRM", "Intelestream: better reports in a CRM"),
];
