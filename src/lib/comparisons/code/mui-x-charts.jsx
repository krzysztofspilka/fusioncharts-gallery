import { ThemeProvider, createTheme } from "@mui/material/styles";
import { BarChart } from "@mui/x-charts/BarChart";
import { rainbowSurgePalette } from "@mui/x-charts/colorPalettes";

const countries = ["Japan", "Germany", "Brazil", "Spain", "Italy"];
const twh = [96.8, 74.1, 70.7, 58.3, 36];

export function SolarChart({ dark }) {
  const mode = dark ? "dark" : "light";
  const theme = createTheme({ palette: { mode } });
  const colors = rainbowSurgePalette(mode);
  return (
    <ThemeProvider theme={theme}>
      <BarChart
        xAxis={[{ data: countries, colorMap: { type: "ordinal", values: countries, colors } }]}
        yAxis={[{ label: "TWh" }]}
        series={[{ data: twh }]}
        grid={{ horizontal: true }}
      />
    </ThemeProvider>
  );
}
