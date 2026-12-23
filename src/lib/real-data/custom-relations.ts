import type { Real } from "@/lib/real-data/types";

/** One circle per team, painted with its flag: its continent and its medals by colour. Teams run largest first. */
interface Medals {
  groups: readonly string[];
  teams: readonly { name: string; group: string; gold: number; silver: number; bronze: number }[];
}

/** Three sets and the seven regions they make, each with the countries in it. */
interface Overlaps {
  sets: readonly [string, string, string];
  /** In this order: each set alone, the three pairs (first and second, first and third, second and third), then all three. */
  regions: readonly { name: string; members: readonly string[] }[];
}

/** Characters along one line, the world each belongs to, and how often two of them answer each other. */
interface Replies {
  cast: readonly string[];
  worlds: readonly string[];
  worldOf: readonly number[];
  /** Two indices into `cast` and the number of replies between them. */
  links: readonly (readonly [number, number, number])[];
}

/** Animals, the community each belongs to, and the pairs seen together. */
interface Companions {
  groups: readonly string[];
  names: readonly string[];
  groupOf: readonly number[];
  /** Two indices into `names`, lower first. */
  links: readonly (readonly [number, number])[];
}

/** A tree in which every node comes after its parent; `km` is a moon's mean diameter. */
interface Family {
  nodes: readonly { name: string; parent: number; km?: number }[];
}

/** One hexagon per state, placed on an offset grid: odd rows sit half a tile to the right. */
interface Tiles {
  states: readonly { id: string; name: string; row: number; col: number; value: number }[];
  /** Colour steps: a value goes in the first bin whose `max` is above it. */
  bins: readonly { name: string; max: number }[];
}

/** Dated events along a path that runs from `from` to `to`, in years. */
interface Milestones {
  from: number;
  to: number;
  kinds: readonly string[];
  events: readonly { year: number; month: number; kind: string; title: string; story: string }[];
}

/**
 * Real data for the creative demos that draw relationships, hierarchies, tiles and a timeline, keyed by slug. Only
 * their builders import it, so it loads with them. Every number and source comes from `docs/real-world-data/custom.md`.
 */
