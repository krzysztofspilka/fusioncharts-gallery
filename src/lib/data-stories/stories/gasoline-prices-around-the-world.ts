import { surface, table } from "@/lib/builders/shared";
import { COUNTRIES, GAS_FROM, MINUTES, PAY, PRICE } from "@/lib/data-stories/data/gas";
import { pickedSource, years, type Hue } from "@/lib/data-stories/draw";
import type { StoryBody, StoryStep } from "@/lib/data-stories/types";

const time = (minutes: number) => {
  const all = Math.round(minutes);
  return all < 60 ? `${all} min` : `${Math.floor(all / 60)} h ${all % 60} min`;
};
const dollars = (n: number) => `$${n.toFixed(2)}`;

const COUNTRY_COLORS: Record<string, Hue> = { "United States": "blue", "United Kingdom": "violet", Egypt: "amber", India: "red" };
/** One bar per country, with the price beside its name and the working time at its end. */
const countries = (title: string, text: string, picked: readonly string[]): StoryStep => ({
  title,
  text,
  source: (view) =>
    pickedSource(
      view,
      COUNTRIES.map(({ country, price, minutes }) => ({ label: `${country}, ${dollars(price)}`, value: minutes, show: time(minutes), color: picked.includes(country) ? COUNTRY_COLORS[country] : "quiet" })),
      { yAxisMinValue: "0", yAxisMaxValue: view.narrow ? "480" : "300", showYAxisValues: "0", divLineAlpha: "0", chartRightMargin: "12" },
    ),
});

const YEARS = years(GAS_FROM, GAS_FROM + MINUTES.length - 1);
/** Empty places before 1964, so the first column has room for its label and the axis starts at a round year. */
const BEFORE = years(1960, GAS_FROM - 1).map((label) => ({ label }));

/** One column per year. The picked ones carry the year and its minutes, on a patch of paper that keeps the neighbors out. */
const america = (title: string, text: string, picked: Readonly<Record<string, Hue>>): StoryStep => ({
  title,
  text,
  source: (view) => {
    const chart = pickedSource(view, YEARS.map((label, i) => ({ label, value: MINUTES[i], show: `${label}<br>${Math.round(MINUTES[i])} min`, color: picked[label] })), {
      valueBgColor: surface(view.mode),
      valueBgAlpha: "88",
      valueBorderRadius: "4",
      yAxisMinValue: "0",
      yAxisMaxValue: "14",
      numberSuffix: " min",
      labelStep: view.narrow ? "20" : "10",
      plotSpacePercent: "22",
      rotateValues: "0",
      placeValuesInside: "0",
    });
    return { ...chart, data: [...BEFORE, ...(chart.data as object[]).map((column, i) => ({ ...column, showValue: picked[YEARS[i]] ? "1" : "0" }))] };
  },
});

