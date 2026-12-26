import { docHref } from "@/lib/docs/outline";
import { ROUTES } from "@/lib/routes";

/**
 * Every other page of the old fusioncharts.com, except its docs at /dev. The chart and time examples are in the two
 * files beside this one, and `fusioncharts.ts` turns all three into rules.
 */

/** Pages with a new home of their own. */
export const OLD_PAGES: Record<string, string> = {
  // Products
  "/fusioncharts": ROUTES.fusionCharts,
  "/fusiontime": ROUTES.fusionTime,
  "/time": ROUTES.fusionTime,
  "/fusionmaps": ROUTES.fusionMaps,
  "/fusiongrid": ROUTES.fusionGrid,
  "/fusionexport": ROUTES.fusionExport,
  "/askfusiondev-ai": ROUTES.aiBuilder,
  "/features": ROUTES.fusionCharts,
  "/extensions/accessibility": ROUTES.accessibility,
  "/extensions/accessibility/usage-guide": docHref("accessibility", "overview"),

  // Demos
  "/charts": ROUTES.charts,
  "/column-charts": `${ROUTES.charts}/column-chart`,
  "/bar-charts": `${ROUTES.charts}/bar-chart`,
  "/line-charts": `${ROUTES.charts}/line-chart`,
  "/area-charts": `${ROUTES.charts}/area-chart`,
  "/charts/stock-charts": ROUTES.stock,
  "/features/zooming-and-scrolling": `${ROUTES.charts}/zoom-line`,
  "/fusiontime/examples": `${ROUTES.charts}?group=time-finance`,
  "/explore/dashboards": ROUTES.dashboards,

  // Company
  "/about-us": ROUTES.company,
  "/contact-us": ROUTES.contact,
  "/contact-sales": ROUTES.contact,
  "/contact-support": ROUTES.contact,
  "/support": ROUTES.support,
  "/buy": ROUTES.pricing,
  "/buy/resellers": ROUTES.resellers,
  "/privacy-policy": "https://www.ideracorp.com/Legal/PrivacyPolicy",
  // The old site sent every download to the trial form too.
  "/download": ROUTES.trial,

  // Ready projects to open in an online editor, now in the Playgrounds block of Integrations.
  "/javascript-chart-fiddles": ROUTES.integrations,

  // Data stories, whose addresses lose nothing but the old section name. The rule for the rest is in OLD_FOLDERS.
  "/datastories": ROUTES.dataStories,
  "/explore/data-stories": ROUTES.dataStories,
};

/** Data stories we left out. Each goes to the overview, before the folder rules can send it to a page we don't have. */
export const OLD_DATA_STORIES: readonly string[] = [
  "how-trump-compares-with-past-presidents",
  "how-does-trump-compares-to-past-presidents",
  "popularity-of-donald-trump",
  "understanding-the-world-better",
  "twelve-global-economic-indicators-to-watch",
];

/** The page of each framework, by the slug of our integration. */
export const OLD_FRAMEWORKS: Record<string, string> = {
  "/react-charts": "react",
  "/react-native-charts": "react-native",
  "/angular-js-charts": "angular",
  "/angular2-js-charts": "angular",
  "/vue-js-charts": "vue",
  "/svelte-charts": "svelte",
  "/ember-charts": "ember",
  "/jquery-charts": "jquery",
  "/php-charts": "php",
  "/asp-net-charts": "aspnet",
  "/java-charts": "java",
  "/django-charts": "django",
  "/ruby-on-rails-charts": "rails",
};

/** Comparisons, by the library's slug in ours. */
export const OLD_COMPARISONS: Record<string, string> = {
  "/compare/fusioncharts-vs-amcharts": "amcharts",
  "/compare/fusioncharts-vs-chartjs": "chart-js",
  "/compare/fusioncharts-vs-d3": "d3",
  "/compare/fusioncharts-vs-highcharts": "highcharts",
};

