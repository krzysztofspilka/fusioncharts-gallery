import type { Redirect } from "@/lib/redirects";
import { DOCS_ROOT, settingsHref } from "@/lib/docs/outline";
import { SETTING_TYPES } from "@/lib/docs/reference";
import { BROWSE, mapHref } from "@/lib/map-selection";

/**
 * The old docs, at fusioncharts.com/dev, by the page that replaced them. Each entry names a new page, such as
 * "charts/pie-and-doughnut", and the old ones it stands for, so it also says where a new page's facts came from.
 * `tests/unit/docs.test.ts` holds every address the old docs had and checks that each one lands on a page.
 */
const CONFIG = "chart-guide/chart-configurations";
const CHARTS = "chart-guide/standard-charts";
const GAUGES = "chart-guide/gauges-and-widgets";
const USES = "common-use-cases";
const EXPORT = "exporting-charts/using-fc-export-server";
const FUSIONEXPORT = "exporting-charts/using-fusionexport";
const NET = "fusioncharts-aspnet-visualization";
const TIME = "fusiontime";

/** `folder` with each of the names that follow it. */
const inFolder = (folder: string, names: string) => names.trim().split(/\s+/).map((name) => `${folder}/${name}`);

const PAGES: Record<string, string[]> = {
  "getting-started/key-concepts": [`${USES}/fusioncharts-constructor-and-object`, "understanding-fusioncharts"],
  "getting-started/choose-a-chart": ["chart-guide/list-of-charts", "demos/chart-gallery"],
  "getting-started/license": ["upgrading/license-activation", "upgrading/upgrading-from-evaluation-versions"],

  "frameworks/jquery": ["getting-started/jquery/api-reference"],
  "frameworks/react": ["university/sales-dashboard-using-react"],

  "data/from-a-database": ["using-with-server-side-languages/tutorials/php-mysql-charts"],
  "data/html-tables": ["getting-started/jquery/rendering-charts-from-html-tables"],
  "data/missing-values": [`${USES}/plot-discontinuous-data`],
  "data/special-characters": [`${USES}/using-special-characters-in-a-chart`],

  "charts/column-and-bar": [`${CHARTS}/line-area-and-column-charts`],
  "charts/spline-and-step": inFolder(CHARTS, "spline-charts step-line-chart"),
  "charts/multi-series": [`${CHARTS}/multi-series-charts`],
  "charts/stacked": [`${CHARTS}/stacked-charts`],
  "charts/overlapped": [`${CHARTS}/overlapped-column-and-bar-charts`],
  "charts/combination": [`${CHARTS}/combination-charts`],
  "charts/pie-and-doughnut": [`${CHARTS}/pie-and-doughnut-charts`],
  "charts/scatter-and-bubble": [`${CHARTS}/bubble-and-xy-charts`],
  "charts/scroll": [`${CHARTS}/scroll-charts`],
  "charts/zoom-line": [`${CHARTS}/zoom-line-charts`],
  "charts/zoom-scatter": [`${CHARTS}/zoom-scatter-chart`],
  "charts/select-scatter": [`${CHARTS}/select-scatter-chart`],
  "charts/draggable": inFolder(CHARTS, "drag-able-charts drag-node-chart"),
  "charts/real-time": [`${CHARTS}/real-time-charts`],
  "charts/sparklines": [`${CHARTS}/spark-charts`],
  "charts/pareto": [`${CHARTS}/pareto-charts`],
  "charts/marimekko": [`${CHARTS}/marimekko-chart`],
  "charts/waterfall": [`${CHARTS}/waterfall-chart`],
  "charts/funnel-and-pyramid": inFolder(CHARTS, "funnel-chart pyramid-chart"),
  "charts/radar": [`${CHARTS}/radar-chart`],
  "charts/heat-map": [`${CHARTS}/heat-map-chart`],
  "charts/treemap": [`${CHARTS}/treemap`],
  "charts/sunburst": inFolder(CHARTS, "sunburst-chart multi-level-pie-chart"),
  "charts/sankey": [`${CHARTS}/sankey-diagram`],
  "charts/chord": [`${CHARTS}/chord-diagram`],
  "charts/gantt": [`${CHARTS}/gantt-chart`],
  "charts/candlestick": [`${CHARTS}/candlestick-chart`],
  "charts/kagi": [`${CHARTS}/kagi-chart`],
  "charts/box-and-whisker": [`${CHARTS}/box-and-whisker-chart`],
  "charts/error-bars": [`${CHARTS}/error-charts`],
  "charts/logarithmic": [`${CHARTS}/logarithmic-charts`],
  "charts/inverse-axis": [`${CHARTS}/inverse-y-axis-chart`],
  "charts/multi-axis": [`${CHARTS}/multi-axis-line-chart`],

  "gauges/angular": [`${CONFIG}/tick-marks`, `${GAUGES}/angular-gauge`],
  "gauges/linear": [`${GAUGES}/linear-gauge`],
  "gauges/bullet": [`${CHARTS}/bullet-graphs`],
  "gauges/radial-bar": [`${GAUGES}/radial-bar`],
  "gauges/led": [`${GAUGES}/led-gauge`],
  "gauges/thermometer": [`${GAUGES}/thermometer-gauge`],
  "gauges/cylinder": [`${GAUGES}/cylinder-gauge`],
  "gauges/bulb": [`${GAUGES}/bulb-gauge`],

  "customization/titles": [`${CONFIG}/caption-and-sub-caption`],
  "customization/axes": inFolder(CONFIG, "axes chart-limits"),
  "customization/grid-lines": inFolder(CONFIG, "div-lines-and-grids vertical-div-lines vertical-lines zero-plane"),
  "customization/trend-lines": [`${CONFIG}/trend-lines-and-zones`],
  "customization/numbers": [`${CONFIG}/number-format`, `${USES}/get-formatted-numbers-outside-chart`],
  "customization/labels": [`${CONFIG}/data-labels`],
  "customization/values": [`${CONFIG}/data-values`],
  "customization/colors": [`${CONFIG}/chart-palettes`, `${USES}/color-range-usecases`, `${USES}/highlight-specific-data-points-on-chart`],
  "customization/columns-lines-and-markers": inFolder(CONFIG, "data-plot anchors-and-lines"),
  "customization/legend": [`${CONFIG}/legend`],
  "customization/tooltips": [`${CONFIG}/tool-tips`],
  "customization/crosshair": [`${CONFIG}/cross-line`],
  "customization/fonts": [`${CONFIG}/fonts`],
  "customization/background-and-borders": inFolder(CONFIG, "border-and-background canvas"),
  "customization/spacing": [`${CONFIG}/chart-paddings-and-margins`],
  "customization/size": [`${CONFIG}/size-and-type`, `${USES}/css-transformations`, `${USES}/render-thumbnail-versions-of-chart`],
  "customization/toolbar": [`${CONFIG}/toolbar`],
  "customization/logo": [`${CONFIG}/loading-external-logo`],
  "customization/annotations": inFolder(`${CONFIG}/annotations`, "annotation-references dynamically-control-annotations grouping-annotations introduction-to-annotations positioning-annotations-using-absolute-values positioning-annotations-using-macros real-life-use-cases creating-annotations/create-image-annotations creating-annotations/create-path-annotations creating-annotations/create-shape-annotations creating-annotations/create-text-annotations"),
  "customization/messages": [`${USES}/change-chart-messages`],

  "themes/overview": ["themes/introduction-to-themes"],
  "themes/create-your-own": inFolder("themes", "create-your-own-themes theme-manager"),

  "interactivity/events": inFolder("advanced-chart-configurations/events", "classifying-events handling-events introduction-to-events"),
  "interactivity/methods": [`${USES}/reference-to-chart-object`, `${USES}/remove-an-existing-chart-from-a-page`],
  "interactivity/change-a-chart": [`${USES}/change-chart-properties-at-runtime`, `${USES}/view-data-of-existing-chart-on-page`],
  "interactivity/drill-down": [`${CONFIG}/drill-down`],
  "interactivity/live-data": ["university/creating-a-realtime-bitcoin-ticker-in-javascript"],
  "dashboards/overview": [`${USES}/building-dashboards`],

  "export/in-the-browser": [`${USES}/get-svg-representation-of-a-chart`, ...inFolder(EXPORT, "exporting-charts-as-image-and-pdf exporting-scroll-charts modes-of-export/exporting-charts-and-chart-data-using-the-auto-export-feature modes-of-export/exporting-charts-and-chart-data-using-the-client-side-export-feature")],
  "export/options": [`${EXPORT}/configuring-the-export-feature`],
  "export/chart-data": [`${EXPORT}/exporting-chart-data`],
  "export/many-charts": [`${EXPORT}/exporting-multiple-charts-in-a-single-image`],
  "export/on-your-server": inFolder(EXPORT, "architecture-of-the-fusioncharts-export-server logging-export-statistics modes-of-export/exporting-charts-and-chart-data-using-the-server-side-export-feature server-side-export/setup-private-export-server/asp-net server-side-export/setup-private-export-server/java server-side-export/setup-private-export-server/php server-side-export/setup-private-export-server/ruby-on-rails"),

  "fusionstock/overview": [`${TIME}/getting-started/how-fusion-time-works`],
  "fusionstock/first-chart": inFolder(`${TIME}/getting-started`, "create-your-first-chart-in-fusiontime fusiontime-json-structure"),
  "fusionstock/data-engine": inFolder(`${TIME}/fusiontime-data-engine`, "filter groupby overview pivot select sort use-pipe"),
  "fusionstock/plot-types": [`${TIME}/fusiontime-component/plot-types-in-fusiontime`, `${TIME}/getting-started/change-plot-type-in-fusiontime`],
  "fusionstock/several-series": inFolder(TIME, "getting-started/create-your-multi-series-chart-in-fusiontime getting-started/create-your-multi-variate-chart-in-fusiontime fusiontime-component/legend-in-fusiontime"),
  "fusionstock/axes": [...inFolder(`${TIME}/fusiontime-component`, "time-axis y-axis-in-fusiontime"), `${TIME}/getting-started/output-time-format`],
  "fusionstock/grouping": [`${TIME}/getting-started/change-default-aggregation`],
  "fusionstock/time-navigator": inFolder(`${TIME}/fusiontime-component`, "time-navigator custom-range-selector standard-range-selector"),
  "fusionstock/markers-and-zones": inFolder(`${TIME}/fusiontime-component`, "data-markers reference-line-in-fusiontime reference-zone-in-fusiontime time-marker"),
  "fusionstock/predictions": [`${TIME}/fusiontime-component/predictive-data-fusiontime`],
  "fusionstock/styles": inFolder(TIME, "getting-started/introduction-to-themes-in-fusiontime getting-started/style-definition fusiontime-component/captions fusiontime-component/crossline-in-fusiontime fusiontime-component/tooltip-in-fusiontime"),
  "fusionstock/events-and-methods": [`${TIME}/api-reference/introduction-to-events`],
  "fusionstock/live-data": [`${TIME}/getting-started/real-time-data-in-fusiontime`],
  "fusionstock/export": [`${TIME}/getting-started/export-charts-fusiontime`],
  "fusionstock/release-notes": [`${TIME}/release-notes`],

  "fusionmaps/overview": ["map-guide/setup"],
  "fusionmaps/data": ["map-guide/simple-data-driven-maps"],
  "fusionmaps/colors": ["map-guide/colouring-based-on-data-range"],
  "fusionmaps/markers": ["map-guide/markers"],
  "fusionmaps/drill-down": ["map-guide/add-drill-down-to-maps"],
  "fusionmaps/events": ["map-guide/listening-to-map-events"],
  "fusionmaps/regions": ["map-guide/custom-entity-ids"],

  "fusiongrid/overview": ["fusiongrid/installation/install-fusiongrid"],
  "fusiongrid/frameworks": inFolder("fusiongrid/installation", "getting-started-angular getting-started-react getting-started-vue"),
  "fusiongrid/columns": ["fusiongrid/tutorials-fusiongrid/column-grouping"],
  "fusiongrid/sort-filter-search": inFolder("fusiongrid/tutorials-fusiongrid", "column-filter row-sorting search-filter"),
  "fusiongrid/select-rows": ["fusiongrid/tutorials-fusiongrid/row-selection"],
  "fusiongrid/update": inFolder("fusiongrid/tutorials-fusiongrid", "row-transition-animation updateData-realtime"),
  "fusiongrid/export": ["fusiongrid/tutorials-fusiongrid/export-gridData"],
  "fusiongrid/events-and-methods": inFolder("fusiongrid/API_References", "FusionGrid_Events fusiongrid-methods"),
  "fusiongrid/options": ["fusiongrid/API_References/grid-api-references"],
  "fusiongrid/license": ["fusiongrid/fusiongrid-license-activation"],
  "fusiongrid/release-notes": inFolder("fusiongrid", "fusiongrid-release-notes fusiongrid-whats-new"),

  "fusionexport/overview": [`${FUSIONEXPORT}/overview`],
  "fusionexport/installation": inFolder(FUSIONEXPORT, "fusionexport-server installation/install-fusionexport-for-windows-service installation/install-fusionexport-server"),
  "fusionexport/command-line": inFolder(FUSIONEXPORT, "cli-reference installation/install-fusionexport-cli"),
  "fusionexport/languages": inFolder(FUSIONEXPORT, "installation/install-fusionexport-server-sdks sdk-api-reference/c-sharp sdk-api-reference/java sdk-api-reference/nodejs sdk-api-reference/php sdk-api-reference/python"),
  "fusionexport/charts": inFolder(`${FUSIONEXPORT}/tutorials`, "export-chart-as-image export-time-series-charts export-a-d3-chart convert-an-svg-image-to-png-jpeg-pdf custom-version-of-fusioncharts-in-fusionexport override-the-chart-config"),
  "fusionexport/dashboards": [...inFolder(`${FUSIONEXPORT}/tutorials`, "export-a-dashboard add-a-logo-or-heading-to-the-dashboard asynchronous-capture inject-extra-javascript-while-exporting"), "university/learn-how-to-export-a-dashboard-fusionexport"],
  "fusionexport/output": inFolder(`${FUSIONEXPORT}/tutorials`, "change-the-export-quality change-the-export-type customize-the-dimensions-of-exported-files customize-the-width-and-height-of-an-exported-chart export-pdf-files-in-print-format export-the-output-files-as-zip manipulate-the-output-filename"),
  "fusionexport/bulk": inFolder(`${FUSIONEXPORT}/tutorials`, "export-charts-in-bulk export-in-bulk-using-multiple-js-json-files"),
  "fusionexport/storage": [`${FUSIONEXPORT}/tutorials/save-exported-files-to-s-three`],
  "fusionexport/options": [`${FUSIONEXPORT}/tutorials/enabling-logging`],
  "fusionexport/license": [`${FUSIONEXPORT}/fusionexport-license-activation`],
  "fusionexport/release-notes": [`${FUSIONEXPORT}/fusionexport-release-notes`],

  "dotnet/overview": [
    ...inFolder(`${NET}/getting-started`, "create-first-chart-using-fusioncharts-net install-fusioncharts-net overview-of-fusioncharts-net-viz"),
    ...inFolder("university", "create-a-column-chart-using-fusioncharts-and-dotnet render-fusioncharts-mvc-using-dotnet"),
  ],
  "dotnet/razor": [`${NET}/getting-started/fusioncharts-net-using-razor`],
  "dotnet/charts": [
    ...inFolder(`${NET}/chart-types`, "area-chart-net column-bar-net combination-charts-net funnel-chart-net line-spline-net list-of-charts-in-fusioncharts-net overlapped-chart-net pie-doughnut-net pyramid-chart-net scroll-charts-net stacked-chart-net"),
    ...inFolder("university", "create-a-funnel-chart-using-fusioncharts-and-dotnet create-combination-chart-dotnet-webform create-combination-chart-using-fusioncharts-and-dotnetmvc create-funnel-chart-fusioncharts-mvc-dotnet"),
  ],
  "dotnet/parts": [...inFolder(`${NET}/components`, "fusioncharts-net-axes fusioncharts-net-caption-sub-caption fusioncharts-net-data-labels fusioncharts-net-data-plot fusioncharts-net-data-value fusioncharts-net-legend fusioncharts-net-tooltip"), `${NET}/getting-started/change-theme-using-fusioncharts-net`],
  "dotnet/time-series": [
    ...inFolder(`${NET}/chart-types`, "time-series-chart-net time-series-multiple-data-plot-chart-net time-series-multivariate-chart-net"),
    ...inFolder(`${NET}/components/fusiontime-components`, "crossline-in-fcnet custom-range-selector data-markers fusioncharts-net-binning predictive-data-in-fcnet reference-line-in-fusiontime reference-zone-in-fcnet standard-range-selector time-axis time-marker time-navigator tooltip y-axis-in-fusiontime"),
  ],
  "dotnet/data-sources": inFolder(`${NET}/data-engine`, "data-source-data-engine culture"),
  "dotnet/data-engine": [...inFolder(`${NET}/data-engine`, "aggregation calculated-column data-engine-api data-engine-overview filter-data group-by group-by-aggregation order-by pagination pivot select-fields select-top-records"), `${NET}/getting-started/filter-chart-data-using-fusioncharts-net`],
  "dotnet/events-and-export": [...inFolder(`${NET}/getting-started`, "exception-handling-in-fcnet export-chart-using-fusioncharts-net"), `${NET}/api-reference-net/events-net`],
  "dotnet/classes": [`${NET}/api-reference-net/visualization-api-net`],
  "dotnet/release-notes": [`${NET}/version-history-fusioncharts-net`],

  "api/settings": ["chart-attributes"],
  "api/methods": ["api/fusioncharts", ...inFolder("api/fusioncharts", "fusioncharts-methods fusioncharts-typedefs namespaces/ajax namespaces/printmanager")],
  "api/events": ["api/fusioncharts/fusioncharts-events"],
  "api/properties": ["api/fusioncharts/fusioncharts-properties"],
  "api/map-settings": ["maps/attribute-reference"],
  "api/fusionstock-settings": [`${TIME}/fusiontime-attributes`],
  "api/fusionstock-methods": inFolder(TIME, "api/fusiontime-methods fusiontime-data-engine/fusiontime-methods"),
  "api/fusionstock-events": inFolder(TIME, "api/fusiontime-events fusiontime-data-engine/fusiontime-events"),

  "help/troubleshooting": ["api/fusioncharts/namespaces/debugger"],

  "changelog/upgrade": inFolder("upgrading", "changed-behavior from-flash-to-javascript sdk-upgrades"),
  "changelog/version-4": [...inFolder("upgrading", "change-log whats-new"), ...inFolder("upgrading/version-history", "version-4-0-X version-4-1-X version-4-2-X")],
  "changelog/version-3": inFolder("upgrading/version-history", "version-3-0-X version-3-1-X version-3-10-X version-3-11-X version-3-12-X version-3-13-X version-3-14-X version-3-15-X version-3-16-X version-3-17-X version-3-18-X version-3-19-X version-3-2-X version-3-20-X version-3-21-X version-3-22-X version-3-23-X version-3-3-X version-3-4-X version-3-5-X version-3-6-0 version-3-7-X version-3-8-0 version-3-9-0"),
  "changelog/fusionmaps": inFolder("upgrading/maps-improvement", "maps-improvement-3-14-0 maps-improvement-3-14-1 maps-improvement-3-15-0 maps-improvement-3-15-1"),
};

