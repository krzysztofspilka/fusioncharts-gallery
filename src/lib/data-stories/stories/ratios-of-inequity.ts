import { FIFTHS, STATES } from "@/lib/data-stories/data/us-incomes";
import { hue, storySkin, type Hue } from "@/lib/data-stories/draw";
import type { StoryBody, StoryStep, StoryView } from "@/lib/data-stories/types";
import { str, surface, table, type Attrs } from "@/lib/builders/shared";

const dollars = (n: number) => `$${n.toLocaleString("en-US")}`;
const growth = ({ then, now }: (typeof FIFTHS)[number]) => `+${Math.round((now / then - 1) * 100)}%`;
/** How many dollars the highest fifth earns for each dollar of the lowest. */
const ratio = (lowest: number, highest: number) => highest / lowest;

interface FifthsOptions {
  /** The groups a step talks about, by their place in the line. The rest stay quiet. */
  picked: readonly number[];
  /** Shows 1967 beside 2025. */
  then?: boolean;
  /** Which year the numbers over the columns are for, or how much the income grew. A step on 1967 keeps 2025 quiet. */
  show: "now" | "then" | "growth";
}

/** Five groups of households, from the lowest incomes to the highest. */
const fifthsSource = (view: StoryView, { picked, then, show }: FifthsOptions): Attrs => {
  const { mode, narrow } = view;
  const series = (year: "then" | "now", color: Hue) => ({
    seriesname: year === "now" ? "2025" : "1967",
    color: hue(mode, show === "then" && year === "now" ? "quiet" : color),
    data: FIFTHS.map((one, i) => {
      const lit = picked.includes(i) && !(show === "then" && year === "now");
      const text = show === "growth" ? (year === "now" ? growth(one) : "") : show === year ? dollars(one[year]) : "";
      return {
        value: str(one[year]),
        color: hue(mode, lit ? color : "quiet"),
        showValue: lit && text ? "1" : "0",
        displayValue: text,
        toolText: `${one.fifth}, ${year === "now" ? 2025 : 1967}: ${dollars(one[year])}`,
      };
    }),
  });
  return {
    chart: {
      ...storySkin(view),
      yAxisMinValue: "0",
      yAxisMaxValue: "400000",
      numDivLines: "3",
      numberPrefix: "$",
      showLegend: then ? "1" : "0",
      plotSpacePercent: then ? "16" : "40",
      placeValuesInside: "0",
      rotateValues: "0",
      labelDisplay: "wrap",
    },
    categories: [{ category: FIFTHS.map(({ fifth }) => ({ label: narrow ? fifth.replace(" fifth", "") : fifth })) }],
    dataset: [...(then ? [series("then", "blue")] : []), series("now", "violet")],
  };
};
const fifths = (title: string, text: string, options: FifthsOptions): StoryStep => ({ title, text, source: (view) => fifthsSource(view, options) });

/** A few words on the map, at a place in the map's own units, above, below or on that place. */
interface MapNote {
  text: string;
  at: readonly [number, number];
  side: "top" | "bottom" | "center";
}

interface MapOptions {
  /** The states a step talks about, and the color it gives them. Without it, every state gets a color by its ratio. */
  picked?: readonly string[];
  color?: Hue;
  notes?: (narrow: boolean) => readonly MapNote[];
  /** The notes stand on a colored state, and not beside it. */
  inside?: boolean;
}

/** Every state from the lowest ratio to New York's has its place on this scale. Washington, DC, shares the color of the top. */
const SCALE = { low: 12, middle: 16, high: 25 };

