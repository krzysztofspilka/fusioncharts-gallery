import { CITIES, PER_PERSON, type Region } from "@/lib/data-stories/data/cities";
import { hue, pickedSource, storySkin, type Hue } from "@/lib/data-stories/draw";
import type { StoryBody, StoryStep, StoryView } from "@/lib/data-stories/types";
import { str, surface, table } from "@/lib/builders/shared";

type City = (typeof CITIES)[number];
const change = (n: number) => (n === 0 ? "no change" : `${n > 0 ? "+" : ""}${n}%`);
const grewAndCut = ([, , economy, emissions]: City) => economy > 0 && emissions < 0;

const REGIONS: readonly { region: Region; name: string; color: Hue }[] = [
  { region: "europe", name: "Europe", color: "violet" },
  { region: "us", name: "United States", color: "orange" },
  { region: "other", name: "Asia-Pacific", color: "teal" },
];

/** Every city as a dot. A step lights up a group of them, in the color of their region, and names a few. A phone may have room for fewer names. */
const dots = (title: string, text: string, lit: (city: City) => boolean, names: readonly string[], onPhone = names.length): StoryStep => ({
  title,
  text,
  source: (view) => {
    const { mode, narrow } = view;
    const named = narrow ? names.slice(0, onPhone) : names;
    const dot = (color: Hue) => (city: City) => {
      const [name, , economy, emissions] = city;
      return {
        x: str(economy),
        y: str(emissions),
        anchorBgColor: hue(mode, color),
        anchorBorderColor: hue(mode, color),
        toolText: `<b>${name}</b><br/>Economy: ${change(economy)}<br/>Emissions: ${change(emissions)}`,
        ...(named.includes(name) ? { displayValue: name, showValue: "1" } : { showValue: "0" }),
      };
    };
    const isNamed = ([name]: City) => named.includes(name);
    const group = (region: Region) => CITIES.filter((city) => city[1] === region && lit(city));
    return {
      chart: {
        ...storySkin(view),
        showLegend: "1",
        xAxisMinValue: "-20",
        xAxisMaxValue: "220",
        yAxisMinValue: "-80",
        yAxisMaxValue: "60",
        numDivLines: "6",
        xAxisName: "Economy",
        yAxisName: "Emissions",
        xAxisNameFontSize: narrow ? "12" : "14",
        yAxisNameFontSize: narrow ? "12" : "14",
        numberSuffix: "%",
        anchorRadius: narrow ? "4" : "6",
        anchorSides: "0",
        valueBgColor: surface(mode),
        valueBgAlpha: "80",
        valuePadding: "4",
      },
      categories: [{ category: [0, 50, 100, 150, 200].map((x) => ({ x: str(x), label: `${x > 0 ? "+" : ""}${x}%`, showVerticalLine: "0" })) }],
      // The lit ones after the quiet ones and the named ones last, so nothing covers a name.
      dataset: [
        { seriesname: "", includeInLegend: "0", data: CITIES.filter((city) => !lit(city)).map(dot("quiet")) },
        ...REGIONS.map(({ region, name, color }) => ({ seriesname: name, color: hue(mode, color), anchorBgColor: hue(mode, color), anchorBorderColor: hue(mode, color), data: group(region).filter((city) => !isNamed(city)).map(dot(color)) })),
        ...REGIONS.map(({ region, color }) => ({ seriesname: "", includeInLegend: "0", anchorRadius: narrow ? "5" : "8", data: group(region).filter(isNamed).map(dot(color)) })),
      ],
      trendlines: [{ line: [{ startValue: "0", color: hue(mode, "mark"), thickness: "2", alpha: "100", displayValue: " " }] }],
    };
  },
});

const bars = (view: StoryView, color: (city: string) => Hue | undefined) =>
  pickedSource(
    view,
    PER_PERSON.map(({ city, tons }) => ({ label: city, value: tons, show: tons.toFixed(1), color: color(city) })),
    { yAxisMinValue: "0", yAxisMaxValue: "12.5", numDivLines: "0", showYAxisValues: "0" },
  );
const LIGHT = ["Stockholm", "Barcelona", "Copenhagen", "Madrid", "Paris", "London"];

