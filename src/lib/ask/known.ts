import type { Kind, Source, Table } from "@/lib/ask/types";

/** Questions the builder answers with published figures instead of samples. Each table comes from one release, as editions differ in what they count. */
export interface Known {
  asks: (message: string) => boolean;
  title: string;
  kind: Kind;
  table: Table;
  text: string;
  sources: readonly Source[];
  next: readonly string[];
}

const BILLIONS = { prefix: "$", suffix: "B" };
const TRILLIONS = { prefix: "$", suffix: "T" };

/** "Our AI spending by team" is about the reader's own numbers, so it gets samples like any other request. */
const aboutAiSpending = (message: string) => /\b(?:ai|artificial intelligence)\b/i.test(message) && /\b(?:spend\w*|invest\w*|money)\b/i.test(message) && !/\b(?:our|my)\b|\bby (?:team|department|region|country|month|quarter|product)s?\b/i.test(message);

/** Gartner's forecast of the world's AI spending from 2025 to 2030, in trillions of dollars. */
const AI_SPENDING = [1.8, 2.75, 4.05, 5.19, 6.11, 7.01];
const GARTNER: Source = { label: "Gartner, October 2026", href: "https://www.gartner.com/en/documents/8479345" };

export const KNOWN: readonly Known[] = [
  {
    asks: (message) => aboutAiSpending(message) && /\b(?:comput(?:e|er|ing)|electricity|energy) ?(?:power|use|demand)?\b/i.test(message),
    title: "AI spending and computing power",
    kind: "combo",
    table: {
      dimension: "Year",
      labels: ["2025", "2026", "2027", "2028", "2029", "2030", "2031", "2032", "2033", "2034", "2035"],
      series: [
        { name: "AI spending", unit: TRILLIONS, values: [...AI_SPENDING, null, null, null, null, null] },
        { name: "Electricity for data centers", unit: { prefix: "", suffix: " TWh" }, values: [485, 560, 664, 773, 862, 945, 1013, 1075, 1119, 1162, 1193] },
      ],
    },
    text: "Gartner expects the world to spend $7 trillion on AI in 2030, where its forecast ends. Computing power is shown as the electricity data centers use. The International Energy Agency expects that to more than double by 2035.",
    sources: [GARTNER, { label: "IEA, April 2026", href: "https://www.iea.org/data-and-statistics/charts/electricity-consumption-by-data-centres-2020-2035" }],
    next: ["Where does the AI money go?", "G20 GDP by country", "Switch to dark"],
  },
  {
    asks: (message) => aboutAiSpending(message) && /\b(?:where|markets?|goes|split|share|breakdown|infrastructure|software|services)\b/i.test(message),
    title: "Worldwide AI spending by market",
    kind: "bar",
    table: {
      dimension: "Market",
      labels: ["Infrastructure", "Services", "Software", "Cybersecurity", "Agents and assistants", "Generative AI models", "Data science platforms", "App development platforms", "Data"],
      series: [
        { name: "2026", unit: BILLIONS, values: [1563, 576, 458, 51, 30, 28, 26, 10, 3] },
        { name: "2027", unit: BILLIONS, values: [2397, 746, 649, 86, 67, 51, 35, 12, 6] },
      ],
    },
    text: "Infrastructure takes 59% of all AI spending in 2027, Gartner expects. Agents and assistants grow the fastest, as spending on them more than doubles.",
    sources: [
      {
        label: "Gartner, November 2026",
        href: "https://www.gartner.com/en/newsroom/press-releases/2026-11-12-gartner-forecasts-artificial-intelligence-infrastructure-spending-to-represent-59-percent-of-total-global-artificial-intelligence-spending-in-2027",
      },
    ],
    next: ["Show the top 3", "Make it vertical", "Switch to dark"],
  },
  {
    asks: aboutAiSpending,
    title: "Worldwide spending on AI",
    kind: "column",
    table: { dimension: "Year", labels: ["2025", "2026", "2027", "2028", "2029", "2030"], series: [{ name: "Spending", unit: TRILLIONS, values: [...AI_SPENDING] }] },
    text: "Gartner expects the world to spend $7 trillion on AI in 2030, almost four times as much as in 2025. The biggest step is 2027, which adds $1.3 trillion.",
    sources: [GARTNER],
    next: ["Where does the AI money go?", "Make it an area chart", "Switch to dark"],
  },
  {
    asks: (message) => /\bg-? ?20\b/i.test(message) && /\b(?:gdp|econom\w+|output)\b/i.test(message),
    title: "GDP of the G20 countries in 2025",
    kind: "bar",
    table: {
      dimension: "Country",
      labels: ["United States", "China", "Germany", "Japan", "United Kingdom", "India", "France", "Russia", "Italy", "Canada", "Brazil", "South Korea", "Mexico", "Australia", "Turkey", "Indonesia", "Saudi Arabia", "Argentina", "South Africa"],
      series: [{ name: "GDP", unit: TRILLIONS, values: [30.77, 19.5, 5.12, 4.44, 4.01, 3.91, 3.38, 2.56, 2.56, 2.32, 2.28, 1.88, 1.84, 1.81, 1.6, 1.45, 1.27, 0.69, 0.45] }],
    },
    text: "The 19 countries of the G20 produced $92 trillion in 2025. More than half came from the United States and China. The European Union and the African Union are members too, but only countries are shown.",
    sources: [{ label: "World Bank, December 2026", href: "https://data.worldbank.org/indicator/NY.GDP.MKTP.CD" }],
    next: ["Put it on a map", "Show the top 5", "Switch to dark"],
  },
  {
    // Each count is the regulator's latest, or SpaceX's own where a regulator has none. docs/website-claims.md has every page.
    asks: (message) => /\b(?:spacex|starlink)\b/i.test(message) && /\b(?:customers?|subscribers?|users|map|countr\w+)\b/i.test(message),
    title: "Starlink customers by country",
    kind: "map",
    table: {
      dimension: "Country",
      labels: ["United States", "Brazil", "Australia", "Canada", "United Kingdom", "Chile", "Colombia", "Nigeria", "Costa Rica", "Kenya", "Paraguay", "Botswana", "Ghana", "Norway", "Sri Lanka", "Georgia", "Rwanda"],
      series: [{ name: "Customers", unit: { prefix: "", suffix: "" }, values: [2000000, 1037000, 767000, 500000, 235000, 191791, 189647, 108072, 33353, 28680, 20000, 19958, 16435, 14981, 8455, 5435, 3860] }],
    },
    text: "SpaceX has 13.6 million Starlink customers. The map shows the countries with a published count, dated from July 2025 to October 2026. The United States leads with more than 2 million.",
    sources: [{ label: "National regulators and SpaceX" }],
    next: ["Show it as bars", "Make it green", "Switch to dark"],
  },
];
