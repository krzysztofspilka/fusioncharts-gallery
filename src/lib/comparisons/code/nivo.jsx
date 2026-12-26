import { ResponsiveBar } from "@nivo/bar";

const data = [
  { country: "Japan", twh: 96.8 },
  { country: "Germany", twh: 74.1 },
  { country: "Brazil", twh: 70.7 },
  { country: "Spain", twh: 58.3 },
  { country: "Italy", twh: 36 },
];

export function SolarChart({ dark }) {
  const theme = {
    text: { fill: dark ? "#c7cad9" : "#3a3f55" },
    grid: { line: { stroke: dark ? "#2b2f3d" : "#e4e6ee" } },
    tooltip: { container: { background: dark ? "#1b1e29" : "#ffffff" } },
  };
  return (
    <ResponsiveBar
      data={data}
      keys={["twh"]}
      indexBy="country"
      colorBy="indexValue"
      colors={{ scheme: "set2" }}
      enableLabel={false}
      padding={0.25}
      margin={{ top: 16, right: 16, bottom: 32, left: 56 }}
      axisLeft={{ legend: "TWh", legendPosition: "middle", legendOffset: -44 }}
      theme={theme}
    />
  );
}
