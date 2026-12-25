import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { FusionRender } from "@/components/FusionRender";
import type { Pack } from "@/lib/catalog";
import { makeDataTable, type FusionRenderProps } from "@/lib/fusion";
import { packOf } from "@/lib/integrations/packs";
import { chartTheme, watchTheme, type ChartTheme } from "./chart-theme";
import { chartSettings, type Selected, type Source } from "./draw-chart";

/**
 * The integrations' chart, as this site draws it: the same props as the one readers copy (`starters/vite/src/chart/Chart.tsx`), on
 * the site's own loader, which fetches only the FusionCharts packs a chart needs.
 */
interface ChartProps {
  type: string;
  source: Source | ((theme: ChartTheme) => Source);
  label: string;
  height?: number | string;
  onSelect?: (item: Selected) => void;
}

function useChartTheme(element: Element | null): ChartTheme | null {
  const read = useCallback(() => (element ? JSON.stringify(chartTheme(element)) : ""), [element]);
  const listen = useCallback((changed: () => void) => (element ? watchTheme(element, changed) : () => {}), [element]);
  const theme = useSyncExternalStore(listen, read, () => "");
  return theme ? JSON.parse(theme) : null;
}

/** A chart's settings as its data source. A time series waits for FusionCharts to turn its rows into a table. */
function useDataSource(settings: string | null): Source | null {
  const parsed = useMemo(() => (settings ? (JSON.parse(settings) as Source) : null), [settings]);
  const [tabled, setTabled] = useState<Source | null>(null);
  useEffect(() => {
    if (!parsed?.table) return;
    const { table, ...rest } = parsed;
    let current = true;
    void makeDataTable(table.rows, table.schema).then((data) => current && setTabled({ ...rest, data }));
    return () => {
      current = false;
    };
  }, [parsed]);
  return parsed?.table ? tabled : parsed;
}

/** A height in pixels grows with the window when the card fills the screen. */
const GROWS = "h-[calc(var(--chart-height)*1px)] in-data-full:h-[max(var(--chart-height)*1px,var(--chart-height)*0.17dvh)]";

export function Chart({ type, source, label, height = 300, onSelect }: ChartProps) {
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const theme = useChartTheme(box);
  const dataSource = useDataSource(theme && chartSettings(type, theme, typeof source === "function" ? source(theme) : source));
  const pack = packOf(type);
  const packs = useMemo<Pack[]>(() => [pack], [pack]);

  const select = useRef(onSelect);
  useEffect(() => {
    select.current = onSelect;
  });
  const events = useMemo<FusionRenderProps["events"]>(
    () => ({
      dataPlotClick: (_, args) => {
        const plot = args as { categoryLabel?: string; dataIndex?: number };
        select.current?.({ label: String(plot.categoryLabel ?? ""), index: plot.dataIndex ?? 0 });
      },
    }),
    [],
  );

  return (
    <div ref={setBox} className={typeof height === "number" ? GROWS : undefined} style={typeof height === "number" ? ({ "--chart-height": height } as CSSProperties) : { height }}>
      {dataSource && <FusionRender key={type} packs={packs} type={type} width="100%" height="100%" dataFormat="json" dataSource={dataSource} events={events} label={{ name: label }} />}
    </div>
  );
}
