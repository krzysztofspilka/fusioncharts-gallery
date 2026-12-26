import embed from "vega-embed";

export function draw(box, dark) {
  const spec = {
    $schema: "https://vega.github.io/schema/vega-lite/v6.json",
    width: "container",
    height: "container",
    background: "transparent",
    data: {
      values: [
        { country: "Japan", twh: 96.8 },
        { country: "Germany", twh: 74.1 },
        { country: "Brazil", twh: 70.7 },
        { country: "Spain", twh: 58.3 },
        { country: "Italy", twh: 36 },
      ],
    },
    mark: { type: "bar", tooltip: true },
    encoding: {
      x: { field: "country", type: "nominal", sort: null, title: null, axis: { labelAngle: 0 } },
      y: { field: "twh", type: "quantitative", title: "TWh" },
      color: { field: "country", type: "nominal", legend: null },
    },
    config: { view: { stroke: null } },
  };
  return embed(box, spec, { actions: false, ast: true, theme: dark ? "dark" : undefined });
}
