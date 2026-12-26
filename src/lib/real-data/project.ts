import type { Real, Source } from "@/lib/real-data/types";

/*
 * Dates are written as FusionCharts reads a Gantt: an end date is the start of that day, so a task that finished on
 * 24 July ends on 25 July. Where one phase finished and the next began on the same day, both share that date.
 */

/** A task with its dates; the plan's own fields sit beside them. */
export interface Task {
  id: string;
  task: string;
  start: string;
  end: string;
}

/** A row of a numbered plan: a phase without dates, a task with its first day and length, or a milestone on one day. */
export interface WbsRow {
  wbs: string;
  task: string;
  owner: string;
  start?: string;
  days?: number;
  milestone?: string;
}

const ARTEMIS: readonly Source[] = [
  { name: "NASA: Artemis I", url: "https://www.nasa.gov/mission/artemis-i/" },
  { name: "NASA: Orion completes the lunar flyby", url: "https://www.nasa.gov/blogs/missions/2022/11/21/orion-successfully-completes-lunar-flyby-re-acquires-signal-with-earth/" },
  { name: "NASA: Orion enters distant retrograde orbit", url: "https://www.nasa.gov/blogs/missions/2022/11/25/artemis-i-flight-day-10-orion-enters-distant-retrograde-orbit/" },
  { name: "NASA: Orion goes the maximum distance", url: "https://www.nasa.gov/blogs/missions/2022/11/28/artemis-i-flight-day-13-orion-goes-the-max-distance/" },
  {
    name: "NASA: the orbit departure burn",
    url: "https://www.nasa.gov/blogs/missions/2022/12/01/artemis-i-flight-day-16-orion-successfully-completes-distant-retrograde-departure-burn/",
  },
  { name: "NASA: the return powered flyby", url: "https://www.nasa.gov/blogs/missions/2022/12/05/artemis-i-flight-day-20-orion-conducts-return-powered-flyby/" },
  {
    name: "NASA: Orion lifted off USS Portland",
    url: "https://www.nasa.gov/blogs/missions/2022/12/14/artemis-i-update-orion-offloaded-from-uss-portland-in-preparation-for-transport-to-kennedy-space-center/",
  },
  { name: "ESA: first Artemis lunar mission ends", url: "https://esa.int/Newsroom/Press_Releases/First_Artemis_lunar_mission_ends" },
  { name: "ESA: Artemis powering past the Moon", url: "https://www.esa.int/Science_Exploration/Human_and_Robotic_Exploration/Orion/Artemis_powering_past_the_Moon" },
  { name: "Spaceflight Now: Orion leaves lunar orbit", url: "https://spaceflightnow.com/2022/12/01/artemis-1-orion-dro-departure/" },
  { name: "Spaceflight Now: farewell views of the Moon", url: "https://spaceflightnow.com/2022/12/05/artemis-1-capsule-beams-back-spectacular-farewell-views-of-the-moon/" },
  { name: "Space.com: Orion capsule reaches port", url: "https://www.space.com/artemis-1-orion-capsule-reaches-port" },
];

