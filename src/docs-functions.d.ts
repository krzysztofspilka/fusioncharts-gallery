/** The compiled functions of the docs' live examples, by page and then by example. `lib/docs/functions-plugin` makes them. */
declare module "virtual:docs-functions" {
  type Make = (console: Pick<Console, "log" | "info" | "warn" | "error">, FusionCharts: unknown) => Record<string, (...args: unknown[]) => unknown>;
  const pages: Record<string, () => Promise<{ default: Record<string, Make> }>>;
  export default pages;
}
