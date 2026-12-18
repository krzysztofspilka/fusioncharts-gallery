/**
 * Charts that Lens itself drew with the host's constructor. They are created through the
 * same FusionCharts registry as host charts, so the watcher needs a way to leave them out.
 */
const ownedCharts = new WeakSet<object>();
let constructing = 0;

/**
 * Runs a constructor call for a Lens-owned chart. FusionCharts fires events from inside
 * the constructor, before the new object can be recorded, so those are attributed to the
 * chart under construction.
 */
export function constructOwnedChart<T extends object>(make: () => T): T {
  constructing += 1;
  try {
    const chart = make();
    ownedCharts.add(chart);
    return chart;
  } finally {
    constructing -= 1;
  }
}

export function isOwnedChart(chart: object): boolean {
  return constructing > 0 || ownedCharts.has(chart);
}