/** Artemis I as a numbered plan: four phases, their timed coasts and the burns and moments between them. */
const ARTEMIS_PLAN: readonly WbsRow[] = [
  { wbs: "1", task: "Outbound trip", owner: "NASA" },
  { wbs: "1.1", task: "Launch", owner: "NASA", milestone: "2022-11-16" },
  { wbs: "1.2", task: "Coast to the Moon", owner: "NASA", start: "2022-11-16", days: 5 },
  { wbs: "1.3", task: "Outbound powered flyby", owner: "ESA service module", milestone: "2022-11-21" },
  { wbs: "2", task: "Distant retrograde orbit", owner: "NASA" },
  { wbs: "2.1", task: "Cruise to orbit insertion", owner: "NASA", start: "2022-11-21", days: 4 },
  { wbs: "2.2", task: "Orbit insertion burn", owner: "ESA service module", milestone: "2022-11-25" },
  { wbs: "2.3", task: "Half an orbit of the Moon", owner: "NASA", start: "2022-11-25", days: 6 },
  { wbs: "2.4", task: "Farthest from Earth", owner: "NASA", milestone: "2022-11-28" },
  { wbs: "2.5", task: "Orbit departure burn", owner: "ESA service module", milestone: "2022-12-01" },
  { wbs: "3", task: "Return", owner: "NASA" },
  { wbs: "3.1", task: "Coast back to the Moon", owner: "NASA", start: "2022-12-01", days: 4 },
  { wbs: "3.2", task: "Return powered flyby", owner: "ESA service module", milestone: "2022-12-05" },
  { wbs: "3.3", task: "Coast home", owner: "NASA", start: "2022-12-05", days: 6 },
  { wbs: "3.4", task: "Splashdown", owner: "NASA", milestone: "2022-12-11" },
  { wbs: "4", task: "Recovery", owner: "NASA, US Navy" },
  { wbs: "4.1", task: "Sail to San Diego", owner: "NASA, US Navy", start: "2022-12-11", days: 2 },
  { wbs: "4.2", task: "Orion lifted off the ship", owner: "NASA", milestone: "2022-12-14" },
];

/** Finish-to-start links of the Artemis plan: the second waits for the first. */
const ARTEMIS_LINKS: readonly (readonly [string, string])[] = [
  ["1.1", "1.2"],
  ["1.2", "1.3"],
  ["1.3", "2.1"],
  ["2.1", "2.2"],
  ["2.2", "2.3"],
  ["2.3", "2.5"],
  ["2.5", "3.1"],
  ["3.1", "3.2"],
  ["3.2", "3.3"],
  ["3.3", "3.4"],
  ["3.4", "4.1"],
  ["4.1", "4.2"],
];

const ARTEMIS_NOTE =
  "Days are UTC, and every event falls on the same date in US time. The burns used the main engine of Orion's service module, which ESA supplied. Orion was farthest from Earth on 28 November, 268,563 miles away, and it flew around the clock, so there are no days off.";

/**
 * Real plans for the Project group's Gantt demos, keyed by slug. Every date and source comes from
 * `docs/real-world-data/realtime-time-project.md`, where the notes explain each choice.
 */
