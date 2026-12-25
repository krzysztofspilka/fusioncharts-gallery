import type { ConnectorSection } from "@/lib/connectors/types";

/**
 * Products with a documented slot for outside chart code. FusionCharts ships no wrapper for any of them yet: each line
 * names the host's own mechanism, and the link opens the host's documentation for it.
 */
export const PLATFORMS: ConnectorSection = {
  id: "platforms",
  title: "Platforms",
  groups: [
    {
      title: "BI and analytics tools",
      items: [
        {
          name: "Yellowfin",
          how: "JavaScript Charts hand a report's rows to your chart code",
          route: "inside",
          via: "JavaScript Charts",
          docs: "https://wiki.yellowfinbi.com/space/yfcurrent/2200591/JavaScript+Charts",
          guide: "https://www.yellowfinbi.com/blog/fusioncharts-and-yellowfin-harnessing-bi-and-javascript-charting-library",
        },
        {
          name: "Sisense",
          how: "A widget plugin turns your chart into a widget on Sisense dashboards",
          route: "inside",
          via: "Widget plugins",
          docs: "https://developer.sisense.com/guides/sdk/guides/plugins/",
        },
        {
          name: "ThoughtSpot",
          how: "The Charts SDK shows your hosted chart inside an answer",
          route: "inside",
          via: "Charts SDK",
          docs: "https://docs.thoughtspot.com/cloud/latest/chart-custom",
        },
        {
          name: "Qlik Sense",
          how: "A nebula.js extension wraps the chart for Qlik Cloud",
          route: "inside",
          via: "nebula.js",
          docs: "https://qlik.dev/extend/extensions/",
        },
        {
          name: "Metabase",
          how: "The Custom Visualizations SDK takes a React chart, on paid plans",
          route: "inside",
          via: "Custom Visualizations SDK",
          docs: "https://www.metabase.com/docs/latest/developers-guide/custom-visualizations",
        },
        {
          name: "Zoho Analytics",
          how: "Custom Visualizations accept outside JavaScript, on the Enterprise plan",
          route: "inside",
          via: "Custom Visualizations",
          docs: "https://www.zoho.com/analytics/help/creating-reports/custom-visualizations.html",
        },
        {
          name: "SAP Analytics Cloud",
          how: "A custom widget can load any chart library into a story",
          route: "inside",
          via: "Custom widget",
          docs: "https://learning.sap.com/courses/creating-and-working-with-custom-widgets-in-sap-analytics-cloud-stories/rendering-data-with-a-visualization-library_b782c10d-cc59-43c9-9702-e22330d20df0",
        },
        {
          name: "Microsoft Power BI",
          how: "A custom visual bundles the chart as a package you import",
          route: "inside",
          via: "Custom visual",
          docs: "https://learn.microsoft.com/en-us/power-bi/developer/visuals/develop-power-bi-visuals",
        },
        {
          name: "Tableau",
          how: "A viz extension draws your web chart inside a worksheet",
          route: "inside",
          via: "Extensions API",
          docs: "https://tableau.github.io/extensions-api/docs/vizext/trex_viz_overview/",
        },
        {
          name: "Looker",
          how: "The Visualization API takes a custom JavaScript chart",
          route: "inside",
          via: "Visualization API",
          docs: "https://docs.cloud.google.com/looker/docs/marketplace-develop-visualization",
        },
        {
          name: "Domo",
          how: "Bricks and custom apps run your own JavaScript on a dashboard",
          route: "inside",
          via: "Bricks",
          docs: "https://www.domo.com/docs/portal/Apps/DDX-Bricks/Quickstart/getting-started",
        },
        {
          name: "Apache Superset",
          how: "A viz plugin is an npm package registered when Superset is built",
          route: "inside",
          via: "Viz plugin",
          docs: "https://superset.apache.org/developer-docs/contributing/howtos/#creating-visualization-plugins",
        },
      ],
    },
    {
      title: "Apps and low-code",
      items: [
        {
          name: "Salesforce",
          how: "A Lightning web component loads the library from a static resource",
          route: "inside",
          via: "Lightning Web Components",
          docs: "https://developer.salesforce.com/docs/platform/lwc/guide/js-third-party-library.html",
        },
        {
          name: "Salesforce CRM Analytics",
          how: "A Lightning web component sits on a dashboard as a widget",
          route: "inside",
          via: "Lightning Web Components",
          docs: "https://developer.salesforce.com/docs/analytics/bi-dev-guide-lwc-in-db/guide/bi-lwc-in-db-hw-example-other.html",
        },
        {
          name: "Microsoft Power Apps",
          how: "A code component bundles the chart library into a solution package",
          route: "inside",
          via: "Power Apps component framework",
          docs: "https://learn.microsoft.com/en-us/power-apps/developer/component-framework/overview",
        },
        {
          name: "SharePoint",
          how: "A SharePoint Framework web part holds the chart on a page",
          route: "inside",
          via: "SharePoint Framework",
          docs: "https://learn.microsoft.com/en-us/sharepoint/dev/spfx/web-parts/overview-client-side-web-parts",
        },
        {
          name: "Retool",
          how: "A custom component library wraps the chart in React, in classic apps",
          route: "inside",
          via: "Custom components",
          docs: "https://docs.retool.com/classic-apps/guides/custom/custom-component-libraries",
        },
        {
          name: "Budibase",
          how: "A custom plugin wraps the chart as a Svelte component",
          route: "inside",
          via: "Custom plugin",
          docs: "https://docs.budibase.com/docs/custom-component",
        },
        {
          name: "Mendix",
          how: "A pluggable widget wraps the chart as a React component",
          route: "inside",
          via: "Pluggable widgets",
          docs: "https://docs.mendix.com/apidocs-mxsdk/apidocs/pluggable-widgets/",
        },
        {
          name: "Jira and Confluence",
          how: "A Forge app with Custom UI bundles an outside chart library",
          route: "inside",
          via: "Atlassian Forge",
          docs: "https://developer.atlassian.com/platform/forge/extend-ui-with-custom-options/#custom-ui",
        },
      ],
    },
    {
      title: "Notebooks and data apps",
      items: [
        {
          name: "Streamlit",
          how: "A custom component runs your chart's HTML and JavaScript in the app",
          route: "inside",
          via: "Custom components",
          docs: "https://docs.streamlit.io/develop/concepts/custom-components/components-v2",
        },
        {
          name: "Jupyter",
          how: "An anywidget shows the chart in a notebook cell",
          route: "inside",
          via: "anywidget",
          docs: "https://anywidget.dev/",
        },
        {
          name: "Dash",
          how: "A Dash component wraps a React chart for a Python app",
          route: "inside",
          via: "Dash components",
          docs: "https://dash.plotly.com/build-your-own-components",
        },
        {
          name: "Observable Framework",
          how: "A page can import a chart library from npm and draw with it",
          route: "inside",
          via: "npm imports",
          docs: "https://observablehq.github.io/framework/imports",
        },
        {
          name: "Evidence",
          how: "An HTML block runs the chart, with FusionCharts loaded from jsDelivr",
          route: "inside",
          via: "HTML block",
          docs: "https://docs.evidence.dev/components/html",
        },
      ],
    },
  ],
};
