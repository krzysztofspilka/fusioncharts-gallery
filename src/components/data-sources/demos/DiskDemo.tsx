import { useId, useState, type DragEvent } from "react";
import { withBase } from "@/lib/base-path";
import { cn } from "@/lib/cn";
import { SALES_FILES, fileName } from "@/lib/data-sources/samples";
import { numberColumns, parseDelimited, recordsToTable, toTable, type Table } from "@/lib/data-sources/tables";
import { DemoCard, Facts, SampleNote } from "./parts";
import { ColumnSelect, PointsChart, Problem, usePicked } from "./tabular";

/** A file the reader handed over, read in the page. */
interface Read {
  name: string;
  bytes: number;
  table: Table | null;
}

/** A JSON file must hold a list of plain objects; anything else is read as CSV. */
function readTable(name: string, text: string): Table | null {
  if (/\.json$/i.test(name) || /^\s*[[{]/.test(text)) {
    try {
      return recordsToTable(JSON.parse(text));
    } catch {
      return null;
    }
  }
  return toTable(parseDelimited(text));
}

const size = (bytes: number) => (bytes < 1024 ? `${bytes} bytes` : `${(bytes / 1024).toFixed(1)} KB`);

const SAMPLE_LINK = "inline-flex min-h-8 items-center text-muted underline decoration-line-strong underline-offset-4 transition hover:text-ink hover:decoration-current pointer-coarse:min-h-10";

/**
 * The "A file from disk" page's demo: a file input, inside an area that also takes a dropped file. The page reads the
 * CSV or JSON file in the browser, without sending it anywhere, and draws the column the reader picks. Two sample files
 * of this site are there to download and hand back.
 */
export function DiskDemo() {
  const [read, setRead] = useState<Read | null>(null);
  const [over, setOver] = useState(false);
  const picked = usePicked(read?.table ?? null);
  const inputId = useId();
  const statusId = useId();

  async function take(file: File | undefined) {
    if (!file) return;
    const text = await file.text();
    setRead({ name: file.name, bytes: file.size, table: readTable(file.name, text) });
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setOver(false);
    void take(event.dataTransfer.files[0]);
  }

  const problem = !read ? null : !read.table ? "The page could not read rows from this file. It takes a CSV file, or a JSON list of objects." : numberColumns(read.table).length === 0 ? "This file has no column of numbers to draw." : null;

  return (
    <DemoCard>
      <div className="@container">
        <div className="grid @3xl:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-3 border-b border-line p-4 @3xl:border-b-0 @3xl:border-r">
            <div
              onDragOver={(event) => {
                event.preventDefault();
                setOver(true);
              }}
              onDragLeave={() => setOver(false)}
              onDrop={onDrop}
              data-drop-area=""
              className={cn("flex flex-col gap-2 rounded-lg border border-dashed border-control-line p-4 transition", over && "border-brand2 bg-control-selected")}
            >
              <label htmlFor={inputId} className="text-sm font-medium text-ink">
                A CSV or JSON file
              </label>
              <input
                id={inputId}
                type="file"
                accept=".csv,.json,text/csv,application/json"
                aria-describedby={statusId}
                onChange={(event) => void take(event.target.files?.[0])}
                className="block w-full max-w-full cursor-pointer text-sm text-muted file:mr-3 file:h-9 file:cursor-pointer file:rounded-lg file:border file:border-solid file:border-control-line file:bg-control file:px-3 file:text-sm file:font-medium file:text-ink hover:file:border-muted hover:file:bg-control-hover pointer-coarse:file:h-11"
              />
              <p className="text-sm text-muted">Or drop a file on this box.</p>
            </div>
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
              Samples to download
              {[SALES_FILES.csv, SALES_FILES.json].map((path) => (
                <a key={path} href={withBase(path)} download={fileName(path)} className={SAMPLE_LINK}>
                  {fileName(path)}
                </a>
              ))}
            </p>
            <Problem id={statusId}>{problem}</Problem>
            <Facts
              items={[
                { label: "File", value: read ? `${read.name}, ${size(read.bytes)}` : "None yet" },
                { label: "Rows", value: read?.table ? read.table.rows.length.toLocaleString("en-US") : "None yet" },
              ]}
            />
            {read?.table && picked.values.length > 0 && <ColumnSelect label="Column to draw" table={read.table} columns={picked.values} value={picked.value} onChange={picked.setValue} />}
          </div>
          <div className="min-w-0 p-3">
            <PointsChart
              name={read ? `Chart drawn from the file ${read.name}` : "Chart drawn from the file you pick"}
              caption={read ? read.name : ""}
              labels={picked.labelName}
              values={picked.valueName}
              points={picked.points}
              empty="Pick a file, or drop one on the box."
            />
            <div className="px-1 pt-2">
              <SampleNote of="in the two files to download">A file you pick stays in your browser.</SampleNote>
            </div>
          </div>
        </div>
      </div>
    </DemoCard>
  );
}