export const PROJECT = {
  gantt: {
    copy: { caption: "Building the Eiffel Tower, 1887 to 1889", source: ["G. Eiffel (1900)", "Tour Eiffel"], category: "Phase" },
    data: {
      from: "1887-01-01",
      to: "1889-10-01",
      tasks: [
        { id: "p1", phase: "Foundations", task: "Dig and pour the foundations", start: "1887-01-26", end: "1887-07-01" },
        { id: "p2", phase: "First platform", task: "Raise the four legs to the first platform", start: "1887-07-01", end: "1888-04-01" },
        { id: "p3", phase: "Second platform", task: "Build up to the second platform", start: "1888-04-01", end: "1888-08-14" },
        { id: "p4", phase: "Top", task: "Build up to the summit", start: "1888-08-14", end: "1889-04-01" },
      ],
      milestone: { date: "1889-03-31", task: "p4", label: "Top reached and flag raised, 31 March 1889" },
      opening: { date: "1889-05-15", label: "Opened to the public" },
    },
    note: "Gustave Eiffel's own weekly site reports date every phase. The ironwork was finished on 15 April 1889, and the tower opened to the public on 15 May, nine days after the World's Fair began.",
    sources: [
      { name: "G. Eiffel: La Tour de trois cents mètres, 1900", url: "https://archive.org/details/n-0106381-pdf-1-400" },
      { name: "Tour Eiffel: history of the monument", url: "https://web.archive.org/web/20250101234131/https://www.toureiffel.paris/en/the-monument/history" },
      {
        name: "WBEZ Chicago: the Eiffel Tower opens to the public",
        url: "https://www.wbez.org/shows/worldview/world-history-minute-the-eiffel-tower-opens-to-the-public-may-15-1889/78094be9-61b1-4297-8bbb-9a1fb01ab24e",
      },
      { name: "History.com: the Eiffel Tower opens", url: "https://www.history.com/this-day-in-history/march-31/eiffel-tower-opens" },
    ],
  },
  "gantt-with-dependencies": {
    copy: { caption: "Apollo 11: to the Moon and back in eight days", source: ["NASA", "Smithsonian"], category: "Phase" },
    data: {
      from: "1969-07-15",
      to: "1969-07-26",
      tasks: [
        { id: "t1", task: "Launch and coast to the Moon", start: "1969-07-16", end: "1969-07-19" },
        { id: "t2", task: "Lunar orbit", start: "1969-07-19", end: "1969-07-20" },
        { id: "t3", task: "Landing and moonwalk", start: "1969-07-20", end: "1969-07-22" },
        { id: "t4", task: "Return to Earth", start: "1969-07-22", end: "1969-07-25" },
      ],
      links: [
        ["t1", "t2"],
        ["t2", "t3"],
        ["t3", "t4"],
      ],
      milestone: { date: "1969-07-24", task: "t4", label: "Splashdown, 24 July, 16:50 UTC" },
    },
    note: "Days are UTC. Eagle landed at 20:17 UTC on 20 July, and the first step on the Moon came at 02:56 UTC on 21 July, the evening of 20 July in US time.",
    sources: [
      { name: "NASA: Apollo 11 mission overview", url: "https://www.nasa.gov/history/apollo-11-mission-overview/" },
      { name: "Smithsonian National Air and Space Museum: Apollo 11 timeline", url: "https://airandspace.si.edu/apollo-11-timeline" },
      { name: "The Planetary Society: Apollo 11", url: "https://www.planetary.org/space-missions/apollo-11" },
    ],
  },
  "draggable-gantt": {
    copy: { caption: "Ingenuity's first flight on Mars, rescheduled", source: ["NASA JPL", "Space.com"], category: "Step" },
    data: {
      from: "2021-04-01",
      to: "2021-04-22",
      planAsOf: "2021-04-05",
      tasks: [
        { id: "t1", task: "Drop to the surface and first night alone", start: "2021-04-03", end: "2021-04-05", actual: "" },
        { id: "t2", task: "Unlock the rotor blades", start: "2021-04-07", end: "2021-04-08", actual: "" },
        { id: "t3", task: "High-speed spin test", start: "2021-04-09", end: "2021-04-10", actual: "Ended early; a full-speed spin worked on 16 April" },
        { id: "t4", task: "First flight", start: "2021-04-11", end: "2021-04-12", actual: "Flew on 19 April" },
      ],
    },
    note: "The bars show the plan as it stood on 5 April 2021. The spin test on 9 April ended early, so the team moved the flight, and Ingenuity flew on 19 April. Drag the last two bars to where they really went.",
    sources: [
      { name: "NASA JPL: Ingenuity survives its first cold night", url: "https://www.jpl.nasa.gov/news/nasas-mars-helicopter-survives-first-cold-martian-night-on-its-own/" },
      { name: "NASA: flight delayed to no earlier than 14 April", url: "https://science.nasa.gov/blog/mars-helicopter-flight-delayed-to-no-earlier-than-april-14/" },
      { name: "NASA: two paths to first flight on Mars", url: "https://science.nasa.gov/blog/working-the-challenge-two-paths-to-first-flight-on-mars" },
      { name: "NASA JPL: Ingenuity succeeds in its first flight", url: "https://www.jpl.nasa.gov/news/nasas-ingenuity-mars-helicopter-succeeds-in-historic-first-flight/" },
      { name: "Space.com: helicopter flight delayed", url: "https://www.space.com/nasa-mars-helicopter-flight-delay" },
      { name: "Space.com: a second spin test succeeds", url: "https://www.space.com/mars-helicopter-second-spin-test-success" },
      { name: "PBS NewsHour (AP): Ingenuity flies on Mars", url: "https://www.pbs.org/newshour/science/nasa-helicopter-ingenuity-successfully-flies-on-mars" },
    ],
  },
  "gantt-with-progress": {
    copy: { caption: "Aligning Webb's mirrors, as of 24 March 2022", source: ["NASA", "ESA"], category: "Alignment step" },
    data: {
      from: "2022-01-31",
      to: "2022-04-25",
      asOf: "2022-03-24",
      tasks: [
        { id: "s1", task: "Segment image identification", start: "2022-02-02", end: "2022-02-09", done: 100 },
        { id: "s2", task: "Segment alignment", start: "2022-02-09", end: "2022-02-20", done: 100 },
        { id: "s3", task: "Image stacking", start: "2022-02-20", end: "2022-02-23", done: 100 },
        { id: "s4", task: "Coarse phasing", start: "2022-02-23", end: "2022-03-04", done: 100 },
        { id: "s5", task: "Fine phasing", start: "2022-03-04", end: "2022-03-12", done: 100 },
        { id: "s6", task: "Alignment across the instruments", start: "2022-03-12", end: "2022-04-02", done: 57 },
        { id: "s7", task: "Final corrections", start: "2022-04-02", end: "2022-04-24", done: 0 },
      ],
    },
    note: "The seven steps NASA named, in order. Each ends on the day the team's paper gives, which the telescope's visit records confirm to within hours, and the next starts the day after. On 24 March, 12 of the sixth step's 21 days had passed, so it shows 57% done.",
    sources: [
      { name: "NASA: Webb team begins aligning the telescope", url: "https://science.nasa.gov/blogs/webb/2022/02/03/photons-incoming-webb-team-begins-aligning-the-telescope/" },
      { name: "NASA: Webb sees its first star, 18 times", url: "https://science.nasa.gov/blogs/webb/2022/02/11/photons-received-webb-sees-its-first-star-18-times/" },
      { name: "ESA: Webb sees its first star, 18 times", url: "https://www.esa.int/Science_Exploration/Space_Science/Webb/Photons_received_Webb_sees_its_first_star_18_times" },
      { name: "McElwain et al., PASP 2023: Webb's optical telescope element", url: "https://arxiv.org/abs/2301.01779" },
      { name: "STScI: visit records, segment identification (program 1137)", url: "https://www.stsci.edu/jwst-program-info/visits/?program=1137" },
      { name: "STScI: visit records, segment alignment (program 1141)", url: "https://www.stsci.edu/jwst-program-info/visits/?program=1141" },
      { name: "STScI: visit records, image stacking (program 1143)", url: "https://www.stsci.edu/jwst-program-info/visits/?program=1143" },
      { name: "STScI: visit records, coarse phasing (program 1148)", url: "https://www.stsci.edu/jwst-program-info/visits/?program=1148" },
      { name: "STScI: visit records, final corrections (program 1467)", url: "https://www.stsci.edu/jwst-program-info/visits/?program=1467" },
      { name: "NASA: Webb reaches an alignment milestone", url: "https://www.nasa.gov/news-release/nasas-webb-reaches-alignment-milestone-optics-working-successfully/" },
      { name: "ESA: Webb reaches an alignment milestone", url: "https://www.esa.int/Science_Exploration/Space_Science/Webb/Webb_reaches_alignment_milestone" },
      { name: "NASA: Webb continues multi-instrument alignment", url: "https://science.nasa.gov/blogs/webb/2022/03/24/webb-continues-multi-instrument-alignment/" },
      { name: "NASA: Webb completes its first multi-instrument alignment", url: "https://science.nasa.gov/blogs/webb/2022/04/01/webb-completes-first-multi-instrument-alignment/" },
      { name: "NASA: Webb in full focus", url: "https://science.nasa.gov/blogs/webb/2022/04/28/nasas-webb-in-full-focus-ready-for-instrument-commissioning/" },
    ],
  },
  "gantt-with-non-working-days": {
    copy: { caption: "Tour de France 2025, stage by stage", source: ["letour.fr", "Cyclingnews"], category: "Stage type" },
    data: {
      from: "2025-07-05",
      to: "2025-07-28",
      rows: ["Flat", "Hilly", "Mountain", "Time trial"],
      stages: [
        { row: "Flat", route: "Lille Métropole > Lille Métropole", date: "2025-07-05" },
        { row: "Hilly", route: "Lauwin-Planque > Boulogne-sur-Mer", date: "2025-07-06" },
        { row: "Flat", route: "Valenciennes > Dunkerque", date: "2025-07-07" },
        { row: "Hilly", route: "Amiens Métropole > Rouen", date: "2025-07-08" },
        { row: "Time trial", route: "Caen > Caen", date: "2025-07-09" },
        { row: "Hilly", route: "Bayeux > Vire Normandie", date: "2025-07-10" },
        { row: "Hilly", route: "Saint-Malo > Mûr-de-Bretagne Guerlédan", date: "2025-07-11" },
        { row: "Flat", route: "Saint-Méen-le-Grand > Laval Espace Mayenne", date: "2025-07-12" },
        { row: "Flat", route: "Chinon > Châteauroux", date: "2025-07-13" },
        { row: "Mountain", route: "Ennezat > Le Mont-Dore Puy de Sancy", date: "2025-07-14" },
        { row: "Flat", route: "Toulouse > Toulouse", date: "2025-07-16" },
        { row: "Mountain", route: "Auch > Hautacam", date: "2025-07-17" },
        { row: "Time trial", route: "Loudenvielle > Peyragudes", date: "2025-07-18" },
        { row: "Mountain", route: "Pau > Luchon-Superbagnères", date: "2025-07-19" },
        { row: "Hilly", route: "Muret > Carcassonne", date: "2025-07-20" },
        { row: "Mountain", route: "Montpellier > Mont Ventoux", date: "2025-07-22" },
        { row: "Flat", route: "Bollène > Valence", date: "2025-07-23" },
        { row: "Mountain", route: "Vif > Courchevel Col de la Loze", date: "2025-07-24" },
        { row: "Mountain", route: "Albertville > La Plagne", date: "2025-07-25" },
        { row: "Hilly", route: "Nantua > Pontarlier", date: "2025-07-26" },
        { row: "Flat", route: "Mantes-la-Ville > Paris Champs-Élysées", date: "2025-07-27" },
      ],
      daysOff: [
        { date: "2025-07-15", label: "Rest day, Toulouse" },
        { date: "2025-07-21", label: "Rest day, Montpellier" },
      ],
      today: { date: "2025-07-17", label: "Today: stage 12" },
    },
    note: "21 stages in 23 days, with two rest days. Each row is the race's own stage type. The line marks 17 July, the day of stage 12, a demo choice that puts one rest day on each side of it.",
    sources: [
      { name: "letour.fr: the 2025 route, captured during the race", url: "https://web.archive.org/web/20250709212940/https://www.letour.fr/en/overall-route" },
      { name: "Cyclingnews: Tour de France 2025", url: "https://www.cyclingnews.com/races/tour-de-france-2025/" },
    ],
  },
  "gantt-with-baseline": {
    copy: { caption: "Webb unfolds in space: plan versus actual", source: ["NASA", "ESA"], category: "Deployment" },
    data: {
      from: "2021-12-25",
      to: "2022-01-26",
      launch: "2021-12-25",
      tasks: [
        { id: "d1", task: "Sunshield pallets", planStart: "2021-12-28", planEnd: "2021-12-29", start: "2021-12-28", end: "2021-12-29" },
        { id: "d2", task: "Sunshield tensioning", planStart: "2022-01-01", planEnd: "2022-01-03", start: "2022-01-03", end: "2022-01-05" },
        { id: "d3", task: "Secondary mirror", planStart: "2022-01-04", planEnd: "2022-01-05", start: "2022-01-05", end: "2022-01-06" },
        { id: "d4", task: "Primary mirror wings", planStart: "2022-01-06", planEnd: "2022-01-08", start: "2022-01-07", end: "2022-01-09" },
        { id: "d5", task: "Orbit insertion at L2", planStart: "2022-01-23", planEnd: "2022-01-24", start: "2022-01-24", end: "2022-01-25" },
      ],
    },
    note: "The plan is NASA's, published the day before launch on 25 December 2021, in days after launch. The team took an extra day to tune the power system before tensioning, and every step still finished within two days of the plan. Actual days are US Eastern dates.",
    sources: [
      { name: "NASA: key milestones after liftoff", url: "https://science.nasa.gov/blogs/webb/2021/12/24/key-milestones-after-liftoff/" },
      { name: "NASA: deployment data, before launch", url: "https://web.archive.org/web/20211222133810/https://webb.nasa.gov/content/webbLaunch/flightDataRevCurrent.js" },
      { name: "NASASpaceflight: deployment sequence under way", url: "https://web.archive.org/web/2022/https://www.nasaspaceflight.com/2021/12/james-webb-deployment-sequence-underway/" },
      { name: "NASA: aft sunshield pallet deployed", url: "https://science.nasa.gov/blogs/webb/2021/12/28/aft-sunshield-pallet-deployed/" },
      { name: "ESA: Webb sunshield fully deployed", url: "https://www.esa.int/Science_Exploration/Space_Science/Webb/Webb_sunshield_fully_deployed" },
      { name: "NASA: first layer of the sunshield tightened", url: "https://science.nasa.gov/blogs/webb/2022/01/03/first-layer-of-webbs-sunshield-tightened/" },
      { name: "NASA: the sunshield deploys", url: "https://www.nasa.gov/news-release/sunshield-successfully-deploys-on-nasas-next-flagship-telescope/" },
      { name: "NASA: secondary mirror deployment confirmed", url: "https://science.nasa.gov/blogs/webb/2022/01/05/secondary-mirror-deployment-confirmed/" },
      { name: "Spaceflight Now: secondary mirror deployed", url: "https://spaceflightnow.com/2022/01/05/webbs-secondary-mirror-successfully-deployed/" },
      { name: "NASA: the mirror unfolds", url: "https://www.nasa.gov/news-release/nasas-webb-telescope-reaches-major-milestone-as-mirror-unfolds/" },
      { name: "ESA: Webb deployment complete", url: "https://www.esa.int/Science_Exploration/Space_Science/Webb/Webb_deployment_complete" },
      { name: "NASA: Webb arrives at L2", url: "https://science.nasa.gov/blogs/webb/2022/01/24/orbital-insertion-burn-a-success-webb-arrives-at-l2/" },
      { name: "ESA: Webb has arrived at L2", url: "https://esa.int/Science_Exploration/Space_Science/Webb/Webb_has_arrived_at_L2" },
    ],
  },
  "gantt-with-task-table": {
    copy: { caption: "Hubble's last service call, May 2009", source: ["NASA", "Spacefacts"], category: "Task" },
    data: {
      from: "2009-05-11",
      to: "2009-05-26",
      tasks: [
        { id: "h1", task: "Launch of Atlantis", owner: "Crew", start: "2009-05-11", end: "2009-05-12", length: "" },
        { id: "h2", task: "Capture Hubble", owner: "McArthur", start: "2009-05-13", end: "2009-05-14", length: "" },
        { id: "h3", task: "Spacewalk 1: new camera", owner: "Grunsfeld, Feustel", start: "2009-05-14", end: "2009-05-15", length: "7:20" },
        { id: "h4", task: "Spacewalk 2: gyroscopes", owner: "Massimino, Good", start: "2009-05-15", end: "2009-05-16", length: "7:56" },
        { id: "h5", task: "Spacewalk 3: spectrograph", owner: "Grunsfeld, Feustel", start: "2009-05-16", end: "2009-05-17", length: "6:36" },
        { id: "h6", task: "Spacewalk 4: repair", owner: "Massimino, Good", start: "2009-05-17", end: "2009-05-18", length: "8:02" },
        { id: "h7", task: "Spacewalk 5: guidance sensor", owner: "Grunsfeld, Feustel", start: "2009-05-18", end: "2009-05-19", length: "7:02" },
        { id: "h8", task: "Release Hubble", owner: "McArthur", start: "2009-05-19", end: "2009-05-20", length: "" },
        { id: "h9", task: "Landing at Edwards", owner: "Crew", start: "2009-05-24", end: "2009-05-25", length: "" },
      ],
    },
    note: "Space shuttle mission STS-125 on Atlantis. Two pairs of astronauts took turns on five spacewalks, 36 hours 56 minutes in all; the first fitted Wide Field Camera 3, and the third the Cosmic Origins Spectrograph. The landing moved two days because of weather in Florida.",
    sources: [
      { name: "NASA Kennedy: STS-125 fact sheet", url: "https://www3.nasa.gov/centers/kennedy/pdf/363803main_STS125.pdf" },
      {
        name: "NASA Hubble: Servicing Mission 4 timeline",
        url: "https://science.nasa.gov/mission/hubble/observatory/missions-to-hubble/servicing-mission-4-timeline-non-interactive-full-text/",
      },
      { name: "Spacefacts: STS-125", url: "https://www.spacefacts.de/mission/english/sts-125.htm" },
      { name: "Universe Today: Hubble captured by the shuttle crew", url: "https://www.universetoday.com/30782/hubble-captured-by-space-shuttle-crew/" },
      { name: "Scientific American: Hubble released", url: "https://www.scientificamerican.com/blog/news-blog/hubble-released-from-space-shuttles-2009-05-19/" },
      { name: "NASA: STS-125", url: "https://www.nasa.gov/mission/sts-125/" },
    ],
  },
  "gantt-with-critical-path": {
    copy: { caption: "Artemis II in 2026, from the pad to the Moon", source: ["NASA", "Spaceflight Now"], category: "Step" },
    data: {
      from: "2026-01-12",
      to: "2026-04-13",
      tasks: [
        { id: "a1", task: "Rollout and checks", kind: "pad", start: "2026-01-17", end: "2026-01-31", critical: true },
        { id: "a2", task: "First fuel test", kind: "test", start: "2026-01-31", end: "2026-02-04", critical: true },
        { id: "a3", task: "New seals", kind: "repair", start: "2026-02-04", end: "2026-02-17", critical: true },
        { id: "a4", task: "Second fuel test", kind: "test", start: "2026-02-17", end: "2026-02-20", critical: true },
        { id: "a5", task: "Helium repair", kind: "repair", start: "2026-02-25", end: "2026-03-20", critical: true },
        { id: "a0", task: "Readiness review", kind: "review", start: "2026-03-11", end: "2026-03-13", critical: false, latestEnd: "2026-03-20" },
        { id: "a6", task: "Pad work, countdown", kind: "pad", start: "2026-03-20", end: "2026-04-01", critical: true },
        { id: "a7", task: "Around the Moon", kind: "flight", start: "2026-04-01", end: "2026-04-11", critical: true },
        { id: "a8", task: "Splashdown", kind: "flight", start: "2026-04-10", end: "2026-04-11", critical: true },
      ],
      links: [
        ["a1", "a2"],
        ["a2", "a3"],
        ["a3", "a4"],
        ["a4", "a5"],
        ["a5", "a6"],
        ["a0", "a6"],
        ["a6", "a7"],
      ],
    },
    note: "Days are US Eastern time. A hydrogen leak ended the first fuel test, and a helium fault after the second sent the rocket back to its hangar, so the launch moved from February to April. The readiness review was over a week before the rocket returned to the pad. Those seven days are the slack on the chart.",
    sources: [
      { name: "NASA: Artemis II lessons learned, 2026", url: "https://ntrs.nasa.gov/citations/20260008921" },
      { name: "NASA: Artemis II", url: "https://www.nasa.gov/mission/artemis-ii/" },
      { name: "NASA: the rocket returns for repairs", url: "https://www.nasa.gov/blogs/missions/2026/02/25/nasa-artemis-ii-rocket-returns-for-repairs/" },
      { name: "Spaceflight Now: the second fueling test", url: "https://spaceflightnow.com/2026/02/17/nasa-to-attempt-second-full-fueling-test-of-its-space-launch-system-rocket/" },
      { name: "SpacePolicyOnline: the readiness review", url: "https://spacepolicyonline.com/news/nasa-now-targeting-april-1-for-artemis-ii-launch-around-the-moon/" },
      { name: "Britannica: Artemis II", url: "https://www.britannica.com/topic/Artemis-II" },
    ],
  },
  "gantt-with-work-breakdown": {
    copy: { caption: "Artemis I, around the Moon and back", source: ["NASA", "ESA"], category: "WBS" },
    data: { plan: ARTEMIS_PLAN, links: ARTEMIS_LINKS, from: "2022-11-14", to: "2022-12-19", today: { date: "2022-11-28", label: "Farthest from Earth" } },
    note: ARTEMIS_NOTE,
    sources: ARTEMIS,
  },
  "gantt-with-summary-tasks": {
    copy: { caption: "Artemis I in four phases", source: ["NASA", "ESA"], category: "Phase or task" },
    data: { plan: ARTEMIS_PLAN, links: ARTEMIS_LINKS, from: "2022-11-14", to: "2022-12-19", today: { date: "2022-11-28", label: "Farthest from Earth" } },
    note: ARTEMIS_NOTE,
    sources: ARTEMIS,
  },
  "scrollable-gantt": {
    copy: { caption: "Paris 2024: when each sport was on", source: ["olympics.com", "NBC"], category: "Sport" },
    data: {
      from: "2024-07-22",
      to: "2024-08-13",
      streams: ["Aquatics", "Athletics and combat", "Team sports", "Other sports"],
      sports: [
        { stream: 0, task: "Swimming", start: "2024-07-27", days: 9 },
        { stream: 0, task: "Diving", start: "2024-07-27", days: 15 },
        { stream: 0, task: "Water polo", start: "2024-07-27", days: 16 },
        { stream: 0, task: "Artistic swimming", start: "2024-08-05", days: 6 },
        { stream: 0, task: "Marathon swimming", start: "2024-08-08", days: 2 },
        { stream: 1, task: "Athletics", start: "2024-08-01", days: 11 },
        { stream: 1, task: "Judo", start: "2024-07-27", days: 8 },
        { stream: 1, task: "Fencing", start: "2024-07-27", days: 9 },
        { stream: 1, task: "Boxing", start: "2024-07-27", days: 15 },
        { stream: 1, task: "Wrestling", start: "2024-08-05", days: 7 },
        { stream: 1, task: "Taekwondo", start: "2024-08-07", days: 4 },
        { stream: 2, task: "Football", start: "2024-07-24", days: 18 },
        { stream: 2, task: "Rugby sevens", start: "2024-07-24", days: 7 },
        { stream: 2, task: "Handball", start: "2024-07-25", days: 18 },
        { stream: 2, task: "Basketball", start: "2024-07-27", days: 16 },
        { stream: 2, task: "Volleyball", start: "2024-07-27", days: 16 },
        { stream: 2, task: "Hockey", start: "2024-07-27", days: 14 },
        { stream: 3, task: "Archery", start: "2024-07-25", days: 11 },
        { stream: 3, task: "Rowing", start: "2024-07-27", days: 8 },
        { stream: 3, task: "Artistic gymnastics", start: "2024-07-27", days: 10 },
        { stream: 3, task: "Surfing", start: "2024-07-27", days: 10 },
        { stream: 3, task: "Track cycling", start: "2024-08-05", days: 7 },
        { stream: 3, task: "Sport climbing", start: "2024-08-05", days: 6 },
        { stream: 3, task: "Breaking", start: "2024-08-09", days: 2 },
      ],
      markers: [
        { date: "2024-07-26", label: "Opening ceremony" },
        { date: "2024-08-11", label: "Closing ceremony" },
      ],
    },
    note: "Each bar runs from a sport's first competition day to its last, counted in Paris dates; surfing, in Tahiti, uses local dates. Some sports took days off inside their span. Football and rugby began two days before the opening ceremony.",
    sources: [
      { name: "olympics.com: Paris 2024 swimming schedule", url: "https://web.archive.org/web/20241005210529/https://olympics.com/en/paris-2024/schedule/swimming" },
      { name: "Wikipedia: 2024 Summer Olympics calendar", url: "https://en.wikipedia.org/wiki/2024_Summer_Olympics#Calendar" },
      {
        name: "NBC 5 Dallas-Fort Worth: start dates for each sport",
        url: "https://www.nbcdfw.com/news/sports/2024-paris-olympic-games-start-dates-for-each-sport-opening-closing-ceremonies/3184763/",
      },
    ],
  },
} satisfies Record<string, Real>;
