import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Chart } from "../chart/Chart";
import { mix, type ChartTheme } from "../chart/chart-theme";
import { SOLAR, YEARS, solarIn } from "../data/solar";

export function ShadcnCards() {
  const [country, setCountry] = useState("Spain");
  const { twh } = solarIn(country);
  const times = Math.round((twh[twh.length - 1] / twh[0]) * 10) / 10;

  return (
    <div className="grid gap-4 md:grid-cols-5">
      <Card className="md:col-span-3">
        <CardHeader className="flex items-start justify-between gap-4">
          <div className="grid gap-1.5">
            <CardTitle>Solar electricity</CardTitle>
            <CardDescription>Drag across the strip below the chart to zoom</CardDescription>
          </div>
          <Select value={country} onValueChange={(value) => value && setCountry(value)}>
            <SelectTrigger aria-label="Country" className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {GROWN.map(({ name }) => (
                <SelectItem key={name} value={name}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          <Chart type="timeseries" source={history(twh)} height={340} label={`Solar electricity in ${country} by year`} />
        </CardContent>
      </Card>
      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle>Growth in ten years</CardTitle>
          <CardDescription>
            Output in {YEARS[YEARS.length - 1]} against {YEARS[0]}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Chart type="angulargauge" source={growth(times)} height={300} label={`${country} makes ${times} times as much solar electricity as in ${YEARS[0]}`} />
        </CardContent>
      </Card>
      <Card className="md:col-span-5">
        <CardHeader>
          <CardTitle>{`Each year's gain`}</CardTitle>
          <CardDescription>In percent, and the stronger the color the faster the year</CardDescription>
        </CardHeader>
        <CardContent>
          <Chart type="heatmap" source={gains} height={300} label="Yearly growth of solar electricity by country" />
        </CardContent>
      </Card>
    </div>
  );
}

/** Brazil and China started close to zero, so a multiple says little about them. */
const GROWN = SOLAR.filter(({ twh }) => twh[0] > 0 && twh[twh.length - 1] / twh[0] <= 15);

const history = (twh: number[]) => ({
  legend: { enabled: "0" },
  yAxis: [{ plot: { value: "Solar", type: "smooth-area" }, format: { suffix: " TWh" }, title: "" }],
  extensions: { standardRangeSelector: { enabled: "0" }, customRangeSelector: { enabled: "0" } },
  table: {
    schema: [
      { name: "Year", type: "date", format: "%Y" },
      { name: "Solar", type: "number" },
    ],
    rows: YEARS.map((year, i) => [String(year), twh[i]]),
  },
});

const growth = (times: number) => (theme: ChartTheme) => {
  const colors = theme.paletteColors.split(",");
  return {
    chart: { lowerLimit: "0", upperLimit: "12", numberSuffix: "×", showValue: "1", valueFontSize: "28", gaugeFillMix: "{light-0}", gaugeInnerRadius: "70%", showGaugeBorder: "0", majorTMNumber: "7", minorTMNumber: "0" },
    colorRange: { color: [4, 8, 12].map((max, i) => ({ minValue: max - 4, maxValue: max, code: [colors[0], colors[1], colors[3]][i] })) },
    dials: { dial: [{ value: times, bgColor: theme.valueFontColor, baseWidth: "7", rearExtension: "0" }] },
  };
};

const STEPS = [5, 15, 30, 60, 100];
/** The heat map shows the last six years. */
const FIRST = YEARS.length - 6;

const gains = (theme: ChartTheme) => {
  const color = theme.paletteColors.split(",")[0];
  const countries = SOLAR.filter(({ twh }) => twh[0] > 0);
  return {
    chart: { showValues: "1", showLegend: "0", mapByPercent: "0", showPlotBorder: "1", plotBorderColor: theme.bgColor },
    rows: { row: countries.map(({ name }) => ({ id: name, label: name })) },
    columns: { column: YEARS.slice(FIRST).map((year) => ({ id: String(year), label: String(year) })) },
    dataset: [
      {
        data: countries.flatMap(({ name, twh }) =>
          YEARS.slice(FIRST).map((year, i) => ({ rowid: name, columnid: String(year), value: Math.round((twh[FIRST + i] / twh[FIRST + i - 1] - 1) * 100) })),
        ),
      },
    ],
    colorrange: { gradient: "0", color: STEPS.map((max, i) => ({ minvalue: STEPS[i - 1] ?? -20, maxvalue: max, code: mix(theme.bgColor, color, 0.1 + i * 0.16) })) },
  };
};
