<script setup lang="ts">
import { computed, onUnmounted, ref, shallowRef } from "vue";
import { chartTheme, watchTheme } from "./chart-theme";
import { SOLAR, YEARS } from "./solar";

const shown = ref(["United States", "Japan", "Germany"]);
const theme = shallowRef(chartTheme(document.body));
onUnmounted(watchTheme(document.body, () => (theme.value = chartTheme(document.body))));

// The ticked countries, each in a color it keeps as others come and go.
const source = computed(() => {
  const colors = theme.value.paletteColors.split(",");
  return {
    chart: { ...theme.value, numberSuffix: " TWh", lineThickness: "3", anchorRadius: "4", drawCrossLine: "1", showLegend: "0" },
    categories: [{ category: YEARS.map((year) => ({ label: String(year) })) }],
    dataset: SOLAR.map(({ name, twh }, i) => ({ seriesName: name, color: colors[i], anchorBgColor: colors[i], data: twh.map((value) => ({ value })) })).filter(({ seriesName }) => shown.value.includes(seriesName)),
  };
});
</script>

<template>
  <main>
    <h1>Solar electricity, one line for each country</h1>
    <div class="card">
      <p class="countries">
        <label v-for="({ name }, i) in SOLAR" :key="name" :style="{ '--color': `var(--chart-${i + 1})` }">
          <input v-model="shown" type="checkbox" :value="name" />{{ name }}
        </label>
      </p>
      <fusioncharts type="msspline" width="100%" height="380" :data-source="source" />
    </div>
  </main>
</template>

<style scoped>
.countries {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
}

input {
  accent-color: var(--color);
}
</style>
