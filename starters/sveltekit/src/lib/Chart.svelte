<script lang="ts">
  import { chartTheme, watchTheme, type ChartTheme } from "./chart-theme.ts";
  import { chartSettings, drawChart, type Selected, type Source } from "./draw-chart.ts";

  interface Props {
    /** A FusionCharts type, such as "column2d", "timeseries" or "maps/europe". */
    type: string;
    /** The chart's data source, or a function that builds it from the theme's colors. */
    source: Source | ((theme: ChartTheme) => Source);
    /** What the chart shows, for screen readers. */
    label: string;
    height?: number | string;
    /** Called with the column, slice, point or map area a reader clicks. */
    onSelect?: (item: Selected) => void;
  }

  let { type, source, label, height = 300, onSelect }: Props = $props();

  // Attachments run in the browser only, so the server never loads the chart library.
  function chart(box: HTMLElement) {
    const drawn = drawChart(box, type, (item) => onSelect?.(item));
    let theme = $state.raw(chartTheme(box));
    const unwatch = watchTheme(box, () => (theme = chartTheme(box)));

    $effect(() => drawn.update(chartSettings(type, theme, typeof source === "function" ? source(theme) : source)));

    return () => {
      unwatch();
      drawn.dispose();
    };
  }
</script>

<div {@attach chart} role="img" aria-label={label} style:height={typeof height === "number" ? `${height}px` : height}></div>
