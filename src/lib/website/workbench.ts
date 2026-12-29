import { chartHref } from "@/lib/catalog";
import { ROUTES } from "@/lib/routes";
import { docs } from "@/lib/website/links";
import type { Tone } from "@/lib/website/tones";
import type { Action } from "@/lib/website/types";

/**
 * What Home shows developers. Each ability has a chart, choices that change it, and the lines of code behind the
 * choice. The chart is always the same twelve months of power, so what changes is only what the ability is about.
 */

export type AbilityKey = "frameworks" | "accessibility" | "size" | "themes" | "options" | "speed" | "types";

export interface Ability {
  key: AbilityKey;
  /** The ability's name on its tab. */
  name: string;
  tone: Tone;
  heading: string;
  text: string;
  /** What the choices are about, for a screen reader. */
  about: string;
  choices: readonly string[];
  /** Every choice is a switch of its own, rather than one of several. */
  switches?: true;
  link: Action;
}

export const ABILITIES: readonly Ability[] = [
  {
    key: "frameworks",
    name: "Any framework",
    tone: "violet",
    heading: "At home in your framework",
    text: "Use the component made for your tools. The settings of the chart stay the same.",
    about: "Framework",
    choices: ["React", "Angular", "Vue", "Svelte", "JavaScript"],
    link: { label: "See all frameworks", href: `${ROUTES.docs}/frameworks` },
  },
  {
    key: "accessibility",
    name: "Accessible",
    tone: "sky",
    heading: "Clear without color",
    text: "Patterns tell the two sources apart. The chart also works with a keyboard and a screen reader.",
    about: "Marks",
    choices: ["Patterns", "Colors"],
    link: { label: "Read about accessibility", href: ROUTES.accessibility },
  },
  {
    key: "size",
    name: "Responsive",
    tone: "mint",
    heading: "Fits every screen",
    text: "The chart takes the width of its container. It makes room for its labels by itself.",
    about: "Screen",
    choices: ["Desktop", "Tablet", "Phone"],
    link: docs("customization", "size", "Read about size"),
  },
  {
    key: "themes",
    name: "Themes",
    tone: "rose",
    heading: "Matches your product",
    text: "Start from a ready theme. Or set your own colors in the Theme Editor, and export them as a theme.",
    about: "Theme",
    choices: ["Nova Light", "Nova Dark", "Fusion", "Candy"],
    link: { label: "Open the Theme Editor", href: ROUTES.themeEditor },
  },
  {
    key: "options",
    name: "Options",
    tone: "peach",
    heading: "Every detail is a setting",
    text: "Switch one on, and see the line of code that does it.",
    about: "Settings",
    choices: ["Numbers", "Average line", "Legend on top"],
    switches: true,
    link: docs("customization", "titles", "See what you can change"),
  },
  {
    key: "speed",
    name: "Fast",
    tone: "sun",
    heading: "515,000 readings, one chart",
    text: "The chart holds the strength of the Sun's X-rays, minute by minute through 2024. Drag the handles below to zoom in.",
    about: "",
    choices: [],
    link: { label: "Open the full demo", href: chartHref({ slug: "half-a-million-points" }) },
  },
  {
    key: "types",
    name: "Over 100 charts",
    tone: "violet",
    heading: "One format for every chart",
    text: "Change one word, and the same data draws another chart.",
    about: "Chart type",
    choices: ["Column", "Line", "Area", "Stacked", "Radar"],
    link: { label: "Explore the charts", href: ROUTES.charts },
  },
];

/** The FusionCharts name of each choice, by its place. */
const THEMES = ["nova-light", "nova-dark", "fusion", "candy"] as const;
const TYPES = ["mscolumn2d", "msline", "msarea", "stackedcolumn2d", "radar"] as const;

/** What has been chosen: the places of the choices that are on. */
export type Chosen = readonly number[];

/** The choices that are on at first. */
export const startOf = ({ key }: Ability): Chosen => (key === "options" ? [0, 1] : [0]);

/** The data of the chart: one year of power fed into Germany's grid. */
export interface Months {
  caption: string;
  source: string;
  categories: readonly string[];
  series: readonly { name: string; values: readonly number[] }[];
}

const average = (values: readonly number[]) => Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10;

