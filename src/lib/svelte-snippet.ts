/**
 * FusionCharts' Svelte wrapper, svelte-fusioncharts 2: one component, SvelteFC, and `fcRoot` to register FusionCharts
 * and its modules. It ships .svelte source for Svelte 4 and 5; the snippets are written for Svelte 5.
 */
export const SVELTE_FC_IMPORT = `import SvelteFC, { fcRoot } from "svelte-fusioncharts";`;

/** The `<script>` block of an App.svelte, its lines indented one step. */
export function svelteScript(lines: string[]): string {
  const body = lines
    .join("\n")
    .split("\n")
    .map((line) => (line ? `  ${line}` : line))
    .join("\n");
  return ["<script>", body, "</script>"].join("\n");
}
