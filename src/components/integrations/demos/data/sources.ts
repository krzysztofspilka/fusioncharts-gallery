import type { ChartTheme } from "../chart/chart-theme";
import { SOLAR, YEARS, solarIn, type Country } from "./solar";

const unit = { numberSuffix: " TWh", showValues: "0" };

/** One year, a column for each country. The picked one stands out. */
export const compareCountries =
  (year: number, picked?: string, countries: Country[] = SOLAR) =>
  (theme: ChartTheme) => {
    const colors = theme.paletteColors.split(",");
    return {
      chart: unit,
      data: countries.map(({ name, twh }) => ({
        label: name,
        value: twh[YEARS.indexOf(year)],
        color: colors[SOLAR.findIndex((item) => item.name === name)],
        alpha: !picked || picked === name ? "100" : "35",
      })),
    };
  };

/** One country, year by year. The picked year stands out. */
export const countryHistory = (country: string, year?: number) => (theme: ChartTheme) => {
  const color = theme.paletteColors.split(",")[SOLAR.findIndex((item) => item.name === country)];
  return {
    chart: { ...unit, paletteColors: color, plotFillColor: color, lineColor: color, anchorBgColor: color },
    data: YEARS.map((label, i) => ({ label: String(label), value: solarIn(country).twh[i], color, alpha: !year || year === label ? "100" : "35", ...(year === label && { anchorRadius: "7" }) })),
  };
};

/** One year's total, a slice for each country. The picked one is pulled out. */
export const countryShares = (year: number, picked?: string) => ({
  chart: { ...unit, showPercentValues: "1", showLabels: "0", showLegend: "0", enableSmartLabels: "0", showValues: "0", doughnutRadius: "58%", slicingDistance: "10", defaultCenterLabel: String(year) },
  data: SOLAR.map(({ name, twh }) => ({ label: name, value: twh[YEARS.indexOf(year)], isSliced: name === picked ? "1" : "0" })),
});

/** What each year added over the one before. */
export const yearlyGains = (country: string) => (theme: ChartTheme) => {
  const colors = theme.paletteColors.split(",");
  const { twh } = solarIn(country);
  return {
    chart: unit,
    data: YEARS.slice(1).map((year, i) => ({ label: String(year), value: Math.round((twh[i + 1] - twh[i]) * 10) / 10, color: twh[i + 1] >= twh[i] ? colors[1] : colors[4] })),
  };
};
