import { MAX_CATEGORIES, MAX_SERIES, MAX_TEXT, MAX_VALUE } from "@/lib/builder/share";
import type { BuilderData } from "@/lib/builder/theme";
import { CloseIcon } from "@/components/Icon";

const cell = "h-8 w-full min-w-20 rounded-md border border-transparent bg-transparent px-2 text-sm text-ink hover:border-line focus:border-line-strong focus:bg-surface";
const add =
  "rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-muted transition hover:border-line-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-line disabled:hover:text-muted";

/**
 * The chart's data as a table to edit. It holds as many rows, series and characters as a share link carries, and no
 * more, so the chart a reader builds is the chart a reload or a shared link brings back.
 */
export function DataGrid({ data, onChange }: { data: BuilderData; onChange: (data: BuilderData) => void }) {
  const rowsFull = data.categories.length >= MAX_CATEGORIES;
  const seriesFull = data.series.length >= MAX_SERIES;
  const setCategory = (i: number, label: string) => onChange({ ...data, categories: data.categories.map((c, j) => (j === i ? label : c)) });
  const setSeriesName = (s: number, name: string) => onChange({ ...data, series: data.series.map((x, j) => (j === s ? { ...x, name } : x)) });
  const setValue = (s: number, i: number, raw: string) => {
    const typed = Number(raw);
    if (Number.isNaN(typed)) return;
    const v = Math.min(MAX_VALUE, Math.max(-MAX_VALUE, typed));
    onChange({ ...data, series: data.series.map((x, j) => (j === s ? { ...x, values: x.values.map((y, k) => (k === i ? v : y)) } : x)) });
  };
  const addRow = () => {
    if (rowsFull) return;
    onChange({
      categories: [...data.categories, `Row ${data.categories.length + 1}`],
      series: data.series.map((s) => ({ ...s, values: [...s.values, Math.round((s.values.at(-1) ?? 10) * 1.08)] })),
    });
  };
  const addSeries = () => {
    if (seriesFull) return;
    onChange({
      ...data,
      series: [...data.series, { name: `Series ${data.series.length + 1}`, values: data.categories.map((_, i) => 15 + ((i * 7) % 20)) }],
    });
  };
  const removeRow = (i: number) => {
    if (data.categories.length < 2) return;
    onChange({ categories: data.categories.filter((_, j) => j !== i), series: data.series.map((s) => ({ ...s, values: s.values.filter((_, j) => j !== i) })) });
  };
  const removeSeries = (s: number) => {
    if (data.series.length < 2) return;
    onChange({ ...data, series: data.series.filter((_, j) => j !== s) });
  };

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-line">
              <th className="px-1 py-1.5 font-mono text-[11px] font-normal uppercase tracking-[0.12em] text-dim">Category</th>
              {data.series.map((s, si) => (
                <th key={si} className="px-1 py-1.5">
                  <div className="flex items-center gap-1">
                    <input aria-label={`Series ${si + 1} name`} value={s.name} maxLength={MAX_TEXT} onChange={(e) => setSeriesName(si, e.target.value)} className={`${cell} font-medium`} />
                    <button type="button" aria-label={`Remove ${s.name}`} onClick={() => removeSeries(si)} className="grid h-6 w-6 shrink-0 place-items-center rounded text-dim hover:text-ink">
                      <CloseIcon size={12} />
                    </button>
                  </div>
                </th>
              ))}
              {/* Positioned, so the hidden name stays inside the table's own scrolling box and never widens the page. */}
              <th className="relative w-8">
                <span className="sr-only">Remove row</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {data.categories.map((c, ci) => (
              <tr key={ci} className="border-b border-line/60">
                <td className="px-1 py-0.5">
                  <input aria-label={`Category ${ci + 1}`} value={c} maxLength={MAX_TEXT} onChange={(e) => setCategory(ci, e.target.value)} className={cell} />
                </td>
                {data.series.map((s, si) => (
                  <td key={si} className="px-1 py-0.5">
                    <input
                      aria-label={`${s.name}, ${c}`}
                      type="number"
                      value={s.values[ci] ?? 0}
                      onChange={(e) => setValue(si, ci, e.target.value)}
                      className={`${cell} font-mono tabular-nums`}
                    />
                  </td>
                ))}
                <td className="px-1">
                  <button type="button" aria-label={`Remove ${c}`} onClick={() => removeRow(ci)} className="grid h-6 w-6 place-items-center rounded text-dim hover:text-ink">
                    <CloseIcon size={12} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={addRow} disabled={rowsFull} title={rowsFull ? `A chart holds up to ${MAX_CATEGORIES} rows` : undefined} className={add}>
          Add row
        </button>
        <button type="button" onClick={addSeries} disabled={seriesFull} title={seriesFull ? `A chart holds up to ${MAX_SERIES} series` : undefined} className={add}>
          Add series
        </button>
      </div>
    </div>
  );
}