/** The map of the states: narrow gaps in one color, wide ones in another, or only the states of this step. */
const mapSource = (view: StoryView, { picked, color = "violet", notes, inside }: MapOptions): Attrs => {
  const { mode, narrow } = view;
  return {
    chart: {
      ...storySkin(view),
      showLabels: "0",
      showLegend: picked ? "0" : "1",
      legendPosition: "bottom",
      entityBorderColor: surface(mode),
      entityBorderThickness: "1",
      showMarkerLabels: "1",
      markerFontSize: narrow ? "12" : "15",
      markerFontColor: inside ? surface(mode) : hue(mode, "ink"),
      adjustViewportForMarkers: "0",
      // The room the legend takes in the first step, so the map stays where it is.
      ...(picked ? { chartBottomMargin: "84" } : {}),
      nullEntityColor: hue(mode, "quiet"),
      showEntityHoverEffect: "0",
      decimals: "0",
    },
    ...(picked
      ? {}
      : {
          colorRange: {
            gradient: "1",
            minValue: str(SCALE.low),
            code: hue(mode, "teal"),
            startLabel: "Narrow gap",
            endLabel: "Wide gap",
            color: [
              { maxValue: str(SCALE.middle), code: hue(mode, "quiet") },
              { maxValue: str(SCALE.high), code: hue(mode, "violet") },
            ],
          },
        }),
    data: STATES.map(([id, name, lowest, highest]) => {
      const gap = ratio(lowest, highest);
      return {
        id,
        value: Math.min(gap, SCALE.high).toFixed(1),
        ...(picked ? { color: hue(mode, picked.includes(id) ? color : "quiet") } : {}),
        toolText: `<b>${name}</b><br/>${gap.toFixed(1)} to 1<br/>Lowest fifth: ${dollars(lowest)}<br/>Highest fifth: ${dollars(highest)}`,
      };
    }),
    ...(notes
      ? {
          markers: {
            shapes: [{ id: "none", type: "circle", radius: "1", fillAlpha: "0", showBorder: "0" }],
            items: notes(narrow).map(({ text, at: [x, y], side }, i) => ({ id: `note${i}`, shapeId: "none", label: text, x: str(x), y: str(y), labelPos: side, toolText: " " })),
          },
        }
      : {}),
  };
};
const map = (title: string, text: string, options: MapOptions): StoryStep => ({ title, text, source: (view) => mapSource(view, options) });
/** The states where the gap is below 14 to 1. */
const NARROW = STATES.filter(([, , lowest, highest]) => ratio(lowest, highest) < 14).map(([id]) => id);

