import { createColumnHelper, createSortedRowModel, rowSortingFeature, sortFn_basic, tableFeatures, useTable } from "@tanstack/react-table";
import { Chart } from "../chart/Chart";
import type { ChartTheme } from "../chart/chart-theme";

export interface Year {
  year: number;
  /** Solar electricity made, in terawatt-hours. */
  twh: number;
  added: number;
}

const features = tableFeatures({ rowSortingFeature, sortedRowModel: createSortedRowModel(), sortFns: { basic: sortFn_basic } });
const column = createColumnHelper<typeof features, Year>();
const columns = column.columns([
  column.accessor("year", { header: "Year", sortFn: "basic" }),
  column.accessor("twh", { header: "TWh", sortFn: "basic" }),
  column.accessor("added", { header: "Added", sortFn: "basic" }),
]);
const ARROWS = { asc: "↑", desc: "↓" };

export function YearTable({ country, rows }: { country: string; rows: Year[] }) {
  const table = useTable({ features, columns, data: rows, initialState: { sorting: [{ id: "year", desc: false }] } });
  const sorted = table.getRowModel().rows;

  // The chart draws the rows in the table's order. A year keeps its color wherever it lands.
  const source = (theme: ChartTheme) => {
    const colors = theme.paletteColors.split(",");
    return {
      chart: { numberSuffix: " TWh", showValues: "0" },
      data: sorted.map(({ original }) => ({ label: String(original.year), value: original.twh, color: colors[original.year % colors.length] })),
    };
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[17rem_1fr]">
      <div className="rounded-xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id} className="border-b border-border">
                {group.headers.map((header) => {
                  const order = header.column.getIsSorted();
                  return (
                    <th key={header.id} aria-sort={order ? (order === "asc" ? "ascending" : "descending") : "none"} className="p-1 text-left">
                      <button type="button" onClick={header.column.getToggleSortingHandler()} className="flex h-9 cursor-pointer items-center gap-1 rounded-md px-3 font-medium hover:bg-secondary pointer-coarse:h-11">
                        <table.FlexRender header={header} />
                        <span aria-hidden="true" className="w-3">
                          {order ? ARROWS[order] : ""}
                        </span>
                      </button>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {sorted.map((row) => (
              <tr key={row.id} className="border-b border-border last:border-0">
                {row.getAllCells().map((cell) => (
                  <td key={cell.id} className="px-4 py-2 tabular-nums">
                    <table.FlexRender cell={cell} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="rounded-xl border border-border bg-card p-5">
        <h3 className="mb-3 font-semibold">Solar electricity in {country}</h3>
        <Chart type="column2d" source={source} height={360} label={`Solar electricity in ${country}, in the table's order`} />
      </div>
    </div>
  );
}