/** The old docs told the same story once per framework. A folder's own pages go to the framework, and these to the one page on their subject. */
const FRAMEWORK_FOLDERS: Record<string, string> = {
  "plain-javascript": "javascript",
  react: "react",
  "angular/angular": "angular",
  "angular/angularjs": "angularjs",
  vue: "vue",
  sveltejs: "svelte",
  "react-native": "react-native",
  flutter: "flutter",
  "ionic-framework": "ionic",
  ember: "ember",
  jquery: "jquery",
  php: "php",
  java: "java",
  aspnet: "aspnet",
  blazor: "blazor",
  django: "django",
  "ruby-on-rails": "ruby-on-rails",
};

const SUBJECTS: Record<string, string> = {
  "add-annotations": "customization/annotations",
  "add-drill-down": "interactivity/drill-down",
  "adding-special-characters": "customization/numbers",
  "apply-different-themes": "themes/overview",
  "change-chart-type": "interactivity/change-a-chart",
  "dynamically-add-chart-event-listener": "interactivity/events",
  "export-charts": "export/in-the-browser",
  "lifecycle-event": "interactivity/events",
  "percentage-calculation": "interactivity/events",
  "slice-data-plot-using-custom-api": "interactivity/methods",
  "special-events": "interactivity/events",
  "working-with-events": "interactivity/events",
  "your-first-gauge": "gauges/angular",
  "your-first-map": "fusionmaps/overview",
};

