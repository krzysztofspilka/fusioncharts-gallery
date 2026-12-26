<script lang="ts">
  import SvelteFC from "svelte-fusioncharts";
  import { chartTheme, watchTheme } from "./chart-theme";
  import { SOLAR, YEARS } from "./solar";

  let shares = $state(false);
  let theme = $state.raw(chartTheme(document.body));
  $effect(() => watchTheme(document.body, () => (theme = chartTheme(document.body))));

  // One source for both views. Only the settings know which one is on.
  const source = $derived({
    chart: {
      ...theme,
      ...(shares ? { stack100Percent: "1", showPercentValues: "0", yAxisMaxValue: "100", numberSuffix: "%", decimals: "0" } : { numberSuffix: " TWh" }),
      showValues: "0",
      plotSpacePercent: "30",
      showLegend: "0",
    },
    categories: [{ category: YEARS.map((year) => ({ label: String(year) })) }],
    dataset: SOLAR.map(({ name, twh }) => ({ seriesName: name, data: twh.map((value) => ({ value })) })),
  });
</script>

<main>
  <h1>A decade of solar electricity</h1>
  <div class="card">
    <p>
      <button type="button" aria-pressed={!shares} onclick={() => (shares = false)}>Totals</button>
      <button type="button" aria-pressed={shares} onclick={() => (shares = true)}>Shares</button>
    </p>
    <SvelteFC type="stackedcolumn2d" width="100%" height="380" dataSource={source} />
    <ul>
      {#each SOLAR as { name }, i (name)}
        <li style:--color="var(--chart-{i + 1})">{name}</li>
      {/each}
    </ul>
  </div>
</main>

<style>
  ul {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.25rem 1rem;
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: 0.875rem;
  }

  li::before {
    display: inline-block;
    width: 0.625rem;
    height: 0.625rem;
    margin-right: 0.375rem;
    border-radius: 0.125rem;
    background: var(--color);
    content: "";
  }
</style>
