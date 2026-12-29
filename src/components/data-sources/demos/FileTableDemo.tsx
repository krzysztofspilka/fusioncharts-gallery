import { CodeBlock } from "@/components/CodeBlock";
import { useMemo } from "react";
import { SALES_CAPTION, SALES_FILES, SHEET_ADDRESS, SHEET_CAPTION, SHEET_FILE, fileName } from "@/lib/data-sources/samples";
import { parseDelimited, recordsToTable, toTable, type Table } from "@/lib/data-sources/tables";
import { DemoCard, Facts, SampleNote } from "./parts";
import { ColumnSelect, FileLink, PointsChart, Problem, usePicked, useSampleText } from "./tabular";

const fromCsv = (text: string): Table | null => toTable(parseDelimited(text));
const fromJson = (text: string): Table | null => {
  try {
    return recordsToTable(JSON.parse(text));
  } catch {
    return null;
  }
};

/** The sample file each page reads, how its text becomes rows, and what the page says about it. */
const SOURCES = {
  sheet: { file: SHEET_FILE, read: fromCsv, caption: SHEET_CAPTION, stands: SHEET_ADDRESS, note: "The sample is saved in the format a published sheet returns." },
  "server-csv": { file: SALES_FILES.csv, read: fromCsv, caption: SALES_CAPTION, stands: null, note: null },
  "server-json": { file: SALES_FILES.json, read: fromJson, caption: SALES_CAPTION, stands: null, note: null },
} as const;

/**
 * The demo of the pages that read one sample file of this site: a published Google Sheet's CSV, and the CSV and JSON
 * files the FusionCharts.NET data engine reads on a server. The page shows the file, the reader picks the column to
 * draw, and the chart is drawn here, in the browser.
 */
export function FileTableDemo({ source }: { source: keyof typeof SOURCES }) {
  const { file, read, caption, stands, note } = SOURCES[source];
  const { text, failed } = useSampleText(file);
  const table = useMemo(() => (text === null ? null : read(text)), [read, text]);
  const picked = usePicked(table);
  const name = fileName(file);

  return (
    <DemoCard>
      <div className="@container">
        <div className="grid @3xl:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-3 border-b border-line p-4 @3xl:border-b-0 @3xl:border-r">
            <Facts
              items={[
                ...(stands ? [{ label: "A real sheet's address", value: stands, code: true }] : []),
                { label: "Sample file", value: <FileLink path={file}>{`Open ${name}`}</FileLink> },
              ]}
            />
            <figure className="min-w-0 overflow-hidden rounded-lg border border-line bg-code">
              <figcaption className="border-b border-line px-3 py-1.5 font-mono text-xs text-muted">{name}</figcaption>
              <pre tabIndex={0} role="group" aria-label={`The text of ${name}`} className="max-h-64 overflow-auto p-3 font-mono text-note leading-[1.55]">
                <CodeBlock code={text ?? ""} file={name} />
              </pre>
            </figure>
            {table && <ColumnSelect label="Column to draw" table={table} columns={picked.values} value={picked.value} onChange={picked.setValue} />}
            <Problem>{failed ? "The page could not fetch this file." : text !== null && !table ? "The page could not read rows from this file." : null}</Problem>
          </div>
          <div className="min-w-0 p-3">
            <PointsChart name={`Chart drawn from the file ${name}`} caption={caption} labels={picked.labelName} values={picked.valueName} points={picked.points} empty="Reading the file." />
            <div className="px-1 pt-2">
              <SampleNote>{note}</SampleNote>
            </div>
          </div>
        </div>
      </div>
    </DemoCard>
  );
}
