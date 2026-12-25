import { useMemo, useState } from "react";
import { Segmented } from "@/components/dashboards/kit";
import { ODATA_CAPTION, ODATA_QUERIES, fileName } from "@/lib/data-sources/samples";
import { recordsToTable } from "@/lib/data-sources/tables";
import { DemoCard, Facts, SampleNote } from "./parts";
import { ColumnSelect, FileLink, PointsChart, Problem, usePicked, useSampleText } from "./tabular";

/** The rows of an OData answer: the objects in its `value` list. Null when the text is not such an answer. */
function valueTable(text: string | null) {
  if (text === null) return null;
  try {
    return recordsToTable((JSON.parse(text) as { value?: unknown }).value);
  } catch {
    return null;
  }
}

/**
 * The "OData" page's demo: the reader picks one of a few prepared queries. Each stands for an OData address, shown on
 * the page, and its answer is a file of this site saved in OData's JSON format, which the page maps to the chart.
 */
export function ODataDemo() {
  const [id, setId] = useState(ODATA_QUERIES[0].id);
  const query = ODATA_QUERIES.find((q) => q.id === id) ?? ODATA_QUERIES[0];
  const { text, failed } = useSampleText(query.file);
  const table = useMemo(() => valueTable(text), [text]);
  const picked = usePicked(table);

  return (
    <DemoCard>
      <div className="flex flex-col gap-3 border-b border-line p-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="text-sm font-medium text-ink" aria-hidden="true">
              Query
            </span>
            <Segmented label="Query" options={ODATA_QUERIES.map((q) => ({ value: q.id, label: q.label }))} value={query.id} onChange={setId} />
          </div>
          {table && <ColumnSelect label="Value to draw" table={table} columns={picked.values} value={picked.value} onChange={picked.setValue} />}
        </div>
        <Facts
          items={[
            { label: "Stands for", value: query.address, code: true },
            { label: "Saved answer", value: <FileLink path={query.file}>{`Open ${fileName(query.file)}`}</FileLink> },
            { label: "Rows", value: table ? table.rows.length.toLocaleString("en-US") : "None yet" },
          ]}
        />
        <Problem>{failed ? "The page could not fetch this answer." : text !== null && !table ? "This answer has no value list the page can read." : null}</Problem>
      </div>
      <div className="p-3">
        <PointsChart name={`Chart of the rows the query ${query.label} returns`} caption={ODATA_CAPTION} labels={picked.labelName} values={picked.valueName} points={picked.points} bars empty="Reading the answer." />
        <div className="px-1 pt-2">
          <SampleNote>{"The answers are saved in OData's JSON format."}</SampleNote>
        </div>
      </div>
    </DemoCard>
  );
}