/** Guides to one setting or one task, each with the page of the docs about the same thing. */
export const OLD_GUIDES: Record<string, string> = {
  "/flutter": docHref("frameworks", "flutter"),
  "/features/axis-and-gridlines": docHref("customization", "axes"),
  "/features/chart-branding": docHref("customization", "logo"),
  "/features/chart-event-handling": docHref("interactivity", "events"),
  "/features/chart-loading-config": docHref("customization", "messages"),
  "/features/custom-values-and-annotations": docHref("customization", "annotations"),
  "/features/data-plots": docHref("customization", "columns-lines-and-markers"),
  "/features/export-charts-as-images-and-PDF": docHref("export", "in-the-browser"),
  "/features/interactive-legend": docHref("customization", "legend"),
  "/features/label-management": docHref("customization", "labels"),
  "/features/linkedcharts-for-drill-down": docHref("interactivity", "drill-down"),
  "/features/number-formatting": docHref("customization", "numbers"),
  "/features/space-management": docHref("customization", "spacing"),
  "/features/tooltips": docHref("customization", "tooltips"),
  "/features/trendlines": docHref("customization", "trend-lines"),
  "/fusiongrid/examples/column-filter": docHref("fusiongrid", "sort-filter-search"),
  "/fusiongrid/examples/column-grouping": docHref("fusiongrid", "columns"),
  "/fusiongrid/examples/data-export": docHref("fusiongrid", "export"),
  "/fusiongrid/examples/real-time-data": docHref("fusiongrid", "update"),
  "/fusiongrid/examples/row-animation": docHref("fusiongrid", "update"),
  "/fusiongrid/examples/row-selection": docHref("fusiongrid", "select-rows"),
  "/fusiongrid/examples/row-sorting": docHref("fusiongrid", "sort-filter-search"),
  "/fusiongrid/examples/search-filter": docHref("fusiongrid", "sort-filter-search"),
  "/fusionmaps/features/setting-custom-labels": docHref("fusionmaps", "data"),
  // Samples of other libraries' dashboards, exported with FusionExport.
  "/demos/dashboards/d3-dashboard-sample-with-export": docHref("fusionexport", "dashboards"),
  "/demos/dashboards/highcharts-dashboard-sample-with-export": docHref("fusionexport", "dashboards"),
  "/demos/dashboards/fusionexport-apexcharts-sample": docHref("fusionexport", "dashboards"),
};

const GUIDES = ROUTES.resources;
const CHOOSE = `${GUIDES}/charting-best-practices`;

/**
 * Guides and white papers under /resources that another page took over. The rest keep their addresses. The keys leave
 * out /resources, because each white paper had a second address without it.
 */
export const OLD_RESOURCES: Record<string, string> = {
  "/dashboard-primers/twitter-dashboard": `${GUIDES}/whitepapers/dashboards-as-competitive-advantage-for-isvs`,
  "/whitepapers/10-usability-tips-for-charts": `${CHOOSE}/6-usability-tips-for-charts`,
  "/whitepapers/build-complex-charts-the-way-you-want": `${CHOOSE}/6-usability-tips-for-charts`,
  "/whitepapers/best-Javascript-chart-clients-ecommerce-website": `${CHOOSE}/selecting-the-right-chart-type-for-your-data`,
  "/whitepapers/choosing-the-right-Javascript-charting-component": `${CHOOSE}/choosing-a-charting-library`,
  "/whitepapers/choosing-the-right-charting-component": `${CHOOSE}/choosing-a-charting-library`,
  "/whitepapers/create-dashboards-that-yield-insights": `${GUIDES}/dashboard-primers/conceptualizing-an-effective-business-dashboard`,
  "/whitepapers/charts-to-communicate-the-financial-data-story": ROUTES.stock,
  "/whitepapers/JavaScript-charting-library-price-comparison": ROUTES.comparisons,
  "/developers/js-frontend-frameworks-comparison": ROUTES.integrations,
  "/developers/charting-react-vs-vue-npm-battle-tutorial": `${ROUTES.integrations}/react`,
};

