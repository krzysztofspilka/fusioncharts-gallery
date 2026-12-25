import { useMemo } from "react";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import { withBase } from "@/lib/base-path";
import { FEATURE_NAME, TOPOJSON_FILE, TOPOJSON_OBJECT, fileName } from "@/lib/data-sources/samples";
import { recordsToTable, type Table } from "@/lib/data-sources/tables";
import { DemoCard, Facts, SampleNote } from "./parts";
import { ColumnSelect, FileLink, PointsChart, Problem, usePicked, useSampleText } from "./tabular";

const count = (n: number, noun: string) => `${n.toLocaleString("en-US")} ${noun}${n === 1 ? "" : "s"}`;

/** The two steps: what the TopoJSON file holds, then the GeoJSON features it converts to, with their properties as rows. */
function convert(text: string | null): { arcs: number; shapes: number; table: Table | null } | null {
  if (text === null) return null;
  try {
    const topology = JSON.parse(text) as Topology;
    const object = topology.objects[TOPOJSON_OBJECT] as GeometryCollection;
    const { features } = feature(topology, object);
    return { arcs: topology.arcs.length, shapes: object.geometries.length, table: recordsToTable(features.map((f) => f.properties ?? {})) };
  } catch {
    return null;
  }
}

/**
 * The "TopoJSON" page's demo, in its two steps: the page fetches a TopoJSON file of this site, `topojson-client` turns
 * it into GeoJSON features, and the chart draws the property the reader picks for each feature.
 */
export function TopoJsonDemo() {
  const { text, failed } = useSampleText(TOPOJSON_FILE);
  const converted = useMemo(() => convert(text), [text]);
  const table = converted?.table ?? null;
  const picked = usePicked(table);

  return (
    <DemoCard>
      <div className="flex flex-col gap-3 border-b border-line p-4">
        {table && <ColumnSelect label="Property to draw" table={table} columns={picked.values} value={picked.value} onChange={picked.setValue} />}
        <Facts
          items={[
            { label: "Address", value: withBase(TOPOJSON_FILE), code: true },
            { label: "File", value: <FileLink path={TOPOJSON_FILE}>{`Open ${fileName(TOPOJSON_FILE)}`}</FileLink> },
            { label: "1. The file", value: converted ? `A topology: ${count(converted.shapes, "region")} that share ${count(converted.arcs, "arc")}` : "Not read yet" },
            { label: "2. Converted", value: table ? `${count(table.rows.length, "GeoJSON feature")}, each with its own outline` : "Not converted yet" },
          ]}
        />
        <Problem>{failed ? "The page could not fetch this file." : text !== null && !table ? "This file is not TopoJSON the page can read." : null}</Problem>
      </div>
      <div className="p-3">
        <PointsChart
          name={`Chart of the ${picked.valueName} property of each converted feature`}
          caption={`Sample ${picked.valueName} by district`}
          labels={table?.header[table.header.indexOf(FEATURE_NAME)] ?? picked.labelName}
          values={picked.valueName}
          points={picked.points}
          bars
          empty="Reading the file."
        />
        <div className="px-1 pt-2">
          <SampleNote />
        </div>
      </div>
    </DemoCard>
  );
}
