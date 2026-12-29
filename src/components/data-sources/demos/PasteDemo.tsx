import { useId, useMemo, useState, type ClipboardEvent } from "react";
import { CONTROL } from "@/components/dashboards/kit";
import { cn } from "@/lib/cn";
import { TABLE_CAPTION, TABLE_SAMPLE } from "@/lib/data-sources/samples";
import { parseDelimited, toTable, toTabbed } from "@/lib/data-sources/tables";
import { DemoCard, FIELD, Facts, SampleNote } from "./parts";
import { ColumnSelect, PointsChart, Problem, usePicked } from "./tabular";

/** Where the cells in the box came from. */
type Origin = "none" | "table" | "text" | "typed" | "sample";
const ORIGIN: Record<Origin, string> = {
  none: "Nothing yet",
  table: "The HTML table on the clipboard",
  text: "The tab-separated text on the clipboard",
  typed: "The text typed in the box",
  sample: "The sample",
};

const SAMPLE = toTabbed({ header: [...TABLE_SAMPLE[0]], rows: TABLE_SAMPLE.slice(1).map((row) => [...row]) });

/**
 * The rows of the first table in clipboard HTML, which is how a spreadsheet copies cells. The markup is only read,
 * never put on the page. Null when the HTML holds no table.
 */
function tableRows(html: string): string[][] | null {
  if (!html) return null;
  const table = new DOMParser().parseFromString(html, "text/html").querySelector("table");
  if (!table) return null;
  const rows = [...table.querySelectorAll("tr")].map((row) => [...row.querySelectorAll("th, td")].map((cell) => (cell.textContent ?? "").trim()));
  return rows.some((row) => row.length > 0) ? rows.filter((row) => row.length > 0) : null;
}

/**
 * The "A paste from a spreadsheet" page's demo: a box that takes a paste. A spreadsheet puts copied cells on the
 * clipboard as an HTML table and as tab-separated text; the page reads the table when it is there and the text
 * otherwise, shows the cells it got, and draws them. A button fills the box with a sample for a reader with no cells.
 */
export function PasteDemo() {
  const [text, setText] = useState("");
  const [origin, setOrigin] = useState<Origin>("none");
  const table = useMemo(() => toTable(parseDelimited(text, "\t")), [text]);
  const picked = usePicked(table);
  const fieldId = useId();
  const statusId = useId();

  function onPaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const fromTable = tableRows(event.clipboardData.getData("text/html"));
    const plain = event.clipboardData.getData("text/plain");
    if (!fromTable && !plain) return;
    // The box then shows the cells the page read, a tab between each, whichever form they came in.
    event.preventDefault();
    setText(fromTable ? fromTable.map((row) => row.join("\t")).join("\n") : plain.replace(/\r\n?/g, "\n").trim());
    setOrigin(fromTable ? "table" : "text");
  }

  const problem = text.trim() === "" ? null : !table ? "The cells need a row of column names, then a row of values." : picked.values.length === 0 ? "The cells need a column of numbers." : null;

  return (
    <DemoCard>
      <div className="@container">
        <div className="grid @3xl:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-3 border-b border-line p-4 @3xl:border-b-0 @3xl:border-r">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label htmlFor={fieldId} className="text-sm font-medium text-ink">
                Paste cells here
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  className={cn(CONTROL, "h-8 px-2.5 text-xs pointer-coarse:h-10")}
                  onClick={() => {
                    setText(SAMPLE);
                    setOrigin("sample");
                  }}
                >
                  Use sample
                </button>
                <button
                  type="button"
                  className={cn(CONTROL, "h-8 px-2.5 text-xs pointer-coarse:h-10")}
                  disabled={text === ""}
                  onClick={() => {
                    setText("");
                    setOrigin("none");
                  }}
                >
                  Clear
                </button>
              </div>
            </div>
            <textarea
              id={fieldId}
              value={text}
              onPaste={onPaste}
              onChange={(e) => {
                setText(e.target.value);
                setOrigin(e.target.value === "" ? "none" : "typed");
              }}
              aria-describedby={statusId}
              placeholder="Copy cells in Excel or Google Sheets, click here, then paste."
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              rows={8}
              className={cn(FIELD, "w-full flex-1 resize-y p-3 font-mono text-note leading-[1.55]")}
            />
            <Problem id={statusId}>{problem}</Problem>
            <Facts
              items={[
                { label: "Read from", value: ORIGIN[origin] },
                { label: "Rows", value: table ? table.rows.length.toLocaleString("en-US") : "None yet" },
              ]}
            />
            {table && picked.values.length > 0 && <ColumnSelect label="Column to draw" table={table} columns={picked.values} value={picked.value} onChange={picked.setValue} />}
          </div>
          <div className="min-w-0 p-3">
            <PointsChart
              name="Chart drawn from the pasted cells"
              caption={origin === "sample" ? TABLE_CAPTION : "Pasted cells"}
              labels={picked.labelName}
              values={picked.valueName}
              points={picked.points}
              empty="Paste cells into the box, or use the sample."
            />
            <div className="px-1 pt-2">
              <SampleNote of="behind the Use sample button">Cells you paste stay in your browser.</SampleNote>
            </div>
          </div>
        </div>
      </div>
    </DemoCard>
  );
}
