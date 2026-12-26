import { useEffect, useRef, useState } from "react";
import { LoadFailed } from "@/components/ErrorBoundary";
import { drawGrid } from "@/lib/fusiongrid";

const MEDALS = { Gold: "#E0A526", Silver: "#8E9BB3", Bronze: "#C4703A" } as const;

/** A column of medals, each count with a bar in its medal's color. */
const medals = (field: keyof typeof MEDALS) => ({
  field,
  width: "18%",
  type: "chart",
  chartConfig: { type: "bar", minValue: 0, maxValue: 45, showHundredPercentBar: false, valueTextPosition: "right", style: { positiveBarStyle: { fill: MEDALS[field] } } },
});

/** The live grid on the FusionGrid page: the teams that won the most medals in Paris in 2024. */
export function GridDemo({ label }: { label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let drawn: { dispose: () => void } | undefined;
    let gone = false;
    import("@/lib/real-data/custom-relations")
      .then(({ CUSTOM_RELATIONS }) => {
        if (gone || !box.current) return;
        const { teams } = CUSTOM_RELATIONS["packed-bubble"].data;
        return drawGrid(box.current, {
          schema: [{ name: "Team" }, { name: "Continent" }, ...["Gold", "Silver", "Bronze", "Total"].map((name) => ({ name, type: "number" as const }))],
          data: teams.map(({ name, group, gold, silver, bronze }) => [name, group, gold, silver, bronze, gold + silver + bronze]),
          defaultColumnOptions: { sortable: true, searchable: true },
          columns: [{ field: "Team", width: "20%" }, { field: "Continent", width: "14%" }, medals("Gold"), medals("Silver"), medals("Bronze"), { field: "Total", width: "12%" }],
        });
      })
      .then((result) => {
        if (gone) result?.dispose();
        else drawn = result;
      })
      .catch(() => {
        if (!gone) setFailed(true);
      });
    return () => {
      gone = true;
      drawn?.dispose();
    };
  }, []);

  if (failed) return <LoadFailed />;
  return <div ref={box} role="group" aria-label={label} className="h-full w-full" />;
}
