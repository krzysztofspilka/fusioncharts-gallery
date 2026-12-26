import { VictoryAxis, VictoryBar, VictoryChart, VictoryTheme, VictoryTooltip } from "victory";

const data = [
  { country: "Japan", twh: 96.8 },
  { country: "Germany", twh: 74.1 },
  { country: "Brazil", twh: 70.7 },
  { country: "Spain", twh: 58.3 },
  { country: "Italy", twh: 36 },
];

const colors = VictoryTheme.clean.palette.qualitative;

export function SolarChart({ dark }) {
  const ink = dark ? "#c7cad9" : "#3a3f55";
  const axis = { axisLabel: { fill: ink }, tickLabels: { fill: ink } };
  return (
    <VictoryChart
      theme={VictoryTheme.clean}
      width={480}
      height={300}
      padding={{ top: 16, right: 8, bottom: 32, left: 56 }}
      domain={{ y: [0, 100] }}
      domainPadding={{ x: 48 }}
    >
      <VictoryAxis style={axis} />
      <VictoryAxis dependentAxis label="TWh" style={axis} />
      <VictoryBar
        data={data}
        x="country"
        y="twh"
        barRatio={0.8}
        style={{ data: { fill: ({ index }) => colors[index], fillOpacity: 1 } }}
        labels={({ datum }) => `${datum.twh} TWh`}
        labelComponent={<VictoryTooltip />}
      />
    </VictoryChart>
  );
}
