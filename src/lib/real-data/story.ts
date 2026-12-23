import type { Real } from "@/lib/real-data/types";

/** A yearly series from a first year, so the years need not be written out. */
interface Yearly {
  first: number;
  values: readonly number[];
}

/** A moment on the long scale of time, and how many years ago it was, counted from 2026. */
interface Moment {
  label: string;
  /** When, in words, as the sources date it. */
  when: string;
  yearsAgo: number;
}

/** A milestone in machines that learn. */
interface Milestone {
  year: number;
  label: string;
}

/**
 * Real data for the story on the home page, keyed like every real-data module, with a `story-` prefix. Only the story's
 * build-time model imports this. Every number has two independent sources, read on 23 December 2026; where a series
 * rests on one compiler, the note says so. The research is in `docs/showcase/STORY.md`.
 */
export const STORY = {
  "story-earth": {
    copy: { caption: "Earth is 4.54 billion years old", source: ["USGS", "Natural History Museum"] },
    data: { ageGyr: 4.54, marginGyr: 0.05 },
    note: "From radiometric dating of meteorites and the oldest minerals on Earth, to within about 50 million years.",
    sources: [
      { name: "USGS: Age of the Earth", url: "https://pubs.usgs.gov/gip/geotime/age.html" },
      { name: "Natural History Museum, London: Planet Earth", url: "https://www.nhm.ac.uk/discover/factfile-earth.html" },
    ],
  } satisfies Real<{ ageGyr: number; marginGyr: number }>,
  "story-deep-time": {
    copy: { caption: "How long ago, in years, on a scale of powers of ten", source: ["USGS", "Smithsonian"], suffix: " years ago" },
    data: [
      { label: "Earth forms", when: "4.54 billion years ago", yearsAgo: 4_540_000_000 },
      { label: "Our species", when: "about 300,000 years ago", yearsAgo: 300_000 },
      { label: "Writing", when: "before 3200 BC", yearsAgo: 5_200 },
      { label: "First steps on the Moon", when: "20 July 1969", yearsAgo: 57 },
    ],
    note: "Years before 2026. The oldest known Homo sapiens fossils, from Jebel Irhoud in Morocco, are about 300,000 years old. Cuneiform was invented in Mesopotamia before 3200 BC, first to keep accounts of grain and animals.",
    sources: [
      { name: "USGS: Age of the Earth", url: "https://pubs.usgs.gov/gip/geotime/age.html" },
      { name: "Natural History Museum, London: Planet Earth", url: "https://www.nhm.ac.uk/discover/factfile-earth.html" },
      { name: "Smithsonian Human Origins: our species arose at least 300,000 years ago", url: "https://humanorigins.si.edu/research/whats-hot-human-origins/our-species-arose-least-300000-years-ago" },
      { name: "Nature (Hublin et al., 2017): new fossils from Jebel Irhoud", url: "https://www.nature.com/articles/nature22336" },
      { name: "British Museum: Time(table) travellers", url: "https://www.britishmuseum.org/blog/timetable-travellers" },
      { name: "The Met: the origins of writing", url: "https://www.metmuseum.org/essays/the-origins-of-writing" },
      { name: "NASA: July 20, 1969, one giant leap for mankind", url: "https://www.nasa.gov/history/july-20-1969-one-giant-leap-for-mankind/" },
      { name: "Royal Museums Greenwich: how many people have walked on the Moon?", url: "https://www.rmg.co.uk/stories/space-astronomy/how-many-people-have-walked-on-moon" },
    ],
  } satisfies Real<readonly Moment[]>,
  "story-population": {
    copy: { caption: "World population, 1960 to 2025", source: ["World Bank", "US Census Bureau"] },
    data: {
      first: 1960,
      values: [
        3021512598, 3062768116, 3117377187, 3184068049, 3251249170, 3318979339, 3389042165, 3458932230, 3530576858, 3604694154,
        3680493750, 3758515396, 3834344106, 3910968734, 3987189380, 4061959990, 4135641334, 4208837520, 4283309396, 4359930896,
        4437473406, 4516792587, 4599385851, 4682734714, 4765813206, 4850494236, 4937450923, 5026757229, 5116882754, 5207360298,
        5298942621, 5388182824, 5476801844, 5564438564, 5650515292, 5736188361, 5822314460, 5908166296, 5993711236, 6078044092,
        6161497476, 6244705107, 6327136548, 6409321563, 6492379354, 6575490744, 6659606683, 6744059153, 6830102408, 6916197919,
        7000958339, 7086820373, 7176609206, 7265492765, 7353579155, 7441161250, 7528354948, 7613964658, 7696341789, 7777340579,
        7853924528, 7919937187, 7989371865, 8064119179, 8142081411, 8216360214,
      ],
    } satisfies Yearly,
    note: "World Development Indicators SP.POP.TOTL, last updated 16 December 2026, from the UN World Population Prospects. The US Census Bureau's own estimates agree within about 1%: 8.09 billion on 1 January 2025, and a projected 8.2 billion in July 2026.",
    sources: [
      { name: "World Bank: population, total (SP.POP.TOTL), world", url: "https://data.worldbank.org/indicator/SP.POP.TOTL?locations=1W" },
      { name: "US Census Bureau: world population on New Year's Day 2025", url: "https://www.census.gov/newsroom/press-releases/2024/population-new-years-day.html" },
      { name: "US Census Bureau: World Population Day, July 11, 2026", url: "https://www.census.gov/newsroom/stories/world-population-day.html" },
    ],
  } satisfies Real<Yearly>,
  "story-space": {
    copy: { caption: "How far we reached, from the Moon to Voyager 1", source: ["NASA", "Royal Museums Greenwich"] },
    data: { moonKm: 384_400, earthRadiusKm: 6_371, moonRadiusKm: 1_737.4, lightKmPerSecond: 299_792.458, lightDay: "2026-11-18" },
    note: "The Moon's average distance is 384,400 km, and its radius 0.2727 of the Earth's, so it is drawn at 27% of the Earth's width, about 30 Earth widths away. Voyager 1 reached one light-day from Earth on 18 November 2026: the distance light covers in a day at its exact speed, 299,792.458 km a second, about 25.9 billion km.",
    sources: [
      { name: "NASA Science: Moon facts", url: "https://science.nasa.gov/moon/facts/" },
      { name: "Royal Museums Greenwich: how far away is the Moon?", url: "https://www.rmg.co.uk/stories/space-astronomy/how-far-away-moon" },
      { name: "NASA: Moon fact sheet", url: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html" },
      { name: "NASA: Earth fact sheet", url: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html" },
      { name: "NASA JPL: Voyager 1 reaches one light-day from Earth", url: "https://www.jpl.nasa.gov/news/nasas-voyager-1-makes-history-reaching-one-light-day-from-earth/" },
      { name: "EarthSky: Voyager 1 one light-day from Earth", url: "https://earthsky.org/space/voyager-1-1-light-day-from-earth-november-17-18-2026/" },
      { name: "NIST: speed of light in vacuum, exact", url: "https://physics.nist.gov/cgi-bin/cuu/Value?c" },
      { name: "BIPM: the SI defining constants", url: "https://www.bipm.org/en/measurement-units/si-defining-constants" },
    ],
  } satisfies Real<{ moonKm: number; earthRadiusKm: number; moonRadiusKm: number; lightKmPerSecond: number; lightDay: string }>,
  "story-pale-blue-dot": {
    copy: { caption: "The Pale Blue Dot, taken by Voyager 1", source: ["NASA", "The Planetary Society"] },
    data: { date: "1990-02-14" },
    note: "Voyager 1 photographed the Earth as a single point of light on 14 February 1990, at Carl Sagan's suggestion, in a band of scattered sunlight. The story draws that view, not the photograph.",
    sources: [
      { name: "NASA: Voyager 1's Pale Blue Dot", url: "https://science.nasa.gov/resource/voyager-1s-pale-blue-dot/" },
      { name: "The Planetary Society: the Pale Blue Dot", url: "https://www.planetary.org/worlds/pale-blue-dot" },
    ],
  } satisfies Real<{ date: string }>,
  "story-ai": {
    copy: { caption: "Milestones in machines that learn, 1950 to 2024", source: ["Computer History Museum", "Nature"] },
    data: [
      { year: 1950, label: "Turing asks if machines can think" },
      { year: 1956, label: "\"Artificial intelligence\" gets its name" },
      { year: 1997, label: "A computer beats the world chess champion" },
      { year: 2016, label: "A program beats a Go champion, 4 to 1" },
      { year: 2024, label: "A Nobel prize in physics for neural networks" },
    ],
    note: "The name comes from the Dartmouth proposal of 31 August 1955, for a workshop in the summer of 1956. The chess match ended 3½ to 2½ in May 1997. The Go match was played in Seoul in March 2016. The 2024 Nobel Prize in Physics went to John Hopfield and Geoffrey Hinton, for discoveries that enable machine learning with artificial neural networks.",
    sources: [
      { name: "Stanford Encyclopedia of Philosophy: the Turing test", url: "https://plato.stanford.edu/entries/turing-test/" },
      { name: "Computer History Museum: AI and robotics timeline", url: "https://www.computerhistory.org/timeline/ai-robotics/" },
      { name: "McCarthy et al. (1955): the Dartmouth proposal", url: "http://jmc.stanford.edu/articles/dartmouth/dartmouth.pdf" },
      { name: "IBM: Deep Blue", url: "https://www.ibm.com/history/deep-blue" },
      { name: "Nature: AI computer wraps up 4-1 victory against human champion", url: "https://www.nature.com/articles/nature.2016.19575" },
      { name: "BBC News: the final match in Seoul", url: "https://www.bbc.com/news/technology-35810133" },
      { name: "NobelPrize.org: the Nobel Prize in Physics 2024", url: "https://www.nobelprize.org/prizes/physics/2024/press-release/" },
      { name: "Nature Machine Intelligence: on the 2024 Nobel prize in physics", url: "https://www.nature.com/articles/s42256-024-00945-0" },
    ],
  } satisfies Real<readonly Milestone[]>,
};