/** Map examples: a demo's slug where one shows the same thing, or the map browser with the example's own map open. */
export const OLD_MAPS: Record<string, string | { map: string }> = {
  "examples/average-temperature-of-us-states": { map: "usa" },
  "examples/fertility-rates-in-europe": { map: "europe" },
  "examples/greenhouse-gas-emissions": { map: "world" },
  "examples/population-growth-world-wide": "drill-down-map",
  "examples/sale-of-cigarettes-in-europe": { map: "europe" },
  "examples/shipping-routes-in-us": "route-map",
  "examples/television-exposure-by-dma-in-us": { map: "usadma" },
  "examples/wework-office-locations": "icon-map",
  "features/custom-tool-tips": { map: "usa" },
  "features/drill-down-from-map-to-chart": "drill-down-map",
  "features/overlay-icons-on-maps": "icon-map",
  "features/overlay-icons-with-connector-lines": "route-map",
  "features/showing-specific-regions-only": { map: "usa" },
};

/**
 * Dashboards, by the slug of the closest one we have. A value that starts with "?" opens the gallery on one category:
 * those have no dashboard on the same subject.
 */
export const OLD_DASHBOARDS: Record<string, string> = {
  "automotive-manufacturing-management-dashboard": "ev-factory",
  "business-operation-monitoring-dashboard": "revenue-drilldown",
  "flight-planner": "airline-occ",
  "football-league-dashboard": "match-day",
  "fusioncharts-covid19-tracker": "?category=science-health",
  "google-analytics-web-dashboard": "?category=technology",
  "healthcare-expenditure-dashboard": "?category=science-health",
  "investment-portfolio": "hedge-fund",
  "manufacturing-quality-dashboard": "semiconductor-fab",
  "marketing-dashboard": "?category=finance",
  "membership-monitoring-dashboard": "?category=finance",
  "music-player-with-graphic-equalizer": "chart-art",
  "online-retail-dashboard": "ecommerce-ops",
  "pediatrics-center-dashboard": "hospital-capacity",
  "product-ratings-dashboard": "?category=sport-media",
  "real-time-patient-monitoring-dashboard": "hospital-capacity",
  "real-time-twitter-hashtag-tracker": "social-monitoring",
  "realty-information-dashboard": "?category=finance",
  "saas-dashboard": "revenue-drilldown",
  "sales-and-collaboration-dashboard": "revenue-drilldown",
  "sales-management-dashboard": "revenue-drilldown",
  "sales-opportunity-dashboard": "revenue-drilldown",
  "sales-performance-dashboard-mobile": "revenue-drilldown",
  "sales-performance-tracker-3d": "revenue-drilldown",
  "shipment-analysis-dashboard": "container-terminal",
  "smart-energy-monitoring-dashboard": "grid-control",
  "smart-weather-dashboard": "?category=science-health",
  "technology-dashboard": "?category=technology",
  "united-states-department-of-veterans-affairs": "?category=finance",
  "venture-financing": "?category=finance",
  "venture-financing-dashboard": "?category=finance",
  "wealth-management-dashboard": "hedge-fund",
  "web-series-dashboard": "?category=sport-media",
};

/**
 * Whole folders, one rule each. ":splat" stands for the rest of the old address. These come after every other rule,
 * and the first match wins, so these never cover a page named above. Those that lead to an overview catch links to
 * pages the old site no longer had.
 */
export const OLD_FOLDERS: readonly (readonly [folder: string, to: string])[] = [
  ["/devfusiontime", docHref("fusiontime", "overview")],
  ["/university", docHref("getting-started", "quick-start")],
  ["/whitepapers", `${ROUTES.resources}/whitepapers/:splat`],
  ["/datastories", `${ROUTES.dataStories}/:splat`],
  ["/demos/datastories", `${ROUTES.dataStories}/:splat`],
  ["/buy/resellers", ROUTES.resellers],
  ["/download", ROUTES.trial],
  ["/charts", ROUTES.charts],
  ["/fusiontime", `${ROUTES.charts}?group=time-finance`],
  ["/fusionmaps/features", ROUTES.fusionMaps],
  ["/fusionmaps", ROUTES.maps],
  ["/fusiongrid", ROUTES.fusionGrid],
  ["/fusionexport", ROUTES.fusionExport],
  ["/fusioncharts", ROUTES.fusionCharts],
  ["/dashboards", ROUTES.dashboards],
  ["/features", ROUTES.fusionCharts],
  ["/compare", ROUTES.comparisons],
  ["/extensions", ROUTES.accessibility],
];
