import { useMemo } from "react";
import { FusionRender } from "@/components/FusionRender";
import { useChartTheme } from "@/components/charts/ChartTheme";
import { withBase } from "@/lib/base-path";
import type { Pack } from "@/lib/catalog";
import { FEATURE_ID, GEOJSON_FILE, fileName } from "@/lib/data-sources/samples";
import { recordsToTable, toNumber } from "@/lib/data-sources/tables";
import { novaTokens } from "@/lib/skins";
import { WORLD, worldSource, type ColorRange } from "./map-source";
import { CHART_BOX, ChartWaiting, DemoCard, Facts, SampleNote } from "./parts";
import { ColumnSelect, FileLink, Problem, usePicked, useSampleText } from "./tabular";

const PACKS: Pack[] = ["maps"];

/** The features of a GeoJSON file as rows: one per feature, with its properties as the columns. Null if it is not one. */
function featureTable(text: string | null) {
  if (text === null) return null;
  try {
    const file = JSON.parse(text) as { features?: { properties?: unknown }[] };
    return recordsToTable((file.features ?? []).map((feature) => feature.properties ?? {}));
  } catch {
    return null;
  }
}

/**
 * The "GeoJSON" page's demo: the page fetches a GeoJSON file of this site and reads the properties of each feature.
 * The reader picks a property, and the world map colors each region by it, matched to its feature by id.
 */
export function GeoJsonDemo() {
  const { mode } = useChartTheme();
  const { text, failed } = useSampleText(GEOJSON_FILE);
  const table = useMemo(() => featureTable(text), [text]);
  const picked = usePicked(table);
  const idColumn = table ? table.header.indexOf(FEATURE_ID) : -1;

  const source = useMemo(() => {
    if (!table || picked.value < 0 || idColumn < 0) return null;
    const values = table.rows.flatMap((row) => {
      const value = toNumber(row[picked.value]);
      return value === null ? [] : [{ id: row[idColumn], value }];
    });
    if (values.length === 0) return null;
    // A gradient from the lowest value to the highest, through three of the palette's colors.
    const { palette } = novaTokens(mode);
    const low = Math.min(...values.map((v) => v.value));
    const high = Math.max(...values.map((v) => v.value));
    const colorrange: ColorRange = {
      gradient: "1",
      minvalue: String(low),
      code: palette[3],
      color: [
        { maxvalue: String((low + high) / 2), code: palette[4] },
        { maxvalue: String(high), code: palette[0] },
      ],
    };
    return worldSource(mode, `Sample ${picked.valueName} by region`, colorrange, values);
  }, [table, picked.value, picked.valueName, idColumn, mode]);

  return (
    <DemoCard>
      <div className="flex flex-col gap-3 border-b border-line p-4">
        {table && <ColumnSelect label="Property to draw" table={table} columns={picked.values} value={picked.value} onChange={picked.setValue} />}
        <Facts
          items={[
            { label: "Address", value: withBase(GEOJSON_FILE), code: true },
            { label: "File", value: <FileLink path={GEOJSON_FILE}>{`Open ${fileName(GEOJSON_FILE)}`}</FileLink> },
            { label: "Features", value: table ? table.rows.length.toLocaleString("en-US") : "None yet" },
          ]}
        />
        <Problem>{failed ? "The page could not fetch this file." : text !== null && !table ? "This file is not GeoJSON the page can read." : null}</Problem>
      </div>
      <div className="p-3">
        <div className={CHART_BOX}>
          {source ? (
            <FusionRender
              packs={PACKS}
              map={WORLD}
              type={`maps/${WORLD}`}
              width="100%"
              height="100%"
              dataFormat="json"
              dataSource={source}
              label={{ name: `World map colored by the ${picked.valueName} property of each GeoJSON feature` }}
            />
          ) : (
            <ChartWaiting />
          )}
        </div>
        <div className="px-1 pt-2">
          <SampleNote />
        </div>
      </div>
    </DemoCard>
  );
}
