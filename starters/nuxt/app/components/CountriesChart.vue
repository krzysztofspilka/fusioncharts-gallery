<script setup lang="ts">
import { LAST_YEAR, SOLAR } from "~/utils/solar";

const store = useSolarStore();
</script>

<template>
  <section class="card">
    <h2>Every country in {{ LAST_YEAR }}</h2>
    <p>Click a bar to pick a country</p>
    <Chart
      type="bar2d"
      :label="`Solar electricity by country in ${LAST_YEAR}`"
      :source="{
        chart: { numberSuffix: ' TWh', showValues: '0' },
        data: SOLAR.map(({ name, twh }) => ({ label: name, value: twh.at(-1), alpha: name === store.country ? '100' : '35' })),
      }"
      @select="({ label }) => (store.country = label)"
    />
  </section>
</template>
