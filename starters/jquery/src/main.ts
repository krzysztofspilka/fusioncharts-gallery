import FusionCharts from "fusioncharts";
import Charts from "fusioncharts/fusioncharts.charts";
import FusionTheme from "fusioncharts/themes/fusioncharts.theme.fusion";
import $ from "jquery";
import addFusionCharts from "jquery-fusioncharts";
import { chartTheme, watchTheme } from "./chart-theme";
import { SOLAR, solarIn, YEARS } from "./solar";
import "./tokens.css";
import "./page.css";

Charts(FusionCharts);
FusionTheme(FusionCharts);
addFusionCharts(FusionCharts);

/** Both countries' years, each country in the color it has everywhere. */
function dataSource() {
  const theme = chartTheme(document.body);
  const colors = theme.paletteColors.split(",");
  const picked = $("select").toArray().map((select) => solarIn(String($(select).val())));
  return {
    chart: { ...theme, numberSuffix: " TWh", showValues: "0", plotFillAlpha: "25", showPlotBorder: "1", plotBorderThickness: "3", plotBorderAlpha: "100", drawCustomLegendIcon: "1", legendIconBgAlpha: "100" },
    categories: [{ category: YEARS.map((year) => ({ label: String(year) })) }],
    dataset: picked.map((country) => ({ seriesname: country.name, color: colors[SOLAR.indexOf(country)], plotBorderColor: colors[SOLAR.indexOf(country)], data: country.twh.map((value) => ({ value })) })),
  };
}

$("select").append(SOLAR.map(({ name }) => $("<option>").text(name)));
$("#first").val("Germany");
$("#second").val("Japan");

$("#chart").insertFusionCharts({ type: "mssplinearea", width: "100%", height: "380", dataFormat: "json", dataSource: dataSource() });

const update = () => $("#chart").updateFusionCharts({ dataSource: dataSource() });
$("select").on("change", update);
watchTheme(document.body, update);
