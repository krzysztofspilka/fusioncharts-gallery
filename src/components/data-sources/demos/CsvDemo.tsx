import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { CONTROL } from "@/components/dashboards/kit";
import { cn } from "@/lib/cn";
import { DELIMITERS, ENCODINGS, MAX_SKIP, decodeCsv, detectDelimiter, detectEncoding, encodeCsv, parseCsv, withDecimalComma, type CsvOptions } from "@/lib/data-sources/csv";
import { setCsvSetup } from "@/lib/data-sources/csv-setup";
import { CSV_SAMPLES } from "@/lib/data-sources/samples";
import { numberColumns, toTable, type Table } from "@/lib/data-sources/tables";
import { DemoCard, FIELD, SampleNote } from "./parts";
import { ColumnSelect, KEEPS, PointsChart, Problem, SETTLE_MS, usePicked, type Reading } from "./tabular";

/** The largest file the demo opens. The text box holds the whole file, so a bigger one would slow the page down. */
const MAX_BYTES = 1024 * 1024;
/** The most rows the chart draws. */
const MAX_POINTS = 100;

/** The file in the text box: its bytes as they came, and where the code finds it. */
interface Source {
  id: string;
  label: string;
  path: string;
  caption: string;
  bytes: Uint8Array;
  /** A sample's text, for the code. Null for a file the reader opened. */
  sample: string | null;
  /** The options it starts with, which Reset goes back to. */
  options: CsvOptions;
}

const SAMPLES: readonly Source[] = CSV_SAMPLES.map(({ text, ...sample }) => ({ ...sample, bytes: encodeCsv(text, sample.options.encoding), sample: text }));
const OPENED = "opened";

function read(text: string, options: CsvOptions): Reading {
  const rows = toTable(parseCsv(text, options), options.header);
  if (!rows) return { table: null, problem: options.header ? `The CSV needs a row of column names, then a row of values. ${KEEPS}` : `The CSV needs a row of values. ${KEEPS}` };
  const table = options.decimal === "," ? withDecimalComma(rows) : rows;
  return numberColumns(table).length ? { table, problem: null } : { table: null, problem: "No column reads as numbers. Check the options above the text." };
}

/**
 * The "CSV" page's demo: a text box with a CSV file in it, and the options a CSV import asks for. The page decodes and
 * parses the text itself, the reader picks the column, and the chart redraws. Text the page can't read leaves the last
 * good chart in place, with a line that says why. The card's Code tab follows the file, the options and the column.
 */
