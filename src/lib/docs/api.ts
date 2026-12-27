import reference from "@/lib/docs/reference/api.json";

/** A value a method takes, gives back or an event carries. */
export interface ApiField {
  name: string;
  type: string[];
  text: string;
  optional?: boolean;
  default?: string;
  fields?: ApiField[];
}

export interface ApiItem {
  /** Its anchor on the page. A static method that shares a name with a chart's own gets `static-` in front. */
  id: string;
  name: string;
  text: string;
  /** Called on `FusionCharts` itself rather than on one chart. */
  static?: boolean;
  deprecated?: boolean;
  type?: string[];
  params?: ApiField[];
  data?: ApiField[];
  returns?: { type: string[]; text: string; fields?: ApiField[] };
  examples?: { caption: string; code: string }[];
}

export interface ApiPage {
  slug: string;
  title: string;
  description: string;
  /** What the filter box looks for, such as "method". */
  noun: string;
  items: ApiItem[];
}

type Source = Omit<ApiItem, "id">[];

function withIds(source: Source): ApiItem[] {
  const names = source.map(({ name }) => name.toLowerCase());
  return source.map((item, i) => {
    const name = names[i].replace(/[^a-z0-9]+/g, "-");
    return { ...item, id: item.static && names.filter((other) => other === names[i]).length > 1 ? `static-${name}` : name };
  });
}

const page = (slug: string, title: string, noun: string, description: string, source: unknown): ApiPage => ({ slug, title, noun, description, items: withIds(source as Source) });

/** The reference pages drawn from data, besides the settings. */
export const API_PAGES: ApiPage[] = [
  page("methods", "Methods", "method", "Everything you can call on a chart, or on FusionCharts itself.", reference.methods),
  page("events", "Events", "event", "Everything a chart tells your code about, and the data that comes with it.", reference.events),
  page("properties", "Properties", "property", "Values you can read or set on FusionCharts itself.", reference.properties),
  page("fusionstock-methods", "FusionStock methods", "method", "Everything you can call on a time series chart.", reference.timeMethods),
  page("fusionstock-events", "FusionStock events", "event", "Everything a time series chart tells your code about.", reference.timeEvents),
];

export const getApiPage = (slug: string) => API_PAGES.find((entry) => entry.slug === slug);

/** How a method is called, such as `chart.exportChart(options?)`. An event or a property shows its name alone. */
export function signature({ name, params, static: ofLibrary }: ApiItem): string {
  if (!params) return ofLibrary && !name.startsWith("FusionCharts.") ? `FusionCharts.${name}` : name;
  return `${ofLibrary ? "FusionCharts" : "chart"}.${name}(${params.map((param) => `${param.name}${param.optional ? "?" : ""}`).join(", ")})`;
}
