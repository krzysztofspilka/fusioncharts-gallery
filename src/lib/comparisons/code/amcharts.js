import * as am5 from "@amcharts/amcharts5";
import * as am5xy from "@amcharts/amcharts5/xy";
import am5themes_Animated from "@amcharts/amcharts5/themes/Animated";
import am5themes_Dark from "@amcharts/amcharts5/themes/Dark";
import am5themes_ResponsiveMax from "@amcharts/amcharts5/themes/ResponsiveMax";

const data = [
  { country: "Japan", twh: 96.8 },
  { country: "Germany", twh: 74.1 },
  { country: "Brazil", twh: 70.7 },
  { country: "Spain", twh: 58.3 },
  { country: "Italy", twh: 36 },
];

export function draw(box, dark) {
  const root = am5.Root.new(box);
  const themes = [am5themes_Animated.new(root), am5themes_ResponsiveMax.new(root)];
  if (dark) themes.push(am5themes_Dark.new(root));
  root.setThemes(themes);

  const chart = root.container.children.push(am5xy.XYChart.new(root, {}));

  const xAxis = chart.xAxes.push(
    am5xy.CategoryAxis.new(root, {
      categoryField: "country",
      renderer: am5xy.AxisRendererX.new(root, { minGridDistance: 30 }),
    }),
  );
  const yAxis = chart.yAxes.push(
    am5xy.ValueAxis.new(root, {
      min: 0,
      renderer: am5xy.AxisRendererY.new(root, {}),
    }),
  );
  yAxis.children.unshift(
    am5.Label.new(root, { text: "TWh", rotation: -90, y: am5.p50, centerX: am5.p50 }),
  );

  const series = chart.series.push(
    am5xy.ColumnSeries.new(root, {
      xAxis,
      yAxis,
      categoryXField: "country",
      valueYField: "twh",
    }),
  );
  series.columns.template.set("tooltipText", "{categoryX}: {valueY} TWh");
  series.columns.template.adapters.add("fill", (_, column) =>
    chart.get("colors").getIndex(series.columns.indexOf(column) * 2),
  );
  series.columns.template.set("strokeOpacity", 0);

  xAxis.data.setAll(data);
  series.data.setAll(data);
  return root;
}
