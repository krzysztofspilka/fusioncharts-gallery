/**
 * Static catalogue for Social Media Monitoring: Hearthound, a fictional dog food brand,
 * four fictional rivals, six generic platforms, fifty topics, fifteen countries and the
 * post templates. Every name here is invented.
 */

export type Mix = [number, number, number];
export type Tone = "ok" | "warn" | "bad" | "info";

/** Sentiment order used everywhere: positive, neutral, negative. */
export const SENTIMENTS = ["Positive", "Neutral", "Negative"] as const;

export const BRANDS = [
  { name: "Hearthound", base: 560, mix: [0.42, 0.45, 0.13] as Mix, platforms: [0.24, 0.27, 0.2, 0.12, 0.09, 0.08] },
  { name: "Tailspring", base: 640, mix: [0.38, 0.47, 0.15] as Mix, platforms: [0.3, 0.22, 0.24, 0.08, 0.08, 0.08] },
  { name: "Pawpath", base: 410, mix: [0.36, 0.48, 0.16] as Mix, platforms: [0.14, 0.3, 0.12, 0.2, 0.14, 0.1] },
  { name: "Kibbleworks", base: 260, mix: [0.33, 0.49, 0.18] as Mix, platforms: [0.1, 0.22, 0.1, 0.26, 0.22, 0.1] },
  { name: "Woofgrove", base: 130, mix: [0.44, 0.44, 0.12] as Mix, platforms: [0.34, 0.16, 0.34, 0.06, 0.04, 0.06] },
];
const OUR = 0;
export const BRAND = BRANDS[OUR].name;

export const PLATFORMS = ["Short video", "Microblog", "Photo sharing", "Forums", "Reviews", "News and blogs"] as const;
export const BASE_PLATFORMS = BRANDS[OUR].platforms;

/** First-response targets per channel, in minutes. */
export const CARE_TARGET = [30, 15, 30, 60, 120, 60];
/** Share of mentions on each channel that ask the brand something. */
export const CARE_RATE = [0.004, 0.009, 0.004, 0.007, 0.012, 0.002];

export interface TopicDef {
  label: string;
  weight: number;
  mix: Mix;
}

const t = (label: string, weight: number, mix: Mix = [0.4, 0.47, 0.13]): TopicDef => ({ label, weight, mix });

/** Fifty everyday topics, then the two that only spikes create. */
export const TOPICS: TopicDef[] = [
  t("#hearthound", 9),
  t("Puppy food", 5, [0.5, 0.42, 0.08]),
  t("Grain free", 3.4, [0.36, 0.48, 0.16]),
  t("Ingredients", 3.6, [0.34, 0.5, 0.16]),
  t("Price", 3.8, [0.16, 0.5, 0.34]),
  t("Subscription", 3, [0.3, 0.5, 0.2]),
  t("Delivery", 3.2, [0.18, 0.46, 0.36]),
  t("Picky eaters", 2.8, [0.46, 0.42, 0.12]),
  t("Senior dogs", 2.2, [0.44, 0.46, 0.1]),
  t("Vet advice", 2.4, [0.38, 0.52, 0.1]),
  t("Allergies", 2, [0.24, 0.5, 0.26]),
  t("Training treats", 2.6, [0.56, 0.38, 0.06]),
  t("Dental chews", 2, [0.44, 0.46, 0.1]),
  t("Packaging", 1.6, [0.3, 0.48, 0.22]),
  t("Recycling", 1.2, [0.42, 0.48, 0.1]),
  t("Raw feeding", 1.6, [0.3, 0.5, 0.2]),
  t("Portion size", 1.4, [0.3, 0.56, 0.14]),
  t("Weight control", 1.4, [0.36, 0.52, 0.12]),
  t("Shiny coat", 1.2, [0.62, 0.34, 0.04]),
  t("Taste test", 2.2, [0.58, 0.36, 0.06]),
  t("Unboxing", 1.8, [0.56, 0.4, 0.04]),
  t("Dog walks", 1.6, [0.56, 0.4, 0.04]),
  t("Adoption", 1.4, [0.6, 0.36, 0.04]),
  t("Rescue dogs", 1.4, [0.58, 0.38, 0.04]),
  t("Puppy videos", 3, [0.7, 0.28, 0.02]),
  t("Large breeds", 1.2, [0.4, 0.5, 0.1]),
  t("Small breeds", 1.2, [0.42, 0.48, 0.1]),
  t("Wet food", 1.8, [0.4, 0.48, 0.12]),
  t("Dry food", 1.8, [0.36, 0.5, 0.14]),
  t("Kibble size", 1, [0.28, 0.54, 0.18]),
  t("Stockists", 1.6, [0.24, 0.6, 0.16]),
  t("Discount codes", 1.8, [0.48, 0.46, 0.06]),
  t("Customer care", 1.6, [0.2, 0.44, 0.36]),
  t("Recipes", 1.2, [0.52, 0.44, 0.04]),
  t("Homemade treats", 1, [0.5, 0.46, 0.04]),
  t("Gut health", 1.4, [0.32, 0.54, 0.14]),
  t("Sustainability", 1.2, [0.38, 0.5, 0.12]),
  t("Farm sourcing", 0.9, [0.36, 0.52, 0.12]),
  t("Protein", 1, [0.34, 0.56, 0.1]),
  t("Salmon recipe", 1.2, [0.5, 0.42, 0.08]),
  t("Lamb recipe", 1, [0.48, 0.44, 0.08]),
  t("Chicken recipe", 1.2, [0.44, 0.46, 0.1]),
  t("Smell", 0.8, [0.2, 0.46, 0.34]),
  t("Bowl hacks", 0.8, [0.5, 0.46, 0.04]),
  t("Feeding guide", 1, [0.26, 0.62, 0.12]),
  t("Dog shows", 0.7, [0.52, 0.44, 0.04]),
  t("Agility", 0.6, [0.54, 0.42, 0.04]),
  t("Holidays", 0.7, [0.46, 0.48, 0.06]),
  t("Travel with dogs", 0.7, [0.44, 0.5, 0.06]),
  t("Safety", 0.6, [0.22, 0.5, 0.28]),
  t("Batch 4417 rumour", 0, [0.04, 0.24, 0.72]),
  t("Recall", 0, [0.06, 0.32, 0.62]),
];

