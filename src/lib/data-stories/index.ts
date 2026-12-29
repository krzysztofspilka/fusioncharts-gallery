import { ROUTES } from "@/lib/routes";
import type { DataStory } from "@/lib/data-stories/types";

export const DATA_STORIES_TITLE = "Data stories";
export const DATA_STORIES_TAGLINE = "Real numbers, told with live charts";
export const DATA_STORIES_DESCRIPTION = "Eleven stories told with live charts that change as you read, from what warms the planet to how long you work for a tank of gas. Each one names its sources.";

/** Every data story, in the order the overview shows them. The addresses are the ones the stories had on fusioncharts.com. */
export const DATA_STORIES: readonly DataStory[] = [
  {
    slug: "what-is-really-warming-the-world",
    title: "What global warming means for us",
    line: "How much nature and people have each changed the temperature since 1850",
    description: "How much the world has warmed since 1850, how much of it people caused, and how much nature did. Live charts with yearly data up to 2025.",
  },
  {
    slug: "clean-water-access-around-the-world",
    title: "Access to safe drinking water since 2000",
    line: "More than two billion people got safe water since 2000, and about as many still go without",
    description: "More than two billion people got safe water since 2000, and about as many still go without. See where, in live charts with sources.",
  },
  {
    slug: "worlds-top-cities-for-people-and-planet",
    title: "Economic growth and emissions in 92 cities",
    line: "How the economies and the emissions of 92 big cities changed between 2001 and 2022",
    description: "How the economies and the greenhouse gas emissions of 92 big cities changed between 2001 and 2022, in live charts with their sources.",
  },
  {
    slug: "gasoline-prices-around-the-world",
    title: "What a gallon of gas costs in working time",
    line: "Six minutes of work buy a gallon of gas in the US. In India it takes more than four hours.",
    description: "Six minutes of work buy a gallon of gas in the US. In India it takes more than four hours. Compare the countries in live charts.",
  },
  {
    slug: "summers-are-getting-hotter",
    title: "Summer temperatures since 1880",
    line: "Every northern summer since 1880, and how summers changed in 75 countries",
    description: "Every northern summer since 1880 in one chart, and how summer temperatures changed in 75 countries. Live charts with their sources.",
  },
  {
    slug: "immigration-to-us",
    title: "Where US immigrants came from since 1820",
    line: "Two centuries of arrivals by origin, and how fast they came for the size of the country",
    description: "Two centuries of arrivals to the United States by origin, and how fast people came for the size of the country, in live charts.",
  },
  {
    slug: "how-americans-die",
    title: "US life expectancy and causes of death",
    line: "How long Americans have lived since 1900, and which causes of death became rarer",
    description: "How US life expectancy changed from 1900 to 2025, and how deaths from causes such as heart disease and cancer rose and fell. In live charts.",
  },
  {
    slug: "unemployment-rate-in-the-usa",
    title: "US unemployment rate since 1948",
    line: "The US unemployment rate for every month since 1948, and how long each recovery took",
    description: "The US unemployment rate for every month since 1948, how long each recovery took, and how the rate differs between groups of people.",
  },
  {
    slug: "jobs-gain-and-loss",
    title: "US job growth by sector since 1990",
    line: "How many jobs each sector of the US economy has gained or lost since 1990",
    description: "How many jobs each sector of the US economy has gained or lost since 1990, month by month, with a closer look at the last two years.",
  },
  {
    slug: "ratios-of-inequity",
    title: "Income inequality in the US by state",
    line: "What the highest fifth of households earns for each dollar at the bottom, state by state",
    description: "What the highest fifth of US households earns for each dollar at the bottom, state by state. Find yours in the live charts.",
  },
  {
    slug: "performance-of-tech-ipos",
    title: "Tech IPOs since 1980",
    line: "How many tech companies went public each year, and how much money they raised",
    description: "How many tech companies went public each year since 1980, how old they were, and how much money they raised, up to December 2026.",
  },
];

export const dataStoryHref = (slug: string): string => `${ROUTES.dataStories}/${slug}`;
export const DATA_STORY_PATHS: readonly string[] = DATA_STORIES.map((story) => dataStoryHref(story.slug));
export const getDataStory = (slug: string | undefined): DataStory | undefined => DATA_STORIES.find((story) => story.slug === slug);

/** The story to read after one. The last leads back to the first. */
export const nextDataStory = (slug: string): DataStory => DATA_STORIES[(DATA_STORIES.findIndex((story) => story.slug === slug) + 1) % DATA_STORIES.length];