/** The names the old docs gave each framework at the end of an address, where they differ from its folder. */
const NAMED: Record<string, string> = { "angular/angular": "angular", "angular/angularjs": "angularjs", vue: "vuejs" };
/** Server frameworks. Their guides to a first gauge are in that language, so they go to the framework's own page. */
const SERVERS = new Set(["php", "java", "aspnet", "blazor", "django", "ruby-on-rails"]);

function frameworkPages(): [string, string][] {
  return Object.entries(FRAMEWORK_FOLDERS).flatMap(([folder, framework]) => {
    const [root, name] = [`getting-started/${folder}`, NAMED[folder] ?? folder];
    const own = `frameworks/${framework}`;
    return [
      ...Object.entries(SUBJECTS).map(([subject, page]): [string, string] => [`${root}/${subject}${subject.endsWith("custom-api") ? "-in" : "-using"}-${name}`, SERVERS.has(framework) && subject === "your-first-gauge" ? own : page]),
      ...["your-first-chart-using", "configure-your-chart-using", "rendering-different-charts-using"].map((page): [string, string] => [`${root}/${page}-${name}`, own]),
      [folder === "plain-javascript" ? `${root}/setting-data-source-using-url` : `${root}/setting-data-source-using-url-in-${name}`, "data/from-a-url"],
      ...(SERVERS.has(framework) ? [[`${root}/create-charts-in-${name}-using-database`, "data/from-a-database"] as [string, string]] : []),
    ];
  });
}