export const STORY: StoryBody = {
  lead: "People often say you can have a strong economy or a healthy planet, but not both. Big cities are a good place to check. We took 92 of them, home to more than 400 million people, and compared 2001 with 2022.",
  figures: [
    { value: "65 of 92", label: "Big cities where the economy grew and emissions fell" },
    { value: "−46%", label: "Stockholm's emissions since 2001, while its economy grew by 67%" },
    { value: "8 times", label: "How much more is emitted per person in Houston than in Stockholm" },
  ],
  scenes: [
    {
      id: "growth",
      name: "How the economies and the emissions of 92 big cities changed from 2001 to 2022",
      measure: "Change from 2001 to 2022, one dot for each city",
      type: "scatter",
      packs: ["charts"],
      demo: "scatter-plot",
      steps: [
        dots("How to read the chart: Stockholm", "Each dot is a city with its suburbs. Further right, the economy grew more. Below the line, emissions fell. Stockholm's economy grew by two thirds, and its emissions almost halved.", ([name]) => name === "Stockholm", ["Stockholm"]),
        dots("Cities that grew and cut emissions", "In 65 of the 92 cities the economy grew while emissions fell. That is seven out of ten. London and New York are among them.", grewAndCut, ["New York", "London", "Stockholm", "Tokyo"], 2),
        dots("European cities", "In 41 of these 43 European cities the economy grew, and every one of those 41 cut its emissions. Warsaw and Sofia more than doubled their economies on the way.", ([, region]) => region === "europe", ["Warsaw", "Sofia", "Stockholm"]),
        dots("American cities", "All 37 American cities grew. Emissions fell in 17 of them and rose in 18, and two stayed level. Where they rose, the population mostly grew faster too. Per person, they fell almost everywhere.", ([, region]) => region === "us", ["Atlanta", "Phoenix", "New York"]),
      ],
      table: table("Change from 2001 to 2022, or to 2021 in Japan", ["City", "Economy", "Emissions"], CITIES.map(([name, , economy, emissions]) => [name, change(economy), change(emissions)])),
    },
    {
      id: "per-person",
      name: "Greenhouse gases per person in 13 big cities in 2024",
      measure: "Tons of greenhouse gases per person in 2024",
      type: "bar2d",
      packs: ["charts"],
      demo: "bar-chart",
      steps: [
        {
          title: "Emissions per person: Chicago and Barcelona",
          text: "Chicago cut its emissions by a quarter, and Barcelona by only 4%. But Chicago started from a much higher level. For each person, it still emits almost five times as much.",
          source: (view) => bars(view, (city) => (city === "Chicago" ? "orange" : city === "Barcelona" ? "violet" : undefined)),
        },
        {
          title: "Cities with the lowest emissions per person",
          text: "Six of these cities stay under three tons per person, and all six are in Europe. In Houston, industry alone emits more than four tons per person. That is three times as much as everything in Stockholm.",
          source: (view) => bars(view, (city) => (LIGHT.includes(city) ? "violet" : city === "Houston" ? "orange" : undefined)),
        },
      ],
      table: table("Greenhouse gases per person in 2024", ["City", "Tons"], PER_PERSON.map(({ city, tons }) => [city, tons.toFixed(1)])),
    },
  ],
  meaning: [
    "Growth doesn't have to mean more emissions. In most of these cities it didn't, and in two of them emissions fell by more than half. What is left to do still differs a lot from one city to the next.",
    "It isn't the full bill, though. Flights aren't counted, and neither are the things a city buys from elsewhere. A city can look light because the smoke rises somewhere else.",
  ],
  about: [
    "The numbers come from the OECD. They cover every city area with at least 1.5 million people for which it knows the size of the economy in 2001 and in 2022. For Japan the last year is 2021. It has no such figures for Canadian or Australian cities, and none at all for the cities of China and India. Africa and Latin America are missing too.",
    "Emissions are estimates. A European Union database spreads each country's emissions over a map, and the OECD adds them up inside each city area. A city's own count can differ. The county of Stockholm counts a fall of 51% since 1990, just like this data. London's own count shows a larger fall than this one. Growth is after inflation, and for New York and St. Louis it is close to the official American figures.",
  ],
  sources: [
    { name: "OECD: Greenhouse gas emissions of cities, CC BY 4.0", url: "https://data-explorer.oecd.org/vis?df[ds]=dsDisseminateFinalDMZ&df[id]=DSD_FUA_ENV%40DF_GHG&df[ag]=OECD.CFE.EDS" },
    { name: "OECD: Economy of cities, CC BY 4.0", url: "https://data-explorer.oecd.org/vis?df[ds]=dsDisseminateFinalDMZ&df[id]=DSD_FUA_ECO%40DF_ECONOMY&df[ag]=OECD.CFE.EDS" },
    { name: "European Commission: EDGAR emissions database", url: "https://edgar.jrc.ec.europa.eu/" },
    { name: "Stockholm County Administrative Board: Environmental goals, in Swedish", url: "https://www.lansstyrelsen.se/stockholm/om-oss/om-lansstyrelsen-stockholm/nyheter/nyheter---stockholm/2026-01-19-stockholms-lan-riskerar-att-missa-miljomalen.html" },
    { name: "Greater London Authority: Energy and Greenhouse Gas Inventory", url: "https://data.london.gov.uk/dataset/leggi/" },
    { name: "US Bureau of Economic Analysis: GDP by metropolitan area, on FRED", url: "https://fred.stlouisfed.org/series/RGMP35620" },
  ],
};
