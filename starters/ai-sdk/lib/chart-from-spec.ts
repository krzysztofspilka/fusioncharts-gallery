import type { ChartSpec } from "./chart-spec";
import { SOLAR, YEARS } from "./solar";

/** Every figure comes from the data here. The spec only says which ones to show. */
export function chartFromSpec({ type, title, countries, years }: ChartSpec) {
  const chart = { caption: title, numberSuffix: " TWh", showValues: "0", drawAnchors: "0" };
  const picked = SOLAR.filter(({ name }) => countries.includes(name));
  const columns = YEARS.flatMap((year, at) => (years.includes(year) ? { year, at } : []));

  // One year reads best with the countries side by side.
  if (columns.length === 1) {
    return { type: "column2d", source: { chart, data: picked.map(({ name, twh }) => ({ label: name, value: twh[columns[0].at] })) } };
  }
  return {
    type,
    source: {
      chart,
      categories: [{ category: columns.map(({ year }) => ({ label: String(year) })) }],
      dataset: picked.map(({ name, twh }) => ({ seriesname: name, data: columns.map(({ at }) => ({ value: twh[at] })) })),
    },
  };
}
