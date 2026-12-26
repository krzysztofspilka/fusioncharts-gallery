import { View } from "react-native";
import ReactNativeFusionCharts from "react-native-fusioncharts";
import { chartConfig, type SolarChartProps } from "./chart-config";

/** On a phone, the official component draws the chart in a web view with a FusionCharts library of its own. */
export function SolarChart(props: SolarChartProps) {
  return (
    <View style={{ height: 380 }}>
      <ReactNativeFusionCharts chartConfig={chartConfig(props)} />
    </View>
  );
}
