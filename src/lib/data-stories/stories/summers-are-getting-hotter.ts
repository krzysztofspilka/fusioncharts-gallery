import { COUNTRIES, FIRST, HEMISPHERE, LAST, STEPS } from "@/lib/data-stories/data/summers";
import { hue, seriesTable, storySkin, years, type Hue } from "@/lib/data-stories/draw";
import type { StoryBody, StoryStep } from "@/lib/data-stories/types";
import { str } from "@/lib/builders/shared";

const YEARS = years(FIRST, LAST);
const degrees = (n: number) => `${n > 0 ? "+" : ""}${n.toFixed(2)}°C`;

/** Every summer as a column. A step colors the ones it talks about, and names a few of them. */
const summers = (title: string, text: string, lit: (year: number) => Hue | undefined, named: Record<string, string> = {}): StoryStep => ({
  title,
  text,
  source: (view) => ({
    chart: { ...storySkin(view), showValues: "0", yAxisMinValue: "-1", yAxisMaxValue: "2", numDivLines: "2", numberSuffix: "°C", plotSpacePercent: "12", showPlotBorder: "0", labelStep: view.narrow ? "40" : "20", showZeroPlane: "1", zeroPlaneColor: hue(view.mode, "mark"), zeroPlaneThickness: "1", zeroPlaneAlpha: "100" },
    data: YEARS.map((label, i) => ({
      label,
      value: str(HEMISPHERE[i]),
      color: hue(view.mode, lit(Number(label)) ?? "quiet"),
      toolText: `<b>Summer of ${label}</b><br/>${degrees(HEMISPHERE[i])}`,
      ...(named[label] ? { showValue: "1", displayValue: named[label] } : {}),
    })),
  }),
});

type Period = keyof typeof COUNTRIES;
const OLD: Period = "1951 to 1980";
const percent = (n: number) => (n === 0 ? "0%" : n < 1 ? "under 1%" : `${Math.round(n)}%`);

/** The summers of one period as columns, with the old ones as a line behind them. */
const pile = (title: string, text: string, period: Period, color: (step: number) => Hue): StoryStep => ({
  title,
  text,
  source: (view) => ({
    chart: { ...storySkin(view), yAxisMinValue: "0", yAxisMaxValue: "60", numDivLines: "2", numberSuffix: "%", plotSpacePercent: "10", showPlotBorder: "0", showLegend: "1", drawAnchors: "0", plotFillAlpha: "100" },
    categories: [{ category: STEPS.map((label) => ({ label })) }],
    dataset: [
      {
        seriesname: period,
        color: hue(view.mode, color(5)),
        data: COUNTRIES[period].map((value, i) => ({
          value: str(value),
          color: hue(view.mode, color(i)),
          showValue: value === 0 ? "0" : "1",
          displayValue: value < 1 ? "<1%" : `${Math.round(value)}%`,
          toolText: `<b>${period}</b><br/>${percent(value)} of summers were ${STEPS[i]}°C from the old average`,
        })),
      },
      ...(period === OLD
        ? []
        : [{ seriesname: OLD, renderAs: "line", color: hue(view.mode, "blue"), lineThickness: "3", showValues: "0", data: COUNTRIES[OLD].map((value, i) => ({ value: str(value), toolText: `<b>${OLD}</b><br/>${percent(value)} of summers were ${STEPS[i]}°C from the average` })) }]),
    ],
  }),
});

