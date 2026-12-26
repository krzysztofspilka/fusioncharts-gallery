import { neighboursIn } from "@/lib/neighbours";
import { ROUTES } from "@/lib/routes";
import type { DataStory } from "@/lib/data-stories/types";

export const DATA_STORIES_TITLE = "Data stories";
export const DATA_STORIES_TAGLINE = "Real numbers, told with live charts";
export const DATA_STORIES_DESCRIPTION = "Eleven stories told with live charts that change as you read, from what warms the planet to how long you work for a tank of gas. Each one names its sources.";

/** Every data story, in the order the overview shows them. The addresses are the ones the stories had on fusioncharts.com. */
export const DATA_STORIES: readonly DataStory[] = [
  {
    slug: "what-is-really-warming-the-world",
    title: "What is warming the world",
    line: "Every suspect tested against the thermometers, one by one, from 1850 to 2025",
  },
  {
    slug: "clean-water-access-around-the-world",
    title: "Who still waits for clean water",
    line: "More than two billion people got safe water since 2000, and about as many still go without",
  },
  {
    slug: "worlds-top-cities-for-people-and-planet",
    title: "Cities that grow and emit less",
    line: "How the economies and the emissions of 92 big cities changed between 2001 and 2022",
  },
  {
    slug: "gasoline-prices-around-the-world",
    title: "What a gallon costs in working time",
    line: "Six minutes of work buy a gallon of gas in the US. In India it takes more than four hours.",
  },
  {
    slug: "summers-are-getting-hotter",
    title: "How summers got hotter",
    line: "Every northern summer since 1880 in one chart, and what the heat did in 75 countries",
  },
  {
    slug: "immigration-to-us",
    title: "Where new Americans came from",
    line: "Two centuries of arrivals by origin, and how fast they came for the size of the country",
  },
  {
    slug: "how-americans-die",
    title: "Americans live longer than ever",
    line: "What took years of life away since 1900, and what gave them back, from the flu to COVID-19",
  },
  {
    slug: "unemployment-rate-in-the-usa",
    title: "How long jobs take to come back",
    line: "Unemployment shoots up in months and comes down over years. Here is every month since 1948.",
  },
  {
    slug: "jobs-gain-and-loss",
    title: "Where America's new jobs are",
    line: "Care added more than a million jobs in two years. All other work together added none.",
  },
  {
    slug: "ratios-of-inequity",
    title: "How far apart incomes are",
    line: "What the highest fifth of households earns for each dollar at the bottom, state by state",
  },
  {
    slug: "performance-of-tech-ipos",
    title: "Tech debuts, from the boom to 2026",
    line: "Two companies raised more money in 2026 than 631 did in the two years of the dot-com boom.",
  },
];

export const dataStoryHref = (slug: string): string => `${ROUTES.dataStories}/${slug}`;
export const DATA_STORY_PATHS: readonly string[] = DATA_STORIES.map((story) => dataStoryHref(story.slug));
export const getDataStory = (slug: string | undefined): DataStory | undefined => DATA_STORIES.find((story) => story.slug === slug);

/** The stories before and after one, for its Previous and Next links. */
export const dataStoryNeighbours = (slug: string) =>
  neighboursIn([...DATA_STORIES], DATA_STORIES.findIndex((story) => story.slug === slug), (story) => ({ href: dataStoryHref(story.slug), title: story.title }));
