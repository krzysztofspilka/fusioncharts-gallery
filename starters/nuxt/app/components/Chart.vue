<script setup lang="ts">
import { chartTheme, watchTheme, type ChartTheme } from "~/utils/chart-theme";
import { chartSettings, drawChart, type Selected, type Source } from "~/utils/draw-chart";

const {
  type,
  source,
  label,
  height = 300,
} = defineProps<{
  /** A FusionCharts type, such as "column2d", "timeseries" or "maps/europe". */
  type: string;
  /** The chart's data source, or a function that builds it from the theme's colors. */
  source: Source | ((theme: ChartTheme) => Source);
  /** What the chart shows, for screen readers. */
  label: string;
  height?: number | string;
}>();

/** Sent with the column, slice, point or map area a reader clicks. */
const emit = defineEmits<{ select: [item: Selected] }>();

const box = useTemplateRef("box");
const theme = shallowRef<ChartTheme>();
const drawn = shallowRef<ReturnType<typeof drawChart>>();

// The box exists in the browser only, so the server never loads the chart library.
watch([box, () => type], ([element], _, onCleanup) => {
  if (!element) return;
  const chart = drawChart(element, type, (item) => emit("select", item));
  const readTheme = () => (theme.value = chartTheme(element));
  const unwatch = watchTheme(element, readTheme);
  readTheme();
  drawn.value = chart;
  onCleanup(() => {
    unwatch();
    chart.dispose();
  });
});

watchEffect(() => {
  if (theme.value) drawn.value?.update(chartSettings(type, theme.value, typeof source === "function" ? source(theme.value) : source));
});
</script>

<template>
  <div ref="box" role="img" :aria-label="label" :style="{ height: typeof height === 'number' ? `${height}px` : height }" />
</template>
