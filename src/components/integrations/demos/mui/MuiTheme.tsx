import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Slider from "@mui/material/Slider";
import { createTheme, ThemeProvider, useTheme, type Theme } from "@mui/material/styles";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import { Chart } from "../chart/Chart";
import { SOLAR, YEARS } from "../data/solar";
import { usePageDark } from "../ui/usePageDark";

/** Two colors for a light page, then two for a dark one. */
const BRANDS = {
  Violet: { light: ["#6d28d9", "#db2777"], dark: ["#a78bfa", "#f472b6"] },
  Teal: { light: ["#0f766e", "#ca8a04"], dark: ["#2dd4bf", "#facc15"] },
  Orange: { light: ["#c2410c", "#1d4ed8"], dark: ["#fb923c", "#60a5fa"] },
};
type Brand = keyof typeof BRANDS;

/** The MUI theme, under the token names the chart reads. */
const tokens = ({ palette }: Theme) => ({
  "--card": palette.background.paper,
  "--foreground": palette.text.primary,
  "--muted-foreground": palette.text.secondary,
  "--border": palette.divider,
  "--popover": palette.background.paper,
  "--popover-foreground": palette.text.primary,
  "--chart-1": palette.primary.main,
  "--chart-2": palette.secondary.main,
  "--chart-3": palette.info.main,
});

export function MuiTheme() {
  const [brand, setBrand] = useState<Brand>("Violet");
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const mode = usePageDark(box) ? "dark" : "light";
  const [primary, secondary] = BRANDS[brand][mode];
  const theme = createTheme({
    palette: { mode, primary: { main: primary }, secondary: { main: secondary } },
    typography: { fontFamily: "inherit" },
  });
  return (
    <div ref={setBox}>
      <ThemeProvider theme={theme}>
        <SolarCard brand={brand} onBrand={setBrand} />
      </ThemeProvider>
    </div>
  );
}

function SolarCard({ brand, onBrand }: { brand: Brand; onBrand: (brand: Brand) => void }) {
  const theme = useTheme();
  const [years, setYears] = useState([2017, 2024]);
  const shown = YEARS.filter((year) => year >= years[0] && year <= years[1]);

  return (
    <Card variant="outlined" sx={{ ...tokens(theme), borderRadius: 3 }}>
      <CardContent>
        <Typography variant="h6" component="h3">
          Solar electricity, {years[0]} to {years[1]}
        </Typography>
        <ToggleButtonGroup exclusive size="small" color="primary" aria-label="Brand color" value={brand} onChange={(_, next: Brand | null) => next && onBrand(next)} sx={{ my: 2 }}>
          {(Object.keys(BRANDS) as Brand[]).map((name) => (
            <ToggleButton key={name} value={name} sx={{ textTransform: "none" }}>
              {name}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        <Chart
          type="mscolumn2d"
          height={320}
          label={`Solar electricity in three countries, ${years[0]} to ${years[1]}`}
          source={{
            chart: { numberSuffix: " TWh", showValues: "0" },
            categories: [{ category: shown.map((year) => ({ label: String(year) })) }],
            dataset: SOLAR.slice(1, 4).map(({ name, twh }) => ({ seriesname: name, data: shown.map((year) => ({ value: twh[YEARS.indexOf(year)] })) })),
          }}
        />
        <Slider value={years} min={YEARS[0]} max={YEARS[YEARS.length - 1]} marks step={1} valueLabelDisplay="auto" getAriaLabel={(thumb) => (thumb ? "Last year" : "First year")} onChange={(_, next) => setYears(next as number[])} sx={{ display: "block", mx: 1.5, width: "auto" }} />
      </CardContent>
    </Card>
  );
}