export const STORY: StoryBody = {
  headline: "For every dollar at the bottom, 17 at the top",
  lead: "Line up all the households in the United States by income, and cut the line into five equal groups. The highest group now earns 17 times as much as the lowest one. How did the gap get that wide? And how wide is it where you live?",
  figures: [
    { value: "17 to 1", label: "Income of the highest fifth of households against the lowest fifth, 2025" },
    { value: "11 to 1", label: "The same comparison in 1967, the first year on record" },
    { value: "3 weeks", label: "How long the highest fifth needs to earn what the lowest earns in a year" },
  ],
  scenes: [
    {
      id: "fifths",
      name: "Average household income in the United States by fifths, 1967 and 2025",
      measure: "Average household income before taxes, in 2025 dollars",
      type: "mscolumn2d",
      packs: ["charts"],
      demo: "multi-series-column",
      steps: [
        fifths("Start at the bottom", "The lowest fifth of households earned $19,100 on average in 2025, before taxes. These homes are small. The average one has 1.5 people, against 3.2 at the top.", { picked: [0], show: "now" }),
        fifths("Now look at the other end", "The highest fifth earned $331,800, which is 17 times as much. What a household at the bottom earns in a year, one at the top earns in three weeks.", { picked: [0, 4], show: "now" }),
        fifths("Go back to 1967", "Here are the same groups almost sixty years earlier, in the prices of 2025. The top earned $140,300 and the bottom $12,600. The gap was there, but it was narrower, at 11 to 1.", { picked: [0, 4], then: true, show: "then" }),
        fifths("The top rose fastest", "Income grew in all five groups. At the bottom it grew by half. At the top it more than doubled. These aren't the same families, because people move up and down the line through their lives.", { picked: [0, 1, 2, 3, 4], then: true, show: "growth" }),
      ],
      table: table(
        "Average household income before taxes, in 2025 dollars",
        ["Households", "1967", "2025", "Growth"],
        FIFTHS.map((one) => [one.fifth, dollars(one.then), dollars(one.now), growth(one)]),
      ),
    },
    {
      id: "states",
      name: "How many times the income of the lowest fifth the highest fifth earns, by state, 2025",
      measure: "Income of the highest fifth for each dollar of the lowest, 2025",
      type: "maps/usa",
      packs: ["maps"],
      map: "usa",
      demo: "diverging-choropleth",
      steps: [
        map("Every state has its own gap", "Now do the same sum state by state. In the violet states, the top and the bottom are far apart. In the teal ones they are closer together. Point at your state to see its numbers.", {}),
        map("Widest in New York", "In New York, the highest fifth earns 24 times as much as the lowest. No other state comes close, and Louisiana is next with 20. Only Washington, DC, goes higher, and it is a city.", { picked: ["NY", "LA"], notes: (narrow) => [{ text: "New York: 24", at: [592, 80], side: "top" }, { text: "Louisiana: 20", at: [narrow ? 440 : 418, 342], side: "bottom" }] }),
        map("Narrowest in Utah", "In Utah it is 13. These are all the states below 14, and most of them lie next to each other, from the Rocky Mountains to the Great Lakes.", { picked: NARROW, color: "teal", inside: true, notes: () => [{ text: "Utah", at: [170, 185], side: "center" }] }),
        map("Same gap, different lives", "Massachusetts and Louisiana have the same gap, about 20 to 1. But the lowest fifth earns $19,593 in Massachusetts and $11,820 in Louisiana. A ratio shows the distance, and not how low the bottom is.", { picked: ["MA", "LA"], color: "orange", notes: (narrow) => [{ text: narrow ? "$19,593" : "Lowest fifth:{br}$19,593", at: [narrow ? 680 : 688, 160], side: "bottom" }, { text: narrow ? "$11,820" : "Lowest fifth:{br}$11,820", at: [418, 342], side: "bottom" }] }),
      ],
      table: table(
        "Average household income of the lowest and the highest fifth in each state, 2025",
        ["State", "Lowest fifth", "Highest fifth", "Ratio"],
        [...STATES].sort((a, b) => ratio(b[2], b[3]) - ratio(a[2], a[3])).map(([, name, lowest, highest]) => [name, dollars(lowest), dollars(highest), ratio(lowest, highest).toFixed(1)]),
      ),
    },
  ],
  meaning: [
    "The gap isn't fixed. It was narrower in 1967, and today it is almost twice as wide in New York as in Utah.",
    "It also depends on what you count. These incomes are before taxes. Once taxes and tax credits are in, the gap across the country shrinks from about 17 to about 13 to 1.",
  ],
  about: [
    "Income here means money before taxes. It includes wages and cash benefits, and it leaves out food aid and tax credits. The Census Bureau asks households in two separate surveys, one for the whole country and one for the states. Both put the national gap at 17.4 to 1.",
    "The survey changed its method in 1993 and again in the 2010s, and it now records high incomes better. That explains part of the rise since 1967. State numbers come from a sample. New York's could be 0.6 higher or lower, and Washington, DC, has moved between 26 and 33 since 2021.",
  ],
  sources: [
    { name: "Census Bureau: historical income tables, Table H-3", url: "https://www.census.gov/data/tables/time-series/demo/income-poverty/historical-income-households.html" },
    { name: "Census Bureau: American Community Survey 2025, Table B19081", url: "https://data.census.gov/table/ACSDT1Y2025.B19081?g=010XX00US$0400000" },
    { name: "Census Bureau: Income in the United States, 2025", url: "https://www.census.gov/library/publications/2026/demo/p60-289.html" },
    { name: "Bureau of Labor Statistics: people per household by income group", url: "https://fred.stlouisfed.org/series/CXU980010LB0102M" },
  ],
};
