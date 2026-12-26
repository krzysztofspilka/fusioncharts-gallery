import { bootstrapApplication } from "@angular/platform-browser";
import { FusionChartsModule } from "angular-fusioncharts";
import FusionCharts from "fusioncharts";
import Charts from "fusioncharts/fusioncharts.charts";
import FusionTheme from "fusioncharts/themes/fusioncharts.theme.fusion";
import { App } from "./app/app";

FusionChartsModule.fcRoot(FusionCharts, Charts, FusionTheme);
bootstrapApplication(App).catch(console.error);
