import FusionCharts from "fusioncharts";
import Charts from "fusioncharts/fusioncharts.charts";
import FusionTheme from "fusioncharts/themes/fusioncharts.theme.fusion";
import { createApp } from "vue";
import VueFusionCharts from "vue-fusioncharts";
import App from "./App.vue";
import "./tokens.css";

// The plugin gives every component in the app a <fusioncharts> tag.
createApp(App).use(VueFusionCharts, FusionCharts, Charts, FusionTheme).mount("#app");
