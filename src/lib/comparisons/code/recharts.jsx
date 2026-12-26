import {
  Bar,
  BarChart,
  CartesianGrid,
  RechartsThemeProvider,
  Tooltip,
  XAxis,
  YAxis,
  darkPalette,
  darkTheme,
  lightPalette,
  lightTheme,
} from "recharts";

const data = [
  { country: "Japan", twh: 96.8 },
  { country: "Germany", twh: 74.1 },
  { country: "Brazil", twh: 70.7 },
  { country: "Spain", twh: 58.3 },
  { country: "Italy", twh: 36 },
];

export function SolarChart({ dark }) {
  const palette = dark ? darkPalette : lightPalette;
  const bars = data.map((row, i) => ({ ...row, fill: palette[i] }));
  return (
    <RechartsThemeProvider value={dark ? darkTheme : lightTheme}>
      <BarChart responsive data={bars} style={{ width: "100%", height: "100%", fontSize: 12 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="country" />
        <YAxis width="auto" label={{ value: "TWh", angle: -90, position: "insideLeft" }} />
        <Tooltip />
        <Bar dataKey="twh" name="TWh" />
      </BarChart>
    </RechartsThemeProvider>
  );
}
