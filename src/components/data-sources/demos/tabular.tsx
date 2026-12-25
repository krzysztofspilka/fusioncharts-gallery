import { useEffect, useId, useMemo, useState } from "react";
import { FusionRender } from "@/components/FusionRender";
import { CONTROL } from "@/components/dashboards/kit";
import { useChartTheme } from "@/components/charts/ChartTheme";
import { withBase } from "@/lib/base-path";
import type { Pack } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { demoLook } from "@/lib/data-sources/look";
import { labelColumns, numberColumns, pointsOf, pointsSource, type Point, type Table } from "@/lib/data-sources/tables";
import { CHART_BOX } from "./parts";

/**
 * What the demos of tabular sources share: CSV, a pasted range, a list of plain objects, a file. Each turns its source
 * into a table; the reader picks the columns, and one chart draws them.
 */

const PACKS: Pack[] = ["charts"];

/** How long after the last keystroke the chart redraws, in ms. */
export const SETTLE_MS = 250;

/** Text as a table, or what is wrong with it in a short plain line. */
export type Reading = { table: Table; problem: null } | { table: null; problem: string };

export const KEEPS = "The chart keeps the last valid version.";

/** The chart of a table: a column or a bar per row, each in its own color. An empty table leaves a line in its place. */
export function PointsChart({ name, caption, labels, values, points, bars = false, empty = "Nothing to draw yet." }: { name: string; caption: string; labels: string; values: string; points: readonly Point[]; bars?: boolean; empty?: string }) {
  const { mode } = useChartTheme();
  const source = useMemo(() => pointsSource(demoLook(mode), { caption, labels, values }, points), [mode, caption, labels, values, points]);
  return (
    <div className={CHART_BOX}>
      {points.length === 0 ? (
        <p className="grid h-full place-items-center px-6 text-center text-sm text-muted">{empty}</p>
      ) : (
        <FusionRender packs={PACKS} type={bars ? "bar2d" : "column2d"} width="100%" height="100%" dataFormat="json" dataSource={source} label={{ name }} />
      )}
    </div>
  );
}

/** A menu of a table's columns, by name. */
export function ColumnSelect({ label, table, columns, value, onChange }: { label: string; table: Table; columns: readonly number[]; value: number; onChange: (name: string) => void }) {
  const id = useId();
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </label>
      <select id={id} className={cn(CONTROL, "max-w-full")} value={table.header[value] ?? ""} onChange={(e) => onChange(e.target.value)} disabled={columns.length < 2}>
        {columns.map((column) => (
          <option key={column} value={table.header[column]}>
            {table.header[column]}
          </option>
        ))}
      </select>
    </div>
  );
}

export interface Picked {
  /** The columns that can be the labels and the values, and the one of each the chart draws. -1 when there is none. */
  labels: number[];
  values: number[];
  label: number;
  value: number;
  setLabel: (name: string) => void;
  setValue: (name: string) => void;
  /** The chart's points, and the names of the two columns for its axes. */
  points: Point[];
  labelName: string;
  valueName: string;
}

/**
 * The columns a demo draws. The reader's picks are kept by name, so they survive an edit that moves a column; a pick
 * the table no longer has falls back to the first column that fits.
 */
export function usePicked(table: Table | null): Picked {
  const [names, setNames] = useState<{ label: string | null; value: string | null }>({ label: null, value: null });
  return useMemo(() => {
    const labels = table ? labelColumns(table) : [];
    const values = table ? numberColumns(table) : [];
    const find = (name: string | null, among: number[]) => among.find((i) => table?.header[i] === name) ?? among[0] ?? -1;
    const label = find(names.label, labels);
    // The value column is never the label column, when there is another to take.
    const value = find(names.value, values.filter((i) => i !== label).length ? values.filter((i) => i !== label) : values);
    return {
      labels,
      values,
      label,
      value,
      setLabel: (name) => setNames((now) => ({ ...now, label: name })),
      setValue: (name) => setNames((now) => ({ ...now, value: name })),
      points: table && label >= 0 && value >= 0 ? pointsOf(table, label, value) : [],
      labelName: table?.header[label] ?? "",
      valueName: table?.header[value] ?? "",
    };
  }, [table, names]);
}

/** The text of a file of this site, fetched once the island runs. `failed` when the site can't serve it. */
export function useSampleText(path: string): { text: string | null; failed: boolean } {
  const [state, setState] = useState<{ path: string; text: string | null; failed: boolean }>({ path, text: null, failed: false });
  useEffect(() => {
    let on = true;
    fetch(withBase(path))
      .then((response) => (response.ok ? response.text() : Promise.reject(new Error(String(response.status)))))
      .then(
        (text) => on && setState({ path, text, failed: false }),
        () => on && setState({ path, text: null, failed: true }),
      );
    return () => {
      on = false;
    };
  }, [path]);
  return state.path === path ? state : { text: null, failed: false };
}

/** A link that opens a sample file of this site in a new tab. */
export function FileLink({ path, children }: { path: string; children: string }) {
  return (
    <a
      href={withBase(path)}
      target="_blank"
      rel="noopener"
      className="inline-flex min-h-8 items-center text-muted underline decoration-line-strong underline-offset-4 transition hover:text-ink hover:decoration-current pointer-coarse:min-h-10"
    >
      {children}
    </a>
  );
}

/** The short line under a demo's source when the page can't read it. */
export function Problem({ id, children }: { id?: string; children: string | null }) {
  return (
    <p id={id} role="status" className={cn("min-h-5 text-sm leading-5", children ? "text-bad" : "text-muted")}>
      {children ?? ""}
    </p>
  );
}
