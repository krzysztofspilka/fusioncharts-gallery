import { useState } from "react";
import { Segmented, TimeSeriesChart } from "@/components/dashboards/kit";
import { useChartTheme } from "@/components/charts/ChartTheme";
import { cn } from "@/lib/cn";
import { timeLook } from "@/lib/data-sources/look";
import { EDITABLE_ROWS, SAMPLE_TABLES, type Row, type SampleTable } from "@/lib/data-sources/samples";
import { makeDataTable } from "@/lib/fusion";
import type { ChartMode } from "@/lib/skins";
import { DemoCard, FIELD, SampleNote, TIME_CHART_BOX } from "./parts";

/** The chart redraws at most this often while the reader types a number, in ms. */
const REDRAW_MS = 400;

/** What the reader typed in each cell of a table's last rows, by row and column. A cell left alone has no entry. */
type Edits = Record<string, string>;
const cellKey = (row: number, column: number) => `${row}:${column}`;

/** The table's rows with the reader's numbers in place. Text that is not a number leaves the sample value. */
function editedRows(table: SampleTable, edits: Edits): Row[] {
  return table.rows.map((row, r) =>
    row.map((value, c) => {
      const typed = edits[cellKey(r, c)];
      const number = typed === undefined || typed.trim() === "" ? NaN : Number(typed);
      return Number.isFinite(number) ? number : value;
    }),
  );
}

/** The time-series data source: the schema and rows as a table, and one line per number column. */
async function tableSource(table: SampleTable, rows: Row[], mode: ChartMode): Promise<object> {
  return {
    chart: timeLook(mode),
    caption: { text: table.caption },
    extensions: { customrangeselector: { enabled: "0" } },
    yaxis: [{ plot: table.schema.slice(1).map((column) => ({ value: column.name, type: "line" })), title: table.axis }],
    data: await makeDataTable(rows, table.schema),
  };
}

/**
 * The "Time-series table" page's demo: a FusionTime chart drawn from a schema and rows. The reader switches between
 * two sample tables, or types new numbers into a table's last rows, and the chart is built again from the table.
 */
export function TableDemo() {
  const { mode } = useChartTheme();
  const [tableId, setTableId] = useState(SAMPLE_TABLES[0].id);
  const [edits, setEdits] = useState<Record<string, Edits>>({});
  const table = SAMPLE_TABLES.find((t) => t.id === tableId) ?? SAMPLE_TABLES[0];
  const tableEdits = edits[table.id] ?? {};
  const rows = editedRows(table, tableEdits);
  const firstEditable = table.rows.length - EDITABLE_ROWS;

  const setCell = (row: number, column: number, text: string) => setEdits((all) => ({ ...all, [table.id]: { ...all[table.id], [cellKey(row, column)]: text } }));

  return (
    <DemoCard>
      <div className="@container">
        <div className="grid @3xl:grid-cols-[minmax(0,21rem)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-4 border-b border-line p-4 @3xl:border-b-0 @3xl:border-r">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="text-sm font-medium text-ink" aria-hidden="true">
                Table
              </span>
              <Segmented label="Sample table" options={SAMPLE_TABLES.map((t) => ({ value: t.id, label: t.label }))} value={table.id} onChange={setTableId} />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-separate border-spacing-0 text-left text-sm">
                <caption className="pb-2 text-left text-sm text-muted">
                  The last {EDITABLE_ROWS} of {table.rows.length} rows
                </caption>
                <thead>
                  <tr>
                    {table.schema.map((column) => (
                      <th key={column.name} scope="col" className="border-b border-line pb-1.5 pr-3 text-xs font-medium text-muted">
                        {column.name}
                        <span className="ml-1.5 font-mono font-normal text-dim">{column.type}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(firstEditable).map((row, i) => {
                    const r = firstEditable + i;
                    return (
                      <tr key={`${table.id}:${r}`}>
                        <th scope="row" className="whitespace-nowrap py-1 pr-3 font-mono text-note font-normal text-ink">
                          {row[0]}
                        </th>
                        {table.schema.slice(1).map((column, k) => (
                          <td key={column.name} className="py-1 pr-3">
                            <input
                              type="number"
                              inputMode="decimal"
                              aria-label={`${column.name} on ${row[0]}`}
                              value={tableEdits[cellKey(r, k + 1)] ?? String(table.rows[r][k + 1])}
                              onChange={(e) => setCell(r, k + 1, e.target.value)}
                              className={cn(FIELD, "h-9 w-full min-w-16 px-2 font-mono text-note tabular-nums pointer-coarse:h-10")}
                            />
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          <div className="min-w-0 p-3">
            <TimeSeriesChart
              label={`Time-series chart drawn from the table: ${table.caption}`}
              className={TIME_CHART_BOX}
              mountKey={mode}
              dataKey={`${table.id}:${JSON.stringify(rows.slice(firstEditable))}`}
              build={() => tableSource(table, rows, mode)}
              throttle={REDRAW_MS}
              interactive
            />
            <div className="px-1 pt-2">
              <SampleNote />
            </div>
          </div>
        </div>
      </div>
    </DemoCard>
  );
}
