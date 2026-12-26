import { CAUSES_2025, FIRST, LAST, WARMING } from "@/lib/data-stories/data/warming";
import { linesSource, pickedSource, seriesTable, years, type Hue, type StoryLine, type StoryMark } from "@/lib/data-stories/draw";
import type { StoryBody, StoryStep, StoryView } from "@/lib/data-stories/types";
import { table } from "@/lib/builders/shared";

const YEARS = years(FIRST, LAST);
const degrees = (n: number) => `${n > 0 ? "+" : ""}${n.toFixed(2)}°C`;

const MEASURED: StoryLine = { name: "Measured", values: WARMING.Measured, color: "ink" };
const SUN: StoryLine = { name: "Sun", values: WARMING.Sun, color: "amber" };
const VOLCANOES: StoryLine = { name: "Volcanoes", values: WARMING.Volcanoes, color: "pink" };
const NATURE: StoryLine = { name: "Nature", values: WARMING.Natural, color: "green" };
const AEROSOLS: StoryLine = { name: "Aerosols", values: WARMING.Aerosols, color: "blue" };
const GASES: StoryLine = { name: "Greenhouse gases", values: WARMING.Greenhouse, color: "red" };
const ALL: StoryLine = { name: "All causes", values: WARMING.Everything, color: "violet" };

const step = (title: string, text: string, lines: StoryLine[], marks: StoryMark[] = []): StoryStep => ({
  title,
  text,
  source: (view) => linesSource(view, YEARS, lines, { range: [-0.5, 2], marks, extra: { numberSuffix: "°C", labelStep: view.narrow ? "50" : "25" } }),
});
const quiet = (line: StoryLine): StoryLine => ({ ...line, quiet: true });
const bars = (view: StoryView, picked: readonly string[], color: Hue) =>
  pickedSource(
    view,
    CAUSES_2025.map(({ cause, degrees: value }) => ({ label: cause, value, show: degrees(value), color: picked.includes(cause) ? color : undefined })),
    { numberSuffix: "°C", yAxisMinValue: "-0.6", yAxisMaxValue: "1.2" },
  );
/** Every fifth year, for the table. The chart draws them all. */
const fifths = (list: readonly number[]) => list.filter((_, i) => i % 5 === 0);

export const STORY: StoryBody = {
  headline: "It isn't the sun. It's us.",
  lead: "The world is 1.4°C warmer than it was in the late 1800s. People blame the sun, or volcanoes, or a natural cycle. Scientists can test each suspect on its own. Here they are, one by one, against what the thermometers say.",
  figures: [
    { value: "1.39°C", label: "How much warmer 2025 was than the average of 1850 to 1900" },
    { value: "1.37°C", label: "The part of it that people caused" },
    { value: "11 in a row", label: "Every year since 2015 is warmer than every year before it" },
  ],
  scenes: [
    {
      id: "causes",
      name: "Global temperature since 1850, and what each cause would have done to it",
      measure: "Degrees Celsius above the average of 1850 to 1900",
      type: "msline",
      packs: ["charts"],
      demo: "multi-series-line",
      steps: [
        step("This is what happened", "One line, from thermometers on land and at sea. For almost a century it wanders around zero. Then it climbs, and since the 1970s it hasn't stopped.", [MEASURED]),
        step("Suspect one: the sun", "The sun does get brighter and dimmer, in a rhythm of about eleven years. The effect is there, but it is tiny. Today it accounts for about a hundredth of a degree.", [MEASURED, SUN]),
        step("Suspect two: volcanoes", "A big eruption throws dust high into the air, and the dust shades the planet. So volcanoes cool the world, for a year or two at a time. They can't explain a rise.", [MEASURED, quiet(SUN), VOLCANOES], [
          { at: "1883", text: "Krakatoa" },
          { at: "1991", text: "Pinatubo", height: 0.9 },
        ]),
        step("All of nature, added up", "Put the sun and the volcanoes together and the line stays flat. Left to nature, the world of 2025 would be about as warm as the one of 1850.", [MEASURED, NATURE]),
        step("Suspect three: our own smoke", "Burning coal and oil leaves tiny particles in the air, called aerosols. They reflect sunlight, so they cool us down. They have been hiding part of the warming.", [MEASURED, quiet(NATURE), AEROSOLS]),
        step("Suspect four: our gases", "Carbon dioxide and the other greenhouse gases hold heat in. Their line rises with every decade, and it rises further than the thermometers do. The aerosols make up the difference.", [MEASURED, quiet(NATURE), quiet(AEROSOLS), GASES]),
        step("Now add everything together", "Gases, aerosols and nature in one line. It follows the measured one for 176 years. Take people out of the sum, and nothing is left to explain it.", [MEASURED, ALL]),
      ],
      table: seriesTable("Degrees Celsius above the average of 1850 to 1900, every fifth year", "Year", years(FIRST, LAST, 5), {
        Measured: fifths(WARMING.Measured),
        Nature: fifths(WARMING.Natural),
        Aerosols: fifths(WARMING.Aerosols),
        "Greenhouse gases": fifths(WARMING.Greenhouse),
        "All causes": fifths(WARMING.Everything),
      }, degrees),
    },
    {
      id: "in-2025",
      name: "What each cause added to the temperature of 2025, or took away",
      measure: "Degrees Celsius in 2025, by cause",
      type: "bar2d",
      packs: ["charts"],
      demo: "bar-chart",
      steps: [
        {
          title: "One gas does most of it",
          text: "Carbon dioxide alone adds almost a full degree. Methane comes second. It does far more harm per ton, but it is gone from the air after about a decade.",
          source: (view) => bars(view, ["Carbon dioxide", "Methane"], "red"),
        },
        {
          title: "And one thing hides it",
          text: "Aerosols take back about four tenths of a degree. As we clean the air, which saves lives, that shade goes away, and more of the warming shows.",
          source: (view) => bars(view, ["Aerosols"], "blue"),
        },
      ],
      table: table("What each cause added to the temperature of 2025", ["Cause", "Degrees"], CAUSES_2025.map(({ cause, degrees: value }) => [cause, degrees(value)])),
    },
  ],
  meaning: [
    "If the sun were behind this, we could only watch. It isn't. Nearly all of the warming comes from things people do, so people can also slow it down.",
    "The pace matters most. At the rate of the last ten years, about 0.27°C a decade, the warming we cause passes 1.5°C around 2030.",
  ],
  about: [
    "The measured line is the average of the leading temperature records. The causes come from one of three methods the report uses, the one that gives a value for every year. For 2025 it puts the human part at 1.33°C, and the three methods together at 1.37°C. NASA's own record puts 2025 at 1.41°C above the average of 1880 to 1900.",
    "Each line is the middle of a range. For the human part in 2025, that range runs from 1.1°C to 1.7°C.",
  ],
  sources: [
    { name: "Indicators of Global Climate Change 2025, Earth System Science Data", url: "https://essd.copernicus.org/articles/18/3889/2026/" },
    { name: "Climate Indicator Project: the data, CC BY 4.0", url: "https://github.com/ClimateIndicator/data" },
    { name: "Copernicus: Indicators of Global Climate Change", url: "https://indicators.climate.copernicus.eu/" },
    { name: "NASA: GISS Surface Temperature Analysis", url: "https://data.giss.nasa.gov/gistemp/" },
  ],
};