export function CsvDemo() {
  const [source, setSource] = useState<Source>(SAMPLES[0]);
  const [options, setOptions] = useState<CsvOptions>(SAMPLES[0].options);
  const [text, setText] = useState(() => decodeCsv(SAMPLES[0].bytes, SAMPLES[0].options.encoding));
  const [opened, setOpened] = useState<Source | null>(null);
  const [refused, setRefused] = useState<string | null>(null);
  const reading = useMemo(() => read(text, options), [text, options]);
  // What the chart draws: the last table the page could read, taken once typing settles.
  const [drawn, setDrawn] = useState<{ table: Table | null; caption: string }>(() => ({ table: reading.table, caption: SAMPLES[0].caption }));
  useEffect(() => {
    if (!reading.table) return;
    const { table } = reading;
    const timer = setTimeout(() => setDrawn({ table, caption: source.caption }), SETTLE_MS);
    return () => clearTimeout(timer);
  }, [reading, source]);
  const picked = usePicked(drawn.table);
  const { label, value, labelName, valueName } = picked;

  useEffect(() => {
    if (label < 0 || value < 0) return;
    setCsvSetup({ file: { path: source.path, text: source.sample }, caption: source.caption, options, label: { name: labelName, index: label }, value: { name: valueName, index: value } });
  }, [source, options, label, value, labelName, valueName]);

  const id = useId();
  const [fieldId, statusId, fileId] = ["text", "status", "file"].map((part) => `${id}-${part}`);
  const original = useMemo(() => decodeCsv(source.bytes, options.encoding), [source, options.encoding]);
  const edited = text !== original;

  function load(next: Source) {
    setSource(next);
    setOptions(next.options);
    setText(decodeCsv(next.bytes, next.options.encoding));
    setRefused(null);
  }

  async function open(file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_BYTES) return setRefused("This demo opens files up to 1 MB.");
    const bytes = new Uint8Array(await file.arrayBuffer());
    const next: Source = { id: OPENED, label: file.name, path: `/${file.name}`, caption: file.name, bytes, sample: null, options: { ...CSV_SAMPLES[0].options, encoding: detectEncoding(bytes) } };
    setOpened(next);
    load(next);
  }

  const set = <K extends keyof CsvOptions>(key: K, value: CsvOptions[K]) => setOptions((now) => ({ ...now, [key]: value }));

  /** Reads the same bytes in another encoding. Text the reader has typed is first written in the encoding it was in. */
  function setEncoding(encoding: CsvOptions["encoding"]) {
    setText(decodeCsv(edited ? encodeCsv(text, options.encoding) : source.bytes, encoding));
    set("encoding", encoding);
  }

  const found = DELIMITERS.find((delimiter) => delimiter.value === detectDelimiter(text, options));
  const garbled = text.includes("\uFFFD") ? "Some letters are not in this encoding. Try another one." : null;
  const cut = picked.points.length > MAX_POINTS;
  const points = useMemo(() => (picked.points.length > MAX_POINTS ? picked.points.slice(0, MAX_POINTS) : picked.points), [picked.points]);

  return (
    <DemoCard>
      <div className="@container border-b border-line p-4">
        <div className="grid grid-cols-2 gap-3 @[44rem]:grid-cols-4" role="group" aria-label="CSV options">
          <Option
            label="File"
            value={source.id}
            options={[...SAMPLES, ...(opened ? [opened] : [])].map((sample) => ({ value: sample.id, label: sample.label }))}
            onChange={(next) => load(next === OPENED && opened ? opened : (SAMPLES.find((sample) => sample.id === next) ?? SAMPLES[0]))}
          />
          <Option label="Delimiter" value={options.delimiter} options={[{ value: "", label: `Detect: ${found?.label.toLowerCase()}` }, ...DELIMITERS]} onChange={(next) => set("delimiter", next)} />
          <Labelled label="Encoding">
            {(controlId) => (
              <select id={controlId} className={cn(CONTROL, "w-full min-w-0")} value={options.encoding} onChange={(e) => setEncoding(e.target.value as CsvOptions["encoding"])}>
                {ENCODINGS.map(({ group, choices }) => (
                  <optgroup key={group} label={group}>
                    <Choices of={choices} />
                  </optgroup>
                ))}
              </select>
            )}
          </Labelled>
          <Option
            label="Decimal separator"
            value={options.decimal}
            options={[
              { value: ".", label: "Point" },
              { value: ",", label: "Comma" },
            ]}
            onChange={(next) => set("decimal", next)}
          />
          <Option
            label="First row"
            value={options.header ? "names" : "data"}
            options={[
              { value: "names", label: "Column names" },
              { value: "data", label: "Data" },
            ]}
            onChange={(next) => set("header", next === "names")}
          />
          <Option
            label="Quote character"
            value={options.quote}
            options={[
              { value: '"', label: 'Double "' },
              { value: "'", label: "Single '" },
            ]}
            onChange={(next) => set("quote", next)}
          />
          <Option
            label="Comment lines"
            value={options.comments}
            options={[
              { value: "", label: "None" },
              { value: "#", label: "Start with #" },
              { value: "//", label: "Start with //" },
            ]}
            onChange={(next) => set("comments", next)}
          />
          <Labelled label="Lines to skip at the top">
            {(controlId) => (
              <input
                id={controlId}
                type="number"
                min={0}
                max={MAX_SKIP}
                value={options.skip}
                onChange={(e) => set("skip", Math.min(MAX_SKIP, Math.max(0, Math.trunc(e.target.valueAsNumber || 0))))}
                className={cn(FIELD, "h-[2.375rem] w-full px-2.5 text-sm font-medium tabular-nums pointer-coarse:h-[2.875rem]")}
              />
            )}
          </Labelled>
        </div>
      </div>
      <div className="@container">
        <div className="grid @3xl:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-3 border-b border-line p-4 @3xl:border-b-0 @3xl:border-r">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label htmlFor={fieldId} className="text-sm font-medium text-ink">
                CSV the page parses
              </label>
              <div className="flex gap-2">
                <span className="relative">
                  <input
                    id={fileId}
                    type="file"
                    accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain"
                    onChange={(e) => {
                      void open(e.target.files?.[0]);
                      // Cleared, so picking the same file again opens it again.
                      e.target.value = "";
                    }}
                    className="peer sr-only"
                  />
                  <label htmlFor={fileId} className={cn(CONTROL, "h-8 cursor-pointer px-2.5 text-xs peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand2 pointer-coarse:h-10")}>
                    Open a file
                  </label>
                </span>
                <button type="button" className={cn(CONTROL, "h-8 px-2.5 text-xs pointer-coarse:h-10")} disabled={!edited && options === source.options} onClick={() => load(source)}>
                  Reset
                </button>
              </div>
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
              rows={8}
              className={cn(FIELD, "w-full flex-1 resize-y whitespace-pre p-3 font-mono text-note leading-[1.55]", reading.problem && "border-bad hover:border-bad")}
            />
            <Problem id={statusId}>{refused ?? reading.problem ?? garbled}</Problem>
            {drawn.table && (
              <div className="flex flex-wrap gap-x-6 gap-y-3">
                <ColumnSelect label="Column to draw" table={drawn.table} columns={picked.values} value={value} onChange={picked.setValue} />
              </div>
            )}
          </div>
          <div className="min-w-0 p-3">
            <PointsChart name="Chart drawn from the CSV in the text box" caption={drawn.caption} labels={labelName} values={valueName} points={points} />
            <div className="px-1 pt-2">
              <SampleNote of={opened ? "in the first three files" : undefined}>
                {cut ? `The chart draws the first ${MAX_POINTS} of ${picked.points.length.toLocaleString("en-US")} rows. ` : ""}A file you open stays in your browser.
              </SampleNote>
            </div>
          </div>
        </div>
      </div>
    </DemoCard>
  );
}

/** One of the options above the text box: its name in small text, with the control under it. */
function Labelled({ label, children }: { label: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col justify-end gap-1">
      <label htmlFor={id} className="text-xs font-medium text-muted">
        {label}
      </label>
      {children(id)}
    </div>
  );
}

function Option<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly { value: T; label: string }[]; onChange: (value: T) => void }) {
  return (
    <Labelled label={label}>
      {(id) => (
        <select id={id} className={cn(CONTROL, "w-full min-w-0")} value={value} onChange={(e) => onChange(e.target.value as T)}>
          <Choices of={options} />
        </select>
      )}
    </Labelled>
  );
}

function Choices({ of }: { of: readonly { value: string; label: string }[] }) {
  return of.map(({ value, label }) => (
    <option key={value} value={value}>
      {label}
    </option>
  ));
}
