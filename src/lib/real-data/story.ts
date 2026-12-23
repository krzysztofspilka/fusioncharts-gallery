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
      { label: "First flight", when: "17 December 1903", yearsAgo: 123 },
      { label: "First steps on the Moon", when: "20 July 1969", yearsAgo: 57 },
    ],
    note: "Years before 2026. The oldest known Homo sapiens fossils, from Jebel Irhoud in Morocco, are about 300,000 years old. Cuneiform was invented in Mesopotamia before 3200 BC, first to keep accounts of grain and animals. The first powered flight covered 120 feet.",
    sources: [
      { name: "USGS: Age of the Earth", url: "https://pubs.usgs.gov/gip/geotime/age.html" },
      { name: "Natural History Museum, London: Planet Earth", url: "https://www.nhm.ac.uk/discover/factfile-earth.html" },
      { name: "Smithsonian Human Origins: our species arose at least 300,000 years ago", url: "https://humanorigins.si.edu/research/whats-hot-human-origins/our-species-arose-least-300000-years-ago" },
      { name: "Nature (Hublin et al., 2017): new fossils from Jebel Irhoud", url: "https://www.nature.com/articles/nature22336" },
      { name: "British Museum: Time(table) travellers", url: "https://www.britishmuseum.org/blog/timetable-travellers" },
      { name: "The Met: the origins of writing", url: "https://www.metmuseum.org/essays/the-origins-of-writing" },
      { name: "Smithsonian National Air and Space Museum: 1903 Wright Flyer", url: "https://airandspace.si.edu/collection-objects/1903-wright-flyer/nasm_A19610048000" },
      { name: "US National Park Service: the first flight", url: "https://www.nps.gov/wrbr/learn/historyculture/thefirstflight.htm" },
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
  "story-online": {
    copy: { caption: "Share of the world's people using the internet", source: ["World Bank", "ITU"], suffix: "%" },
    data: {
      first: 2005,
      values: [15.7, 17.4, 20.4, 22.9, 25.5, 28.6, 31.0, 33.5, 35.5, 37.6, 40.0, 43.8, 46.6, 49.7, 53.9, 60.3, 64.0, 67.5, 70.2, 72.3, 74.1],
    } satisfies Yearly,
    note: "World Development Indicators IT.NET.USER.ZS, from the ITU. The ITU puts 2025 at 74%, about 6 billion people, and Kepios at 73.9% in October 2026.",
    sources: [
      { name: "World Bank: individuals using the internet (IT.NET.USER.ZS), world", url: "https://data.worldbank.org/indicator/IT.NET.USER.ZS?locations=1W" },
      { name: "ITU: Facts and Figures 2025", url: "https://www.itu.int/en/mediacentre/Pages/PR-2025-11-17-Facts-and-Figures.aspx" },
      { name: "DataReportal (Kepios): Digital 2027, internet use around the world", url: "https://datareportal.com/reports/digital-2027-internet-use-around-the-world" },
    ],
  } satisfies Real<Yearly>,
  "story-moon": {
    copy: { caption: "Twelve people have walked on the Moon", source: ["NASA", "Royal Museums Greenwich"] },
    data: { walkers: 12, from: 1969, to: 1972 },
    note: "All twelve walked on the Moon during the Apollo missions, from July 1969 to December 1972.",
    sources: [
      { name: "NASA Science: Moon exploration", url: "https://science.nasa.gov/moon/exploration/" },
      { name: "Royal Museums Greenwich: how many people have walked on the Moon?", url: "https://www.rmg.co.uk/stories/space-astronomy/how-many-people-have-walked-on-moon" },
    ],
  } satisfies Real<{ walkers: number; from: number; to: number }>,
  "story-voyager-route": {
    copy: { caption: "Voyager 1's route out of the Solar System", source: ["NASA", "Johns Hopkins APL"] },
    data: { jupiter: "1979-03-05", saturn: "1980-11-12", heliopause: "2012-08-25", heliopauseAu: 121.6, lightDay: "2026-11-18", outOfPlaneDeg: 35 },
    note: "After Saturn and Titan, Voyager 1's path turned up out of the plane of the planets, about 35° to the north: the angle is NASA's. It crossed the heliopause, where the Sun's wind gives way to interstellar space, at about 121.6 AU.",
    sources: [
      { name: "NASA: Voyager 1", url: "https://science.nasa.gov/mission/voyager/voyager-1/" },
      { name: "LASP, University of Colorado: the Voyager missions", url: "https://lasp.colorado.edu/outerplanets/missions_voyagers.php" },
      { name: "NASA: Voyager frequently asked questions", url: "https://science.nasa.gov/mission/voyager/frequently-asked-questions/" },
      { name: "NASA: the interstellar mission", url: "https://science.nasa.gov/mission/voyager/interstellar-mission/" },
      { name: "Johns Hopkins APL: Voyager 1 reaches interstellar space", url: "https://www.jhuapl.edu/news/news-releases/130912-voyager-1-reaches-interstellar-space" },
      { name: "The Planetary Society: Voyager 1, one light-day", url: "https://www.planetary.org/planetary-radio/2026-voyager-1-one-light-day" },
    ],
  } satisfies Real<Record<string, string | number>>,
  "story-ai": {
    copy: { caption: "Milestones in machines that learn, 1950 to 2024", source: ["Computer History Museum", "Nature"] },
    data: [
      { year: 1950, label: "Turing asks if machines can think" },
      { year: 1956, label: "\"Artificial intelligence\" gets its name" },
      { year: 1997, label: "A computer beats the world chess champion" },
      { year: 2016, label: "A program beats a Go champion, 4 to 1" },
      { year: 2020, label: "Protein shapes predicted almost as well as experiment" },
      { year: 2024, label: "Nobel prizes for neural networks and protein structure" },
    ],
    note: "The name comes from the Dartmouth proposal of 31 August 1955, for a workshop in the summer of 1956. The chess match ended 3½ to 2½ in May 1997. The Go match was played in Seoul in March 2016. The protein result came at the CASP14 assessment.",
    sources: [
      { name: "Stanford Encyclopedia of Philosophy: the Turing test", url: "https://plato.stanford.edu/entries/turing-test/" },
      { name: "Computer History Museum: AI and robotics timeline", url: "https://www.computerhistory.org/timeline/ai-robotics/" },
      { name: "McCarthy et al. (1955): the Dartmouth proposal", url: "http://jmc.stanford.edu/articles/dartmouth/dartmouth.pdf" },
      { name: "IBM: Deep Blue", url: "https://www.ibm.com/history/deep-blue" },
      { name: "Nature: AI computer wraps up 4-1 victory against human champion", url: "https://www.nature.com/articles/nature.2016.19575" },
      { name: "BBC News: the final match in Seoul", url: "https://www.bbc.com/news/technology-35810133" },
      { name: "Nature: 'It will change everything', protein structures", url: "https://www.nature.com/articles/d41586-020-03348-4" },
      { name: "NobelPrize.org: the Nobel Prize in Physics 2024", url: "https://www.nobelprize.org/prizes/physics/2024/press-release/" },
      { name: "NobelPrize.org: the Nobel Prize in Chemistry 2024", url: "https://www.nobelprize.org/prizes/chemistry/2024/press-release/" },
      { name: "Nature: chemistry Nobel for protein structure and design", url: "https://www.nature.com/articles/d41586-024-03214-7" },
    ],
  } satisfies Real<readonly Milestone[]>,
};