const TOPIC = {
  brand: 0,
  delivery: 6,
  vet: 9,
  taste: 19,
  puppies: 24,
  care: 32,
  safety: 49,
  rumour: 50,
  recall: 51,
  statement: 0,
};

const TOPIC_TOTAL = TOPICS.reduce((a, x) => a + x.weight, 0);
/** Baseline share of each topic. */
export const TOPIC_SHARE = TOPICS.map((x) => x.weight / TOPIC_TOTAL);

const toX = (lon: number) => 1007.1 + 5.889 * lon;
const toY = (lat: number) => 726.8 - 339.8 * 1.25 * Math.log(Math.tan(Math.PI / 4 + (0.4 * lat * Math.PI) / 180));

export interface Country {
  id: string;
  name: string;
  weight: number;
}

/** Map entity ids are the ones `worldwithcountries` uses. */
export const COUNTRIES: Country[] = [
  { id: "23", name: "United States", weight: 0.34 },
  { id: "170", name: "United Kingdom", weight: 0.2 },
  { id: "05", name: "Canada", weight: 0.08 },
  { id: "175", name: "Australia", weight: 0.07 },
  { id: "142", name: "Germany", weight: 0.05 },
  { id: "141", name: "France", weight: 0.04 },
  { id: "146", name: "Ireland", weight: 0.03 },
  { id: "157", name: "Netherlands", weight: 0.03 },
  { id: "166", name: "Spain", weight: 0.025 },
  { id: "167", name: "Sweden", weight: 0.02 },
  { id: "181", name: "New Zealand", weight: 0.02 },
  { id: "27", name: "Brazil", weight: 0.025 },
  { id: "16", name: "Mexico", weight: 0.02 },
  { id: "107", name: "Japan", weight: 0.015 },
  { id: "80", name: "South Africa", weight: 0.015 },
];
const COUNTRY_TOTAL = COUNTRIES.reduce((a, c) => a + c.weight, 0);
export const BASE_COUNTRIES = COUNTRIES.map((c) => c.weight / COUNTRY_TOTAL);

export interface City {
  name: string;
  country: number;
  /** Share of the country's mentions. */
  share: number;
  x: number;
  y: number;
}

const city = (name: string, country: number, share: number, lat: number, lon: number): City => ({ name, country, share, x: toX(lon), y: toY(lat) });

