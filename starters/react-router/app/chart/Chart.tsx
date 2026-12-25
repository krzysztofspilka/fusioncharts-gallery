import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { chartTheme, watchTheme, type ChartTheme } from "./chart-theme";
import { chartSettings, drawChart, type Selected, type Source } from "./draw-chart";

export interface ChartProps {
  /** A FusionCharts type, such as "column2d", "timeseries" or "maps/europe". */
  type: string;
  /** The chart's data source, or a function that builds it from the theme's colors. Its own settings win over the theme. */
  source: Source | ((theme: ChartTheme) => Source);
  /** What the chart shows, for screen readers. */
  label: string;
  height?: number | string;
  /** Called with the column, slice, point or map area a reader clicks. */
  onSelect?: (item: Selected) => void;
}

/** The chart settings for an element, read again whenever the page switches its theme. */
function useChartTheme(element: Element | null): ChartTheme | null {
  const read = useCallback(() => (element ? JSON.stringify(chartTheme(element)) : ""), [element]);
  const listen = useCallback((changed: () => void) => (element ? watchTheme(element, changed) : () => {}), [element]);
  const theme = useSyncExternalStore(listen, read, () => "");
  return theme ? JSON.parse(theme) : null;
}

export function Chart({ type, source, label, height = 300, onSelect }: ChartProps) {
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const theme = useChartTheme(box);
  const settings = theme && chartSettings(type, theme, typeof source === "function" ? source(theme) : source);

  const select = useRef(onSelect);
  useEffect(() => {
    select.current = onSelect;
  });

  const drawn = useRef<ReturnType<typeof drawChart> | null>(null);
  useEffect(() => {
    if (!box) return;
    const chart = drawChart(box, type, (item) => select.current?.(item));
    drawn.current = chart;
    return () => chart.dispose();
  }, [box, type]);

  useEffect(() => {
    if (settings) drawn.current?.update(settings);
  }, [box, type, settings]);

  return <div ref={setBox} role="img" aria-label={label} style={{ height }} />;
}
