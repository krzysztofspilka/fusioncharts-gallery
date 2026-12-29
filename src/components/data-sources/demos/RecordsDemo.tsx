import { useEffect, useId, useMemo, useState } from "react";
import { CONTROL } from "@/components/dashboards/kit";
import { cn } from "@/lib/cn";
import { RECORDS_SAMPLE, SALES_CAPTION } from "@/lib/data-sources/samples";
import { numberColumns, recordsToTable, type Table } from "@/lib/data-sources/tables";
import { DemoCard, FIELD, SampleNote } from "./parts";
import { ColumnSelect, KEEPS, PointsChart, Problem, SETTLE_MS, usePicked, type Reading } from "./tabular";

function read(text: string): Reading {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { table: null, problem: `This is not valid JSON yet. ${KEEPS}` };
  }
  const table = recordsToTable(value);
  if (!table) return { table: null, problem: `The JSON must be a list of objects. ${KEEPS}` };
  return numberColumns(table).length ? { table, problem: null } : { table: null, problem: `The objects need a field that holds a number. ${KEEPS}` };
}

/**
 * The "JSON in another structure" page's demo: a text box with a list of plain objects, which the chart can't read by
 * itself. The page turns it into rows, the reader picks the fields, and the chart redraws as they type. Text the page
 * can't read leaves the last good chart in place, with a line that says why.
 */
export function RecordsDemo() {
  const [text, setText] = useState<string>(RECORDS_SAMPLE);
  const reading = useMemo(() => read(text), [text]);
  // The table the chart draws: the last one the page could read, taken once typing settles.
  const [drawn, setDrawn] = useState<Table | null>(() => read(RECORDS_SAMPLE).table);
  useEffect(() => {
    if (!reading.table) return;
    const table = reading.table;
    const timer = setTimeout(() => setDrawn(table), SETTLE_MS);
    return () => clearTimeout(timer);
  }, [reading]);
  const picked = usePicked(drawn);
  const fieldId = useId();
  const statusId = useId();

  return (
    <DemoCard>
      <div className="@container">
        <div className="grid @3xl:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-3 border-b border-line p-4 @3xl:border-b-0 @3xl:border-r">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor={fieldId} className="text-sm font-medium text-ink">
                JSON in its own structure
              </label>
              <button type="button" className={cn(CONTROL, "h-8 px-2.5 text-xs pointer-coarse:h-10")} disabled={text === RECORDS_SAMPLE} onClick={() => setText(RECORDS_SAMPLE)}>
                Reset
              </button>
            </div>
            <textarea
              id={fieldId}
              value={text}
              onChange={(e) => setText(e.target.value)}
              aria-describedby={statusId}
              aria-invalid={reading.problem ? true : undefined}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              rows={RECORDS_SAMPLE.split("\n").length + 1}
              className={cn(FIELD, "w-full flex-1 resize-y p-3 font-mono text-note leading-[1.55]", reading.problem && "border-bad hover:border-bad")}
            />
            <Problem id={statusId}>{reading.problem}</Problem>
            {drawn && (
              <div className="flex flex-wrap gap-x-6 gap-y-3">
                <ColumnSelect label="Label field" table={drawn} columns={picked.labels} value={picked.label} onChange={picked.setLabel} />
                <ColumnSelect label="Value field" table={drawn} columns={picked.values} value={picked.value} onChange={picked.setValue} />
              </div>
            )}
          </div>
          <div className="min-w-0 p-3">
            <PointsChart name="Chart drawn from the JSON in the text box" caption={SALES_CAPTION} labels={picked.labelName} values={picked.valueName} points={picked.points} />
            <div className="px-1 pt-2">
              <SampleNote />
            </div>
          </div>
        </div>
      </div>
    </DemoCard>
  );
}