export const STORY: StoryBody = {
  headline: "A gallon of gas: six minutes of work, or four hours",
  lead: "Gas prices get compared all the time, and pay gets left out. So here is the same gallon counted in working time. First around the world, then through 62 years in America.",
  figures: [
    { value: "6 minutes", label: "The work that buys a gallon in the United States" },
    { value: "4 h 13 min", label: "The work that buys the same gallon in India, at average pay" },
    { value: "7 minutes", label: "What a gallon took an American worker in 1964, and what it takes in 2026" },
  ],
  scenes: [
    {
      id: "world",
      name: "Working time for one gallon of gas in six countries",
      measure: "Working time that buys one gallon at average pay, with the price beside each country, 2025",
      type: "bar2d",
      packs: ["charts"],
      demo: "bar-chart",
      steps: [
        countries("Six minutes in the US", "In 2025 a gallon of regular cost $3.10 in the United States. Workers there earned a little over $31 an hour on average. That makes six minutes of work, the shortest bar on this chart.", ["United States"]),
        countries("Twice the price, still quick", "Drivers in the United Kingdom paid more than twice as much, $6.73. Yet pay there is high too. At the average wage, the gallon was earned in 14 minutes.", ["United States", "United Kingdom"]),
        countries("The cheapest gallon takes longer", "Egypt had the lowest price here by far, $1.32. The average employee earned about 74 cents an hour. So the cheapest gallon on the chart took almost two hours.", ["United States", "Egypt"]),
        countries("Four hours for one gallon", "In India the price was $4.43 and an average hour of work paid about a dollar. One gallon took more than four hours. Ten gallons took more than a 40-hour week.", ["United States", "India"]),
      ],
      table: table("The price of a gallon, pay and working time, 2025", ["Country", "Price of a gallon", "Average hourly pay", "Working time"], COUNTRIES.map(({ country, price, pay, minutes }) => [country === "Indonesia" ? "Indonesia (2024)" : country, dollars(price), dollars(pay), time(minutes)])),
    },
    {
      id: "america",
      name: "Working time for one gallon of gas in the United States, 1964 to 2026",
      measure: "Minutes of work that buy one gallon of regular gas in the United States, average of each year",
      type: "column2d",
      packs: ["charts"],
      demo: "column-chart",
      steps: [
        america("Thirty cents wasn't cheap", "Now one country through time. In 1964 a gallon cost 30 cents, which sounds like a gift. But an average hour of work paid $2.53. The gallon took seven minutes.", { "1964": "blue" }),
        america("Twice it took eleven minutes", "In 1981 a gallon cost $1.38 and in 2012 it cost $3.62. Counted in work, that is the same price. No other full year since 1964 has taken more.", { "1981": "red", "2012": "red" }),
        america("The cheapest year was 1998", "In 1998 a gallon cost $1.03 and took less than five minutes of work. In 2020, when much of the country stayed at home, it came close to that again.", { "1998": "green", "2020": "green" }),
        america("Back where it started", "The price jumped this spring, after war in the Middle East all but closed a main route for oil. The average for 2026 is about $3.83. In working time it is seven minutes, as in 1964.", { "1964": "blue", "2026": "blue" }),
      ],
      table: table("Regular gas in the United States, average of each year", ["Year", "Price of a gallon", "Hourly pay", "Minutes of work"], YEARS.map((year, i) => [year, dollars(PRICE[i]), dollars(PAY[i]), MINUTES[i].toFixed(1)])),
    },
  ],
  meaning: [
    "The number on the sign tells you what a gallon costs. It doesn't tell you what it costs you. For that, divide the price by what you earn in an hour and multiply by 60.",
    "An average hides a lot. Someone who earns half of it works twice as long for the same gallon. And in the poorer countries here, many people work for themselves or earn less than an employee, so for them it takes longer than the bars show.",
  ],
  about: [
    "Working time is the price of a gallon divided by the average pay for an hour, before tax. Other countries' prices are for a liter at the pump, turned into gallons and dollars. All of them are for 2025, except Indonesia, which is for 2024.",
    "The pay for the United States is that of workers who aren't managers, because it goes back to 1964. The other countries count all employees. Counted that way, the American gallon would take about five minutes instead of six.",
    "The six countries are the ones where both the price and the pay could be checked against a second source, so they are not a ranking of the world. American prices are for leaded regular until 1975 and for unleaded after that. The year 2026 runs to December 21 for prices and to November for pay.",
  ],
  sources: [
    { name: "International Energy Agency: End-use prices data explorer, CC BY 4.0", url: "https://www.iea.org/data-and-statistics/data-tools/end-use-prices-data-explorer" },
    { name: "International Labour Organization: Average hourly earnings of employees, CC BY 4.0", url: "https://ilostat.ilo.org/data/" },
    { name: "US Energy Information Administration: Gasoline and diesel fuel update", url: "https://www.eia.gov/petroleum/gasdiesel/" },
    { name: "FRED: Average hourly earnings of production and nonsupervisory employees", url: "https://fred.stlouisfed.org/series/AHETPI" },
    { name: "US Energy Information Administration: Oil and fuel prices in the first quarter of 2026", url: "https://www.eia.gov/todayinenergy/detail.php?id=67424" },
  ],
};