export const CITIES: City[] = [
  city("New York", 0, 0.2, 40.71, -74.0),
  city("Los Angeles", 0, 0.16, 34.05, -118.24),
  city("Chicago", 0, 0.1, 41.88, -87.63),
  city("London", 1, 0.4, 51.5, -0.13),
  city("Manchester", 1, 0.18, 53.48, -2.24),
  city("Toronto", 2, 0.4, 43.65, -79.38),
  city("Sydney", 3, 0.42, -33.87, 151.21),
  city("Melbourne", 3, 0.34, -37.81, 144.96),
  city("Berlin", 4, 0.3, 52.52, 13.4),
  city("Paris", 5, 0.4, 48.86, 2.35),
  city("Dublin", 6, 0.55, 53.35, -6.26),
  city("Amsterdam", 7, 0.4, 52.37, 4.9),
  city("Auckland", 10, 0.5, -36.85, 174.76),
  city("São Paulo", 11, 0.35, -23.55, -46.63),
  city("Tokyo", 13, 0.5, 35.68, 139.69),
];

export interface PostTemplate {
  s: 0 | 1 | 2;
  text: string;
}

const p = (s: 0 | 1 | 2, text: string): PostTemplate => ({ s, text });

export const BASE_POSTS: PostTemplate[] = [
  p(0, "Our rescue finally eats without fuss since we switched to Hearthound"),
  p(0, "Hearthound salmon recipe and a very happy spaniel this morning"),
  p(1, "Is Hearthound puppy food OK for a large breed at 4 months?"),
  p(2, "Hearthound delivery is two days late again"),
  p(1, "Which Hearthound recipe is best for a dog with a sensitive tummy?"),
  p(0, "Coat has never looked shinier, thanks Hearthound"),
  p(2, "The big bags went up in price this month"),
  p(1, "Anyone tried the new Hearthound training treats?"),
  p(0, "Picky eater approved. Bowl licked clean"),
  p(1, "Where do you buy Hearthound near the coast?"),
];

export interface KindDef {
  cause: string;
  tone: Tone;
  /** Topic shares of the spike's mentions. */
  topics: [number, number][];
  mix: Mix;
  /** Platform weights at the start and once it has spread. */
  start: number[];
  spread: number[];
  spreadMin: number;
  /** Country weights, in COUNTRIES order. */
  countries: number[];
  reply: number;
  amp: [number, number];
  rise: number;
  hold: number;
  halfLife: number;
  posts: PostTemplate[];
}

export type KindId = "rumour" | "puppy" | "vet" | "delivery" | "taste";

const flat = BASE_COUNTRIES;

