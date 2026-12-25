import { createEffect, createSignal } from "solid-js";
import { chartTheme, watchTheme, type ChartTheme } from "./chart-theme";
import { chartSettings, drawChart, type Selected, type Source } from "./draw-chart";

interface Props {
  /** A FusionCharts type, such as "column2d" or "maps/europe". */
  type: string;
  /** The chart's data source, or a function that builds it from the theme's colors. */
  source: Source | ((theme: ChartTheme) => Source);
  /** What the chart shows, for screen readers. */
  label: string;
  height?: number;
  onSelect?: (item: Selected) => void;
}

export function FusionChart(props: Props) {
  const [box, setBox] = createSignal<HTMLDivElement>();
  const [theme, setTheme] = createSignal<ChartTheme>();
  const [chart, setChart] = createSignal<ReturnType<typeof drawChart>>();

  // The theme's colors, read again whenever the page switches between light and dark.
  createEffect(box, (element) => {
    if (!element) return;
    const read = () => void setTheme(chartTheme(element));
    read();
    return watchTheme(element, read);
  });

  // One chart for the life of the component, or until it needs another type.
  createEffect(
    () => ({ element: box(), type: props.type }),
    ({ element, type }) => {
      if (!element) return;
      const drawn = drawChart(element, type, (item) => props.onSelect?.(item));
      setChart(drawn);
      return () => drawn.dispose();
    },
  );

  // Only this part runs again when the data changes. It hands the chart its new settings.
  createEffect(
    () => {
      const look = theme();
      return look && { drawn: chart(), settings: chartSettings(props.type, look, typeof props.source === "function" ? props.source(look) : props.source) };
    },
    (next) => {
      if (next) next.drawn?.update(next.settings);
    },
  );

  return <div ref={setBox} role="img" aria-label={props.label} style={{ height: `${props.height ?? 300}px` }} />;
}
