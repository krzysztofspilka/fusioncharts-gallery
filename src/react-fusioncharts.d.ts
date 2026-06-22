// react-fusioncharts ships no type declarations. We interact with it through a
// narrow typed surface in src/lib/charts/bootstrap.ts, so an opaque module
// declaration is enough to keep the strict build honest.
declare module "react-fusioncharts" {
  const ReactFC: unknown;
  export default ReactFC;
}