export const STORY: StoryBody = {
  lead: "Everyone remembers a hot summer from their childhood. So is it really getting hotter, or do we just forget? NASA has measured every northern summer since 1880. We lined them all up, and then looked at 75 countries one by one.",
  figures: [
    { value: "+1.5°C", label: "The northern summer of 2026 against the average of 1951 to 1980. It is the hottest on record" },
    { value: "1992", label: "The last northern summer that was cooler than that average" },
    { value: "45 in 100", label: "Summers since 2016 that ran two degrees or more above a country's old average. It used to be fewer than one" },
  ],
  scenes: [
    {
      id: "every-summer",
      name: "Every summer in the Northern Hemisphere since 1880",
      measure: "Northern summers, in degrees Celsius above or below the average of 1951 to 1980",
      type: "column2d",
      packs: ["charts"],
      demo: "highlighted-column",
      steps: [
        summers("The average summer of 1951 to 1980", "Each column is one summer, from June to August, across the northern half of the world. NASA compares them with the average of these 30. Some came out a little cooler, some a little warmer.", (year) => (year >= 1951 && year <= 1980 ? "blue" : undefined)),
        summers("1992, the last cool summer", "In 1991 a volcano called Pinatubo erupted, and its haze dimmed the sun. The next summer ended up just below average. No summer has since, so nobody under 34 has ever known one.", (year) => (year === 1992 ? "blue" : undefined), { 1992: "1992" }),
        summers("Summers since 1993", "Every summer after that one is warmer than average. At first it is by a few tenths of a degree. In the 2010s it is by almost a full one.", (year) => (year > 1992 ? "orange" : undefined)),
        summers("The 12 hottest summers", "Rank all 147 summers by heat, and the 12 hottest are simply the 12 latest. The summer of 2026 leads them. NOAA, which keeps a record of its own, finds the same 12.", (year) => (year >= 2015 ? "red" : undefined), { 2026: "2026" }),
      ],
      table: seriesTable("Northern summers against the average of 1951 to 1980", "Summer", YEARS, { Difference: HEMISPHERE }, degrees),
    },
    {
      id: "countries",
      name: "How far the summers of 75 northern countries were from their old average",
      measure: "Share of summers, by how many degrees Celsius they were from the country's average of 1951 to 1980",
      type: "mscombi2d",
      packs: ["charts"],
      demo: "combination-chart",
      steps: [
        pile("Summers by country, 1951 to 1980", "A world average hides a lot. So here are the summers of 75 northern countries, each next to its own average. From 1951 to 1980, 85 in 100 stayed within a degree of it.", OLD, () => "blue"),
        pile("Summers by country, 1994 to 2004", "By the turn of the century, most of the pile had slid to the warm side. Only one summer in ten was still cooler than the old average.", "1994 to 2004", () => "amber"),
        pile("Summers by country, 2016 to 2026", "Since 2016, summers cooler than the old average have almost disappeared. The most common kind is now one to two degrees warmer.", "2016 to 2026", () => "orange"),
        pile("Summers two degrees above average", "Look only at summers two degrees or more above the old average. They used to be fewer than one in a hundred. Now they are 45 in a hundred.", "2016 to 2026", (step) => (step >= 5 ? "red" : "quiet")),
      ],
      table: seriesTable("Percent of summers in 75 northern countries, by degrees from the average of 1951 to 1980", "Degrees", STEPS, COUNTRIES, (n) => `${n}%`),
    },
  ],
  meaning: [
    "Summers still go up and down, and a mild one can always come. But they now move around a new middle. A summer your grandparents would have called extreme is an ordinary one today.",
    "Many homes and schools were built for the old summers. The past is no longer a safe guide to how hot the next one will be.",
  ],
  about: [
    "The first chart is NASA's record of land and sea together. NOAA's own record has the same 12 summers at the top, and also has 1992 as the last one below the average. The newest values can still move by a few hundredths of a degree.",
    "The second chart is our own count, from the monthly temperatures of the Copernicus ERA5 record. It takes 75 countries that lie north of the tropics, and each counts once, whatever its size. Berkeley Earth, which works from weather stations, gives nearly the same shares up to 2020, where its country records end. For 2016 to 2020 it has 29 in 100 summers two degrees or more above the old average, and ERA5 has 33.",
  ],
  sources: [
    { name: "NASA: GISS Surface Temperature Analysis", url: "https://data.giss.nasa.gov/gistemp/" },
    { name: "NOAA: Climate at a Glance, northern summers since 1850", url: "https://www.ncei.noaa.gov/access/monitoring/climate-at-a-glance/global/time-series/nhem/land_ocean/tavg/3/8/1850-2026" },
    { name: "Our World in Data: Monthly temperatures by country, from Copernicus ERA5, CC BY 4.0", url: "https://ourworldindata.org/grapher/average-monthly-surface-temperature" },
    { name: "Berkeley Earth: Temperature data", url: "https://berkeleyearth.org/data/" },
    { name: "NASA: Global effects of Mount Pinatubo", url: "https://earthobservatory.nasa.gov/images/1510/global-effects-of-mount-pinatubo" },
  ],
};
