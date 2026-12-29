import { useMemo, useRef, useState } from "react";
import { TABLE_CAPTION, TABLE_SAMPLE } from "@/lib/data-sources/samples";
import { toTable } from "@/lib/data-sources/tables";
import { DemoCard, SampleNote } from "./parts";
import { ColumnSelect, PointsChart, usePicked } from "./tabular";

const [HEAD, ...BODY] = TABLE_SAMPLE;

/** A cell the reader can type in. Its text is what the page reads back from the table. */
const CELL = "block min-h-8 min-w-14 rounded-md border border-control-line bg-control px-2 py-1 text-ink transition hover:border-muted pointer-coarse:min-h-10";

/**
 * The "HTML table" page's demo: an ordinary table in the page, with cells the reader can change. On every change the
 * page reads the table's rows and cells back from the DOM, as it would read any table, and the chart follows.
 */
export function HtmlTableDemo() {
  const table = useRef<HTMLTableElement>(null);
  const [rows, setRows] = useState<string[][]>(() => TABLE_SAMPLE.map((row) => [...row]));
  /** Reads the table as it stands in the document: every row, and the text of every cell. */
  const read = () => {
    if (table.current) setRows([...table.current.rows].map((row) => [...row.cells].map((cell) => (cell.textContent ?? "").trim())));
  };
  const drawn = useMemo(() => toTable(rows), [rows]);
  const picked = usePicked(drawn);

  return (
    <DemoCard>
      <div className="@container">
        <div className="grid @3xl:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-4 border-b border-line p-4 @3xl:border-b-0 @3xl:border-r">
            <div className="overflow-x-auto">
              {/* The cells' first text never changes in React's eyes, so the reader's typing is left alone. */}
              <table ref={table} onInput={read} className="w-full border-separate border-spacing-x-2 border-spacing-y-1.5 text-left text-sm">
                <caption className="pb-2 text-left text-sm font-medium text-ink">A table in the page</caption>
                <thead>
                  <tr>
                    {HEAD.map((name) => (
                      <th key={name} scope="col" className="text-xs font-medium text-muted">
                        {name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {BODY.map((row) => (
                    <tr key={row[0]}>
                      {row.map((cell, column) => (
                        <td key={HEAD[column]}>
                          <span
                            role="textbox"
                            tabIndex={0}
                            aria-label={column === 0 ? `${HEAD[0]} of the row ${row[0]}` : `${HEAD[column]} for ${row[0]}`}
                            contentEditable="plaintext-only"
                            suppressContentEditableWarning
                            spellCheck={false}
                            // A cell holds one line: Enter leaves it rather than starting a second.
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                e.currentTarget.blur();
                              }
                            }}
                            className={column === 0 ? CELL : `${CELL} font-mono text-note tabular-nums`}
                          >
                            {cell}
                          </span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {drawn && <ColumnSelect label="Column to draw" table={drawn} columns={picked.values} value={picked.value} onChange={picked.setValue} />}
          </div>
          <div className="min-w-0 p-3">
            <PointsChart
              name="Chart drawn from the rows of the table"
              caption={TABLE_CAPTION}
              labels={picked.labelName}
              values={picked.valueName}
              points={picked.points}
              empty="The table needs a column of numbers."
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
