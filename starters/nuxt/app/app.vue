<script setup lang="ts">
useHead({ title: "Solar electricity by country", htmlAttrs: { lang: "en" } });
</script>

<template>
  <main>
    <h1>Solar electricity by country</h1>
    <p>Both charts read the same Pinia store.</p>
    <div class="charts">
      <CountriesChart />
      <HistoryChart />
    </div>
    <p>Source: Ember, checked against IRENA</p>
  </main>
</template>

<style>
.charts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(22rem, 100%), 1fr));
  gap: 1rem;
}

h2 {
  margin: 0;
  font-size: 1.125rem;
}
</style>