export const CUSTOM_RELATIONS = {
  "packed-bubble": {
    copy: { caption: "Paris 2024: medals won by the top 22 teams", source: ["olympics.com", "Olympedia"], suffix: " medals" },
    data: {
      groups: ["Africa", "Americas", "Asia", "Europe", "Oceania"],
      teams: [
        { name: "United States", group: "Americas", gold: 40, silver: 44, bronze: 42 },
        { name: "China", group: "Asia", gold: 40, silver: 27, bronze: 24 },
        { name: "Great Britain", group: "Europe", gold: 14, silver: 22, bronze: 29 },
        { name: "France", group: "Europe", gold: 16, silver: 26, bronze: 22 },
        { name: "Australia", group: "Oceania", gold: 18, silver: 19, bronze: 16 },
        { name: "Japan", group: "Asia", gold: 20, silver: 12, bronze: 13 },
        { name: "Italy", group: "Europe", gold: 12, silver: 13, bronze: 15 },
        { name: "Netherlands", group: "Europe", gold: 15, silver: 7, bronze: 12 },
        { name: "Germany", group: "Europe", gold: 12, silver: 13, bronze: 8 },
        { name: "South Korea", group: "Asia", gold: 13, silver: 9, bronze: 10 },
        { name: "Canada", group: "Americas", gold: 9, silver: 7, bronze: 11 },
        { name: "New Zealand", group: "Oceania", gold: 10, silver: 7, bronze: 3 },
        { name: "Brazil", group: "Americas", gold: 3, silver: 7, bronze: 10 },
        { name: "Hungary", group: "Europe", gold: 6, silver: 7, bronze: 6 },
        { name: "Spain", group: "Europe", gold: 5, silver: 4, bronze: 9 },
        { name: "Uzbekistan", group: "Asia", gold: 8, silver: 2, bronze: 3 },
        { name: "Iran", group: "Asia", gold: 3, silver: 6, bronze: 3 },
        { name: "Ukraine", group: "Europe", gold: 3, silver: 5, bronze: 4 },
        { name: "Sweden", group: "Europe", gold: 4, silver: 4, bronze: 3 },
        { name: "Kenya", group: "Africa", gold: 4, silver: 2, bronze: 5 },
        { name: "Belgium", group: "Europe", gold: 3, silver: 1, bronze: 6 },
        { name: "Poland", group: "Europe", gold: 1, silver: 4, bronze: 5 },
      ],
    },
    note: "Teams are ranked by total medals, and ties go to the team with more golds. Each team sits in its continental Olympic association, so Iran and Uzbekistan are in Asia.",
    sources: [
      { name: "IOC: Paris 2024 medal table", url: "https://www.olympics.com/en/olympic-games/paris-2024/medals" },
      { name: "Olympedia: Paris 2024 medal winners", url: "https://www.olympedia.org/editions/63/medal" },
      {
        name: "IOC: medal and diploma reallocation, June 2025",
        url: "https://www.thenewsmarket.com/news/ioc-executive-board-approves-medal-and-diploma-reallocation-for-london-2012-and-paris-2024-olympic-g/s/ed11a16e-c089-4dd6-8387-4a1bba62bdec",
      },
    ],
  } satisfies Real<Medals>,
  "venn-diagram": {
    copy: { caption: "Countries that hosted the Olympics and the World Cup", source: ["olympics.com", "FIFA"], category: "Hosted" },
    data: {
      sets: ["Summer Olympics", "Winter Olympics", "World Cup"],
      regions: [
        { name: "Summer Olympics only", members: ["Australia", "Belgium", "Finland", "Greece", "Netherlands"] },
        { name: "Winter Olympics only", members: ["Austria", "Bosnia and Herzegovina", "Norway"] },
        { name: "World Cup only", members: ["Argentina", "Chile", "Qatar", "South Africa", "Uruguay"] },
        { name: "Summer and Winter Olympics only", members: ["China"] },
        { name: "Summer Olympics and World Cup only", members: ["Brazil", "Mexico", "Spain", "Sweden", "United Kingdom"] },
        { name: "Winter Olympics and World Cup only", members: ["Switzerland"] },
        { name: "All three", members: ["Canada", "France", "Germany", "Italy", "Japan", "Russia", "South Korea", "United States"] },
      ],
    },
    note: "Each event counts for the present-day country of its host city, and every co-host counts. The World Cup here is the men's, up to and including 2026.",
    sources: [
      { name: "IOC: every Olympic Games", url: "https://www.olympics.com/en/olympic-games" },
      { name: "Britannica: sites of the modern Olympic Games", url: "https://www.britannica.com/sports/Olympic-Games" },
      {
        name: "FIFA: every World Cup top scorer, by edition",
        url: "https://www.fifa.com/en/tournaments/mens/worldcup/canadamexicousa2026/articles/fontaine-mbappe-ronaldo-and-more-every-world-cup-top-scorer",
      },
      { name: "FIFA: 2026 World Cup host cities", url: "https://inside.fifa.com/tournament-organisation/fifa-world-cup-2026-by-the-numbers/host-cities" },
      { name: "Britannica: World Cup results", url: "https://www.britannica.com/sports/World-Cup-football" },
    ],
  } satisfies Real<Overlaps>,
  "arc-diagram": {
    copy: { caption: "Who answers whom in A Midsummer Night's Dream", source: ["Folger Shakespeare", "Project Gutenberg"], suffix: " replies" },
    data: {
      cast: ["Egeus", "Theseus", "Hippolyta", "Hermia", "Lysander", "Demetrius", "Helena", "Puck", "Oberon", "Titania", "Bottom", "Quince"],
      worlds: ["Court", "Lovers", "Fairies", "Workmen"],
      worldOf: [0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 3, 3],
      links: [
        [10, 11, 47], [3, 4, 36], [3, 6, 31], [7, 8, 29], [4, 5, 22],
        [1, 2, 22], [8, 9, 21], [5, 6, 20], [4, 6, 17], [3, 5, 16],
        [9, 10, 16], [1, 5, 15], [1, 4, 10], [0, 1, 9], [5, 7, 8],
        [1, 3, 8], [4, 7, 7], [1, 10, 5], [1, 11, 4], [0, 4, 4],
      ],
    },
    note: "A reply is a speech that comes straight after the other character's speech in the same scene. The chart keeps the 20 pairs with four replies or more. The Folger and Project Gutenberg editions give the same counts.",
    sources: [
      { name: "Folger Shakespeare: A Midsummer Night's Dream", url: "https://www.folger.edu/explore/shakespeares-works/a-midsummer-nights-dream/read/" },
      {
        name: "Folger Shakespeare: plain text of the play",
        url: "https://folger-main-site-assets.s3.amazonaws.com/uploads/2022/11/a-midsummer-nights-dream_TXT_FolgerShakespeare.txt",
      },
      { name: "Project Gutenberg: A Midsummer Night's Dream (ebook 1514)", url: "https://www.gutenberg.org/cache/epub/1514/pg1514.txt" },
    ],
  } satisfies Real<Replies>,
  "network-graph": {
    copy: { caption: "Who swims with whom in Doubtful Sound", source: ["Lusseau et al. (2003)", "KONECT"], category: "Dolphin" },
    data: {
      groups: ["Community 1", "Community 2", "Community 3", "Community 4"],
      names: [
        "Beak", "Beescratch", "Bumper", "CCL", "Cross", "DN16", "DN21", "DN63", "Double", "Feather",
        "Fish", "Five", "Fork", "Gallatin", "Grin", "Haecksel", "Hook", "Jet", "Jonah", "Knit",
        "Kringel", "MN105", "MN23", "MN60", "MN83", "Mus", "Notch", "Number1", "Oscar", "Patchback",
        "PL", "Quasi", "Ripplefluke", "Scabs", "Shmuddel", "SMN5", "SN100", "SN4", "SN63", "SN89",
        "SN9", "SN90", "SN96", "Stripes", "Thumper", "Topless", "TR120", "TR77", "TR82", "TR88",
        "TR99", "Trigger", "TSN103", "TSN83", "Upbang", "Vau", "Wave", "Web", "Whitetip", "Zap",
        "Zig", "Zipfel",
      ],
      groupOf: [
        3, 0, 3, 1, 2, 0, 0, 0, 1, 0, 3, 2, 1, 0, 1, 2, 1, 0, 2, 0, 1, 2, 0, 2, 2, 0, 0, 0, 3, 2, 3,
        0, 0, 1, 1, 2, 1, 1, 1, 1, 1, 0, 3, 1, 1, 2, 1, 3, 0, 1, 1, 2, 1, 1, 0, 2, 0, 0, 1, 1, 0, 1,
      ],
      links: [
        [0, 10], [0, 14], [0, 15], [0, 40], [0, 42], [0, 47], [1, 17], [1, 19], [1, 26], [1, 27], [1, 28], [1, 36],
        [1, 41], [1, 54], [2, 10], [2, 42], [2, 44], [2, 61], [3, 8], [3, 14], [3, 59], [4, 51], [5, 9], [5, 13],
        [5, 56], [5, 57], [6, 9], [6, 13], [6, 17], [6, 54], [6, 56], [6, 57], [7, 19], [7, 27], [7, 30], [7, 40],
        [7, 54], [8, 20], [8, 28], [8, 37], [8, 45], [8, 59], [9, 13], [9, 17], [9, 32], [9, 41], [9, 57], [10, 29],
        [10, 42], [10, 47], [11, 51], [12, 33], [13, 17], [13, 32], [13, 41], [13, 54], [13, 57], [14, 16], [14, 24], [14, 33],
        [14, 34], [14, 37], [14, 38], [14, 40], [14, 43], [14, 50], [14, 52], [15, 18], [15, 24], [15, 40], [15, 45], [15, 55],
        [15, 59], [16, 20], [16, 33], [16, 37], [16, 38], [16, 50], [17, 22], [17, 25], [17, 27], [17, 31], [17, 57], [18, 20],
        [18, 21], [18, 24], [18, 29], [18, 45], [18, 51], [19, 30], [19, 54], [20, 28], [20, 36], [20, 38], [20, 44], [20, 47],
        [20, 50], [21, 29], [21, 33], [21, 37], [21, 45], [21, 51], [23, 36], [23, 45], [23, 51], [24, 29], [24, 45], [24, 51],
        [25, 26], [25, 27], [26, 27], [28, 30], [28, 47], [29, 35], [29, 43], [29, 45], [29, 51], [29, 52], [30, 42], [30, 47],
        [32, 60], [33, 34], [33, 37], [33, 38], [33, 40], [33, 43], [33, 50], [34, 37], [34, 44], [34, 49], [36, 37], [36, 39],
        [36, 40], [36, 59], [37, 40], [37, 43], [37, 45], [37, 61], [38, 43], [38, 44], [38, 52], [38, 58], [39, 57], [40, 52],
        [41, 54], [41, 57], [42, 47], [42, 50], [43, 46], [43, 53], [45, 50], [45, 51], [45, 59], [46, 49], [48, 57], [50, 51],
        [51, 55], [53, 61], [54, 57],
      ],
    },
    note: "A line joins two dolphins that the study found to be preferred companions, seen from 1994 to 2001. The four communities are the ones Lusseau and Newman drew in 2004.",
    sources: [
      { name: "Mark Newman: network data, dolphins", url: "https://public.websites.umich.edu/~mejn/netdata/dolphins.zip" },
      { name: "KONECT: dolphins network", url: "https://konect.unamur.be/networks/dolphins/" },
      { name: "Network Repository: soc-dolphins", url: "https://nrvis.com/download/data/soc/soc-dolphins.zip" },
      { name: "Lusseau and Newman (2004): roles in the dolphin network", url: "https://arxiv.org/abs/q-bio/0403029" },
      { name: "Newman and Girvan (2004): community structure in networks", url: "https://arxiv.org/abs/cond-mat/0308217" },
      { name: "Newman (2006): the dolphin group's observed split", url: "https://arxiv.org/abs/physics/0605087" },
    ],
  } satisfies Real<Companions>,
  "radial-tree": {
    copy: { caption: "The Sun's family, out to its biggest moons", source: ["NASA", "OpenStax"], suffix: " km" },
    data: {
      nodes: [
        { name: "Sun", parent: -1 },
        { name: "Rocky planets", parent: 0 },
        { name: "Mercury", parent: 1 },
        { name: "Venus", parent: 1 },
        { name: "Earth", parent: 1 },
        { name: "Moon", parent: 4, km: 3475 },
        { name: "Mars", parent: 1 },
        { name: "Gas giants", parent: 0 },
        { name: "Jupiter", parent: 7 },
        { name: "Io", parent: 8, km: 3643 },
        { name: "Europa", parent: 8, km: 3122 },
        { name: "Ganymede", parent: 8, km: 5262 },
        { name: "Callisto", parent: 8, km: 4821 },
        { name: "Saturn", parent: 7 },
        { name: "Tethys", parent: 13, km: 1062 },
        { name: "Dione", parent: 13, km: 1123 },
        { name: "Rhea", parent: 13, km: 1527 },
        { name: "Titan", parent: 13, km: 5150 },
        { name: "Iapetus", parent: 13, km: 1469 },
        { name: "Ice giants", parent: 0 },
        { name: "Uranus", parent: 19 },
        { name: "Ariel", parent: 20, km: 1158 },
        { name: "Umbriel", parent: 20, km: 1169 },
        { name: "Titania", parent: 20, km: 1578 },
        { name: "Oberon", parent: 20, km: 1523 },
        { name: "Neptune", parent: 19 },
        { name: "Triton", parent: 25, km: 2705 },
        { name: "Dwarf planets", parent: 0 },
        { name: "Ceres", parent: 27 },
        { name: "Pluto", parent: 27 },
        { name: "Charon", parent: 29, km: 1212 },
        { name: "Haumea", parent: 27 },
        { name: "Makemake", parent: 27 },
        { name: "Eris", parent: 27 },
      ],
    },
    note: "The tree keeps every moon more than 1,000 km across, with mean diameters from NASA JPL. Angles carry no data: each end point gets an equal slice of the circle.",
    sources: [
      { name: "NASA JPL: planetary satellite physical parameters", url: "https://ssd.jpl.nasa.gov/sats/phys_par/" },
      { name: "OpenStax Astronomy: selected moons of the planets", url: "https://openstax.org/books/astronomy/pages/g-selected-moons-of-the-planets" },
      { name: "NASA Science: dwarf planets", url: "https://science.nasa.gov/dwarf-planets/" },
      { name: "Royal Museums Greenwich: the five dwarf planets", url: "https://www.rmg.co.uk/stories/space-astronomy/dwarf-planets-pluto-ceres-haumea-makemake-eris" },
      { name: "NASA Science: planets", url: "https://science.nasa.gov/solar-system/planets/" },
      { name: "The Planetary Society: what planets are made of", url: "https://www.planetary.org/articles/what-are-planets-made-of" },
    ],
  } satisfies Real<Family>,
  "honeycomb-tile-map": {
    copy: { caption: "When each country joined the European Union", source: ["European Union", "Banco de España"], category: "Joined" },
    data: {
      states: [
        { id: "SE", name: "Sweden", row: 0, col: 4, value: 1995 },
        { id: "FI", name: "Finland", row: 0, col: 5, value: 1995 },
        { id: "EE", name: "Estonia", row: 0, col: 6, value: 2004 },
        { id: "IE", name: "Ireland", row: 1, col: 0, value: 1973 },
        { id: "DK", name: "Denmark", row: 1, col: 3, value: 1973 },
        { id: "LV", name: "Latvia", row: 1, col: 5, value: 2004 },
        { id: "NL", name: "Netherlands", row: 2, col: 2, value: 1958 },
        { id: "DE", name: "Germany", row: 2, col: 3, value: 1958 },
        { id: "PL", name: "Poland", row: 2, col: 4, value: 2004 },
        { id: "LT", name: "Lithuania", row: 2, col: 5, value: 2004 },
        { id: "BE", name: "Belgium", row: 3, col: 1, value: 1958 },
        { id: "LU", name: "Luxembourg", row: 3, col: 2, value: 1958 },
        { id: "CZ", name: "Czechia", row: 3, col: 3, value: 2004 },
        { id: "SK", name: "Slovakia", row: 3, col: 4, value: 2004 },
        { id: "FR", name: "France", row: 4, col: 1, value: 1958 },
        { id: "AT", name: "Austria", row: 4, col: 3, value: 1995 },
        { id: "HU", name: "Hungary", row: 4, col: 4, value: 2004 },
        { id: "RO", name: "Romania", row: 4, col: 5, value: 2007 },
        { id: "PT", name: "Portugal", row: 5, col: 0, value: 1986 },
        { id: "ES", name: "Spain", row: 5, col: 1, value: 1986 },
        { id: "IT", name: "Italy", row: 5, col: 2, value: 1958 },
        { id: "SI", name: "Slovenia", row: 5, col: 3, value: 2004 },
        { id: "HR", name: "Croatia", row: 5, col: 4, value: 2013 },
        { id: "BG", name: "Bulgaria", row: 5, col: 5, value: 2007 },
        { id: "MT", name: "Malta", row: 6, col: 2, value: 2004 },
        { id: "GR", name: "Greece", row: 6, col: 5, value: 1981 },
        { id: "CY", name: "Cyprus", row: 6, col: 6, value: 2004 },
      ],
      bins: [
        { name: "Founders, 1958", max: 1959 },
        { name: "1973 to 1995", max: 1996 },
        { name: "2004", max: 2005 },
        { name: "2007 to 2013", max: 2014 },
      ],
    },
    note: "The six founders count from 1958, as the EU's own list does. Banco de España dates them from the Coal and Steel Community of 1952.",
    sources: [
      { name: "European Union: EU countries", url: "https://european-union.europa.eu/principles-countries-history/eu-countries_en" },
      { name: "Banco de España: the successive enlargements of the EU", url: "https://www.bde.es/wbe/en/sobre-banco/actividad-europea/eurosistema-sebc/historia-eurosistema/proceso-integracion/ampliaciones-ue/" },
    ],
  } satisfies Real<Tiles>,
  "serpentine-timeline": {
    copy: { caption: "Firsts on Mount Everest, 1953 to 2001", source: ["Himalayan Database", "American Alpine Journal"], category: "Date" },
    data: {
      from: 1953,
      to: 2001.6,
      kinds: ["Routes", "People", "Style"],
      events: [
        { year: 1953, month: 5, kind: "Routes", title: "First ascent", story: "Hillary and Tenzing reach the top by the South Col" },
        { year: 1960, month: 5, kind: "Routes", title: "North side", story: "A Chinese and Tibetan team of three reach the top from the north" },
        { year: 1963, month: 5, kind: "Routes", title: "West Ridge", story: "Hornbein and Unsoeld go up the West Ridge and down the South Col" },
        { year: 1965, month: 5, kind: "People", title: "Twice on top", story: "Nawang Gombu becomes the first person to reach the summit twice" },
        { year: 1975, month: 5, kind: "People", title: "First woman", story: "Junko Tabei of Japan becomes the first woman on the summit" },
        { year: 1978, month: 5, kind: "Style", title: "No bottled oxygen", story: "Messner and Habeler reach the top without bottled oxygen" },
        { year: 1980, month: 2, kind: "Style", title: "Winter ascent", story: "Cichy and Wielicki of Poland reach the top in winter" },
        { year: 1980, month: 8, kind: "Style", title: "Solo ascent", story: "Reinhold Messner climbs alone from Tibet, without bottled oxygen" },
        { year: 1983, month: 10, kind: "Routes", title: "East Face", story: "An American team climbs the Kangshung Face, the last unclimbed face" },
        { year: 1988, month: 9, kind: "Style", title: "Paraglider flight", story: "Jean-Marc Boivin flies a paraglider down from near the summit" },
        { year: 1998, month: 5, kind: "People", title: "First amputee", story: "Tom Whittaker reaches the top on an artificial leg" },
        { year: 2000, month: 10, kind: "Style", title: "Ski descent", story: "Davo Karničar skis from the summit all the way to base camp" },
        { year: 2001, month: 5, kind: "People", title: "Blind climber", story: "Erik Weihenmayer becomes the first blind person on the summit" },
      ],
    },
    note: "Every date is in the Himalayan Database, the record of Himalayan climbs begun by Elizabeth Hawley, and in at least one source outside it.",
    sources: [
      { name: "Himalayan Database: Everest 1953", url: "https://himalayan-database.climbing-history.org/expedition/EVER53101/1953" },
      { name: "National Geographic: Hillary and Tenzing", url: "https://www.nationalgeographic.com/adventure/article/sir-edmund-hillary-tenzing-norgay-1953" },
      { name: "Himalayan Database: Everest 1960", url: "https://himalayan-database.climbing-history.org/expedition/EVER60102/1960" },
      { name: "American Alpine Journal: Everest from the north", url: "https://americanalpineclub.org/publications/aaj/asia-tibet-mount-everest-from-the-north/" },
      { name: "Himalayan Database: Everest 1963", url: "https://himalayan-database.climbing-history.org/expedition/EVER63101/1963" },
      { name: "American Alpine Journal: the 1963 West Ridge traverse", url: "https://americanalpineclub.org/publications/aaj/1963-everest-west-ridge-traverse/" },
      { name: "Himalayan Database: Everest 1965", url: "https://himalayan-database.climbing-history.org/expedition/EVER65101/1965" },
      { name: "Himalayan Journal: Nine atop Everest", url: "https://www.himalayanclub.org/hj/26/2/nine-atop-everest/" },
      { name: "Mountainfilm: Nawang Gombu", url: "https://mountainfilm.org/news/sherpa-who-accompanied-jim-whittaker-on-first-american-everest-dies-at-79" },
      { name: "Himalayan Database: Everest 1975", url: "https://himalayan-database.climbing-history.org/expedition/EVER75101/1975" },
      { name: "National Geographic: Junko Tabei", url: "https://www.nationalgeographic.com/adventure/article/first-woman-to-climb-everest-junko-tabei-dies" },
      { name: "Himalayan Database: Everest 1978", url: "https://himalayan-database.climbing-history.org/expedition/EVER78102/1978" },
      { name: "American Alpine Journal: the 1978 Austrian expedition", url: "https://americanalpineclub.org/publications/aaj/asia-nepal-mount-everest-austrian-expedition/" },
      { name: "Himalayan Database: Everest, winter 1979 to 1980", url: "https://himalayan-database.climbing-history.org/expedition/EVER79401/1979" },
      { name: "American Alpine Journal: two Polish ascents of Everest", url: "https://americanalpineclub.org/publications/aaj/two-polish-ascents-of-everest/" },
      { name: "Guinness World Records: first winter climb of Everest", url: "https://www.guinnessworldrecords.com/world-records/550487-first-winter-climb-of-everest" },
      { name: "Himalayan Database: Everest 1980", url: "https://himalayan-database.climbing-history.org/expedition/EVER80201/1980" },
      { name: "American Alpine Journal: solo by the Great Couloir", url: "https://americanalpineclub.org/publications/aaj/asia-china-mount-everest-solo-by-the-great-couloir/" },
      { name: "Guinness World Records: first solo summit of Everest", url: "https://www.guinnessworldrecords.com/world-records/first-solo-summit-of-mt-everest" },
      { name: "Himalayan Database: Everest 1983", url: "https://himalayan-database.climbing-history.org/expedition/EVER83304/1983" },
      { name: "American Alpine Journal: the Kangshung Face", url: "https://americanalpineclub.org/publications/aaj/kangshung-face-of-everest/" },
      { name: "Himalayan Database: Everest 1988", url: "https://himalayan-database.climbing-history.org/expedition/EVER88306/1988" },
      { name: "Explorersweb: the first paragliding descent", url: "https://explorersweb.com/40th-anniversary-first-paragliding-descent-from-an-8000m-summit/" },
      { name: "Himalayan Database: Everest 1998", url: "https://himalayan-database.climbing-history.org/expedition/EVER98108/1998" },
      { name: "Guinness World Records: first amputee to climb Everest", url: "https://www.guinnessworldrecords.com/world-records/688036-first-amputee-to-climb-everest" },
      { name: "Himalayan Database: Everest 2000", url: "https://himalayan-database.climbing-history.org/expedition/EVER00301/2000" },
      {
        name: "American Alpine Journal: the first complete ski descent",
        url: "https://americanalpineclub.org/publications/aaj/asia-nepal-western-nepal-janak-himal-everest-first-complete-ski-descent/",
      },
      { name: "Guinness World Records: skiing down Everest", url: "https://www.guinnessworldrecords.com/world-records/76183-shortest-time-to-ski-down-everest" },
      { name: "Himalayan Database: Everest 2001", url: "https://himalayan-database.climbing-history.org/expedition/EVER01109/2001" },
      { name: "Guinness World Records: first blind climber on Everest", url: "https://www.guinnessworldrecords.com/world-records/first-blind-man-to-conquer-everest" },
      {
        name: "TidyTuesday: Himalayan Database extract, 2020",
        url: "https://raw.githubusercontent.com/rfordatascience/tidytuesday/master/data/2020/2020-09-22/members.csv",
      },
    ],
  } satisfies Real<Milestones>,
} satisfies Record<string, Real>;
