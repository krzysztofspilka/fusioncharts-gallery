import type { Connector, ConnectorSection } from "@/lib/connectors/types";

const DOCS = "https://www.fusioncharts.com/dev";

/** An official front-end component: the package to install, and the docs page that starts a first chart with it. */
const component = (name: string, pkg: string, docs: string): Connector => ({
  name,
  how: `Official ${name} component for FusionCharts charts`,
  route: "add-on",
  via: pkg,
  docs: `${DOCS}/getting-started/${docs}`,
});

/** An official server-side wrapper: it writes the chart's HTML and script into the page the server sends. */
const wrapper = (name: string, pkg: string, docs: string): Connector => ({
  name,
  how: `Official ${name} wrapper that writes the chart into the page`,
  route: "add-on",
  via: pkg,
  docs: `${DOCS}/getting-started/${docs}`,
});

/** Every integration FusionCharts publishes itself, as its own documentation lists them. */
export const FRAMEWORKS: ConnectorSection = {
  id: "frameworks",
  title: "Frameworks",
  groups: [
    {
      title: "Front end",
      items: [
        {
          name: "Plain JavaScript",
          how: "A script tag or the npm package, with no framework at all",
          route: "built-in",
          via: "fusioncharts",
          docs: `${DOCS}/getting-started/plain-javascript/your-first-chart-using-plain-javascript`,
        },
        component("React", "react-fusioncharts", "react/your-first-chart-using-react"),
        component("Angular", "angular-fusioncharts", "angular/angular/your-first-chart-using-angular"),
        component("Vue", "vue-fusioncharts", "vue/your-first-chart-using-vuejs"),
        component("Svelte", "svelte-fusioncharts", "sveltejs/your-first-chart-using-sveltejs"),
        // It adds methods such as insertFusionCharts to jQuery itself, which jQuery calls a plugin.
        {
          ...component("jQuery", "jquery-fusioncharts", "jquery/your-first-chart-using-jquery"),
          how: "Official jQuery plugin for FusionCharts charts",
        },
        // The stable release dates from 2020, and the newest, a 2024 beta, declares support only up to Ember 5.11.
        {
          ...component("Ember", "ember-fusioncharts", "ember/your-first-chart-using-ember"),
          how: "Official Ember add-on for FusionCharts charts",
        },
        component("AngularJS", "angularjs-fusioncharts", "angular/angularjs/your-first-chart-using-angularjs"),
        component("React Native", "react-native-fusioncharts", "react-native/your-first-chart-using-react-native"),
        component("Flutter", "flutter_fusioncharts", "flutter/your-first-chart-using-flutter"),
        component("Blazor", "BlazorFusionCharts", "blazor/your-first-chart-using-blazor"),
        {
          name: "Ionic",
          how: "Guides for Ionic apps that use the Angular or the React component",
          route: "add-on",
          via: "angular-fusioncharts or react-fusioncharts",
          docs: `${DOCS}/getting-started/ionic-framework/ionic-framework-using-angular`,
        },
      ],
    },
    {
      title: "Back end",
      items: [
        wrapper("ASP.NET", "FusionCharts.AspNetWrapper", "aspnet/your-first-chart-using-aspnet"),
        wrapper("PHP", "php-wrapper", "php/your-first-chart-using-php"),
        wrapper("Java", "jsp-wrapper", "java/your-first-chart-using-java"),
        wrapper("Django", "django-wrapper", "django/your-first-chart-using-django"),
        wrapper("Ruby on Rails", "fusioncharts-rails", "ruby-on-rails/your-first-chart-using-ruby-on-rails"),
        {
          name: "FusionCharts.NET",
          how: "A server-side .NET charting library with its own data engine",
          route: "add-on",
          via: "FusionCharts.Visualization",
          docs: `${DOCS}/fusioncharts-aspnet-visualization/getting-started/overview-of-fusioncharts-net-viz`,
        },
      ],
    },
  ],
};
