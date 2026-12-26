// The package has no types of its own.
declare module "jquery-fusioncharts" {
  export default function addFusionCharts(core: unknown): void;
}

interface JQuery {
  insertFusionCharts(options: Record<string, unknown>): this;
  updateFusionCharts(options: Record<string, unknown>): this;
}