const MORE_FRAMEWORK_PAGES: Record<string, string> = {
  "getting-started/vue/rendering-different-charts-using-vue": "frameworks/vue",
  "getting-started/blazor/blazor-features": "frameworks/blazor",
  "getting-started/flutter/flutter-features": "frameworks/flutter",
  "getting-started/react-native/react-native-features": "frameworks/react-native",
  "getting-started/ionic-framework/ionic-framework-using-angular": "frameworks/ionic",
  "getting-started/ionic-framework/ionic-framework-using-react": "frameworks/ionic",
};

/** FusionTime had a first chart for each framework too. */
const TIME_FRAMEWORKS = ["angular", "angularjs", "aspnet", "django", "ember", "java", "jquery", "php", "react-native", "react", "ruby-on-rails", "svelte", "vuejs"];

/** Settings pages the old docs wrote with capitals, and the radial bar, which had a name of its own there. */
const CAPITALS = ["HLinearGauge", "InverseMSArea", "InverseMSColumn2D", "InverseMSLine", "LogMSColumn2D", "LogMSLine", "MSArea", "MultiAxisLine"];

const page = (from: string, to: string): Redirect => ({ from: `/dev/${from}`, to: `${DOCS_ROOT}/${to}` });

export const OLD_DOCS_REDIRECTS: Redirect[] = [
  { from: "/dev", to: DOCS_ROOT },
  ...Object.entries(PAGES).flatMap(([to, list]) => list.map((from) => page(from, to))),
  ...frameworkPages().map(([from, to]) => page(from, to)),
  ...Object.entries(MORE_FRAMEWORK_PAGES).map(([from, to]) => page(from, to)),
  ...TIME_FRAMEWORKS.map((name) => page(`${TIME}/integrations/${name}/your-first-chart-using-${name}-in-fusiontime`, "fusionstock/first-chart")),
  ...SETTING_TYPES.map((type): Redirect => ({ from: `/dev/chart-attributes/${type}`, to: settingsHref(type) })),
  ...CAPITALS.map((type): Redirect => ({ from: `/dev/chart-attributes/${type}`, to: settingsHref(type.toLowerCase()) })),
  { from: "/dev/chart-attributes/radial", to: settingsHref("radialbar") },
  page("api/fusioncharts/namespaces/annotations", "customization/annotations"),
  { from: "/dev/map-guide/list-of-maps", to: BROWSE },
  { from: "/dev/maps/spec-sheets", to: BROWSE },
  { from: "/dev/maps/spec-sheets/world", to: BROWSE },
  { from: "/dev/maps/spec-sheets/*", to: mapHref(":splat") },
  { from: "/dev/university", to: `${DOCS_ROOT}/getting-started/quick-start` },
  // Anything else under /dev, such as an address the old docs had dropped themselves.
  { from: "/dev/*", to: DOCS_ROOT },
];
