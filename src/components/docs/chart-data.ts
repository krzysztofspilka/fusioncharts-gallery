import { useEffect, useState } from "react";
import { withBase } from "@/lib/base-path";
import { makeDataTable } from "@/lib/fusion";

/** The rows of an example: its own, or those of the file it names in `public/docs/data`. They are undefined until they are here. */
export function useRows(data: unknown): unknown[] | undefined {
  const file = typeof data === "string" ? data : null;
  const [loaded, setLoaded] = useState<unknown[]>();
  useEffect(() => {
    if (!file) return;
    let active = true;
    fetch(withBase(`/docs/data/${file}`)).then((response) => response.json()).then((rows: unknown[]) => active && setLoaded(rows), () => active && setLoaded([]));
    return () => {
      active = false;
    };
  }, [file]);
  return file ? loaded : (data as unknown[] | undefined);
}

/** The table FusionTime draws from. It is null until it is made, and stays null for a chart without a schema. */
export function useDataTable(schema: unknown[] | undefined, rows: unknown[] | undefined): unknown {
  const [table, setTable] = useState<unknown>(null);
  useEffect(() => {
    if (!schema || !rows) return;
    let active = true;
    makeDataTable(rows as unknown[][], schema).then((made) => active && setTable(made));
    return () => {
      active = false;
    };
  }, [schema, rows]);
  return table;
}
