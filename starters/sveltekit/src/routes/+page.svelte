<script lang="ts">
  import Chart from "#lib/Chart.svelte";
  import { YEARS } from "#lib/solar.ts";
  import "#lib/tokens.css";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<svelte:head>
  <title>Solar electricity by country</title>
</svelte:head>

<main>
  <h1>Solar electricity by country</h1>
  <p>Pick a year. The page's load function hands the chart its data.</p>
  <nav aria-label="Year">
    {#each YEARS as year (year)}
      <a href="?year={year}" aria-current={year === data.year ? "page" : undefined}>{year}</a>
    {/each}
  </nav>
  <div class="card">
    <Chart type="bar2d" height={380} label="Solar electricity by country in {data.year}" source={{ chart: { caption: `Solar electricity in ${data.year}`, numberSuffix: " TWh" }, data: data.rows }} />
  </div>
  <p>Source: Ember, checked against IRENA</p>
</main>

<style>
  nav {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-block: 1rem;
  }

  a {
    padding: 0.25rem 0.75rem;
    border: 1px solid var(--border);
    border-radius: 0.5rem;
    color: inherit;
    text-decoration: none;
  }

  a[aria-current] {
    border-color: var(--chart-1);
    font-weight: 600;
  }
</style>
