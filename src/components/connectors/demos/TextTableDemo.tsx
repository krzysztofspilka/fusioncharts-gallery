import { useEffect, useId, useMemo, useState } from "react";
import { CONTROL } from "@/components/dashboards/kit";
import { cn } from "@/lib/cn";
import { CSV_SAMPLE, RECORDS_SAMPLE, SALES_CAPTION } from "@/lib/connectors/samples";
import { numberColumns, parseDelimited, recordsToTable, toTable, type Table } from "@/lib/connectors/tables";
import { DemoCard, FIELD, SampleNote } from "./parts";
import { ColumnSelect, PointsChart, Problem, usePicked } from "./tabular";

/** How long after the last keystroke the chart redraws, in ms. */
const SETTLE_MS = 250;

/** The text as a table, or what is wrong with it in a short plain line. */
type Reading = { table: Table; problem: null } | { table: null; problem: string };

const KEEPS = "The chart keeps the last valid version.";

const FORMATS = {
  csv: {
    name: "CSV",
    field: "CSV the page parses",
    sample: CSV_SAMPLE,
    read(text: string): Reading {
      const table = toTable(parseDelimited(text));
      if (!table) return { table: null, problem: `The CSV needs a row of column names, then a row of values. ${KEEPS}` };
      return numberColumns(table).length ? { table, problem: null } : { table: null, problem: `The CSV needs a column of numbers. ${KEEPS}` };
    },
  },
  records: {
    name: "JSON",
    field: "JSON in its own structure",
    sample: RECORDS_SAMPLE,
    read(text: string): Reading {
      let value: unknown;
      try {
        value = JSON.parse(text);
      } catch {
        return { table: null, problem: `This is not valid JSON yet. ${KEEPS}` };
      }
      const table = recordsToTable(value);
      if (!table) return { table: null, problem: `The JSON must be a list of objects. ${KEEPS}` };
      return numberColumns(table).length ? { table, problem: null } : { table: null, problem: `The objects need a field that holds a number. ${KEEPS}` };
    },
  },
} as const;

/**
 * The "CSV" and "JSON in another structure" pages' demo: a text box that holds data in a shape the chart can't read
 * by itself. The page turns it into rows, the reader picks the columns, and the chart redraws as they type. Text the
 * page can't read leaves the last good chart in place, with a line that says why.
 */
export function TextTableDemo({ format }: { format: "csv" | "records" }) {
  const { name, field, sample, read } = FORMATS[format];
  const [text, setText] = useState<string>(sample);
  const reading = useMemo(() => read(text), [read, text]);
  // The table the chart draws: the last one the page could read, taken once typing settles.
  const [drawn, setDrawn] = useState<Table | null>(() => read(sample).table);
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
      <div className="grid lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-3 border-b border-line p-4 lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor={fieldId} className="text-sm font-medium text-ink">
              {field}
            </label>
            <button type="button" className={cn(CONTROL, "h-8 px-2.5 text-xs pointer-coarse:h-10")} disabled={text === sample} onClick={() => setText(sample)}>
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
            rows={sample.split("\n").length + 1}
            className={cn(FIELD, "w-full flex-1 resize-y p-3 font-mono text-[13px] leading-[1.55]", reading.problem && "border-bad hover:border-bad")}
          />
          <Problem id={statusId}>{reading.problem}</Problem>
          {drawn && (
            <div className="flex flex-wrap gap-x-6 gap-y-3">
              {format === "records" && <ColumnSelect label="Label field" table={drawn} columns={picked.labels} value={picked.label} onChange={picked.setLabel} />}
              <ColumnSelect label={format === "records" ? "Value field" : "Column to draw"} table={drawn} columns={picked.values} value={picked.value} onChange={picked.setValue} />
            </div>
          )}
        </div>
        <div className="min-w-0 p-3">
          <PointsChart name={`Chart drawn from the ${name} in the text box`} caption={SALES_CAPTION} labels={picked.labelName} values={picked.valueName} points={picked.points} />
          <div className="px-1 pt-2">
            <SampleNote />
          </div>
        </div>
      </div>
    </DemoCard>
  );
}
