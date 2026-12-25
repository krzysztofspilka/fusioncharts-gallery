import { expect, fn, waitFor, within } from "storybook/test";
import preview from "../.storybook/preview";
import { Chart, type ChartProps } from "./Chart";
import { LAST_YEAR, SOLAR, YEARS } from "./solar";

interface SolarChartProps extends Pick<ChartProps, "type" | "height" | "onSelect"> {
  year: number;
}

/** A chart of every country in one year, so the year can be a control. */
function SolarChart({ type, year, ...chart }: SolarChartProps) {
  // Labels beside the slices leave no room for a doughnut on a phone. The legend names them instead.
  const names = type === "doughnut2d" ? { showLabels: "0", showValues: "0" } : {};
  return (
    <Chart
      {...chart}
      type={type}
      label={`Solar electricity by country in ${year}`}
      source={{
        chart: { caption: `Solar electricity in ${year}`, numberSuffix: " TWh", ...names },
        data: SOLAR.map(({ name, twh }) => ({ label: name, value: twh[YEARS.indexOf(year)] })),
      }}
    />
  );
}

const meta = preview.meta({
  title: "Chart",
  component: SolarChart,
  argTypes: {
    type: { control: "select", options: ["bar2d", "column2d", "doughnut2d"] },
    year: { control: "select", options: YEARS },
    height: { control: { type: "range", min: 240, max: 560, step: 20 } },
  },
  parameters: { controls: { include: ["type", "year", "height"] } },
  args: { year: LAST_YEAR, height: 400, onSelect: fn() },
});

export const Bars = meta.story({
  args: { type: "bar2d" },
  play: async ({ canvas }) => {
    const chart = within(canvas.getByRole("img"));
    // The chart library loads after the story renders, so the labels arrive a moment later.
    await waitFor(() => expect(chart.getByText("China")).toBeVisible(), { timeout: 10_000 });
  },
});

export const Columns = meta.story({ args: { type: "column2d" } });

export const Doughnut = meta.story({ args: { type: "doughnut2d" } });
