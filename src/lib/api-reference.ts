/**
 * Where a chart type's attributes are documented on fusioncharts.com.
 *
 * Most types have a page of their own at /dev/chart-attributes/<type>. The docs match that last part letter for letter,
 * a few types go by another name there, and a few have no page at all: `OTHER_PAGE` lists them. Checked against the
 * live docs on 25 December 2026, when every address this gives for the catalog answered 200. A new chart type whose
 * page is missing shows up as a dead "API reference" link, so check its address when adding one.
 */
const ATTRIBUTES = "https://www.fusioncharts.com/dev/chart-attributes";

/** Time series charts are FusionTime, whose attributes have a page of their own. */
const TIME_SERIES = "https://www.fusioncharts.com/dev/fusiontime/fusiontime-attributes";

/** One page holds the attributes of every map. */
const MAPS = "https://www.fusioncharts.com/dev/maps/attribute-reference";

/** The page name of each type whose own, in lower case, is not one. Keys are lower case. */
const OTHER_PAGE: Record<string, string> = {
  // The docs spell these with capitals, and answer 404 without them.
  hlineargauge: "HLinearGauge",
  inversemsarea: "InverseMSArea",
  inversemscolumn2d: "InverseMSColumn2D",
  inversemsline: "InverseMSLine",
  logmscolumn2d: "LogMSColumn2D",
  logmsline: "LogMSLine",
  msarea: "MSArea",
  multiaxisline: "MultiAxisLine",
  // The radial bar chart is "radial" in the docs.
  radialbar: "radial",
  // No page of their own, so the closest type that has one. Stacked columns on a logarithmic axis: the logarithmic
  // column page documents that axis.
  logstackedcolumn2d: "LogMSColumn2D",
  // Splines on two y-axes: the dual-axis combination page documents both axes and spline series.
  mssplinedy: "mscombidy2d",
  // The same chart with a line where this one has a spline.
  msstackedcolumn2dsplinedy: "msstackedcolumn2dlinedy",
};

/** The API reference for a chart type, such as "column2d", "timeseries" or "maps/world". */
export function apiReferenceUrl(type: string): string {
  const key = type.toLowerCase();
  if (key.startsWith("maps/")) return MAPS;
  if (key === "timeseries") return TIME_SERIES;
  return `${ATTRIBUTES}/${OTHER_PAGE[key] ?? type}`;
}