/** The chart of an ability with these choices on. */
export function workbenchChart(key: AbilityKey, chosen: Chosen, { caption, source, categories, series }: Months) {
  const theme = key === "themes" ? THEMES[chosen[0]] : "nova-light";
  const on = (choice: number) => key === "options" && chosen.includes(choice);
  const patterns = key === "accessibility" && chosen[0] === 0;
  const wind = average(series[0].values);
  const type = key === "types" ? TYPES[chosen[0]] : TYPES[0];
  return {
    type,
    dataSource: {
      chart: {
        theme,
        caption,
        subCaption: source,
        numberSuffix: " TWh",
        // The other abilities draw wind in blue and sun in yellow. A theme brings its own colors.
        ...(key === "themes" ? {} : { paletteColors: "#2f8cff,#ffb81f", bgAlpha: "0" }),
        showBorder: "0",
        showValues: on(0) ? "1" : "0",
        ...(on(0) ? { valueFontSize: "12", rotateValues: "0", decimals: "0", numberSuffix: "", yAxisName: "TWh" } : {}),
        ...(on(2) ? { legendPosition: "top" } : {}),
        ...(type === "radar" ? { radarRadius: "105", showDivLineValues: "0", showLimits: "0" } : {}),
        ...(key === "accessibility" ? { accessibility: "1" } : {}),
        ...(patterns ? { usePattern: "1" } : {}),
        plotToolText: "<b>$seriesName</b>, $label<br/>$dataValue",
      },
      categories: [{ category: categories.map((label) => ({ label })) }],
      dataset: series.map(({ name, values }, i) => ({
        seriesName: name,
        ...(patterns ? { patternType: i ? "circle" : "line" } : {}),
        data: values.map((value) => ({ value })),
      })),
      ...(on(1) ? { trendLines: [{ line: [{ startValue: String(wind), displayValue: "Wind average", color: "#2f8cff", thickness: "2", dashed: "1", valueOnRight: "1" }] }] } : {}),
    },
  };
}

/** Code to show: its language, and its lines. The lines that do what the choice says are marked. */
export interface Sample {
  lang: string;
  lines: readonly { text: string; marked?: boolean }[];
}

/** Lines of code, where a ">" at the very start marks one. */
const sample = (lang: string, code: string): Sample => ({ lang, lines: code.split("\n").map((line) => (line.startsWith(">") ? { text: line.slice(1), marked: true } : { text: line })) });

const FRAMEWORKS: readonly Sample[] = [
  sample("jsx", `<ReactFC\n  type="mscolumn2d"\n  width="100%"\n  height="400"\n>  dataSource={dataSource}\n/>`),
  sample("html", `<fusioncharts\n  type="mscolumn2d"\n  width="100%"\n  height="400"\n>  [dataSource]="dataSource">\n</fusioncharts>`),
  sample("vue", `<fusioncharts\n  type="mscolumn2d"\n  width="100%"\n  height="400"\n>  :data-source="dataSource"\n/>`),
  sample("svelte", `<SvelteFC\n  type="mscolumn2d"\n  width="100%"\n  height="400"\n>  {dataSource}\n/>`),
  sample("js", `new FusionCharts({\n  type: "mscolumn2d",\n  renderAt: "chart",\n  width: "100%",\n  height: "400",\n>  dataSource,\n}).render();`),
];

/** The lines of code behind an ability's choices. */
export function workbenchCode(key: AbilityKey, chosen: Chosen): Sample {
  const [first] = chosen;
  switch (key) {
    case "frameworks":
      return FRAMEWORKS[first];
    case "accessibility":
      return sample("js", `const dataSource = {\n  chart: {\n    theme: "nova-light",\n>    accessibility: 1,${first ? "" : "\n>    usePattern: 1,"}\n  },\n  categories,\n  dataset,\n};`);
    case "size":
      return sample("jsx", `<ReactFC\n  type="mscolumn2d"\n>  width="100%"\n  height="400"\n  dataSource={dataSource}\n/>`);
    case "themes":
      return sample("js", `const dataSource = {\n  chart: {\n>    theme: "${THEMES[first]}",\n  },\n  categories,\n  dataset,\n};`);
    case "options": {
      const lines = ["const dataSource = {", "  chart: {", '    theme: "nova-light",'];
      if (chosen.includes(0)) lines.push(">    showValues: 1,");
      if (chosen.includes(2)) lines.push('>    legendPosition: "top",');
      lines.push("  },");
      if (chosen.includes(1)) lines.push(">  trendLines: [{ line: [{ startValue: 11.1 }] }],");
      lines.push("  categories,", "  dataset,");
      return sample("js", [...lines, "};"].join("\n"));
    }
    case "speed":
      return sample("js", `const rows = await response.json();\n\nconst store = new FusionCharts.DataStore();\n>const data = store.createDataTable(\n>  rows,\n>  schema,\n>);`);
    case "types":
      return sample("jsx", `<ReactFC\n>  type="${TYPES[first]}"\n  width="100%"\n  height="400"\n  dataSource={dataSource}\n/>`);
  }
}