export const KINDS: Record<KindId, KindDef> = {
  rumour: {
    cause: "Batch 4417 rumour",
    tone: "bad",
    topics: [
      [TOPIC.rumour, 0.5],
      [TOPIC.safety, 0.24],
      [TOPIC.recall, 0.14],
      [TOPIC.brand, 0.12],
    ],
    mix: [0.04, 0.24, 0.72],
    start: [0.86, 0.06, 0.04, 0.02, 0.01, 0.01],
    spread: [0.34, 0.3, 0.1, 0.12, 0.04, 0.1],
    spreadMin: 12,
    countries: [0.24, 0.42, 0.06, 0.07, 0.02, 0.02, 0.1, 0.02, 0.01, 0.01, 0.02, 0.0, 0.0, 0.0, 0.01],
    reply: 0.0006,
    amp: [15000, 16000],
    rise: 0,
    hold: 10,
    halfLife: 14,
    posts: [
      p(2, "Saw a video saying Hearthound batch 4417 made dogs ill. Is this real?"),
      p(2, "Throwing out our Hearthound bag until they say something"),
      p(1, "Has anyone checked the batch code on their Hearthound bag?"),
      p(2, "Why is nobody at Hearthound answering about batch 4417?"),
      p(1, "Is there an actual recall or is this just a rumour?"),
      p(2, "Our vet has had three calls about Hearthound today"),
      p(0, "Fed Hearthound for six years and never had a problem"),
      p(1, "Looking for the official word on batch 4417 before I panic"),
    ],
  },
  puppy: {
    cause: "Puppy video",
    tone: "ok",
    topics: [
      [TOPIC.puppies, 0.7],
      [TOPIC.brand, 0.3],
    ],
    mix: [0.72, 0.25, 0.03],
    start: [0.62, 0.1, 0.22, 0.02, 0.0, 0.04],
    spread: [0.5, 0.16, 0.26, 0.02, 0.0, 0.06],
    spreadMin: 6,
    countries: flat,
    reply: 0.0005,
    amp: [260, 360],
    rise: 2,
    hold: 1,
    halfLife: 5,
    posts: [
      p(0, "This puppy waiting politely for Hearthound dinner is everything"),
      p(0, "Watched the bowl video ten times"),
      p(1, "Which recipe is the puppy eating in that video?"),
      p(0, "The little tail wag at the end of the bowl video"),
      p(0, "Sending the Hearthound puppy video to everyone I know"),
    ],
  },
  vet: {
    cause: "Vet recommendation",
    tone: "ok",
    topics: [
      [TOPIC.vet, 0.7],
      [TOPIC.brand, 0.3],
    ],
    mix: [0.56, 0.4, 0.04],
    start: [0.3, 0.2, 0.1, 0.2, 0.05, 0.15],
    spread: [0.3, 0.2, 0.1, 0.2, 0.05, 0.15],
    spreadMin: 6,
    countries: flat,
    reply: 0.002,
    amp: [180, 260],
    rise: 2,
    hold: 2,
    halfLife: 6,
    posts: [
      p(0, "Our vet suggested Hearthound senior and he is like a puppy again"),
      p(1, "Vet said grain free is not needed, anyone agree?"),
      p(0, "Good to hear a vet explain the feeding guide properly"),
      p(1, "Saving this vet thread for when we switch food"),
    ],
  },
  delivery: {
    cause: "Delivery delays",
    tone: "bad",
    topics: [
      [TOPIC.delivery, 0.7],
      [TOPIC.care, 0.3],
    ],
    mix: [0.05, 0.37, 0.58],
    start: [0.04, 0.34, 0.04, 0.42, 0.12, 0.04],
    spread: [0.04, 0.34, 0.04, 0.42, 0.12, 0.04],
    spreadMin: 6,
    countries: flat,
    reply: 0.01,
    amp: [200, 280],
    rise: 3,
    hold: 2,
    halfLife: 5,
    posts: [
      p(2, "Third day waiting for my Hearthound order"),
      p(1, "Courier says northern orders are a day behind"),
      p(2, "Subscription box still not here and the dog is on his last scoop"),
      p(1, "Is anyone else's Hearthound delivery stuck at the depot?"),
      p(0, "Order finally arrived with a free treat bag, fair play"),
      p(2, "Had to buy a small bag at the shop while I wait"),
    ],
  },
  taste: {
    cause: "Taste test",
    tone: "ok",
    topics: [
      [TOPIC.taste, 0.7],
      [TOPIC.brand, 0.3],
    ],
    mix: [0.6, 0.34, 0.06],
    start: [0.56, 0.14, 0.2, 0.04, 0.02, 0.04],
    spread: [0.46, 0.18, 0.24, 0.04, 0.02, 0.06],
    spreadMin: 6,
    countries: flat,
    reply: 0.0005,
    amp: [180, 260],
    rise: 2,
    hold: 1,
    halfLife: 4,
    posts: [
      p(0, "Blind taste test with four dogs. Hearthound won"),
      p(1, "Taste test was fun but the lamb one came second"),
      p(0, "Best dog content today, the beagle chose Hearthound twice"),
      p(0, "Our collie would like to enter the next taste test"),
    ],
  },
};

export const ORGANIC: KindId[] = ["puppy", "vet", "delivery", "taste"];

export const STATEMENT_MIX: Mix = [0.12, 0.58, 0.3];
export const STATEMENT_POSTS: PostTemplate[] = [
  p(1, "Hearthound says batch 4417 was tested and is safe to feed"),
  p(0, "Clear statement from Hearthound with batch test results. Relieved"),
  p(1, "Hearthound posted the lab results for batch 4417"),
];

/** Six emotions, with the baseline profile per brand in BRANDS order (share of emotional mentions). */
export const EMOTIONS = ["Joy", "Trust", "Surprise", "Sadness", "Fear", "Anger"] as const;
export const EMOTION_BASE: number[][] = [
  [34, 28, 10, 9, 8, 11],
  [32, 24, 12, 10, 9, 13],
  [30, 26, 11, 11, 9, 13],
  [26, 22, 12, 12, 12, 16],
  [36, 26, 13, 9, 7, 9],
];

export const HANDLE_A = ["sunny", "trail", "muddy", "city", "salt", "maple", "north", "lazy", "tiny", "good", "biscuit", "harbour", "paper", "slow", "bright", "fox", "meadow", "pebble"];
export const HANDLE_B = ["paws", "walks", "pup", "collie", "spaniel", "terrier", "lab", "beagle", "pack", "tails", "barks", "kennel", "fetch", "rover", "hound", "zoomies"];
