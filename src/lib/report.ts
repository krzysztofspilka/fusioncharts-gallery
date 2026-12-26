/**
 * What the Report page says beyond the site's own catalogs: FusionCharts' releases, its packages and the state of this
 * project. The page is temporary: a snapshot for people joining the project, out of the sitemap and of search. To take
 * it away, delete this file and `pages/report.astro`, then `ROUTES.report` and its line in `lib/menu`.
 *
 * Counted on the date below, from npm, GitHub and the release notes FusionCharts publishes.
 */
export const REPORT_DATE = "December 25, 2026";

export interface Release {
  version: string;
  date: string;
  points: readonly string[];
}

/** Every stable release of the npm package in the two years before `REPORT_DATE`, newest first. */
export const RELEASES: readonly Release[] = [
  {
    version: "4.3.0",
    date: "December 22, 2026",
    points: [
      "Nova themes, light and dark, that switch on a live chart",
      "Dozens of new style options, all off until set",
      "Security: DOMPurify updated",
      "8 fixes, such as charts with no data no longer failing",
    ],
  },
  {
    version: "4.2.3",
    date: "September 30, 2026",
    points: ["Security: DOMPurify updated", "2 fixes, for legend label colors and Gantt charts"],
  },
  {
    version: "4.2.2",
    date: "April 1, 2026",
    points: ["The jQuery plugin moved to the FusionCharts CDN", "3 fixes, for scrolling, zoom line charts and stacked column borders"],
  },
  {
    version: "4.2.1",
    date: "January 27, 2026",
    points: ["Security: jsPDF and DOMPurify updated", "Padding controls for the time axis", "1 fix, for horizontal scroll"],
  },
  {
    version: "4.2.0",
    date: "September 5, 2025",
    points: [
      "Scatter and bubble charts can reverse their axes",
      "Wrappers updated for React 19 and Angular 20",
      "Server libraries updated for .NET 9 and Java 24",
      "9 fixes, such as React strict mode and the shadow DOM",
    ],
  },
];
/** What came before the first of them, which shows how long the gap was. */
export const BEFORE = "The release before these was 4.1.2, on November 20, 2024.";
export const PRE_RELEASES = 28;

/** Downloads of the `fusioncharts` npm package in each full month. */
export const MONTHS: readonly { month: string; downloads: number }[] = [
  { month: "Dec 2025", downloads: 105_255 },
  { month: "Jan", downloads: 131_719 },
  { month: "Feb", downloads: 132_532 },
  { month: "Mar", downloads: 157_114 },
  { month: "Apr", downloads: 153_887 },
  { month: "May", downloads: 151_718 },
  { month: "Jun", downloads: 149_978 },
  { month: "Jul", downloads: 181_777 },
  { month: "Aug", downloads: 202_148 },
  { month: "Sep", downloads: 221_887 },
  { month: "Oct", downloads: 224_263 },
  { month: "Nov 2026", downloads: 209_347 },
];
export const YEAR_DOWNLOADS = 2_147_393;

/** FusionCharts' public repo holds its builds. The source is not public, so the stars say little about its use. */
export const REPO = { stars: 86, forks: 46, issues: 42 };

export interface Wrapper {
  name: string;
  version: string;
  date: string;
  weekly: number;
  stars?: number;
}

/** The packages FusionCharts publishes beside the main one, the most downloaded first. */
export const WRAPPERS: readonly Wrapper[] = [
  { name: "react-fusioncharts", version: "4.2.0", date: "Sep 5, 2025", weekly: 22_911, stars: 95 },
  { name: "fusionmaps", version: "4.1.0", date: "Nov 12, 2024", weekly: 4_797 },
  { name: "angular-fusioncharts", version: "5.0.0", date: "Sep 11, 2026", weekly: 4_199, stars: 53 },
  { name: "vue-fusioncharts", version: "3.4.0", date: "Sep 5, 2025", weekly: 2_555, stars: 88 },
  { name: "react-native-fusioncharts", version: "7.0.0", date: "Sep 11, 2026", weekly: 471, stars: 80 },
  { name: "jquery-fusioncharts", version: "2.0.1", date: "Mar 4, 2026", weekly: 141, stars: 55 },
  { name: "svelte-fusioncharts", version: "2.0.0", date: "Sep 11, 2026", weekly: 95, stars: 125 },
  { name: "ember-fusioncharts", version: "2.1.0", date: "Dec 14, 2020", weekly: 19, stars: 6 },
];

const REPOSITORY = "https://github.com/krzysztofspilka/fusioncharts-gallery";
const doc = (file: string) => `${REPOSITORY}/blob/develop/${file}`;

export const PROJECT = {
  facts: [
    { name: "What it is", value: "A demo site for FusionCharts, unofficial for now" },
    { name: "Code", value: "GitHub", href: REPOSITORY },
    { name: "Built with", value: "Astro, with React for the interactive parts" },
    { name: "Hosting", value: "Netlify, behind a password and closed to search engines" },
    { name: "Releases", value: "Every push to the develop branch goes live once its checks pass" },
    { name: "Run it", value: "pnpm install, then pnpm dev" },
  ],
  history: [
    { date: "June 22, 2026", text: "Started with 29 chart demos" },
    { date: "December 18", text: "Dashboards and map examples" },
    { date: "December 23", text: "Moved from Next.js to Astro, with real data in the demos" },
    { date: "December 24", text: "Comparisons, and the story on the front page" },
    { date: "December 25", text: "Data sources, Integrations and this report" },
  ],
  next: [
    { text: "Live demos for the rest of the frameworks" },
    { text: "The final web address, which then opens the site to search engines" },
    { text: "A legal look at logos and data sources", href: doc("docs/legal-review.md") },
    { text: "A license for the code samples" },
    { text: "Reports of errors from visitors' browsers" },
  ],
  read: [
    { name: "Read me first", href: doc("README.md") },
    { name: "Releasing and undoing a release", href: doc("docs/runbook.md") },
    { name: "Refreshing the data", href: doc("docs/data-refresh.md") },
    { name: "Roadmap", href: doc("docs/roadmap.md") },
  ],
};
