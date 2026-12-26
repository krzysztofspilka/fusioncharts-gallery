import FusionCharts from "fusioncharts";
import Charts from "fusioncharts/fusioncharts.charts";
import FusionTheme from "fusioncharts/themes/fusioncharts.theme.fusion";
import { mount } from "svelte";
import { fcRoot } from "svelte-fusioncharts";
import App from "./App.svelte";
import "./tokens.css";

fcRoot(FusionCharts, Charts, FusionTheme);
mount(App, { target: document.getElementById("app")! });
