import { docHref } from "@/lib/docs/outline";
import { ROUTES } from "@/lib/routes";
import { DOCS_URL } from "@/lib/site";
import { FUSIONCHARTS } from "@/lib/website/products";
import type { WebsitePage } from "@/lib/website/types";

/** The download page, where every "Try for free" leads: for developers and their AI assistants, so it is short and has no pictures. */
const CDN = "https://cdn.fusioncharts.com/fusioncharts/latest";
const install = (label: string, wrapper: string) => ({ label, lead: `The library and its ${label} component.`, lang: "bash", code: `npm install fusioncharts ${wrapper}` });
const firstChart = FUSIONCHARTS.parts.flatMap((part) => (part.kind === "code" ? part.samples : []));

export const DOWNLOAD: WebsitePage = {
  path: ROUTES.download,
  title: "Download",
  description: "Install FusionCharts from npm or load it from the CDN. Copy a first chart, or a prompt for your AI assistant. You need no sign-up.",
  hero: { heading: "Download FusionCharts", line: "Install it from npm, or load it from the CDN. You need no sign-up.", shape: "columns" },
  parts: [
    {
      kind: "code",
      id: "install",
      heading: "Install",
      samples: [
        { label: "npm", lead: "For JavaScript and TypeScript. The types are included.", lang: "bash", code: "npm install fusioncharts" },
        install("React", "react-fusioncharts"),
        install("Angular", "angular-fusioncharts"),
        install("Vue", "vue-fusioncharts"),
        install("Svelte", "svelte-fusioncharts"),
        { label: "CDN", lead: "For a page without a build step.", lang: "html", code: `<script src="${CDN}/fusioncharts.js"></script>\n<script src="${CDN}/themes/fusioncharts.theme.nova-light.js"></script>` },
      ],
      link: { label: "See all frameworks", href: `${ROUTES.docs}/frameworks` },
    },
    { kind: "code", id: "first-chart", heading: "Draw a first chart", samples: firstChart, link: { label: "Read the quick start", href: docHref("getting-started", "quick-start") } },
    {
      kind: "code",
      id: "ai",
      heading: "Use an AI assistant",
      text: "Paste a prompt into the assistant you work with.",
      samples: [
        {
          label: "Set up",
          lead: "Adds FusionCharts to the project that is open.",
          lang: "text",
          code: `Add FusionCharts to this project.

1. Find the framework in package.json. Install the latest fusioncharts, and the wrapper
   for that framework, such as react-fusioncharts or angular-fusioncharts.
2. Register the charts module and the nova-light theme once, where the app starts.
3. Draw one column chart with this data, 100% wide and 400 pixels high:
   [{ "label": "Earth", "value": 1 }, { "label": "Mars", "value": 2 }, { "label": "Neptune", "value": 16 }]

Use only settings from the docs: ${DOCS_URL}
Run the project, and fix any error before you finish.`,
        },
        {
          label: "New chart",
          lead: "Turns your own data into a chart.",
          lang: "text",
          code: `Draw this data with FusionCharts: <paste a few rows>

The reader should see: <the one thing that matters most>
Choose the chart type that shows it best, and tell me why.
Use the nova-light theme, and only settings from the docs: ${DOCS_URL}
Give me code that runs as it is.`,
        },
      ],
      link: { label: "More prompts", href: docHref("ai", "prompts") },
    },
    {
      kind: "points",
      id: "next",
      heading: "Good to know",
      items: [
        { title: "Trial", text: "Every chart works without a key. Charts carry a small trial mark until you add one.", link: { label: "See pricing", href: ROUTES.pricing } },
        { title: "Maps", text: "The maps are a package of their own: npm install fusionmaps.", link: { label: "Browse the maps", href: ROUTES.allMaps } },
        { title: "Your own servers", text: "You can host the files yourself instead of using the CDN.", link: { label: "Host the files", href: docHref("security", "host-the-files") } },
      ],
    },
  ],
};
