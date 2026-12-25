<script setup lang="ts">
import type { ChartTheme } from "~/utils/chart-theme";
import { SOLAR, YEARS } from "~/utils/solar";

const store = useSolarStore();

/** The columns take the color the country has in the other chart. */
const history = computed(() => {
  const { country, at } = store;
  return (theme: ChartTheme) => ({
    chart: { numberSuffix: " TWh", showValues: "0", paletteColors: theme.paletteColors.split(",")[at] },
    data: YEARS.map((year, i) => ({ label: String(year), value: SOLAR[at]?.twh[i] })),
  });
});
</script>

<template>
  <section class="card">
    <h2>{{ store.country }}, year by year</h2>
    <p>Follows the country you pick</p>
    <Chart type="column2d" :label="`Solar electricity in ${store.country} by year`" :source="history" />
  </section>
</template>
